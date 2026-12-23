using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;

namespace HotelSaas.Application.Invoices;

/// <summary>
/// Checkout writes the voucher as a negative DISCOUNT item and includes redeemed
/// points in Invoice.DiscountAmount. Both are already reflected in GrandTotal.
/// </summary>
internal readonly record struct InvoiceDiscounts(
    string? PromoCode, decimal PromoAmount, int PointsUsed, decimal PointsAmount, decimal OtherAmount)
{
    public decimal Total => PromoAmount + PointsAmount + OtherAmount;

    public static InvoiceDiscounts From(Reservation reservation, ReservationSnapshot? snapshot, Invoice? invoice)
    {
        var promo = Math.Max(0m, snapshot?.PromoDiscountAmount ?? 0m);
        var points = invoice is { PointsDiscountAmount: > 0m }
            ? invoice.PointsDiscountAmount
            : Math.Max(0m, reservation.PointsDiscountAmount);
        var count = invoice is { PointsRedeemed: > 0 } ? invoice.PointsRedeemed : reservation.PointsRedeemed;
        var other = Math.Max(0m, (invoice?.DiscountAmount ?? 0m) - points);
        return new InvoiceDiscounts(
            promo > 0m ? snapshot?.PromoCode?.Trim() : null, promo,
            points > 0m ? Math.Max(0, count) : 0, points, other);
    }

    // Keep independent charges and adjustments. Remove only the single voucher
    // entry emitted by checkout, since it now appears in the totals section.
    public IEnumerable<InvoiceItem> Charges(Invoice invoice)
    {
        var amount = PromoAmount;
        var voucherLine = amount > 0m
            ? invoice.InvoiceItems.FirstOrDefault(i => i.ItemCode == "DISCOUNT" && i.Amount == -amount)
            : null;
        return invoice.InvoiceItems.Where(i => i != voucherLine).OrderBy(i => i.SortOrder);
    }
}
