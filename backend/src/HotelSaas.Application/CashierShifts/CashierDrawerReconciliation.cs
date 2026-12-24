using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.CashierShifts;

/// <summary>Use identical attribution for the drawer preview and the persisted close.</summary>
internal static class CashierDrawerReconciliation
{
    public static async Task<CashierShiftReconciliationResult> CalculateAsync(
        IApplicationDbContext context, CashierShift shift, DateTime untilUtc,
        decimal countedVnd, CancellationToken cancellationToken)
    {
        var receipts = await context.Payments.AsNoTracking()
            .Where(p => p.TenantId == shift.TenantId && p.PropertyId == shift.PropertyId &&
                        (p.Status == PaymentStatus.Completed || p.Status == PaymentStatus.Refunded) &&
                        p.PaidAtUtc >= shift.OpenedAtUtc && p.PaidAtUtc <= untilUtc)
            .Select(p => new CashierShiftTransactionSample(
                p.Id, p.TenantId, p.PropertyId, p.Amount, p.Method, p.Status,
                p.TransactionRef, p.PaidAtUtc, null, false))
            .ToListAsync(cancellationToken);

        // Include shifts already closed. Otherwise closing A first would move
        // ambiguous receipts to B when B subsequently closes.
        if (receipts.Any(p => !CashierShiftReconciliationCalculator.ExtractActorUserId(p.TransactionRef).HasValue))
        {
            var otherDrawers = await context.CashierShifts.AsNoTracking()
                .Where(s => s.TenantId == shift.TenantId && s.PropertyId == shift.PropertyId &&
                            s.Id != shift.Id && s.OpenedAtUtc <= untilUtc &&
                            (!s.ClosedAtUtc.HasValue || s.ClosedAtUtc >= shift.OpenedAtUtc))
                .Select(s => new { s.OpenedAtUtc, s.ClosedAtUtc })
                .ToListAsync(cancellationToken);

            for (var i = 0; i < receipts.Count; i++)
            {
                var receipt = receipts[i];
                var overlaps = otherDrawers.Any(s => s.OpenedAtUtc <= receipt.PaidAtUtc &&
                    (!s.ClosedAtUtc.HasValue || s.ClosedAtUtc >= receipt.PaidAtUtc));
                receipts[i] = receipt with { IsSoleDrawer = !overlaps };
            }
        }

        return CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            shift.TenantId, shift.PropertyId, shift.OpenedAtUtc, untilUtc,
            shift.OpeningFloatVnd, countedVnd, receipts, shift.CashierUserId,
            CashierShiftAttributionScope.CashierOrSoleDrawer));
    }
}
