using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Promotions.Queries;

internal sealed record PromotionAvailability(Promotion Promotion, int HeldUsage, int? UsageForUser);

internal static class PromotionAvailabilityQuery
{
    // The promotion is tenant-wide. Aggregate across its properties without returning
    // any reservation details. Both subqueries are translated in the same SQL statement.
    public static IQueryable<PromotionAvailability> WithAvailability(
        this IQueryable<Promotion> promotions,
        IQueryable<Reservation> reservations,
        Guid? guestUserId = null)
    {
        if (guestUserId == Guid.Empty)
        {
            guestUserId = null;
        }

        var allocations = reservations.IgnoreQueryFilters().AsNoTracking();
        return promotions.Select(p => new PromotionAvailability(
            p,
            allocations.Count(r => r.TenantId == p.TenantId && r.PromotionId == p.Id &&
                                   r.Status == ReservationStatus.PendingPayment),
            guestUserId.HasValue && p.MaxUsagePerUser.HasValue
                ? allocations.Count(r => r.TenantId == p.TenantId && r.PromotionId == p.Id &&
                                         r.GuestUserId == guestUserId)
                : null));
    }

    public static Task<int> CountHeldAsync(
        this IApplicationDbContext context,
        Promotion promotion,
        CancellationToken cancellationToken)
        => context.Reservations.IgnoreQueryFilters().AsNoTracking().CountAsync(
            r => r.TenantId == promotion.TenantId && r.PromotionId == promotion.Id &&
                 r.Status == ReservationStatus.PendingPayment, cancellationToken);
}
