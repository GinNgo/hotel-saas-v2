using System.Diagnostics.CodeAnalysis;
using System.Text.RegularExpressions;

namespace HotelSaas.Application.Common;

/// <summary>Remove labelled document values emitted by older front-desk clients.</summary>
public static partial class IdentityNoteRedactor
{
    // Keep the other parts of the legacy [CCCD/Passport: ... | Quốc tịch: ...] header.
    // Stop at JSON quotes as audit strings may contain a serialized snapshot.
    [GeneratedRegex(@"\b(?:CCCD(?:[ \t]*/[ \t]*(?:Passport|Hộ chiếu))?|CMND|Passport|Hộ chiếu)[ \t]*[:=][ \t]*[^|\]""\r\n]*", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex LabelledDocument();

    [return: NotNullIfNotNull(nameof(value))]
    public static string? Redact(string? value) =>
        value is null ? null : LabelledDocument().Replace(value, "ID: ***");
}
