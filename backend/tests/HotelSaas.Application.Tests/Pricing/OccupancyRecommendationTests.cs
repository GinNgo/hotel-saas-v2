using HotelSaas.Application.Pricing.Services;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    [Trait("Module", "M18Pricing")]
    public sealed class OccupancyRecommendationTests
    {
        private static readonly DateOnly Day = new(2027, 3, 1);
        private sealed class FixedClock(DateTimeOffset utc) : TimeProvider
        {
            public override DateTimeOffset GetUtcNow() => utc;
        }

        private static Reservation Stay(Room room, ReservationStatus status) => new()
        {
            Id = Guid.NewGuid(), TenantId = room.TenantId, PropertyId = room.PropertyId, RoomId = room.Id,
            Status = status, CheckInDate = Day, CheckOutDate = Day.AddDays(1)
        };

        [Theory]
        [InlineData(3, 30, 720_000, "Thấp")]
        [InlineData(4, 40, 800_000, "Bình Thường")]
        [InlineData(6, 60, 800_000, "Tích Cực")]
        [InlineData(8, 80, 920_000, "Rất Cao")]
        public async Task ManagerAndGuestPricesAgreeAtDemandBoundaries(
            int booked, int occupancyPercent, int expectedPrice, string demand)
        {
            var (_, _, _, db, property, type, _) = CreateSeededFixture();
            for (var number = 102; number <= 110; number++)
                db.RoomList.Add(new Room
                {
                    Id = Guid.NewGuid(), TenantId = property.TenantId, PropertyId = property.Id,
                    RoomNumber = number.ToString(), RoomTypeId = type.Id, IsActive = true
                });
            foreach (var room in db.RoomList.Take(booked))
                db.ReservationList.Add(Stay(room, ReservationStatus.Confirmed));
            var service = new DynamicPricingService(db);

            var summary = await service.GetPricingRecommendationsAsync(property.Id, Day);
            var adjustment = await service.CalculateDynamicAdjustmentAsync(
                property.Id, type.Id, RentalType.Overnight, Day, Day.AddDays(1), type.BasePrice);

            Assert.Equal(property.Name, summary.PropertyName);
            Assert.Equal(occupancyPercent, summary.OverallOccupancyRate);
            Assert.StartsWith(demand, summary.MarketDemandLevel);
            var recommendation = Assert.Single(summary.Recommendations);
            Assert.Equal(10, recommendation.TotalRooms);
            Assert.Equal(booked, recommendation.BookedRooms);
            Assert.Equal(expectedPrice, recommendation.RecommendedPrice);
            Assert.Equal(expectedPrice, type.BasePrice + (adjustment?.AdjustmentAmount ?? 0m));
            Assert.Equal(recommendation.SurgeMultiplier, adjustment?.Multiplier ?? 1m);
        }

        [Fact]
        public async Task Occupancy_ExcludesDormantAndForeignRooms_DeduplicatesBookings_ExpiresAtExactDeadline()
        {
            var (_, _, _, db, property, type, room) = CreateSeededFixture();
            var deadline = new DateTimeOffset(2027, 2, 25, 10, 0, 0, TimeSpan.Zero);
            Room AdditionalRoom(Guid propertyId, bool active) => new()
            {
                Id = Guid.NewGuid(), TenantId = property.TenantId, PropertyId = propertyId,
                RoomTypeId = type.Id, IsActive = active
            };
            var pending = AdditionalRoom(property.Id, true);
            var disabled = AdditionalRoom(property.Id, false);
            var otherProperty = AdditionalRoom(Guid.NewGuid(), true);
            db.RoomList.AddRange([pending, disabled, otherProperty]);
            var hold = Stay(pending, ReservationStatus.PendingPayment);
            hold.Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
            {
                IsOnlineHold = true, HoldExpiresAtUtc = deadline.UtcDateTime
            });
            var adjacent = Stay(pending, ReservationStatus.CheckedIn);
            adjacent.CheckInDate = Day.AddDays(-1);
            adjacent.CheckOutDate = Day;
            db.ReservationList.AddRange([
                Stay(room, ReservationStatus.CheckedIn), Stay(room, ReservationStatus.Confirmed),
                Stay(disabled, ReservationStatus.Confirmed), Stay(otherProperty, ReservationStatus.Confirmed),
                Stay(pending, ReservationStatus.Cancelled), adjacent, hold
            ]);

            var before = new DynamicPricingService(db, new FixedClock(deadline.AddSeconds(-1)));
            var atExpiry = new DynamicPricingService(db, new FixedClock(deadline));
            var peak = await before.GetPricingRecommendationsAsync(property.Id, Day);
            var normal = await atExpiry.GetPricingRecommendationsAsync(property.Id, Day);

            Assert.Equal(100, peak.OverallOccupancyRate);
            Assert.Equal(2, Assert.Single(peak.Recommendations).BookedRooms);
            var result = Assert.Single(normal.Recommendations);
            Assert.Equal(2, result.TotalRooms);
            Assert.Equal(1, result.BookedRooms);
            Assert.Equal(50, normal.OverallOccupancyRate);
            Assert.Equal(type.BasePrice, result.RecommendedPrice);
            Assert.Null(await atExpiry.CalculateDynamicAdjustmentAsync(
                property.Id, type.Id, RentalType.Daily, Day, Day.AddDays(1), type.BasePrice));
        }

        [Theory]
        [InlineData(false)]
        [InlineData(true)]
        public async Task SparseInventory_NoAutomaticDiscountOrInvalidBasePrice(bool singleRoom)
        {
            var (_, _, _, db, property, type, room) = CreateSeededFixture();
            room.IsActive = singleRoom;
            type.BasePrice = 0;
            var service = new DynamicPricingService(db);
            var summary = await service.GetPricingRecommendationsAsync(property.Id, Day);
            var recommendation = Assert.Single(summary.Recommendations);
            Assert.Equal(0, summary.OverallOccupancyRate);
            Assert.Equal(singleRoom ? 1 : 0, recommendation.TotalRooms);
            Assert.Equal(600_000m, recommendation.RecommendedPrice);
            Assert.Equal(1m, recommendation.SurgeMultiplier);
            Assert.Null(await service.CalculateDynamicAdjustmentAsync(
                property.Id, type.Id, RentalType.Overnight, Day, Day.AddDays(1), 600_000m));
            Assert.Null(await service.CalculateDynamicAdjustmentAsync(
                property.Id, type.Id, RentalType.Overnight, Day, Day.AddDays(1), 0m));
        }
    }
}
