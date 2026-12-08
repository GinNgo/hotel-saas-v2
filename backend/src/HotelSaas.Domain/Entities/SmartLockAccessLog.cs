using HotelSaas.Domain.Common;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Domain.Entities;

/// <summary>
/// Immutable room-level smart lock audit trail recording PIN issuance, rotation, revocation,
/// unlock events, and connectivity tests. Plaintext PINs must NEVER be stored in this entity.
/// Implements both <see cref="ITenantScopedEntity"/> and <see cref="IPropertyScopedEntity"/>.
/// </summary>
public class SmartLockAccessLog : BaseEntity, IPropertyScopedEntity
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
    /// Foreign key to the physical property branch where the event occurred.
    /// </summary>
    public Guid PropertyId { get; set; }

    /// <summary>
    /// Navigation property to the physical property branch.
    /// </summary>
    public Property? Property { get; set; }

    /// <summary>
    /// Foreign key to the room associated with this smart lock event.
    /// </summary>
    public Guid RoomId { get; set; }

    /// <summary>
    /// Navigation property to the room associated with this event.
    /// </summary>
    public Room? Room { get; set; }

    /// <summary>
    /// Optional foreign key to the paired <see cref="SmartLockDevice"/>, if assigned at event time.
    /// </summary>
    public Guid? SmartLockDeviceId { get; set; }

    /// <summary>
    /// Navigation property to the paired smart lock device.
    /// </summary>
    public SmartLockDevice? SmartLockDevice { get; set; }

    /// <summary>
    /// Optional foreign key to the associated reservation, if triggered by booking lifecycle actions.
    /// </summary>
    public Guid? ReservationId { get; set; }

    /// <summary>
    /// Navigation property to the associated reservation.
    /// </summary>
    public Reservation? Reservation { get; set; }

    /// <summary>
    /// Smart lock action recorded by this log entry.
    /// </summary>
    public SmartLockAccessAction Action { get; set; }

    /// <summary>
    /// Optional masked PIN representation (e.g., <c>****34</c> or <c>**1234</c>).
    /// Never store or log plaintext PIN values.
    /// </summary>
    public string? MaskedPin { get; set; }

    /// <summary>
    /// Optional identifier of the user who initiated the action; null for automated system events.
    /// </summary>
    public Guid? ActorUserId { get; set; }

    /// <summary>
    /// Navigation property to the acting user account.
    /// </summary>
    public User? ActorUser { get; set; }

    /// <summary>
    /// Display name of the actor (staff member or system process) who triggered the event.
    /// </summary>
    public string ActorName { get; set; } = string.Empty;

    /// <summary>
    /// Optional business reason or diagnostic message associated with the event.
    /// </summary>
    public string? Reason { get; set; }
}
