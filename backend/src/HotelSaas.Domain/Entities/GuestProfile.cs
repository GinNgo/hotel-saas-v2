using HotelSaas.Domain.Common;

namespace HotelSaas.Domain.Entities;

/// <summary>
/// Represents a tenant-scoped CRM guest profile persisting normalized contact info,
/// identity documents (CCCD/Passport), VIP/blacklist flags, and aggregated stay metrics across branches.
/// </summary>
public class GuestProfile : BaseEntity, ITenantScopedEntity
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
    /// Full display name of the guest.
    /// </summary>
    public string FullName { get; set; } = string.Empty;

    /// <summary>
    /// Optional normalized phone number (unique per tenant when non-null).
    /// </summary>
    public string? NormalizedPhone { get; set; }

    /// <summary>
    /// Optional normalized lowercase email address.
    /// </summary>
    public string? NormalizedEmail { get; set; }

    /// <summary>
    /// Optional government-issued identity document number (e.g., CCCD/Passport).
    /// Treated as sensitive PII and excluded from generic audit diffs.
    /// </summary>
    public string? IdNumber { get; set; }

    /// <summary>
    /// Optional identity document type (e.g., CCCD, Passport, CMND).
    /// </summary>
    public string? IdType { get; set; }

    /// <summary>
    /// Optional guest nationality or ISO country code.
    /// </summary>
    public string? Nationality { get; set; }

    /// <summary>
    /// Optional guest date of birth.
    /// </summary>
    public DateOnly? DateOfBirth { get; set; }

    /// <summary>
    /// Indicates whether the guest holds VIP status across the tenant's properties.
    /// </summary>
    public bool IsVip { get; set; }

    /// <summary>
    /// Indicates whether the guest is blacklisted across the tenant's properties.
    /// </summary>
    public bool IsBlacklisted { get; set; }

    /// <summary>
    /// Optional internal front-desk and CRM notes about the guest.
    /// </summary>
    public string? Notes { get; set; }

    /// <summary>
    /// Cached total number of completed stays across the tenant's properties.
    /// </summary>
    public int TotalStays { get; set; }

    /// <summary>
    /// Cached cumulative spend in VND across the tenant's properties.
    /// </summary>
    public decimal TotalSpentVnd { get; set; }

    /// <summary>
    /// UTC timestamp of the guest's most recent stay, if any.
    /// </summary>
    public DateTime? LastStayAtUtc { get; set; }
}
