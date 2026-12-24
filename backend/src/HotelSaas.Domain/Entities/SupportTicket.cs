using HotelSaas.Domain.Common;

namespace HotelSaas.Domain.Entities;

/// <summary>A staff-owned support request. A claim grants access to this thread only.</summary>
public sealed class SupportTicket : BaseEntity, IPropertyScopedEntity
{
    public Guid TenantId { get; set; }
    public Guid PropertyId { get; set; }
    public string PropertyName { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public Guid CreatedById { get; set; }
    public Guid ClientRequestId { get; set; }
    public Guid OwnerId { get; set; }
    public string OwnerName { get; set; } = string.Empty;
    public Guid? AdminId { get; set; }
    public string? AdminName { get; set; }
    public int Version { get; set; } = 1;
    public int LastSequence { get; set; }
    public int OwnerReadThrough { get; set; }
    public int AdminReadThrough { get; set; }
    public DateTime ActivityAtUtc { get; set; }
    public Guid? LatestCallbackId { get; set; }
    public Guid? LatestCallId { get; set; }
}

public sealed class SupportMessage : BaseEntity, IPropertyScopedEntity
{
    public Guid TenantId { get; set; }
    public Guid PropertyId { get; set; }
    public Guid TicketId { get; set; }
    public int Sequence { get; set; }
    public Guid SenderId { get; set; }
    public string SenderName { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public Guid? ClientMessageId { get; set; }
}

public sealed class SupportHandover : BaseEntity, IPropertyScopedEntity
{
    public Guid TenantId { get; set; }
    public Guid PropertyId { get; set; }
    public Guid TicketId { get; set; }
    public Guid FromStaffId { get; set; }
    public Guid ToStaffId { get; set; }
    public int Version { get; set; }
}

public sealed class SupportCallback : BaseEntity, IPropertyScopedEntity
{
    public Guid TenantId { get; set; }
    public Guid PropertyId { get; set; }
    public Guid TicketId { get; set; }
    public DateTime StartsAtUtc { get; set; }
    public DateTime EndsAtUtc { get; set; }
    public SupportCallbackStatus Status { get; set; }
}

public enum SupportCallbackStatus { Pending, Confirmed, Cancelled, Completed, Missed }

/// <summary>Stores call metadata only. Device identifiers bind a call to the tabs initiating and accepting it.</summary>
public sealed class SupportCall : BaseEntity, IPropertyScopedEntity
{
    public Guid TenantId { get; set; }
    public Guid PropertyId { get; set; }
    public Guid TicketId { get; set; }
    public Guid? CallbackId { get; set; }
    public Guid CallerId { get; set; }
    public Guid CalleeId { get; set; }
    public Guid CallerDeviceId { get; set; }
    public Guid? CalleeDeviceId { get; set; }
    public DateTime? AnsweredAtUtc { get; set; }
    public DateTime? EndedAtUtc { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public SupportCallStatus Status { get; set; }
}

public enum SupportCallStatus { Ringing, Active, Busy, Cancelled, Ended, Missed }
