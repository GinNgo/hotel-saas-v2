using HotelSaas.Application.Ai.Queries.ProcessAiConcierge;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;

namespace HotelSaas.Application.Tests.Ai;

public sealed partial class AiGroundingAndSmartSearchTests
{
    /// <summary>Verifies that bypassing EF filters exposes only public properties with an active owner and usable rooms.</summary>
    [Fact]
    public async Task Concierge_B2CRequiresPublishedPropertyActiveTenantAndUsableRoom()
    {
        var visible = CreateProperty("visible");
        var unpublished = CreateProperty("unpublished");
        unpublished.IsPublished = false;
        var inactive = CreateProperty("inactive");
        inactive.Status = PropertyStatus.Inactive;
        var suspended = CreateProperty("suspended");
        suspended.Tenant!.Status = TenantStatus.Suspended;
        var orphan = CreateProperty("orphan");
        orphan.Tenant = null;
        var unbookable = CreateProperty("unbookable");

        Property[] properties = [visible, unpublished, inactive, suspended, orphan, unbookable];
        var roomTypes = properties.Select(CreateRoomType).ToArray();
        var rooms = roomTypes.Select(CreateRoom).ToArray();
        rooms[^1].IsActive = false;
        var context = new ConciergeTestDbContext(properties, roomTypes, rooms);
        var customer = CreateConciergeUser();
        customer.SetUser(Guid.NewGuid(), "guest@example.invalid", GlobalUserRole.Customer);
        var handler = new ProcessAiConciergeQueryHandler(context, customer);

        var result = await handler.Handle(new("Tìm phòng cho 2 khách"), CancellationToken.None);

        var card = Assert.Single(result.RecommendedRooms);
        Assert.Equal(visible.Id, card.PropertyId);
        Assert.Equal(roomTypes[0].Id, card.RoomTypeId);
        Assert.Null(card.AvailableRooms);
        Assert.Equal("rule-fallback", result.ModelUsed);
        Assert.True(result.IsFallback);
        Assert.Null(context.UsageLog);
    }

    /// <summary>Verifies that booking holds, usable inventory and versioned nightly prices determine a dated card.</summary>
    [Fact]
    public async Task Concierge_AvailabilityAndPriceUseRequestedNightsEvenOnFallback()
    {
        var property = CreateProperty("rates-and-holds");
        var type = CreateRoomType(property);
        var confirmed = CreateRoom(type);
        var pending = CreateRoom(type);
        var expired = CreateRoom(type);
        var cancelled = CreateRoom(type);
        var free = CreateRoom(type);
        var outOfService = CreateRoom(type);
        outOfService.Status = RoomStatus.OutOfService;
        var from = new DateOnly(2030, 7, 4);
        var to = from.AddDays(2);

        var cancelledReservation = CreateReservation(cancelled, ReservationStatus.Cancelled, from, to);
        var expiredHold = CreateReservation(expired, ReservationStatus.PendingPayment, from, to);
        var activeHold = CreateReservation(pending, ReservationStatus.PendingPayment, from, to);
        var (startUtc, endUtc) = ReservationTimeHelper.GetOvernightUtcInterval(from, to, property.CheckInTime, property.CheckOutTime);
        expiredHold.Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
        {
            StartAtUtc = startUtc, EndAtUtc = endUtc, HoldExpiresAtUtc = DateTime.UtcNow.AddHours(-1)
        });
        activeHold.Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
        {
            StartAtUtc = startUtc, EndAtUtc = endUtc, HoldExpiresAtUtc = DateTime.UtcNow.AddHours(1)
        });
        var context = new ConciergeTestDbContext(
            [property], [type], [confirmed, pending, expired, cancelled, free, outOfService],
            [CreateReservation(confirmed, ReservationStatus.Confirmed, from, to), expiredHold, activeHold, cancelledReservation],
            [CreateRate(type, from, from.AddDays(1), 630_000m), CreateRate(type, from.AddDays(1), to, 750_000m)]);

        var handler = new ProcessAiConciergeQueryHandler(context, CreateConciergeUser());
        var reply = await handler.Handle(new("Tìm phòng cho 2 khách từ 2030-07-04 đến 2030-07-06"), CancellationToken.None);

        var card = Assert.Single(reply.RecommendedRooms);
        Assert.Same(card, Assert.Single(reply.SuggestedRooms));
        Assert.Equal(3, card.AvailableRooms);
        Assert.Equal(630_000m, card.NightlyPrice);
        Assert.Equal(1_380_000m, card.EstimatedPrice);
        Assert.Equal(type.ImageUrl, card.ImageUrl);
        Assert.Equal(type.BedType, card.BedType);
        Assert.Equal(type.SquareMeters, card.SquareMeters);
        Assert.Contains("3 phòng", card.MatchReason);
        Assert.Equal("rule-fallback", reply.ModelUsed);
        Assert.True(reply.IsFallback);

        var overBudget = await handler.Handle(
            new("Tìm phòng cho 2 khách dưới 700 nghìn từ 2030-07-04 đến 2030-07-06"), CancellationToken.None);
        Assert.Empty(overBudget.RecommendedRooms);
    }

    /// <summary>Verifies that staff queries cannot widen to another tenant when the permitted lookup is empty.</summary>
    [Fact]
    public async Task Concierge_StaffStaysInsideVerifiedTenantAndProperty()
    {
        var assigned = CreateProperty("assigned");
        assigned.IsPublished = false;
        var sibling = CreateProperty("sibling");
        sibling.TenantId = assigned.TenantId;
        sibling.Tenant = assigned.Tenant;
        var outside = CreateProperty("outside");

        var types = new[] { assigned, sibling, outside }.Select(CreateRoomType).ToArray();
        var context = new ConciergeTestDbContext([assigned, sibling, outside], types, types.Select(CreateRoom));
        var staff = CreateConciergeUser();
        staff.SetUser(Guid.NewGuid(), "staff@example.invalid", GlobalUserRole.TenantStaff);
        staff.SetMembershipContext(
            assigned.TenantId, TenantStatus.Active, assigned.Id, PropertyStatus.Active, StaffRole.Receptionist, null, false);
        var handler = new ProcessAiConciergeQueryHandler(context, staff);

        var scoped = await handler.Handle(new("Tìm phòng"), CancellationToken.None);
        var foreign = await handler.Handle(new("Tìm phòng", outside.Slug), CancellationToken.None);
        var otherBranch = await handler.Handle(new("Tìm phòng", sibling.Slug), CancellationToken.None);

        Assert.Equal(assigned.Id, Assert.Single(scoped.RecommendedRooms).PropertyId);
        Assert.Empty(foreign.RecommendedRooms);
        Assert.Empty(otherBranch.RecommendedRooms);
    }

    /// <summary>Creates an active, published property with a verified owner.</summary>
    /// <param name="slug">The property's public slug.</param>
    /// <returns>A property belonging to a distinct active tenant.</returns>
    private static Property CreateProperty(string slug)
    {
        var tenant = new Tenant { Id = Guid.NewGuid(), Status = TenantStatus.Active };
        return new Property
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            Tenant = tenant,
            IsPublished = true,
            Name = slug,
            Slug = slug
        };
    }

    /// <summary>Creates a priced room type with descriptive fields for the card.</summary>
    /// <param name="property">The property owning the room type.</param>
    /// <returns>A room type within the property's tenant.</returns>
    private static RoomType CreateRoomType(Property property) => new()
    {
        Id = Guid.NewGuid(), PropertyId = property.Id, TenantId = property.TenantId,
        Name = "Superior Twin", MaxOccupancy = 2, BasePrice = 400_000,
        ImageUrl = "https://example.invalid/twin.webp", BedType = "Twin", SquareMeters = 29
    };

    /// <summary>Creates usable physical inventory of the given room type.</summary>
    /// <param name="type">The room type the inventory belongs to.</param>
    /// <returns>A physical room with its associated scope keys.</returns>
    private static Room CreateRoom(RoomType type) => new()
    {
        Id = Guid.NewGuid(), TenantId = type.TenantId, PropertyId = type.PropertyId, RoomTypeId = type.Id
    };

    /// <summary>Creates a reservation whose lifecycle and dates are evaluated during grounding.</summary>
    /// <param name="room">The physical room reserved.</param>
    /// <param name="status">The reservation status.</param>
    /// <param name="from">The arrival date.</param>
    /// <param name="to">The departure date.</param>
    /// <returns>A scoped reservation fixture.</returns>
    private static Reservation CreateReservation(Room room, ReservationStatus status, DateOnly from, DateOnly to) => new()
    {
        RoomId = room.Id, PropertyId = room.PropertyId, TenantId = room.TenantId,
        CheckInDate = from, CheckOutDate = to, Status = status
    };

    /// <summary>Creates a versioned rate for the test stay.</summary>
    /// <param name="type">The priced room type.</param>
    /// <param name="from">The inclusive effective date.</param>
    /// <param name="to">The exclusive effective date.</param>
    /// <param name="nightlyPrice">The nightly price in VND.</param>
    /// <returns>The versioned price for the given interval.</returns>
    private static RoomTypeRate CreateRate(RoomType type, DateOnly from, DateOnly to, decimal nightlyPrice) => new()
    {
        RoomTypeId = type.Id, PropertyId = type.PropertyId, TenantId = type.TenantId,
        NightlyPrice = nightlyPrice, EffectiveFrom = from, EffectiveTo = to
    };

    /// <summary>Creates a fresh verified-context implementation for a simulated request.</summary>
    /// <returns>A user context with no identity or membership until the test sets it.</returns>
    private static CurrentUserContext CreateConciergeUser() => new(new CurrentTenantService(), new CurrentPropertyService());
}
