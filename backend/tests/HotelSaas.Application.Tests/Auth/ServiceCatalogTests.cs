using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.ServiceCatalog;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;

namespace HotelSaas.Application.Tests.Auth;

public sealed partial class RegisterPartnerCommandTests
{
    private static CurrentUserContext CatalogUser() =>
        new(new CurrentTenantService(), new CurrentPropertyService())
        {
            TenantId = Guid.NewGuid(), PropertyId = Guid.NewGuid(),
            UserId = Guid.NewGuid(), StaffRole = StaffRole.Owner
        };

    private static readonly CatalogInput Laundry = new(
        "laundry", "Giặt đồ", "kg", "Service", 35000m, null, null, true, false);

    [Fact]
    public async Task Catalog_OnlySelectedBranch_AndNoSellerCost()
    {
        var user = CatalogUser();
        var db = new PartnerDbContextStub();
        var handler = new CatalogHandler(db, user);
        var item = ServiceCatalogItem.Defaults(user.TenantId!.Value, user.PropertyId!.Value)[0];
        item.UnitCost = 8500;
        db.ServiceCatalogItems.Add(item);
        db.ServiceCatalogItems.Add(ServiceCatalogItem.Defaults(Guid.NewGuid(), item.PropertyId)[0]);
        db.ServiceCatalogItems.Add(ServiceCatalogItem.Defaults(item.TenantId, Guid.NewGuid())[0]);
        user.StaffRole = StaffRole.Receptionist;
        var result = Assert.Single((await handler.Handle(new ListCatalogQuery(false), default)).Data!);
        Assert.Equal(item.Id, result.Id);
        Assert.Null(result.UnitCost);
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(new ListCatalogQuery(true), default));
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(new SaveCatalogCommand(null, Laundry), default));
        user.StaffRole = StaffRole.Owner;
        user.IsTenantWide = true;
        user.PropertyId = null;
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(new SaveCatalogCommand(null, Laundry), default));
    }

    [Fact]
    public async Task Catalog_SaleRequiresOneWholeUnit_WithoutHidingFractionalStockFromManagement()
    {
        var user = CatalogUser();
        var db = new PartnerDbContextStub();
        db.Subscriptions.Add(new Subscription { TenantId = user.TenantId!.Value, Tier = SubscriptionTier.Pro,
            Status = SubscriptionStatus.Active, CurrentPeriodEndUtc = DateTime.UtcNow.AddMonths(1) });
        var handler = new CatalogHandler(db, user);
        var item = ServiceCatalogItem.Defaults(user.TenantId.Value, user.PropertyId!.Value)[0];
        item.TrackStock = true;
        item.AdjustStock(0.5m, "Kiểm đếm", user.UserId, null);
        db.ServiceCatalogItems.Add(item);

        Assert.Equal(0.5m, Assert.Single((await handler.Handle(new ListCatalogQuery(true), default)).Data!).StockQuantity);
        Assert.Empty((await handler.Handle(new ListCatalogQuery(false), default)).Data!);
        user.StaffRole = StaffRole.Receptionist;
        Assert.Empty((await handler.Handle(new ListCatalogQuery(false), default)).Data!);
        item.AdjustStock(0.5m, "Nhập thêm", user.UserId, null);
        Assert.Equal(item.Id, Assert.Single((await handler.Handle(new ListCatalogQuery(false), default)).Data!).Id);
    }

    [Fact]
    public async Task Catalog_AfterDowngrade_PreservesExistingStockButHidesBalancesAndCosts()
    {
        var user = CatalogUser();
        var db = new PartnerDbContextStub();
        var handler = new CatalogHandler(db, user);
        var item = ServiceCatalogItem.Defaults(user.TenantId!.Value, user.PropertyId!.Value)[0];
        item.TrackStock = true;
        item.UnitCost = 10000;
        db.ServiceCatalogItems.Add(item);
        Assert.Empty((await handler.Handle(new ListCatalogQuery(false), default)).Data!);
        item.AdjustStock(7, "Nhập kho", user.UserId, null);
        var sale = Assert.Single((await handler.Handle(new ListCatalogQuery(false), default)).Data!);
        Assert.Null(sale.UnitCost);
        Assert.False(sale.TrackStock);
        Assert.Equal(0, sale.StockQuantity);
        var edit = new CatalogInput(item.Code, item.Name, item.Unit, item.Category,
            39000, null, null, true, false, item.Version);
        var result = (await handler.Handle(new SaveCatalogCommand(item.Id, edit), default)).Data!;
        Assert.Null(result.UnitCost);
        Assert.False(result.TrackStock);
        Assert.Equal(0, result.StockQuantity);
        Assert.True(item.TrackStock);
        Assert.Equal(7, item.StockQuantity);
        Assert.Equal(10000m, item.UnitCost);
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(new ListStockQuery(item.Id), default));
        db.Subscriptions.Add(new Subscription { TenantId = user.TenantId.Value, Tier = SubscriptionTier.Enterprise,
            Status = SubscriptionStatus.Active, CurrentPeriodEndUtc = DateTime.UtcNow.AddMonths(1) });
        var restored = Assert.Single((await handler.Handle(new ListCatalogQuery(true), default)).Data!);
        Assert.Equal(7, restored.StockQuantity);
        Assert.Equal(10000m, restored.UnitCost);
        Assert.Equal(39000, restored.UnitPrice);
        user.StaffRole = StaffRole.Receptionist;
        Assert.Equal(0, Assert.Single((await handler.Handle(new ListCatalogQuery(false), default)).Data!).StockQuantity);
    }

    [Fact]
    public async Task Catalog_StarterAllowsPricing_RejectsCostStockStaleAndInactiveDuplicates()
    {
        var user = CatalogUser();
        var handler = new CatalogHandler(new PartnerDbContextStub(), user);
        var item = (await handler.Handle(new SaveCatalogCommand(null, Laundry with { IsActive = false }), default)).Data!;
        Assert.Equal("LAUNDRY", item.Code);
        Assert.Empty((await handler.Handle(new ListCatalogQuery(false), default)).Data!);
        await Assert.ThrowsAsync<ConflictException>(() => handler.Handle(new SaveCatalogCommand(null, Laundry), default));
        var change = new SaveCatalogCommand(item.Id, Laundry with { Version = item.Version, UnitPrice = 40000 });
        var edited = (await handler.Handle(change, default)).Data!;
        Assert.Equal(40000, edited.UnitPrice);
        Assert.NotEqual(item.Version, edited.Version);
        await Assert.ThrowsAsync<ConflictException>(() => handler.Handle(change, default));
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(new SaveCatalogCommand(null, Laundry with { UnitCost = 1 }), default));
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(new SaveCatalogCommand(null, Laundry with { TrackStock = true }), default));
        user.PropertyId = Guid.NewGuid();
        await Assert.ThrowsAsync<NotFoundException>(() => handler.Handle(change, default));
        Assert.True((await handler.Handle(new SaveCatalogCommand(null, Laundry), default)).Success);
    }

    [Fact]
    public async Task Catalog_RejectsDisablingStockUntilDebitedStaysAreClosed()
    {
        var user = CatalogUser();
        var db = new PartnerDbContextStub();
        db.Subscriptions.Add(new Subscription { TenantId = user.TenantId!.Value, Tier = SubscriptionTier.Pro,
            Status = SubscriptionStatus.Active, CurrentPeriodEndUtc = DateTime.UtcNow.AddMonths(1) });
        var handler = new CatalogHandler(db, user);
        var item = (await handler.Handle(new SaveCatalogCommand(null, Laundry with { TrackStock = true }), default)).Data!;
        var id = Guid.NewGuid();
        var stay = new Reservation
        {
            Id = Guid.NewGuid(), TenantId = user.TenantId.Value, PropertyId = user.PropertyId!.Value,
            Status = ReservationStatus.Confirmed,
            Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
            {
                StockDebitedLines = [id],
                Breakdown = [new QuoteBreakdownItemDto { CatalogItemId = item.Id, FolioLineId = id, Quantity = 1 }]
            })
        };
        db.Reservations.Add(stay);
        var disable = new SaveCatalogCommand(item.Id, Laundry with { Version = item.Version });
        foreach (var status in new[] { ReservationStatus.Confirmed, ReservationStatus.CheckedIn })
        {
            stay.Status = status;
            var error = await Assert.ThrowsAsync<ConflictException>(() => handler.Handle(disable, default));
            Assert.Equal("ERR_CATALOG_OPEN_SALE", error.ErrorCode);
        }
        stay.Status = ReservationStatus.CheckedOut;
        Assert.False((await handler.Handle(disable, default)).Data!.TrackStock);
    }

    [Fact]
    public async Task Catalog_ProInventory_RecordsOnlySuccessfulAdjustments()
    {
        var user = CatalogUser();
        var db = new PartnerDbContextStub();
        db.Subscriptions.Add(new Subscription { TenantId = user.TenantId!.Value, Tier = SubscriptionTier.Pro,
            Status = SubscriptionStatus.Active, CurrentPeriodEndUtc = DateTime.UtcNow.AddMonths(1) });
        var handler = new CatalogHandler(db, user);
        var item = (await handler.Handle(new SaveCatalogCommand(null, Laundry with { TrackStock = true, UnitCost = 10000 }), default)).Data!;
        var receive = new AdjustCatalogStockCommand(item.Id, new StockInput(3, "Nhập", item.Version));
        var updated = (await handler.Handle(receive, default)).Data!;
        Assert.Equal(3, updated.StockQuantity);
        await Assert.ThrowsAsync<ConflictException>(() => handler.Handle(receive, default));
        await Assert.ThrowsAsync<ConflictException>(() => handler.Handle(
            new AdjustCatalogStockCommand(item.Id, new StockInput(-4, "Xuất", updated.Version)), default));
        Assert.Equal(3, Assert.Single((await handler.Handle(new ListStockQuery(item.Id), default)).Data!).BalanceAfter);
    }

    [Fact]
    public async Task Sales_UsesHistoricalLineCosts_AndOnlyLocalCheckedOutCatalogSales()
    {
        var user = CatalogUser();
        var db = new PartnerDbContextStub();
        var handler = new GetServiceSalesQueryHandler(db, user);
        var day = new DateOnly(2026, 12, 24);
        var range = new GetServiceSalesQuery(day, day.AddDays(1));
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(range, default));
        db.Subscriptions.Add(new Subscription { TenantId = user.TenantId!.Value, Tier = SubscriptionTier.Pro,
            Status = SubscriptionStatus.Active, CurrentPeriodEndUtc = DateTime.UtcNow.AddMonths(1) });
        var sale = new QuoteBreakdownItemDto { CatalogItemId = Guid.NewGuid(), ItemCode = "TEA",
            Description = "Trà", Amount = 50000, Quantity = 2 };
        var snapshot = new ReservationSnapshot
        {
            Breakdown = [sale with { CatalogItemId = null }, sale, sale with { ItemCode = "B", CatalogItemId = Guid.NewGuid() }],
            ServiceUnitCosts = new() { [1] = 15000 }
        };
        void Add(DateOnly date, Guid? property, ReservationStatus status = ReservationStatus.CheckedOut) =>
            db.Reservations.Add(new Reservation { TenantId = user.TenantId.Value, PropertyId = property!.Value,
                CheckOutDate = date, Status = status, Notes = ReservationSnapshotHelper.Serialize(snapshot) });

        Add(day, user.PropertyId);
        snapshot.ServiceUnitCosts[1] = 10000;
        snapshot.ServiceUnitCosts[2] = 0;
        Add(day.AddDays(1), user.PropertyId);
        Add(day, Guid.NewGuid());
        Add(day, user.PropertyId, ReservationStatus.CheckedIn);
        Add(day.AddDays(2), user.PropertyId);
        var rows = (await handler.Handle(range, default)).Data!;
        Assert.Equal(2, rows.Length);
        Assert.Contains(new ServiceSalesDto("TEA", "Trà", 4, 100000, 50000, 50000), rows);
        Assert.Contains(new ServiceSalesDto("B", "Trà", 4, 100000, null, null), rows);
        await Assert.ThrowsAsync<BadRequestException>(() => handler.Handle(range with { To = day.AddDays(366) }, default));
        user.StaffRole = StaffRole.Receptionist;
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(range, default));
    }
}
