using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Promotions.Services;

/// <summary>
/// Prices a stay using the voucher terms supplied by the caller. Booking validity and
/// quota are checked separately for new bookings, never against an existing booking.
/// </summary>
public static class PromotionPricing
{
    public static decimal CalculateDiscount(
        Promotion promotion,
        RentalType rentalType,
        DateOnly checkInDate,
        IReadOnlyList<QuoteBreakdownItemDto> breakdown)
    {
        var hourly = rentalType == RentalType.Hourly;
        if (hourly && (promotion.Type == PromotionType.FreeNight || promotion.MinNights > 1))
            return 0m;

        var eligibleNights = 0;
        var eligibleAmount = 0m;
        var freeAmount = 0m;
        var freeNights = promotion.Type == PromotionType.FreeNight
            ? Math.Max(1m, decimal.Floor(promotion.Value))
            : 0m;

        foreach (var (index, eligible) in RoomEligibility(promotion, rentalType, checkInDate, breakdown))
        {
            if (!eligible)
                continue;

            var amount = breakdown[index].Amount;
            eligibleAmount += amount;
            if (!hourly)
            {
                eligibleNights++;
                if (eligibleNights <= freeNights)
                    freeAmount += amount;
            }
        }

        if (eligibleAmount <= 0m || (!hourly && eligibleNights < promotion.MinNights))
            return 0m;

        var discount = promotion.Type switch
        {
            PromotionType.PercentDiscount => eligibleAmount * promotion.Value / 100m,
            PromotionType.FixedDiscount => promotion.Value,
            PromotionType.FreeNight => freeAmount,
            _ => 0m
        };

        return Math.Clamp(Math.Round(discount, 0, MidpointRounding.AwayFromZero), 0m, eligibleAmount);
    }

    public static void MarkEligibleRooms(
        Promotion promotion,
        RentalType rentalType,
        DateOnly checkInDate,
        List<QuoteBreakdownItemDto> breakdown)
    {
        foreach (var (index, eligible) in RoomEligibility(promotion, rentalType, checkInDate, breakdown))
        {
            breakdown[index] = breakdown[index] with { PromoEligible = eligible };
        }
    }

    private static IEnumerable<(int Index, bool Eligible)> RoomEligibility(
        Promotion promotion,
        RentalType rentalType,
        DateOnly checkInDate,
        IReadOnlyList<QuoteBreakdownItemDto> breakdown)
    {
        // Both quote engines emit one Room line per night, in order, excluding checkout.
        // An hourly package and its additional hours all use the local arrival date.
        var nightIndex = 0;
        for (var index = 0; index < breakdown.Count; index++)
        {
            if (breakdown[index].Category != "Room")
                continue;

            var date = rentalType == RentalType.Hourly ? checkInDate : checkInDate.AddDays(nightIndex++);
            var eligible = !(date < promotion.StayStartsOn || date > promotion.StayEndsOn);
            yield return (index, eligible);
        }
    }
}
