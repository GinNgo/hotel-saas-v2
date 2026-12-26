using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Infrastructure.Services;

/// <summary>
/// Enforces tenant SaaS subscription quotas against database <see cref="SubscriptionPlans"/>
/// configuration (with deterministic fallback limits per tier when plan records are absent).
/// </summary>
public sealed class SubscriptionQuotaGuard : ISubscriptionQuotaGuard
{
    private readonly IApplicationDbContext _context;

    public SubscriptionQuotaGuard(IApplicationDbContext context)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
    }

    public async Task EnsureCanCreatePropertyAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        var (_, maxProperties, _, _, planName) = await ResolveQuotaAsync(tenantId, cancellationToken);
        var currentCount = await _context.Properties
            .IgnoreQueryFilters()
            .AsNoTracking()
            .CountAsync(p => p.TenantId == tenantId, cancellationToken);

        if (currentCount >= maxProperties)
        {
            throw new ForbiddenException(
                "ERR_QUOTA_EXCEEDED",
                $"Gói {planName} hiện tại cho phép tối đa {maxProperties} chi nhánh (đang sử dụng {currentCount}/{maxProperties}). Vui lòng nâng cấp gói SaaS để tạo thêm.");
        }
    }

    public async Task EnsureCanCreateRoomAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        var (maxRooms, _, _, _, planName) = await ResolveQuotaAsync(tenantId, cancellationToken);
        var currentCount = await _context.Rooms
            .IgnoreQueryFilters()
            .AsNoTracking()
            .CountAsync(r => r.TenantId == tenantId, cancellationToken);

        if (currentCount >= maxRooms)
        {
            throw new ForbiddenException(
                "ERR_QUOTA_EXCEEDED",
                $"Gói {planName} hiện tại cho phép tối đa {maxRooms} phòng (đang sử dụng {currentCount}/{maxRooms}). Vui lòng nâng cấp gói SaaS để tạo thêm.");
        }
    }

    public async Task EnsureCanCreateStaffAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        var (_, _, maxStaff, _, planName) = await ResolveQuotaAsync(tenantId, cancellationToken);
        var currentDistinctStaff = await _context.TenantStaffMembers
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(s => s.TenantId == tenantId && s.IsActive)
            .Select(s => s.UserId)
            .Distinct()
            .CountAsync(cancellationToken);

        if (currentDistinctStaff >= maxStaff)
        {
            throw new ForbiddenException(
                "ERR_QUOTA_EXCEEDED",
                $"Gói {planName} hiện tại cho phép tối đa {maxStaff} nhân viên hoạt động (đang sử dụng {currentDistinctStaff}/{maxStaff}). Vui lòng nâng cấp gói SaaS để mời thêm nhân sự.");
        }
    }

    private async Task<(int MaxRooms, int MaxProperties, int MaxStaff, SubscriptionTier Tier, string PlanName)> ResolveQuotaAsync(
        Guid tenantId,
        CancellationToken cancellationToken)
    {
        if (await SubscriptionCatalogHelper.BlockedTenantIds(_context, DateTime.UtcNow)
            .ContainsAsync(tenantId, cancellationToken))
        {
            throw new ForbiddenException("ERR_SUBSCRIPTION_BLOCKED",
                "Gói đã hết thời gian gia hạn hoặc bị ngừng sử dụng. Vui lòng kiểm tra gói dịch vụ.");
        }
        var plan = await SubscriptionCatalogHelper.GetTenantPlanAsync(_context, tenantId, cancellationToken);
        return (plan.MaxRooms, plan.MaxProperties, plan.MaxStaff, (SubscriptionTier)plan.Tier, plan.Name);
    }
}
