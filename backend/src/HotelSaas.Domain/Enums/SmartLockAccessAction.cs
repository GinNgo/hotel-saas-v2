namespace HotelSaas.Domain.Enums;

/// <summary>
/// Represents the audited operation type recorded in a smart lock access log.
/// </summary>
public enum SmartLockAccessAction
{
    /// <summary>
    /// Initial access PIN was issued for a reservation or room.
    /// </summary>
    Issued = 1,

    /// <summary>
    /// Existing access PIN was rotated/regenerated.
    /// </summary>
    Regenerated = 2,

    /// <summary>
    /// Active access PIN was revoked prior to or upon checkout.
    /// </summary>
    Revoked = 3,

    /// <summary>
    /// Door unlock event recorded for the room lock.
    /// </summary>
    DoorUnlocked = 4,

    /// <summary>
    /// Connectivity/heartbeat diagnostic test executed against the lock device.
    /// </summary>
    TestConnection = 5
}
