using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Properties.Commands.UpdateProperty;
using HotelSaas.Application.Rooms.Commands.DeleteRoom;
using HotelSaas.Application.Rooms.Commands.UpdateRoom;
using HotelSaas.Application.RoomTypes.Commands.CreateRoomTypeRate;
using HotelSaas.Application.RoomTypes.Commands.DeleteRoomType;
using HotelSaas.Application.ServiceCatalog;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore.Storage;
using static HotelSaas.Application.Tests.Auth.RegisterPartnerCommandTests;
using Stub = HotelSaas.Application.Tests.Properties.ArchivePropertyTests.Stub;

namespace HotelSaas.Application.Tests.Rooms;

public sealed class OwnerCatalogTests : IMembershipLookupService
{
    private readonly CurrentTenantService tenant = new() { TenantId = Guid.NewGuid() };
    private readonly CurrentPropertyService branch = new() { IsTenantWide = true };
    private readonly CurrentUserContext owner;
    private readonly IApplicationDbContext db;
    private readonly Property property;
    private readonly RoomType type;
    private readonly Room room;
    private readonly WritableAsyncDbSet<Room> rooms = new();
    private readonly WritableAsyncDbSet<RoomType> types = new();
    private readonly WritableAsyncDbSet<RoomTypeRate> rates = new();
    private readonly WritableAsyncDbSet<RoomTypeRateAudit> audits = new();
    private readonly List<string> actions = [];

    public OwnerCatalogTests()
    {
        property = new Property { Id = Guid.NewGuid(), TenantId = tenant.TenantId!.Value,
            Name = "Hotel", Address = "1 Main", City = "Hanoi", ReviewStatus = PropertyReviewStatus.Approved };
        branch.PropertyId = branch.HeaderPropertyId = property.Id;
        owner = new CurrentUserContext(tenant, branch) { UserId = Guid.NewGuid(), StaffRole = StaffRole.Owner };
        type = new RoomType { Id = Guid.NewGuid(), TenantId = property.TenantId, PropertyId = property.Id, Code = "STD" };
        types.Add(type);
        room = new Room { Id = Guid.NewGuid(), TenantId = property.TenantId, PropertyId = property.Id,
            RoomTypeId = type.Id, RoomNumber = "101", IsActive = true };
        rooms.Add(room);

        var reservations = new WritableAsyncDbSet<Reservation>();
        var locks = new WritableAsyncDbSet<SmartLockDevice>();
        var logs = new WritableAsyncDbSet<SmartLockAccessLog>();
        var tasks = new WritableAsyncDbSet<HousekeepingTask>();
        var catalog = new WritableAsyncDbSet<ServiceCatalogItem>();
        var tx = Stub.For<IDbContextTransaction>(method => method switch
        {
            "CommitAsync" => Record("commit", Task.CompletedTask),
            "DisposeAsync" => ValueTask.CompletedTask,
            _ => throw new NotSupportedException(method)
        });
        db = Stub.For<IApplicationDbContext>(method => method switch
        {
            "get_Tenants" => new WritableAsyncDbSet<Tenant>([new Tenant { Id = property.TenantId, Status = TenantStatus.Active }]),
                "get_Properties" => new WritableAsyncDbSet<Property>([property]),
            "get_Rooms" => rooms,
            "get_RoomTypes" => types,
            "get_RoomTypeRates" => rates,
            "get_RoomTypeRateAudits" => audits,
            "get_Reservations" => reservations,
            "get_SmartLockDevices" => locks,
            "get_SmartLockAccessLogs" => logs,
            "get_HousekeepingTasks" => tasks,
            "get_ServiceCatalogItems" => catalog,
            "get_Subscriptions" => new WritableAsyncDbSet<Subscription>(),
            "get_SubscriptionPlans" => new WritableAsyncDbSet<SubscriptionPlan>(),
            "BeginTransactionAsync" => Task.FromResult(tx),
            "LockRoomTypeRowAsync" => Record("lock-type", Task.CompletedTask),
            "LockRoomRowAsync" => Record("lock-room", Task.CompletedTask),
            "SaveChangesAsync" => Record("save", Task.FromResult(1)),
            _ => throw new NotSupportedException(method)
        });
    }

    private object Record(string action, object result)
    {
        actions.Add(action);
        return result;
    }

    Task<MembershipLookupResult> IMembershipLookupService.ResolveMembershipAsync(Guid tenantId, Guid userId,
        Guid? targetPropertyId, CancellationToken cancellationToken)
    {
        Assert.Equal(property.TenantId, tenantId);
        Assert.Equal(property.Id, targetPropertyId);
        Assert.Equal(owner.UserId, userId);
        return Task.FromResult(new MembershipLookupResult { Status = MembershipLookupStatus.Success });
    }

    private Task DeleteRoom() => new DeleteRoomCommandHandler(db, tenant, branch, owner, this)
        .Handle(new DeleteRoomCommand(room.Id), default);

    private Task DeleteType() => new DeleteRoomTypeCommandHandler(db, tenant, branch, owner, this)
        .Handle(new DeleteRoomTypeCommand(type.Id), default);

    private Task EditRoom(bool active) => new UpdateRoomCommandHandler(db, tenant, branch, owner, this)
        .Handle(new UpdateRoomCommand(room.Id, " 102 ", type.Id, 1, " Note ", active), default);

    [Theory]
    [InlineData(ReservationStatus.PendingPayment)]
    [InlineData(ReservationStatus.Confirmed)]
    [InlineData(ReservationStatus.CheckedIn)]
    [InlineData(null)]
    public async Task ActiveStayOrOccupiedRoomBlocksDeletionAndDeactivation(ReservationStatus? status)
    {
        if (status.HasValue)
            db.Reservations.Add(new Reservation { RoomId = room.Id, TenantId = property.TenantId,
                PropertyId = property.Id, Status = status.Value });
        else
            room.Status = RoomStatus.Occupied;

        foreach (var operation in new Func<Task>[] { DeleteRoom, () => EditRoom(false) })
        {
            var conflict = await Assert.ThrowsAsync<ConflictException>(operation);
            Assert.Equal("ERR_ROOM_HAS_ACTIVE_BOOKINGS", conflict.ErrorCode);
            Assert.True(Assert.Single(rooms.Items).IsActive);
            Assert.Equal("101", room.RoomNumber);
            Assert.DoesNotContain("save", actions);
        }
        await EditRoom(true);
        Assert.Equal("102", room.RoomNumber);
        Assert.Equal("Note", room.Notes);
    }

    [Theory]
    [InlineData(ReservationStatus.Cancelled)]
    [InlineData(ReservationStatus.CheckedOut)]
    [InlineData(ReservationStatus.NoShow)]
    public async Task ClosedReservationKeepsRoomHistoryAndAllowsReactivation(ReservationStatus status)
    {
        db.Reservations.Add(new Reservation { TenantId = property.TenantId, PropertyId = property.Id,
            RoomId = room.Id, Status = status });
        await DeleteRoom();
        Assert.False(Assert.Single(rooms.Items).IsActive);
        await EditRoom(true);
        Assert.True(room.IsActive);
        Assert.Equal(status, Assert.Single(db.Reservations).Status);
    }

    [Theory]
    [InlineData("device")]
    [InlineData("log")]
    [InlineData("housekeeping")]
    public async Task OperationalRecordsPreventHardDeletion(string link)
    {
        switch (link)
        {
            case "device": db.SmartLockDevices.Add(new SmartLockDevice { TenantId = property.TenantId,
                PropertyId = property.Id, RoomId = room.Id }); break;
            case "log": db.SmartLockAccessLogs.Add(new SmartLockAccessLog { TenantId = property.TenantId,
                PropertyId = property.Id, RoomId = room.Id }); break;
            case "housekeeping": db.HousekeepingTasks.Add(new HousekeepingTask { TenantId = property.TenantId,
                RoomId = room.Id }); break;
        }
        await DeleteRoom();
        Assert.False(Assert.Single(rooms.Items).IsActive);
    }

    [Fact]
    public async Task UnusedRoomAndTypeCanBeRemovedInOrder()
    {
        var conflict = await Assert.ThrowsAsync<ConflictException>(DeleteType);
        Assert.Equal("ERR_ROOMTYPE_IN_USE", conflict.ErrorCode);
        await DeleteRoom();
        Assert.Empty(rooms.Items);
        await DeleteType();
        Assert.Empty(types.Items);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    [InlineData(null)]
    public async Task RatesAndAuditHistoryProtectRoomTypeEvenWithoutRooms(bool? active)
    {
        rooms.Items.Clear();
        if (active.HasValue)
            rates.Add(new RoomTypeRate { RoomTypeId = type.Id, TenantId = property.TenantId,
                PropertyId = property.Id, IsActive = active.Value });
        else
            audits.Add(new RoomTypeRateAudit { RoomTypeId = type.Id, TenantId = property.TenantId, PropertyId = property.Id });
        var conflict = await Assert.ThrowsAsync<ConflictException>(DeleteType);
        Assert.Equal("ERR_ROOMTYPE_IN_USE", conflict.ErrorCode);
        Assert.Same(type, Assert.Single(types.Items));
        Assert.DoesNotContain("save", actions);
    }

    private Task SetRate(DateOnly start, DateOnly end, decimal price) =>
        new CreateRoomTypeRateCommandHandler(db, tenant, branch, owner, this)
            .Handle(new CreateRoomTypeRateCommand(type.Id, null, 2, 50000, 20000, price, start, end), default);

    [Fact]
    public async Task SeasonalRateSplitsAndReplacesOnlyItsOwnIntervalWithAudit()
    {
        var start = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(10);
        var end = start.AddDays(10);
        await SetRate(start, end, 300000);
        await SetRate(start.AddDays(2), start.AddDays(5), 400000);
        await SetRate(start.AddDays(2), start.AddDays(5), 450000);
        Assert.Equal(new[]
        {
            (start, start.AddDays(2), 300000m),
            (start.AddDays(2), start.AddDays(5), 450000m),
            (start.AddDays(5), end, 300000m)
        }, rates.Items.Where(r => r.IsActive).OrderBy(r => r.EffectiveFrom)
            .Select(r => (r.EffectiveFrom, r.EffectiveTo, r.NightlyPrice)));
        Assert.Equal(400000, Assert.Single(rates.Items, r => !r.IsActive).NightlyPrice);
        Assert.Equal(new[] { "Created", "Split_Shortened", "Split_Created", "Split_TailCreated",
            "Replaced", "Replaced_Created" }, audits.Items.Select(a => a.ActionType));
        Assert.All(audits.Items, a =>
        {
            Assert.Equal(owner.UserId, a.ChangedByUserId);
            Assert.Equal(property.Id, a.PropertyId);
            Assert.Equal(property.TenantId, a.TenantId);
        });
        Assert.Equal(3, actions.Count(a => a == "commit"));
    }

    [Fact]
    public async Task ForeignTenantAndUnselectedBranchCannotChangeInventory()
    {
        var date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(10);
        branch.HeaderPropertyId = Guid.NewGuid();
        foreach (var operation in new Func<Task>[] { DeleteRoom, DeleteType, () => EditRoom(false),
            () => SetRate(date, date.AddDays(1), 500000) })
        {
            await Assert.ThrowsAsync<BadRequestException>(operation);
            tenant.TenantId = Guid.NewGuid();
            await Assert.ThrowsAsync<NotFoundException>(operation);
            tenant.TenantId = property.TenantId;
        }
        Assert.Empty(actions);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task PropertyIdentityChangeRequiresPausedListingAndNewReview(bool approved)
    {
        var handler = new UpdatePropertyCommandHandler(db, tenant, new LocationLookupService(), branch);
        property.IsPublished = true;
        var edit = new UpdatePropertyCommand(property.Id, "New hotel", property.Address, property.City,
            NearbyLandmarksJson: "[]");
        var error = await Assert.ThrowsAsync<ConflictException>(() => handler.Handle(edit, default));
        Assert.Equal("ERR_PUBLICATION_PAUSE_REQUIRED", error.ErrorCode);
        Assert.Equal("Hotel", property.Name);
        property.IsPublished = false;
        property.ReviewStatus = approved ? PropertyReviewStatus.Approved : PropertyReviewStatus.Pending;
        property.ReviewNote = "Previous review";
        var result = await handler.Handle(edit, default);
        Assert.Equal(PropertyReviewStatus.Draft, result.ReviewStatus);
        Assert.Null(result.ReviewNote);
        Assert.False(result.IsPublished);
    }

    [Fact]
    public async Task PropertyProfileCannotArchivePublishOrEditExcludedBranch()
    {
        var handler = new UpdatePropertyCommandHandler(db, tenant, new LocationLookupService(), branch);
        var edit = new UpdatePropertyCommand(property.Id, property.Name, property.Address, property.City);
        property.IsPublished = false;
        await Assert.ThrowsAsync<ConflictException>(() => handler.Handle(edit with { Status = PropertyStatus.Inactive }, default));
        await Assert.ThrowsAsync<BadRequestException>(() => handler.Handle(edit with { IsPublished = true }, default));
        branch.ExcludedPropertyIds = [property.Id];
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(edit, default));
        Assert.Empty(actions);
    }

    [Fact]
    public async Task PausingAndResumingServiceKeepsItsIdentityAndHidesItFromReception()
    {
        var handler = new CatalogHandler(db, owner);
        var input = new CatalogInput("laundry", "Laundry", "kg", "Service", 35000, null, null, true, false);
        var item = (await handler.Handle(new SaveCatalogCommand(null, input), default)).Data!;
        var paused = (await handler.Handle(new SaveCatalogCommand(item.Id,
            input with { Version = item.Version, IsActive = false }), default)).Data!;
        Assert.False(Assert.Single((await handler.Handle(new ListCatalogQuery(true), default)).Data!).IsActive);
        owner.StaffRole = StaffRole.Receptionist;
        Assert.Empty((await handler.Handle(new ListCatalogQuery(false), default)).Data!);
        owner.StaffRole = StaffRole.Owner;
        await handler.Handle(new SaveCatalogCommand(item.Id,
            input with { Version = paused.Version, UnitPrice = 42000 }), default);
        owner.StaffRole = StaffRole.Receptionist;
        var sale = Assert.Single((await handler.Handle(new ListCatalogQuery(false), default)).Data!);
        Assert.Equal(item.Id, sale.Id);
        Assert.Equal(42000, sale.UnitPrice);
    }
}
