using HotelSaas.Domain.Common;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Domain.Entities;

/// <summary>
/// Represents a physical or virtual IoT smart lock device paired with a single room in a property branch.
/// Implements both <see cref="ITenantScopedEntity"/> and <see cref="IPropertyScopedEntity"/>.
/// </summary>
public class SmartLockDevice : BaseEntity, IPropertyScopedEntity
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
    /// Foreign key to the physical property branch owning this lock device.
    /// </summary>
    public Guid PropertyId { get; set; }

    /// <summary>
    /// Navigation property to the physical property branch.
    /// </summary>
    public Property? Property { get; set; }

    /// <summary>
    /// Foreign key to the room paired with this lock device (unique per property).
    /// </summary>
    public Guid RoomId { get; set; }

    /// <summary>
    /// Navigation property to the paired room.
    /// </summary>
    public Room? Room { get; set; }

    /// <summary>
    /// External or internal hardware device code unique within the property branch.
    /// </summary>
    public string DeviceCode { get; set; } = string.Empty;

    /// <summary>
    /// Human-readable display name of the lock device (e.g., "Room 101 Main Door Lock").
    /// </summary>
    public string DeviceName { get; set; } = string.Empty;

    /// <summary>
    /// Integration provider backing this smart lock device.
    /// </summary>
    public SmartLockProvider Provider { get; set; } = SmartLockProvider.MockVirtual;

    /// <summary>
    /// Last reported battery level percentage (0 to 100).
    /// </summary>
    public int BatteryPercent { get; set; } = 100;

    /// <summary>
    /// Indicates whether the lock device is currently online/reachable.
    /// </summary>
    public bool IsOnline { get; set; } = true;

    /// <summary>
    /// Optional firmware version string reported by the lock hardware.
    /// </summary>
    public string? FirmwareVersion { get; set; }

    /// <summary>
    /// Optional UTC timestamp of the most recent heartbeat or connectivity check.
    /// </summary>
    public DateTime? LastHeartbeatUtc { get; set; }

    /// <summary>
    /// Access and PIN lifecycle audit logs associated with this smart lock device.
    /// </summary>
    public ICollection<SmartLockAccessLog> AccessLogs { get; set; } = new List<SmartLockAccessLog>();
}
