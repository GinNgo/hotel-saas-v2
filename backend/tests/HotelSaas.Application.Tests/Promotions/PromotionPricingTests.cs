using HotelSaas.Application.Promotions.Services;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests.Promotions;

public sealed class PromotionPricingTests
{
    private static readonly DateOnly Arrival = new(2027, 8, 29);

    private static Promotion SummerOffer(PromotionType type = PromotionType.PercentDiscount, decimal value = 10m) =>
        new()
        {
            Type = type,
            Value = value,
            StayStartsOn = Arrival.AddDays(1),
            StayEndsOn = Arrival.AddDays(2),
            // A reschedule may still use these terms after the booking window has closed.
            EndsAtUtc = DateTime.UnixEpoch,
            CurrentUsage = 1,
            MaxUsage = 1
        };

    private static QuoteBreakdownItemDto Room(decimal price) =>
        new() { Category = "Room", Amount = price, UnitPrice = price, Quantity = 1 };

    [Theory]
    [InlineData(RentalType.Daily)]
    [InlineData(RentalType.Overnight)]
    public void InclusiveWindow_UsesActualNightlyPrices_AndSkipsNonRoomLines(RentalType rentalType)
    {
        List<QuoteBreakdownItemDto> lines =
        [
            Room(300_000m),
            new() { Category = "Surcharge", Amount = 75_000m },
            Room(400_000m),
            Room(550_000m),
            Room(600_000m),
            new() { Category = "Discount", Amount = -95_000m }
        ];
        var offer = SummerOffer();

        var amount = PromotionPricing.CalculateDiscount(offer, rentalType, Arrival, lines);

        Assert.Equal(95_000m, amount);
        Assert.All(lines, line => Assert.Null(line.PromoEligible));
        PromotionPricing.MarkEligibleRooms(offer, rentalType, Arrival, lines);
        Assert.Equal(new bool?[] { false, null, true, true, false, null }, lines.Select(line => line.PromoEligible));
        Assert.Equal(1, offer.CurrentUsage);
    }

    [Theory]
    [InlineData(0, 0)] // Check-out on the first eligible date does not add a night.
    [InlineData(1, 50_000)]
    [InlineData(2, 50_000)]
    [InlineData(3, 0)]
    public void OneNight_OnlyTheNightOfArrivalCounts(int daysAfterArrival, int expected)
    {
        Assert.Equal(expected, PromotionPricing.CalculateDiscount(
            SummerOffer(), RentalType.Overnight, Arrival.AddDays(daysAfterArrival), [Room(500_000m)]));
    }

    [Theory]
    [InlineData(PromotionType.FixedDiscount, 1_000_000, 900_000)]
    [InlineData(PromotionType.FixedDiscount, 120_000, 120_000)]
    [InlineData(PromotionType.FreeNight, 1, 500_000)]
    [InlineData(PromotionType.FreeNight, 2, 900_000)]
    [InlineData(PromotionType.FreeNight, 3, 900_000)]
    public void Voucher_IsCappedAtEligibleRoomCharges(PromotionType type, int value, int expected)
    {
        var offer = SummerOffer(type, value);
        var amount = PromotionPricing.CalculateDiscount(offer, RentalType.Daily, Arrival,
            [Room(320_000m), Room(500_000m), Room(400_000m), Room(670_000m)]);

        Assert.Equal(expected, amount);
    }

    [Fact]
    public void MinimumNights_CountsOnlyNightsInTheStayWindow()
    {
        var offer = SummerOffer();
        offer.MinNights = 2;
        Assert.Equal(0m, PromotionPricing.CalculateDiscount(offer, RentalType.Daily, Arrival,
            [Room(300_000m), Room(400_000m)]));
        Assert.Equal(90_000m, PromotionPricing.CalculateDiscount(offer, RentalType.Daily, Arrival,
            [Room(300_000m), Room(400_000m), Room(500_000m)]));
    }

    [Fact]
    public void LegacyVoucher_WithoutStayWindow_RoundsOnceOnTheRoomSubtotal()
    {
        var offer = new Promotion { Type = PromotionType.PercentDiscount, Value = 10m };
        Assert.Equal(100_001m, PromotionPricing.CalculateDiscount(offer, RentalType.Overnight, Arrival,
            [Room(500_002m), Room(500_003m), new() { Category = "Surcharge", Amount = 60_000m }]));
    }

    [Fact]
    public void Hourly_UsesLocalArrivalForAllHoursAndRejectsNightOffers()
    {
        var offer = SummerOffer();
        List<QuoteBreakdownItemDto> charges = [Room(120_000m), Room(60_000m)];
        var lastDay = Arrival.AddDays(2);

        Assert.Equal(0m, PromotionPricing.CalculateDiscount(offer, RentalType.Hourly, Arrival, charges));
        Assert.Equal(18_000m, PromotionPricing.CalculateDiscount(offer, RentalType.Hourly, lastDay, charges));
        Assert.Equal(0m, PromotionPricing.CalculateDiscount(SummerOffer(PromotionType.FreeNight, 1m),
            RentalType.Hourly, lastDay, charges));
        offer.MinNights = 2;
        Assert.Equal(0m, PromotionPricing.CalculateDiscount(offer, RentalType.Hourly, lastDay, charges));
    }
}
