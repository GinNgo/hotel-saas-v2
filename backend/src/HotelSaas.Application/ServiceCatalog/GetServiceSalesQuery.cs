using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.ServiceCatalog;

public sealed record ServiceSalesDto(string Code, string Name, long Quantity, decimal Revenue,
    decimal? Cost, decimal? GrossProfit);

public sealed record GetServiceSalesQuery(DateOnly From, DateOnly To) : IRequest<ApiResponse<ServiceSalesDto[]>>;

public sealed class GetServiceSalesQueryHandler(IApplicationDbContext db, ICurrentUserContext user)
    : IRequestHandler<GetServiceSalesQuery, ApiResponse<ServiceSalesDto[]>>
{
    public async Task<ApiResponse<ServiceSalesDto[]>> Handle(GetServiceSalesQuery query, CancellationToken ct)
    {
        user.EnsurePropertyContext();
        if (!user.IsAuthenticated || user.TenantId is not Guid tenant || tenant == Guid.Empty ||
            user.PropertyId is not Guid property || property == Guid.Empty ||
            user.StaffRole is not (StaffRole.Manager or StaffRole.Owner))
            throw new ForbiddenException("ERR_CATALOG_SCOPE", "Chỉ quản lý cơ sở hoặc chủ cơ sở được xem báo cáo dịch vụ.");

        if (query.From == default || query.To < query.From || query.To.DayNumber - query.From.DayNumber >= 366)
            throw new BadRequestException("ERR_CATALOG_RANGE", "Chọn khoảng báo cáo từ 1 đến 366 ngày.");

        var plan = await SubscriptionCatalogHelper.GetTenantPlanAsync(db, tenant, ct);
        if (plan.Tier != (int)SubscriptionTier.Pro && plan.Tier != (int)SubscriptionTier.Enterprise)
            throw new ForbiddenException("ERR_CATALOG_PLAN", "Báo cáo dịch vụ yêu cầu gói Pro trở lên.");

        // CheckOutDate is already a local business date. UpdatedAtUtc can change after settlement.
        var stays = db.Reservations.AsNoTracking()
            .Where(r => r.TenantId == tenant && r.PropertyId == property && r.Status == ReservationStatus.CheckedOut &&
                r.CheckOutDate >= query.From && r.CheckOutDate <= query.To && r.Notes != null)
            .OrderBy(r => r.CheckOutDate).ThenBy(r => r.Id)
            .Select(r => r.Notes);
        var totals = new Dictionary<string, ServiceSalesDto>(StringComparer.OrdinalIgnoreCase);
        await foreach (var notes in stays.AsAsyncEnumerable().WithCancellation(ct))
        {
            var snapshot = ReservationSnapshotHelper.TryDeserialize(notes);
            if (snapshot?.Breakdown is not { } lines) continue;
            for (var index = 0; index < lines.Count; index++)
            {
                var line = lines[index];
                if (line?.CatalogItemId is not Guid id || id == Guid.Empty || line.IsVoided || string.IsNullOrWhiteSpace(line.ItemCode))
                    continue;
                var code = line.ItemCode.Trim().ToUpperInvariant();
                totals.TryGetValue(code, out var previous);
                var revenue = (previous?.Revenue ?? 0) + line.Amount;
                decimal? cost = previous is null ? 0 : previous.Cost;
                if (snapshot.ServiceUnitCosts?.TryGetValue(index, out var unitCost) == true)
                    cost += unitCost * line.Quantity;
                else
                    cost = null;
                var suffix = $" (x{line.Quantity})";
                var name = line.Description.EndsWith(suffix, StringComparison.Ordinal)
                    ? line.Description[..^suffix.Length] : line.Description;
                totals[code] = new ServiceSalesDto(code, name, (previous?.Quantity ?? 0) + line.Quantity,
                    revenue, cost, revenue - cost);
            }
        }

        return ApiResponse.Ok(totals.Values.OrderByDescending(x => x.Revenue).ThenBy(x => x.Code).ToArray());
    }
}
