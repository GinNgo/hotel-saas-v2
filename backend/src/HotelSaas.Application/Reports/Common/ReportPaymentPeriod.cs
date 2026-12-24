using HotelSaas.Application.Reservations.Services;

namespace HotelSaas.Application.Reports.Common;

internal static class ReportPaymentPeriod
{
    internal static (DateTime Start, DateTime EndExclusive) UtcBounds(DateOnly from, DateOnly to)
    {
        var zone = ReservationTimeHelper.GetVietnamTimeZone();
        var start = TimeZoneInfo.ConvertTimeToUtc(from.ToDateTime(TimeOnly.MinValue), zone);
        var end = TimeZoneInfo.ConvertTimeToUtc(to.ToDateTime(TimeOnly.MaxValue), zone).AddTicks(1);
        return (start, end);
    }
}
