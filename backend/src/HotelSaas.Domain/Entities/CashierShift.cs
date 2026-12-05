using HotelSaas.Domain.Common;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Domain.Entities;

/// <summary>
/// Represents a front-desk cashier shift within a physical property branch,
/// tracking opening cash float, payment channel totals, counted cash, and handover variance.
/// Implements both <see cref="ITenantScopedEntity"/> and <see cref="IPropertyScopedEntity"/>.
/// </summary>
public class CashierShift : BaseEntity, IPropertyScopedEntity
{
    /// <summary>
    /// Foreign key to the owning tenant enterprise.
    /// </summary>
    public Guid TenantId { get; set; }

    /// <summary>
    /// Navigation property to the owning tenant enterprise.
    /// </summary>
    public Tenant? Tenant { get; set; }

    /// <summary>
    /// Foreign key to the physical property branch where the shift operates.
    /// </summary>
    public Guid PropertyId { get; set; }

    /// <summary>
    /// Navigation property to the physical property branch.
    /// </summary>
    public Property? Property { get; set; }

    /// <summary>
    /// Foreign key to the staff user account operating this cashier shift.
    /// </summary>
    public Guid CashierUserId { get; set; }

    /// <summary>
    /// Navigation property to the staff user operating this shift.
    /// </summary>
    public User? CashierUser { get; set; }

    /// <summary>
    /// Snapshot display name of the cashier at the time the shift was opened.
    /// </summary>
    public string CashierName { get; set; } = string.Empty;

    /// <summary>
    /// Human-readable shift identifier unique within the property branch (e.g., "SH-20261205-01").
    /// </summary>
    public string ShiftCode { get; set; } = string.Empty;

    /// <summary>
    /// UTC timestamp when the shift was opened.
    /// </summary>
    public DateTime OpenedAtUtc { get; set; }

    /// <summary>
    /// UTC timestamp when the shift was closed; null while the shift remains open.
    /// </summary>
    public DateTime? ClosedAtUtc { get; set; }

    /// <summary>
    /// Opening cash drawer float in VND recorded when starting the shift.
    /// </summary>
    public decimal OpeningFloatVnd { get; set; }

    /// <summary>
    /// Expected cash drawer balance in VND calculated from opening float, cash collections, and cash refunds.
    /// </summary>
    public decimal ExpectedCashVnd { get; set; }

    /// <summary>
    /// Physical cash counted in VND upon closing the shift; null while open.
    /// </summary>
    public decimal? ActualCountedCashVnd { get; set; }

    /// <summary>
    /// Cash reconciliation variance in VND (<c>ActualCountedCashVnd - ExpectedCashVnd</c>); null while open.
    /// </summary>
    public decimal? VarianceVnd { get; set; }

    /// <summary>
    /// Total cash revenue collected in VND during the shift window.
    /// </summary>
    public decimal CashRevenueVnd { get; set; }

    /// <summary>
    /// Total bank transfer / QR revenue collected in VND during the shift window.
    /// </summary>
    public decimal TransferRevenueVnd { get; set; }

    /// <summary>
    /// Total refund payouts disbursed in VND during the shift window.
    /// </summary>
    public decimal RefundPayoutVnd { get; set; }

    /// <summary>
    /// Current lifecycle status of the shift (<see cref="CashierShiftStatus.Open"/> or <see cref="CashierShiftStatus.Closed"/>).
    /// </summary>
    public CashierShiftStatus Status { get; set; } = CashierShiftStatus.Open;

    /// <summary>
    /// Optional shift handover or variance explanation notes.
    /// </summary>
    public string? HandoverNotes { get; set; }
}
