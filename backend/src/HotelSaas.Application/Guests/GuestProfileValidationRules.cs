using System.Text.RegularExpressions;

namespace HotelSaas.Application.Guests;

/// <summary>
/// Pure, Foundation-independent normalization, validation, and PII masking helpers
/// for the Week 9 GuestProfile CRM upgrade. Compatible with Week 8 <see cref="GuestIdentity"/>.
/// </summary>
public static partial class GuestProfileValidationRules
{
    public const int MaxFullNameLength = 150;
    public const int MaxEmailLength = 256;
    public const int MaxPhoneLength = 32;
    public const int MaxIdNumberLength = 50;
    public const int MaxNationalityLength = 100;
    public const int MaxNotesLength = 2000;
    public const int MaxGuestAgeYears = 130;

    public static readonly IReadOnlySet<string> SupportedIdTypes = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "CCCD",
        "Passport",
        "CMND",
        "Other"
    };

    public static string? NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
        {
            return null;
        }

        var trimmed = phone.Trim();
        var chars = trimmed.Where(c => char.IsDigit(c) || c == '+').ToArray();
        if (chars.Length == 0)
        {
            return null;
        }

        // Keep leading '+' only if present at index 0
        var hasLeadingPlus = chars[0] == '+';
        var digits = new string(chars.Where(char.IsDigit).ToArray());
        if (digits.Length == 0)
        {
            return null;
        }

        return hasLeadingPlus ? "+" + digits : digits;
    }

    public static string? NormalizeEmail(string? email)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            return null;
        }

        return email.Trim().ToLowerInvariant();
    }

    public static string? NormalizeIdNumber(string? idNumber)
    {
        if (string.IsNullOrWhiteSpace(idNumber))
        {
            return null;
        }

        return idNumber.Trim().ToUpperInvariant();
    }

    /// <summary>
    /// Masks CCCD/Passport numbers for directory views and audit logs so full PII is never leaked.
    /// </summary>
    public static string? MaskIdNumber(string? idNumber)
    {
        var normalized = NormalizeIdNumber(idNumber);
        if (normalized is null)
        {
            return null;
        }

        if (normalized.Length <= 4)
        {
            return new string('*', Math.Max(4, normalized.Length));
        }

        var visibleTail = normalized[^4..];
        return new string('*', normalized.Length - 4) + visibleTail;
    }

    /// <summary>
    /// Guard helper verifying logs/URLs do not accidentally contain a plaintext ID document number.
    /// </summary>
    public static bool ContainsPlaintextIdNumber(string? payload, string? idNumber)
    {
        var normalized = NormalizeIdNumber(idNumber);
        if (string.IsNullOrWhiteSpace(payload) || normalized is null || normalized.Length < 4)
        {
            return false;
        }

        return payload.Contains(normalized, StringComparison.OrdinalIgnoreCase);
    }

    public static bool IsValidFullName(string? fullName) =>
        !string.IsNullOrWhiteSpace(fullName) && fullName.Trim().Length <= MaxFullNameLength;

    public static bool IsValidEmail(string? email)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            return true; // Optional
        }

        var normalized = NormalizeEmail(email)!;
        if (normalized.Length > MaxEmailLength)
        {
            return false;
        }

        return EmailPattern().IsMatch(normalized);
    }

    public static bool IsValidPhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
        {
            return true; // Optional — phoneless guests MUST be supported (Week 8/9 contract)
        }

        var normalized = NormalizePhone(phone);
        if (normalized is null)
        {
            return false;
        }

        var digitCount = normalized.Count(char.IsDigit);
        return digitCount >= 7 && digitCount <= 15 && normalized.Length <= MaxPhoneLength;
    }

    /// <summary>
    /// Validates optional ID document without hardcoding a single universal passport length across countries.
    /// </summary>
    public static bool IsValidIdDocument(string? idType, string? idNumber)
    {
        var hasType = !string.IsNullOrWhiteSpace(idType);
        var hasNumber = !string.IsNullOrWhiteSpace(idNumber);

        if (!hasType && !hasNumber)
        {
            return true; // Document is optional unless explicitly required
        }

        if (hasType && !SupportedIdTypes.Contains(idType!.Trim()))
        {
            return false;
        }

        if (!hasNumber)
        {
            return true; // IdType selected before entering number is allowed or handled by form
        }

        var normalized = NormalizeIdNumber(idNumber)!;
        if (normalized.Length < 4 || normalized.Length > MaxIdNumberLength)
        {
            return false;
        }

        if (!IdNumberPattern().IsMatch(normalized))
        {
            return false;
        }

        // Vietnam CCCD is specifically 12 digits when IdType is explicitly CCCD
        if (string.Equals(idType?.Trim(), "CCCD", StringComparison.OrdinalIgnoreCase))
        {
            return normalized.Length == 12 && normalized.All(char.IsDigit);
        }

        return true;
    }

    public static bool IsValidDateOfBirth(DateOnly? dateOfBirth, DateOnly todayUtc)
    {
        if (!dateOfBirth.HasValue)
        {
            return true; // Optional
        }

        if (dateOfBirth.Value > todayUtc)
        {
            return false; // Reject future dates
        }

        var minAllowed = todayUtc.AddYears(-MaxGuestAgeYears);
        return dateOfBirth.Value >= minAllowed;
    }

    /// <summary>
    /// Computes deterministic Week 8-compatible identity key for matching legacy reservations with GuestProfile.
    /// </summary>
    public static string BuildGuestKey(
        string? phone,
        string? email,
        Guid? guestUserId,
        string? fullName,
        Guid? fallbackReservationId = null)
    {
        if (!string.IsNullOrWhiteSpace(phone))
        {
            return "phone:" + phone.Trim();
        }

        var normalizedEmail = NormalizeEmail(email);
        if (!string.IsNullOrWhiteSpace(normalizedEmail))
        {
            return "email:" + normalizedEmail;
        }

        if (guestUserId.HasValue && guestUserId.Value != Guid.Empty)
        {
            return $"user:{guestUserId.Value}:{(fullName ?? string.Empty).Trim().ToLowerInvariant()}";
        }

        if (fallbackReservationId.HasValue && fallbackReservationId.Value != Guid.Empty)
        {
            return "reservation:" + fallbackReservationId.Value;
        }

        return "anonymous:unlinked";
    }

    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.CultureInvariant)]
    private static partial Regex EmailPattern();

    [GeneratedRegex(@"^[A-Z0-9][A-Z0-9\-\s]{2,48}[A-Z0-9]$", RegexOptions.CultureInvariant)]
    private static partial Regex IdNumberPattern();
}
