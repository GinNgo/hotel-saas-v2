using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;

namespace HotelSaas.Application.Common.Utils;

/// <summary>
/// Normalizes international and local phone numbers into standardized E.164 format (e.g., +84901234567)
/// and generates canonical lookup variants across E.164 and local Vietnam phone formats.
/// </summary>
public static partial class PhoneNumberNormalizer
{
    [GeneratedRegex(@"^[\+\d][\d\s\-\.\(\)]{7,16}$", RegexOptions.CultureInvariant)]
    private static partial Regex PhoneIdentifierRegex();

    [GeneratedRegex(@"[^\d+]", RegexOptions.CultureInvariant)]
    private static partial Regex NonPhoneCharsRegex();

    /// <summary>
    /// Determines whether the provided login identifier matches a valid phone number pattern.
    /// </summary>
    public static bool IsLikelyPhoneIdentifier(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return false;

        return PhoneIdentifierRegex().IsMatch(value.Trim());
    }

    /// <summary>
    /// Normalizes a phone number to E.164 format (defaulting Vietnam numbers to +84...).
    /// </summary>
    public static string Normalize(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
            return string.Empty;

        var cleaned = NonPhoneCharsRegex().Replace(phone.Trim(), string.Empty);
        if (string.IsNullOrEmpty(cleaned))
            return string.Empty;

        if (cleaned.StartsWith("0", StringComparison.Ordinal) && cleaned.Length >= 10)
        {
            return "+84" + cleaned[1..];
        }

        if (cleaned.StartsWith("84", StringComparison.Ordinal) && cleaned.Length >= 11)
        {
            return "+" + cleaned;
        }

        if (!cleaned.StartsWith("+", StringComparison.Ordinal))
        {
            return "+84" + cleaned;
        }

        return cleaned;
    }

    /// <summary>
    /// Returns distinct phone lookup candidates covering canonical E.164 (+84...) and local Vietnam (0...)
    /// formats so queries match users regardless of how their phone was originally stored.
    /// </summary>
    public static IReadOnlyList<string> GetLookupVariants(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
            return Array.Empty<string>();

        var variants = new HashSet<string>(StringComparer.Ordinal);
        var trimmed = phone.Trim();
        var cleaned = NonPhoneCharsRegex().Replace(trimmed, string.Empty);
        var normalized = Normalize(trimmed);

        if (!string.IsNullOrEmpty(normalized))
        {
            variants.Add(normalized);

            if (normalized.StartsWith("+84", StringComparison.Ordinal) && normalized.Length >= 11)
            {
                variants.Add("0" + normalized[3..]);
                variants.Add(normalized[1..]);
            }
        }

        if (!string.IsNullOrEmpty(cleaned))
        {
            variants.Add(cleaned);
        }

        variants.Add(trimmed);

        return new List<string>(variants);
    }
}
