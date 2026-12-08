namespace HotelSaas.Domain.Enums;

/// <summary>
/// Identifies the hardware or virtual integration provider for a room smart lock device.
/// </summary>
public enum SmartLockProvider
{
    /// <summary>
    /// Built-in simulated virtual lock for development, demo, and testing.
    /// </summary>
    MockVirtual = 1,

    /// <summary>
    /// TTLock cloud smart lock integration.
    /// </summary>
    TTLock = 2,

    /// <summary>
    /// Yale Home / Access smart lock integration.
    /// </summary>
    Yale = 3,

    /// <summary>
    /// Generic outbound webhook adapter for third-party lock gateways.
    /// </summary>
    GenericWebhook = 4
}
