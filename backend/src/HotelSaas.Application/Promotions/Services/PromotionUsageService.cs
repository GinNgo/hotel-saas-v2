using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Promotions.Services;

/// <summary>
/// A use is reserved at hold creation and becomes spent on payment without another increment.
/// All mutations run in the booking transaction, after the room/reservation locks.
/// </summary>
public static class PromotionUsageService
{
    public static async Task CheckBookerAsync(
        IApplicationDbContext context, Promotion promo, Guid? bookerId, CancellationToken cancellationToken)
    {
        if (promo.MaxUsagePerUser is not int limit) return;

        if (!bookerId.HasValue || bookerId.Value == Guid.Empty)
            throw new BadRequestException("ERR_PROMO_AUTH_REQUIRED",
                "Vui lòng đăng nhập để dùng mã có giới hạn lượt theo tài khoản.");

        // The tenant-wide cap belongs to the authenticated booker, even when booking for someone else.
        var claimed = await context.Reservations.IgnoreQueryFilters().AsNoTracking()
            .CountAsync(r => r.TenantId == promo.TenantId && r.PromotionId == promo.Id &&
                r.GuestUserId == bookerId, cancellationToken);
        if (claimed >= limit)
            throw new BadRequestException("ERR_PROMO_USER_LIMIT",
                "Tài khoản của bạn đã dùng hoặc đang giữ hết lượt của mã này.");
    }

    public static async Task<BookedPromotion> ClaimAsync(
        IApplicationDbContext context, Guid tenantId, Guid? bookerId, QuoteDto quote,
        RentalType rentalType, DateOnly checkInDate, DateOnly checkOutDate, CancellationToken cancellationToken)
    {
        var code = quote.PromoCode!.Trim().ToUpperInvariant();
        var promoId = await context.Promotions.IgnoreQueryFilters().AsNoTracking()
            .Where(p => p.TenantId == tenantId && p.Code == code)
            .Select(p => (Guid?)p.Id).SingleOrDefaultAsync(cancellationToken)
            ?? throw InvalidCode();

        await context.LockPromotionRowAsync(promoId, tenantId, cancellationToken);
        var promo = await context.Promotions.IgnoreQueryFilters()
            .SingleOrDefaultAsync(p => p.TenantId == tenantId && p.Id == promoId && p.Code == code,
                cancellationToken) ?? throw InvalidCode();

        // Re-read after acquiring the lock. Another property may have taken the last slot.
        var now = DateTime.UtcNow;
        PricingCalculator.ValidatePromotionEligibility(promo, rentalType,
            rentalType == RentalType.Hourly ? 0 : checkOutDate.DayNumber - checkInDate.DayNumber, now);
        await CheckBookerAsync(context, promo, bookerId, cancellationToken);
        if (quote.PromoDiscountAmount <= 0m ||
            PromotionPricing.CalculateDiscount(promo, rentalType, checkInDate, quote.Breakdown) != quote.PromoDiscountAmount)
            throw new ConflictException("ERR_QUOTE_MISMATCH", "Ưu đãi đã thay đổi. Vui lòng xem lại báo giá.");

        promo.CurrentUsage++;
        promo.UpdatedAtUtc = now;
        return Snapshot(promo);
    }

    public static BookedPromotion Snapshot(Promotion promo) =>
        new(promo.Id, promo.Code, promo.Name, promo.Type, promo.Value, promo.MinNights,
            promo.EndsAtUtc, promo.StayStartsOn, promo.StayEndsOn);

    public static async Task<bool> ReleaseAsync(
        IApplicationDbContext context, Reservation reservation, DateTime nowUtc,
        CancellationToken cancellationToken, bool timedOutUnpaidHold = false)
    {
        if (reservation.PromotionId is not Guid id || reservation.Status == ReservationStatus.NoShow)
            return false;

        var terms = ReservationSnapshotHelper.TryDeserialize(reservation.Notes)?.PromoTerms;
        if (terms != null && terms.Id != id) return false;

        await context.LockPromotionRowAsync(id, reservation.TenantId, cancellationToken);
        var promo = await context.Promotions.IgnoreQueryFilters()
            .SingleOrDefaultAsync(p => p.Id == id && p.TenantId == reservation.TenantId, cancellationToken);
        if (promo == null) return false;

        // Only automatic cleanup can discard an unused, timed-out allocation.
        // Cancellation and rescheduling always respect both deadlines, even before payment.
        if (!timedOutUnpaidHold && (nowUtc > promo.EndsAtUtc || nowUtc > terms?.EndsAtUtc))
            return false;

        if (promo.CurrentUsage > 0) promo.CurrentUsage--;
        promo.UpdatedAtUtc = nowUtc;
        reservation.PromotionId = null;
        return true;
    }

    private static BadRequestException InvalidCode() =>
        new("ERR_INVALID_PROMO_CODE", "Mã khuyến mãi không tồn tại hoặc không thuộc cơ sở này.");
}
