using System.Text.RegularExpressions;

namespace HotelSaas.Application.SmartLocks;

/// <summary>
/// Pure security masker ensuring SmartLock access logs, DTOs, and error messages NEVER expose plaintext PINs.
/// </summary>
public static class SmartLockPinMasker
{
    public const string FullyMaskedPlaceholder = "******";
    public const int MinMaskVisibleSourceLength = 5;
    public const int MaxSupportedPinLength = 12;

    /// <summary>
    /// Masks a valid numeric PIN (5..12 digits) so at most the last 2 digits remain visible (e.g. "588770" -> "****70").
    /// Null, empty, short (<= 4), overly long (> 12), or non-numeric inputs are fully masked to prevent leakage.
    /// </summary>
    public static string MaskPin(string? pin)
    {
        if (string.IsNullOrWhiteSpace(pin))
        {
            return FullyMaskedPlaceholder;
        }

        var trimmed = pin.Trim();
        if (trimmed.Length < MinMaskVisibleSourceLength ||
            trimmed.Length > MaxSupportedPinLength ||
            !trimmed.All(char.IsDigit))
        {
            return FullyMaskedPlaceholder;
        }

        const int visibleCount = 2;
        var maskCount = trimmed.Length - visibleCount;
        return new string('*', maskCount) + trimmed[^visibleCount..];
    }

    /// <summary>
    /// Guard helper verifying a serialized log/response/exception payload does not contain a plaintext PIN.
    /// </summary>
    public static bool ContainsPlaintextPin(string? payload, string? pin)
    {
        if (string.IsNullOrWhiteSpace(payload) || string.IsNullOrWhiteSpace(pin))
        {
            return false;
        }

        var trimmedPin = pin.Trim();
        if (trimmedPin.Length < 4)
        {
            return false;
        }

        return payload.Contains(trimmedPin, StringComparison.Ordinal);
    }

    /// <summary>
    /// Redacts any accidental occurrence of a plaintext PIN from diagnostic or exception messages.
    /// </summary>
    public static string RedactPinFromMessage(string? message, string? pin)
    {
        if (string.IsNullOrWhiteSpace(message) || string.IsNullOrWhiteSpace(pin))
        {
            return message ?? string.Empty;
        }

        var trimmedPin = pin.Trim();
        if (trimmedPin.Length < 4)
        {
            return message;
        }

        return message.Replace(trimmedPin, FullyMaskedPlaceholder, StringComparison.Ordinal);
    }
}

/// <summary>
/// Pure Foundation-independent validation rules for SmartLockDevice configuration.
/// Avoids arbitrarily blocking valid future Foundation provider enums while documenting known providers.
/// </summary>
public static partial class SmartLockDeviceValidationRules
{
    public const int MinBatteryPercent = 0;
    public const int MaxBatteryPercent = 100;
    public const int LowBatteryThresholdPercent = 20;
    public const int MinDeviceCodeLength = 3;
    public const int MaxDeviceCodeLength = 64;
    public const int MinProviderNameLength = 2;
    public const int MaxProviderNameLength = 50;

    public static readonly IReadOnlySet<string> KnownProviders = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "MockVirtual",
        "TTLock",
        "Yale",
        "GenericWebhook"
    };

    public static bool IsValidDeviceCode(string? deviceCode)
    {
        if (string.IsNullOrWhiteSpace(deviceCode))
        {
            return false;
        }

        var trimmed = deviceCode.Trim();
        return trimmed.Length >= MinDeviceCodeLength &&
               trimmed.Length <= MaxDeviceCodeLength &&
               DeviceCodePattern().IsMatch(trimmed);
    }

    public static bool IsValidBatteryPercent(int batteryPercent) =>
        batteryPercent >= MinBatteryPercent && batteryPercent <= MaxBatteryPercent;

    public static bool IsLowBattery(int batteryPercent) =>
        IsValidBatteryPercent(batteryPercent) && batteryPercent <= LowBatteryThresholdPercent;

    public static bool IsKnownProvider(string? provider) =>
        !string.IsNullOrWhiteSpace(provider) && KnownProviders.Contains(provider.Trim());

    /// <summary>
    /// Accepts clean provider identifiers so new Foundation providers are not arbitrarily rejected.
    /// </summary>
    public static bool IsValidProviderName(string? provider)
    {
        if (string.IsNullOrWhiteSpace(provider))
        {
            return false;
        }

        var trimmed = provider.Trim();
        return trimmed.Length >= MinProviderNameLength &&
               trimmed.Length <= MaxProviderNameLength &&
               ProviderNamePattern().IsMatch(trimmed);
    }

    [GeneratedRegex(@"^[A-Za-z0-9][A-Za-z0-9\-_]{1,62}[A-Za-z0-9]$", RegexOptions.CultureInvariant)]
    private static partial Regex DeviceCodePattern();

    [GeneratedRegex(@"^[A-Za-z0-9][A-Za-z0-9\-_]{0,48}[A-Za-z0-9]$", RegexOptions.CultureInvariant)]
    private static partial Regex ProviderNamePattern();
}
