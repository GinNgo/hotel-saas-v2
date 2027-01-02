using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Application.Subscriptions.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Subscriptions.Queries.GetCurrentSubscription;

public sealed record GetCurrentSubscriptionQuery : IRequest<TenantSubscriptionCurrentDto>;

public sealed class GetCurrentSubscriptionQueryHandler
    : IRequestHandler<GetCurrentSubscriptionQuery, TenantSubscriptionCurrentDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _tenantService;
    private readonly ICurrentUserContext _currentUser;

    public GetCurrentSubscriptionQueryHandler(
        IApplicationDbContext context,
        ICurrentTenantService tenantService,
        ICurrentUserContext currentUser)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _tenantService = tenantService ?? throw new ArgumentNullException(nameof(tenantService));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
    }

    public async Task<TenantSubscriptionCurrentDto> Handle(
        GetCurrentSubscriptionQuery request,
        CancellationToken cancellationToken)
    {
        var tenantId = _tenantService.TenantId ?? _currentUser.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new ForbiddenException("ERR_TENANT_REQUIRED", "Yêu cầu ngữ cảnh khách sạn / doanh nghiệp hợp lệ.");
        }

        var subscription = await _context.Subscriptions
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(s => s.TenantId == tenantId.Value)
            .OrderByDescending(s => s.CreatedAtUtc).ThenByDescending(s => s.Id)
            .FirstOrDefaultAsync(cancellationToken);

        var usage = await SubscriptionUsage.LoadAsync(_context, tenantId.Value, cancellationToken);
        var now = DateTime.UtcNow;
        DateTime? end = subscription == null ? null : SubscriptionCatalogHelper.EndUtc(subscription);
        var blocked = subscription != null && SubscriptionCatalogHelper.IsBlocked(subscription, now);
        var stopped = subscription?.Status is SubscriptionStatus.Suspended or SubscriptionStatus.Cancelled;
        var status = end <= now && !stopped ? SubscriptionStatus.PastDue : subscription?.Status ?? SubscriptionStatus.Active;

        List<SubscriptionPayment> payments;
        try
        {
            payments = await _context.SubscriptionPayments
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(p => p.TenantId == tenantId.Value)
                .OrderByDescending(p => p.CreatedAtUtc)
                .Take(10)
                .ToListAsync(cancellationToken);
        }
        catch (NotImplementedException)
        {
            payments = new List<SubscriptionPayment>();
        }

        var tier = subscription?.Tier ??
            await SubscriptionCatalogHelper.LegacyTierAsync(_context, tenantId.Value, cancellationToken) ??
            SubscriptionTier.Basic;
        var catalog = await SubscriptionCatalogHelper.LoadCatalogAsync(_context, activeOnly: false, cancellationToken);
        var plan = SubscriptionCatalogHelper.ResolvePlanForTier(catalog, tier);

        var pending = payments
            .Where(p => p.Status == PaymentStatus.Pending)
            .Select(SubscriptionCatalogHelper.MapPaymentDto)
            .FirstOrDefault();

        var recentPayments = payments
            .Select(SubscriptionCatalogHelper.MapPaymentDto)
            .ToList();

        var cycle = subscription?.BillingCycle ?? BillingCycle.Monthly;
        var price = subscription?.PricePerCycle ?? 0m;

        var maxRooms = Math.Max(1, plan.MaxRooms);

        return new TenantSubscriptionCurrentDto
        {
            SubscriptionId = subscription?.Id ?? Guid.Empty,
            TenantId = tenantId.Value,
            Tier = (int)tier,
            TierName = plan.Name,
            Status = status.ToString(),
            BillingCycle = cycle.ToString(),
            PricePerCycle = price,
            Currency = subscription?.Currency ?? "VND",
            CurrentPeriodStartUtc = subscription?.CurrentPeriodStartUtc ?? DateTime.MinValue,
            CurrentPeriodEndUtc = end ?? DateTime.MaxValue,
            AutoRenew = subscription?.AutoRenew ?? false,
            CurrentRoomCount = usage.Rooms,
            MaxRoomsAllowed = maxRooms,
            CurrentPropertyCount = usage.Properties,
            MaxPropertiesAllowed = Math.Max(1, plan.MaxProperties),
            CurrentStaffCount = usage.Staff,
            MaxStaffAllowed = Math.Max(1, plan.MaxStaff),
            RoomUsagePercentage = Math.Round((double)usage.Rooms / maxRooms * 100, 1),
            Features = plan.Features,
            IsNearQuota = usage.IsNearQuota(plan),
            IsOverQuota = usage.IsOverQuota(plan),
            IsExpiringSoon = !blocked && end > now && end <= now.AddDays(SubscriptionCatalogHelper.ExpiryWarningDays),
            IsInGracePeriod = !blocked && end <= now,
            IsBlocked = blocked,
            GraceEndsAtUtc = stopped || end > DateTime.MaxValue.AddDays(-SubscriptionCatalogHelper.GraceDays)
                ? null : end?.AddDays(SubscriptionCatalogHelper.GraceDays),
            PendingPayment = pending,
            RecentPayments = recentPayments
        };
    }
}
