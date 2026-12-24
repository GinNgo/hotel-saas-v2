using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reservations.Services;

public static class ReservationStock
{
    // The caller holds the reservation lock. The terminal status and stock ledger commit
    // together. Keep the original prices and policy snapshot for refunds and audit.
    public static async Task ReturnBeforeArrivalAsync(IApplicationDbContext db, Reservation stay,
        Guid? actor, string reason, CancellationToken ct)
    {
        if (stay.Status != ReservationStatus.Confirmed) return;
        var snapshot = ReservationSnapshotHelper.TryDeserialize(stay.Notes);
        if (snapshot?.StockDebitedLines is not { Count: > 0 } debits || snapshot.Breakdown is null)
            return;

        var returns = snapshot.Breakdown
            .Where(line => line is { IsVoided: false, Quantity: > 0, CatalogItemId: not null } &&
                line.FolioLineId is Guid id && debits.Contains(id))
            .DistinctBy(line => line.FolioLineId)
            .GroupBy(line => line.CatalogItemId!.Value)
            .ToDictionary(group => group.Key, group => group.Sum(line => (decimal)line.Quantity));
        if (returns.Count == 0) return;

        var ids = returns.Keys.ToArray();
        var items = await db.ServiceCatalogItems.IgnoreQueryFilters()
            .Where(i => i.TenantId == stay.TenantId && i.PropertyId == stay.PropertyId && ids.Contains(i.Id))
            .OrderBy(i => i.Id).ToListAsync(ct);
        if (items.Count != returns.Count || items.Any(i => !i.TrackStock))
            throw new ConflictException("ERR_FOLIO_STOCK", "Cần đối soát kho dịch vụ của đơn trước khi hoàn hàng.");

        foreach (var item in items)
            db.ServiceStockMovements.Add(item.AdjustStock(returns[item.Id], reason, actor, stay.Id));
    }
}
