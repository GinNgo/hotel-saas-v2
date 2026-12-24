using System.Text.RegularExpressions;
using HotelSaas.Application.Ai.Common;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Utils;
using HotelSaas.Application.Guest.Conversations;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Infrastructure.GuestConversations;

internal sealed class GuestHistoryAnswers(ApplicationDbContext db, ILocationLookupService locations, TimeProvider clock)
{
    internal sealed record Answer(string Text, Guid? BookingId = null);

    internal async Task<Answer?> AnswerAsync(Guid user, string question, CancellationToken ct)
    {
        var intent = GuestHistoryClassifier.Detect(question);
        if (intent == GuestHistoryIntent.General) return null;
        if (intent == GuestHistoryIntent.Sensitive)
            return new("Bạn vui lòng giữ kín mã và thông tin cá nhân. Hãy kiểm tra thông tin trong tài khoản của bạn.");
        if (intent == GuestHistoryIntent.PriorQuestion)
            return new(await PreviousQuestionAsync(user, question, ct));

        var today = DateOnly.FromDateTime(clock.GetUtcNow().ToOffset(TimeSpan.FromHours(7)).DateTime);
        var place = FindPlace(question);
        var past = intent == GuestHistoryIntent.LastStay;
        // Customers have no staff scope. Filter ownership and status in SQL before
        // comparing the city and tourist zone, whose accents vary across properties.
        var bookings = db.Reservations.IgnoreQueryFilters().AsNoTracking()
            .Where(r => r.GuestUserId == user && r.Property != null && r.Property.TenantId == r.TenantId);
        var ordered = past
            ? bookings.Where(r => r.Status == ReservationStatus.CheckedOut && r.CheckOutDate <= today)
                .OrderByDescending(r => r.CheckOutDate).ThenByDescending(r => r.CreatedAtUtc).ThenBy(r => r.Id)
            : bookings.Where(r => r.Status == ReservationStatus.Confirmed && r.CheckInDate >= today)
                .OrderBy(r => r.CheckInDate).ThenBy(r => r.Id);
        var rows = ordered.Select(r => new
        {
            r.Id, r.Property!.Name, r.Property.City, r.Property.TouristZoneSlug, r.Property.TouristZoneName,
            r.CheckInDate, r.CheckOutDate
        });
        await foreach (var row in rows.AsAsyncEnumerable().WithCancellation(ct))
        {
            if (place.Length > 0 && !Mentions(row.City, place) && !Mentions(row.TouristZoneName, place)
                && !Mentions(row.TouristZoneSlug, place)) continue;
            return past
                ? new($"Đơn đã trả phòng · Lần gần nhất bạn ở {row.Name}, trả phòng ngày {row.CheckOutDate:dd/MM/yyyy}.", row.Id)
                : new($"Đơn sắp tới · {row.Name} đã xác nhận, nhận phòng ngày {row.CheckInDate:dd/MM/yyyy}.", row.Id);
        }
        return past
            ? new("Đơn đã trả phòng · Chưa tìm thấy lần lưu trú đã hoàn tất phù hợp trong tài khoản của bạn.")
            : new("Đơn sắp tới · Chưa tìm thấy đơn đã xác nhận phù hợp. Bạn có thể kiểm tra mục Đặt phòng của tôi.");
    }

    private static string Words(string? value) =>
        Regex.Replace(VietnameseTextNormalizer.Normalize(value), @"[^a-z0-9]+", " ").Trim();

    private static bool Mentions(string? value, string place) =>
        (" " + Words(value) + " ").Contains(" " + place + " ", StringComparison.Ordinal);

    private string FindPlace(string question)
    {
        var query = " " + Words(question) + " ";
        var names = locations.GetTouristZones().Select(z => Words(z.Name))
            .Concat(locations.GetProvinces().Select(p => Regex.Replace(Words(p.Name), @"^(tinh |thanh pho |tp )", "")));
        return names.Where(n => n.Length > 0 && query.Contains(" " + n + " ", StringComparison.Ordinal))
            .MaxBy(n => n.Length) ?? string.Empty;
    }

    private async Task<string> PreviousQuestionAsync(Guid user, string question, CancellationToken ct)
    {
        var q = VietnameseTextNormalizer.Normalize(question);
        var hotel = q.Contains("khach san") || q.Contains("phong") || q.Contains("cho o");
        var landmark = locations.FindLandmark(question);
        var normalizedPlace = landmark is null ? string.Empty
            : (landmark.Aliases ?? []).Append(landmark.Name).Select(Words)
                .Where(n => n.Length > 2 && Mentions(question, n)).MaxBy(n => n.Length) ?? string.Empty;
        if (normalizedPlace.Length == 0) normalizedPlace = FindPlace(question);
        var now = clock.GetUtcNow().UtcDateTime;
        var rows = db.Set<GuestMessage>().AsNoTracking()
            .Where(m => m.Conversation.GuestUserId == user && m.Conversation.ExpiresAt > now &&
                !m.IsAssistant && !m.IsPersonal)
            .OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Turn).ThenBy(m => m.Id)
            .Select(m => new { m.Content, m.Conversation.ExpiresAt })
            .AsAsyncEnumerable();
        await foreach (var row in rows.WithCancellation(ct))
        {
            if (row.ExpiresAt <= clock.GetUtcNow().UtcDateTime) continue;
            var text = VietnameseTextNormalizer.Normalize(row.Content);
            if (hotel && !(text.Contains("khach san") || text.Contains("phong") || text.Contains("cho o") || text.Contains("hotel"))) continue;
            if (normalizedPlace.Length > 0 && !Mentions(row.Content, normalizedPlace)) continue;
            if (text == "ok" || DestinationAdvice.IsSmallTalk(row.Content)) continue;
            // Keep this quotation ephemeral. Its source can be deleted independently.
            return $"Tin nhắn của bạn · “{row.Content}” Đây là nội dung đã hỏi, chưa xác nhận bạn đã lưu trú.";
        }
        return "Tin nhắn của bạn · Chưa tìm thấy câu hỏi phù hợp trong lịch sử còn lưu.";
    }
}
