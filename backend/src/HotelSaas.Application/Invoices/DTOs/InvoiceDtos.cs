using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Invoices.DTOs;

/// <summary>A row in the property invoice ledger with its latest collection balance.</summary>
/// <param name="Id">Invoice identifier.</param>
/// <param name="ReservationId">Reservation used for invoice printing and PDF export.</param>
/// <param name="PropertyId">Property that owns the reservation.</param>
/// <param name="InvoiceNumber">Reference assigned when the invoice was issued.</param>
/// <param name="GuestName">Guest name captured on the invoice.</param>
/// <param name="ConfirmationCode">Confirmation code of the reservation.</param>
/// <param name="Status">Current invoice lifecycle state.</param>
/// <param name="IssuedAtUtc">Invoice issue time in UTC.</param>
/// <param name="GrandTotal">Gross invoice amount after tax, fees, and discounts.</param>
/// <param name="PaidAmount">Completed collections against the invoice.</param>
/// <param name="Balance">Outstanding amount after applied collections.</param>
public record InvoiceListItemDto(
    Guid Id,
    Guid ReservationId,
    Guid PropertyId,
    string InvoiceNumber,
    string GuestName,
    string ConfirmationCode,
    InvoiceStatus Status,
    DateTime IssuedAtUtc,
    decimal GrandTotal,
    decimal PaidAmount,
    decimal Balance)
{
    /// <summary>Currency used by the PMS invoice ledger.</summary>
    public string Currency => "VND";
}

/// <summary>The financial breakdown, buyer information, and transactions for an invoice.</summary>
public sealed record InvoiceDetailDto : InvoiceListItemDto
{
    /// <summary>Initializes detail with the matching ledger row.</summary>
    /// <param name="summary">Shared ledger fields.</param>
    public InvoiceDetailDto(InvoiceListItemDto summary) : base(summary) { }

    /// <summary>Amount before tax, fees, and discounts.</summary>
    public decimal Subtotal { get; init; }

    /// <summary>Tax included in the invoice total.</summary>
    public decimal TaxAmount { get; init; }

    /// <summary>Service fee included in the invoice total.</summary>
    public decimal ServiceFeeAmount { get; init; }

    /// <summary>Discount applied to the invoice.</summary>
    public decimal DiscountAmount { get; init; }

    /// <summary>Optional buyer company name.</summary>
    public string? BuyerCompanyName { get; init; }

    /// <summary>Optional buyer tax code.</summary>
    public string? BuyerTaxCode { get; init; }

    /// <summary>Optional buyer address.</summary>
    public string? BuyerAddress { get; init; }

    /// <summary>Optional buyer billing email.</summary>
    public string? BuyerEmail { get; init; }

    /// <summary>Invoice charges in display order.</summary>
    public required IReadOnlyList<InvoiceItemDto> Items { get; init; }

    /// <summary>Transactions for the associated reservation.</summary>
    public required IReadOnlyList<InvoicePaymentDto> Payments { get; init; }
}

/// <summary>A billable charge or discount on the invoice.</summary>
/// <param name="Id">Line identifier.</param>
/// <param name="ItemCode">Charge category code.</param>
/// <param name="Description">Description printed on the invoice.</param>
/// <param name="Quantity">Number of units.</param>
/// <param name="UnitPrice">Amount per unit.</param>
/// <param name="Amount">Recorded line amount.</param>
/// <param name="SortOrder">Display order.</param>
public sealed record InvoiceItemDto(
    Guid Id, string ItemCode, string Description, int Quantity, decimal UnitPrice, decimal Amount, int SortOrder);

/// <summary>A payment transaction recorded for the invoice's reservation.</summary>
/// <param name="Id">Transaction identifier.</param>
/// <param name="Method">Payment method.</param>
/// <param name="Status">Transaction state.</param>
/// <param name="Amount">Recorded transaction amount.</param>
/// <param name="PaidAtUtc">Completion time, when available.</param>
/// <param name="CreatedAtUtc">Time the transaction was recorded.</param>
/// <param name="TransactionRef">Optional gateway or reconciliation reference.</param>
public sealed record InvoicePaymentDto(
    Guid Id,
    PaymentMethod Method,
    PaymentStatus Status,
    decimal Amount,
    DateTime? PaidAtUtc,
    DateTime CreatedAtUtc,
    string? TransactionRef);

/// <summary>Accounts receivable for invoices issued during a Vietnamese business month.</summary>
/// <param name="Year">Business calendar year.</param>
/// <param name="Month">Business calendar month.</param>
/// <param name="TotalInvoicedAmount">Gross value of issued invoices.</param>
/// <param name="TotalCollectedAmount">Collections for issued invoices.</param>
/// <param name="TotalOutstandingBalance">Uncollected balance of issued invoices.</param>
/// <param name="UnpaidInvoicesCount">Issued invoices with an outstanding balance.</param>
/// <param name="IssuedInvoicesCount">Invoices currently issued.</param>
/// <param name="VoidedInvoicesCount">Invoices currently voided.</param>
public sealed record MonthlyArSummaryDto(
    int Year,
    int Month,
    decimal TotalInvoicedAmount,
    decimal TotalCollectedAmount,
    decimal TotalOutstandingBalance,
    int UnpaidInvoicesCount,
    int IssuedInvoicesCount,
    int VoidedInvoicesCount);
