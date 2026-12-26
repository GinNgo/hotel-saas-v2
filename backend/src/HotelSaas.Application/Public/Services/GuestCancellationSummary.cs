using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Public.Services;

/// <summary>Read the original cancellation outcome without applying today's policy to an old booking.</summary>
internal sealed record GuestCancellationSummary(decimal Fee, decimal RefundableAmount, string RefundStatus)
{
    // A cancelled stay can only owe an uncovered cancellation fee.
    public decimal RemainingBalance(decimal paidAmount) => Math.Max(0m, Fee - paidAmount);

    public static async Task<GuestCancellationSummary> ReadAsync(
        IApplicationDbContext context, Reservation reservation, decimal paidAmount, CancellationToken cancellationToken)
    {
        if (paidAmount <= 0m)
            return new(0m, 0m, "None");

        var refund = await context.Payments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(p => p.TenantId == reservation.TenantId && p.PropertyId == reservation.PropertyId &&
                        p.ReservationId == reservation.Id && p.TransactionRef != null &&
                        p.TransactionRef.Contains("REFUND"))
            .OrderByDescending(p => p.CreatedAtUtc)
            .ThenByDescending(p => p.Id)
            .Select(p => new { p.Amount, p.Status, p.TransactionRef })
            .FirstOrDefaultAsync(cancellationToken);

        if (refund == null)
            return new(Math.Min(paidAmount, reservation.TotalAmount), 0m, "None");

        var status = refund.Status switch
        {
            PaymentStatus.Completed or PaymentStatus.Refunded => "Refunded",
            PaymentStatus.Failed => "Rejected",
            PaymentStatus.Pending when refund.TransactionRef!.StartsWith("REFUND-APPROVED-", StringComparison.Ordinal)
                => "Approved",
            PaymentStatus.Pending => "PendingApproval",
            _ => refund.Status.ToString()
        };
        return new(Math.Max(0m, paidAmount - refund.Amount), refund.Amount, status);
    }
}
