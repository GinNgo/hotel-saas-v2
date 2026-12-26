using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Public.Services;
using HotelSaas.Application.Promotions.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Promotions.Queries.GetPublicPromotions;

/// <summary>
/// Retrieves active, non-expired public promotional deals across active tenants with published properties.
/// </summary>
public sealed record GetPublicPromotionsQuery(
    string? TenantSlug = null,
    Guid? GuestUserId = null
) : IRequest<IReadOnlyList<PublicPromotionDealDto>>;

public sealed class GetPublicPromotionsQueryHandler : IRequestHandler<GetPublicPromotionsQuery, IReadOnlyList<PublicPromotionDealDto>>
{
    private readonly IApplicationDbContext _context;

    public GetPublicPromotionsQueryHandler(IApplicationDbContext context)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
    }

    public async Task<IReadOnlyList<PublicPromotionDealDto>> Handle(GetPublicPromotionsQuery request, CancellationToken cancellationToken)
    {
        var utcNow = DateTime.UtcNow;

        List<PromotionAvailability> activePromotions;
        try
        {
            activePromotions = await _context.Promotions
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(p => p.IsActive &&
                            p.StartsAtUtc <= utcNow &&
                            p.EndsAtUtc >= utcNow &&
                            (p.MaxUsage == null || p.CurrentUsage < p.MaxUsage))
                .OrderBy(p => p.EndsAtUtc)
                .ThenBy(p => p.Code)
                .WithAvailability(_context.Reservations, request.GuestUserId)
                .ToListAsync(cancellationToken);
        }
        catch (NotImplementedException)
        {
            return Array.Empty<PublicPromotionDealDto>();
        }

        if (activePromotions.Count == 0)
        {
            return Array.Empty<PublicPromotionDealDto>();
        }

        var promoTenantIds = activePromotions.Select(item => item.Promotion.TenantId).Distinct().ToList();

        var tenants = _context.Tenants.IgnoreQueryFilters().AsNoTracking()
            .Where(t => promoTenantIds.Contains(t.Id) && t.Status == TenantStatus.Active);

        if (!string.IsNullOrWhiteSpace(request.TenantSlug))
        {
            var slugNorm = request.TenantSlug.Trim().ToLowerInvariant();
            tenants = tenants.Where(t => t.Slug.ToLower() == slugNorm);
        }

        var activeTenantsById = await tenants.ToDictionaryAsync(t => t.Id, cancellationToken);
        var props = await PublicInventory.ForSale(_context)
            .Where(p => promoTenantIds.Contains(p.TenantId))
            .OrderBy(p => p.Name)
            .ToListAsync(cancellationToken);
        var publishedPropsByTenant = props.ToLookup(p => p.TenantId);

        var result = new List<PublicPromotionDealDto>();
        foreach (var item in activePromotions)
        {
            var promo = item.Promotion;
            if (!activeTenantsById.TryGetValue(promo.TenantId, out var tenant))
                continue;

            var tenantProps = publishedPropsByTenant[promo.TenantId];
            if (!tenantProps.Any())
                continue;

            var firstSlug = tenantProps.FirstOrDefault()?.Slug;
            var destinations = tenantProps
                .Select(p => p.City?.Trim())
                .Where(c => !string.IsNullOrWhiteSpace(c))
                .Select(c => c!)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            result.Add(PromotionMapper.ToPublicDealDto(
                promo, tenant.Name, firstSlug, destinations, item.HeldUsage, item.UsageForUser));
        }

        return result;
    }
}
