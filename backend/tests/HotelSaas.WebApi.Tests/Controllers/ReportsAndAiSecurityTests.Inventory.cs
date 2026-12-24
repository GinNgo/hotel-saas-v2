using HotelSaas.Application.Pricing.Services;
using HotelSaas.Application.Reports.Queries.GetGroupAnalytics;
using HotelSaas.Application.Reports.Queries.GetPmsKpi;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Xunit;

namespace HotelSaas.WebApi.Tests.Controllers;

public sealed partial class ReportsAndAiSecurityTests
{
    private sealed class PricingClock(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }

    [Theory]
    [InlineData(ReservationStatus.PendingPayment, -1, 3)]
    [InlineData(ReservationStatus.PendingPayment, 0, 3)]
    [InlineData(ReservationStatus.PendingPayment, 1, 4)]
    [InlineData(ReservationStatus.PendingPayment, null, 4)]
    [InlineData(ReservationStatus.Confirmed, -1, 4)]
    [InlineData(ReservationStatus.CheckedIn, -1, 4)]
    [InlineData(ReservationStatus.Cancelled, 1, 3)]
    [InlineData(ReservationStatus.NoShow, 1, 3)]
    [InlineData(ReservationStatus.CheckedOut, 1, 3)]
    public async Task Pricing_UsesSameHoldBoundaryForQuoteAndRecommendation(
        ReservationStatus status, int? expiryOffset, int expectedBooked)
    {
        var now = new DateTimeOffset(2026, 12, 24, 8, 0, 0, TimeSpan.Zero);
        var day = new DateOnly(2026, 12, 25);
        var db = new FakeReportsDbContext();
        var property = new Property { Id = Guid.NewGuid(), TenantId = Guid.NewGuid() };
        var type = new RoomType
        {
            Id = Guid.NewGuid(), TenantId = property.TenantId, PropertyId = property.Id, BasePrice = 1_000_000m
        };
        db.PropertiesSet.Add(property);
        db.RoomTypesSet.Add(type);
        var rooms = Enumerable.Range(1, 6).Select(i => new Room
        {
            Id = Guid.NewGuid(), TenantId = property.TenantId, PropertyId = property.Id,
            RoomTypeId = type.Id, RoomNumber = i.ToString(), IsActive = i != 6
        }).ToArray();
        db.RoomsSet.AddRange(rooms);

        Reservation Stay(int index, ReservationStatus state) => new()
        {
            Id = Guid.NewGuid(), TenantId = property.TenantId, PropertyId = property.Id,
            RoomId = rooms[index].Id, Room = rooms[index], CheckInDate = day, CheckOutDate = day.AddDays(1),
            Status = state
        };

        var candidate = Stay(3, status);
        candidate.Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
        {
            IsOnlineHold = true,
            HoldExpiresAtUtc = expiryOffset.HasValue ? now.UtcDateTime.AddSeconds(expiryOffset.Value) : null
        });
        var previous = Stay(4, ReservationStatus.Confirmed);
        previous.CheckInDate = day.AddDays(-1);
        previous.CheckOutDate = day;
        db.ReservationsSet.AddRange(Stay(0, ReservationStatus.Confirmed), Stay(1, ReservationStatus.CheckedIn),
            Stay(2, ReservationStatus.Confirmed), candidate, previous, Stay(5, ReservationStatus.Confirmed),
            Stay(0, ReservationStatus.Confirmed));

        var service = new DynamicPricingService(db, new PricingClock(now));
        var summary = await service.GetPricingRecommendationsAsync(property.Id, day);
        var recommendation = Assert.Single(summary.Recommendations);
        Assert.Equal(5, recommendation.TotalRooms);
        Assert.Equal(expectedBooked, recommendation.BookedRooms);
        Assert.Equal(expectedBooked * 20d, recommendation.OccupancyRate);
        Assert.Equal(recommendation.OccupancyRate, summary.OverallOccupancyRate);
        Assert.Equal(expectedBooked == 4 ? 1_150_000m : 1_000_000m, recommendation.RecommendedPrice);
        var adjustment = await service.CalculateDynamicAdjustmentAsync(
            property.Id, type.Id, RentalType.Daily, day, day.AddDays(1), type.BasePrice);
        Assert.Equal(recommendation.RecommendedPrice, type.BasePrice + (adjustment?.AdjustmentAmount ?? 0m));
        Assert.Equal(1_000_000m, type.BasePrice);
    }

    [Theory]
    [InlineData(0, 0, 2, 400000)]
    [InlineData(1, 1, 1, 800000)]
    [InlineData(2, 2, 2, 400000)]
    [InlineData(0, 2, 5, 480000)]
    public async Task Capacity_FollowsLocalNightsAcrossClosureAndReopening(
        int start, int end, int expectedNights, int expectedRevPar)
    {
        var db = new FakeReportsDbContext();
        var tenantId = Guid.NewGuid();
        var propertyId = Guid.NewGuid();
        var typeId = Guid.NewGuid();
        var day = new DateOnly(2026, 12, 24);
        db.PropertiesSet.Add(new Property { Id = propertyId, TenantId = tenantId });
        Room ActiveRoom() => new()
        {
            Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = propertyId, RoomTypeId = typeId
        };
        var soldRoom = ActiveRoom();
        var reopened = ActiveRoom();
        var inactive = ActiveRoom();
        inactive.IsActive = false;
        db.RoomsSet.AddRange(soldRoom, reopened, inactive);
        db.ReservationsSet.Add(new Reservation
        {
            GuestUserId = Guid.NewGuid(), BuyerCompanyName = "Company billing address",
            Id = Guid.NewGuid(), PropertyId = propertyId, TenantId = tenantId, RoomId = soldRoom.Id,
            CheckInDate = day, CheckOutDate = day.AddDays(3), TotalAmount = 2_400_000m,
            Status = ReservationStatus.CheckedOut
        });
        // 17:00 UTC is the start of the next business date in Ho Chi Minh City.
        AuditLog Toggle(int offset, string oldValues) => new()
        {
            Id = Guid.NewGuid(), PropertyId = propertyId, TenantId = tenantId,
            EntityId = reopened.Id, EntityName = nameof(Room), Action = AuditActions.Update,
            OldValues = oldValues,
            CreatedAtUtc = day.AddDays(offset).ToDateTime(new TimeOnly(17, 0), DateTimeKind.Utc)
        };
        db.AuditLogs.AddRange(Toggle(0, "{\"IsActive\":true}"), Toggle(1, "{\"IsActive\":false}"));
        var tenant = new CurrentTenantService { TenantId = tenantId };
        var scope = new CurrentPropertyService { IsTenantWide = true };
        var pms = await new GetPmsKpiQueryHandler(db, new CurrentUserContext(tenant, scope))
            .Handle(new GetPmsKpiQuery(day.AddDays(start), day.AddDays(end), propertyId, typeId), default);
        var group = (await new GetGroupAnalyticsQueryHandler(db, tenant, scope)
            .Handle(new GetGroupAnalyticsQuery(day.AddDays(start), day.AddDays(end)), default)).Data!;
        Assert.Equal(expectedNights, pms.TotalAvailableNights);
        Assert.Equal(expectedNights, group.TotalAvailableNights);
        Assert.Equal(2, group.TotalRooms);
        Assert.Equal(2, pms.TotalRooms);
        Assert.Equal(800_000m * (end - start + 1), group.TotalRevenue);
        Assert.Equal(group.TotalBookings, group.ChannelDistribution.Sum(c => c.BookingsCount));
        Assert.Equal(group.TotalRevenue, group.ChannelDistribution.Sum(c => c.Revenue));
        Assert.Equal(group.TotalRevenue, pms.TotalRevenue);
        Assert.Equal((decimal)expectedRevPar, pms.RevPAR);
        Assert.Equal(pms.RevPAR, group.PortfolioRevPar);
        Assert.Equal(pms.RevPAR, Assert.Single(group.Properties).RevPar);
        Assert.Equal(pms.OccupancyRate, group.AverageOccupancyRate);
    }

    [Fact]
    public async Task Capacity_AuditedCreationAndDeletion_OnlyIncludeNightsInService()
    {
        var db = new FakeReportsDbContext();
        var tenantId = Guid.NewGuid();
        var propertyId = Guid.NewGuid();
        var day = new DateOnly(2026, 12, 24);
        db.PropertiesSet.Add(new Property { Id = propertyId, TenantId = tenantId });
        var current = new Room { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = propertyId };
        db.RoomsSet.Add(current);
        AuditLog Change(Guid roomId, int offset, string action) => new()
        {
            Id = Guid.NewGuid(), PropertyId = propertyId, TenantId = tenantId,
            EntityId = roomId, EntityName = nameof(Room), Action = action,
            CreatedAtUtc = day.AddDays(offset).ToDateTime(new TimeOnly(5, 0), DateTimeKind.Utc),
            OldValues = action == AuditActions.Delete ? """{"IsActive":true}""" : null
        };
        var deleted = Guid.NewGuid();
        var unrelated = Change(Guid.NewGuid(), 2, AuditActions.Delete);
        unrelated.TenantId = Guid.NewGuid();
        db.AuditLogs.AddRange(Change(deleted, 1, AuditActions.Create), Change(deleted, 2, AuditActions.Delete),
            Change(current.Id, 2, AuditActions.Create), unrelated);
        var tenant = new CurrentTenantService { TenantId = tenantId };
        var scope = new CurrentPropertyService { IsTenantWide = true };
        var pms = await new GetPmsKpiQueryHandler(db, new CurrentUserContext(tenant, scope))
            .Handle(new GetPmsKpiQuery(day, day.AddDays(2)), default);
        var group = (await new GetGroupAnalyticsQueryHandler(db, tenant, scope)
            .Handle(new GetGroupAnalyticsQuery(day, day.AddDays(2)), default)).Data!;
        Assert.Equal(1, pms.TotalRooms);
        Assert.Equal(1, group.TotalRooms);
        Assert.Equal(2, pms.TotalAvailableNights);
        Assert.Equal(2, group.TotalAvailableNights);
    }

    [Fact]
    public async Task Capacity_NoActiveRoom_NoInventedNightOrLostRevenue()
    {
        var db = new FakeReportsDbContext();
        var tenantId = Guid.NewGuid();
        var propertyId = Guid.NewGuid();
        var day = new DateOnly(2026, 12, 24);
        db.PropertiesSet.Add(new Property { Id = propertyId, TenantId = tenantId });
        var room = new Room { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = propertyId, IsActive = false };
        db.RoomsSet.Add(room);
        db.ReservationsSet.Add(new Reservation
        {
            Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = propertyId, RoomId = room.Id,
            Status = ReservationStatus.CheckedOut, CheckInDate = day, CheckOutDate = day.AddDays(1),
            TotalAmount = 800_000m
        });
        var tenant = new CurrentTenantService { TenantId = tenantId };
        var scope = new CurrentPropertyService { IsTenantWide = true };
        var pms = await new GetPmsKpiQueryHandler(db, new CurrentUserContext(tenant, scope))
            .Handle(new GetPmsKpiQuery(day, day), default);
        var group = (await new GetGroupAnalyticsQueryHandler(db, tenant, scope)
            .Handle(new GetGroupAnalyticsQuery(day, day), default)).Data!;
        Assert.Equal(0, pms.TotalRooms);
        Assert.Equal(0, group.TotalRooms);
        Assert.Equal(0, pms.TotalAvailableNights);
        Assert.Equal(0, group.TotalAvailableNights);
        Assert.Equal(0m, pms.RevPAR);
        Assert.Equal(0m, group.PortfolioRevPar);
        Assert.Equal(0d, pms.OccupancyRate);
        Assert.Equal(0d, group.AverageOccupancyRate);
        Assert.Equal(800_000m, pms.TotalRevenue);
        Assert.Equal(800_000m, group.TotalRevenue);
    }
}
