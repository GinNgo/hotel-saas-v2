using System.Globalization;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Reports.Common;

/// <summary>Only UTC instants need conversion. Stay dates are already Vietnam calendar dates.</summary>
public static class ReportExportFormat
{
    private static readonly TimeZoneInfo Vietnam = ReservationTimeHelper.GetVietnamTimeZone();
    public const string ZoneLabel = "UTC+7";

    public static (DateOnly From, DateOnly To) Period(DateOnly? from, DateOnly? to, DateTime utcNow)
    {
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(utcNow, Vietnam));
        return (from ?? today.AddDays(-29), to ?? today);
    }

    public static string Timestamp(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(utc, Vietnam).ToString("dd/MM/yyyy HH:mm", CultureInfo.InvariantCulture);

    public static string StatusLabel(ReservationStatus status) => status switch
    {
        ReservationStatus.PendingPayment => "Chờ thanh toán",
        ReservationStatus.Confirmed => "Đã xác nhận",
        ReservationStatus.CheckedIn => "Đang ở",
        ReservationStatus.CheckedOut => "Đã trả phòng",
        ReservationStatus.Cancelled => "Đã hủy",
        ReservationStatus.NoShow => "Vắng mặt",
        _ => status.ToString()
    };
}
