namespace HotelSaas.Application.RoomTypes.Commands;

internal static class RoomTypeCode
{
    internal static string Normalize(string? code) => code?.Trim().ToUpperInvariant() ?? string.Empty;
}
