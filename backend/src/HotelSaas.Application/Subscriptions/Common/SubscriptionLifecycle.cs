using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Subscriptions.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace HotelSaas.Application.Subscriptions.Common;

public static partial class SubscriptionCatalogHelper
{
    public const int GraceDays = 7;
    internal const int ExpiryWarningDays = 7;
    internal const string MutationLock = "subscription-activation";

    // Share a transaction-scoped lock with all payment gateways so a plan change and
    // a competing final seat allocation cannot both pass their checks on stale counts.
    public static async Task<IDbContextTransaction?> BeginMutationAsync(
        IApplicationDbContext context, Guid tenantId, CancellationToken cancellationToken)
    {
        if (context is not DbContext db || db.Database.ProviderName != "Npgsql.EntityFrameworkCore.PostgreSQL")
            return null;

        var tx = db.Database.CurrentTransaction == null ? await context.BeginTransactionAsync(cancellationToken) : null;
        try
        {
            await context.LockIdempotencyKeyAsync(tenantId, MutationLock, cancellationToken);
            return tx;
        }
        catch
        {
            if (tx != null) await tx.DisposeAsync();
            throw;
        }
    }

    internal static DateTime EndUtc(Subscription subscription) =>
        subscription.Status == SubscriptionStatus.Trial && subscription.TrialEndsAtUtc.HasValue
            ? subscription.TrialEndsAtUtc.Value : subscription.CurrentPeriodEndUtc;

    internal static bool IsBlocked(Subscription subscription, DateTime nowUtc) =>
        subscription.Status is SubscriptionStatus.Suspended or SubscriptionStatus.Cancelled ||
        EndUtc(subscription) <= nowUtc.AddDays(-GraceDays);

    // Compare the latest row only. A legacy tenant without a subscription has no row here.
    public static IQueryable<Guid> BlockedTenantIds(IApplicationDbContext context, DateTime nowUtc)
    {
        var cutoff = nowUtc.AddDays(-GraceDays);
        var rows = context.Subscriptions.IgnoreQueryFilters().AsNoTracking();
        return rows.Where(s =>
            (s.Status == SubscriptionStatus.Suspended || s.Status == SubscriptionStatus.Cancelled ||
             (s.Status == SubscriptionStatus.Trial && s.TrialEndsAtUtc.HasValue
                ? s.TrialEndsAtUtc.Value : s.CurrentPeriodEndUtc) <= cutoff) &&
            s.Id == rows.Where(t => t.TenantId == s.TenantId)
                .OrderByDescending(t => t.CreatedAtUtc).ThenByDescending(t => t.Id)
                .Select(t => t.Id).First())
            .Select(s => s.TenantId);
    }

    internal static async Task EnsurePlanChangeAsync(IApplicationDbContext context, Subscription subscription,
        SubscriptionPlanCatalogDto target, DateTime nowUtc, CancellationToken cancellationToken)
    {
        if (subscription.Status is SubscriptionStatus.Suspended or SubscriptionStatus.Cancelled)
            throw new ConflictException("ERR_SUBSCRIPTION_CHANGED",
                "Gói đã bị đình chỉ hoặc hủy. Vui lòng liên hệ hỗ trợ để đối soát.");
        if (target.Tier >= (int)subscription.Tier) return;
        if (subscription.Status == SubscriptionStatus.Active && subscription.CurrentPeriodEndUtc > nowUtc)
            throw new ConflictException("ERR_SUBSCRIPTION_DOWNGRADE", "Chưa thể hạ gói khi gói đang dùng còn hạn.");

        var usage = await SubscriptionUsage.LoadAsync(context, subscription.TenantId, cancellationToken);
        if (usage.IsOverQuota(target))
            throw new ConflictException("ERR_SUBSCRIPTION_DOWNGRADE_QUOTA",
                $"Không thể hạ xuống {target.Name}. Toàn chuỗi đang dùng {usage.Properties}/{target.MaxProperties} cơ sở, " +
                $"{usage.Rooms}/{target.MaxRooms} phòng và {usage.Staff}/{target.MaxStaff} nhân viên. " +
                "Hãy giảm số lượng đang dùng hoặc chọn gói phù hợp.");
    }
}

internal readonly record struct SubscriptionUsage(int Rooms, int Properties, int Staff)
{
    public bool IsOverQuota(SubscriptionPlanCatalogDto plan) =>
        Rooms > plan.MaxRooms || Properties > plan.MaxProperties || Staff > plan.MaxStaff;

    public bool IsNearQuota(SubscriptionPlanCatalogDto plan) =>
        Rooms >= plan.MaxRooms * 0.8m || Properties >= plan.MaxProperties * 0.8m || Staff >= plan.MaxStaff * 0.8m;

    public static async Task<SubscriptionUsage> LoadAsync(IApplicationDbContext context, Guid tenantId, CancellationToken ct) =>
        new(await context.Rooms.IgnoreQueryFilters().CountAsync(r => r.TenantId == tenantId, ct),
            await context.Properties.IgnoreQueryFilters().CountAsync(p => p.TenantId == tenantId, ct),
            await context.TenantStaffMembers.IgnoreQueryFilters()
                .Where(s => s.TenantId == tenantId && s.IsActive)
                .Select(s => s.UserId).Distinct().CountAsync(ct));
}
