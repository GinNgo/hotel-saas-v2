using System.Globalization;
using System.Text.Json;
using HotelSaas.Application.Ai.Common;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reports.Common;
using HotelSaas.Application.Reports.DTOs;
using HotelSaas.Application.Reports.Queries.GetPmsKpi;
using MediatR;

namespace HotelSaas.Application.Reports.Queries.GetAiRevenueSummary;

/// <summary>
/// Aggregates scoped reservations and renders a Vietnamese analysis using only the calculated metrics.
/// </summary>
public sealed class GetAiRevenueSummaryQueryHandler(
    IApplicationDbContext context,
    ICurrentUserContext currentUser,
    IGeminiAiClient? gemini = null) : IRequestHandler<GetAiRevenueSummaryQuery, AiRevenueSummaryDto>
{
    private static readonly CultureInfo Vietnamese = CultureInfo.GetCultureInfo("vi-VN");

    /// <inheritdoc />
    public async Task<AiRevenueSummaryDto> Handle(
        GetAiRevenueSummaryQuery request,
        CancellationToken cancellationToken)
    {
        var tenantId = ReportScopeHelper.EnsureTenantId(currentUser);
        var propertyId = ReportScopeHelper.ResolveScopedPropertyId(currentUser, request.PropertyId);
        var excludedPropertyIds = currentUser.ExcludedPropertyIds.ToArray();
        if (propertyId.HasValue && excludedPropertyIds.Contains(propertyId.Value))
        {
            throw new ForbiddenException("ERR_PROPERTY_FORBIDDEN", "Bạn không có quyền xem báo cáo của chi nhánh này.");
        }

        var today = AiHelper.GetVietnamToday();
        var from = request.FromDate ?? today.AddDays(-29);
        var to = request.ToDate ?? today;
        var days = to.DayNumber - from.DayNumber + 1;
        if (days <= 0 || days > from.DayNumber)
        {
            throw new BadRequestException("ERR_INVALID_DATE_RANGE", "Khoảng thời gian thống kê hoặc kỳ so sánh không hợp lệ.");
        }

        var previousFrom = from.AddDays(-days);
        var query = new GetPmsKpiQuery(from, to, propertyId, request.RoomTypeId);
        var current = ToMetrics(await PeriodKpis.LoadAsync(context, currentUser, query, cancellationToken));
        var previous = ToMetrics(await PeriodKpis.LoadAsync(context, currentUser,
            query with { FromDate = previousFrom, ToDate = from.AddDays(-1) }, cancellationToken));
        var change = new AiRevenuePercentageChangeDto(
            Change(current.Revenue, previous.Revenue),
            Change(current.Occupancy, previous.Occupancy),
            Change(current.Adr, previous.Adr),
            Change(current.RevPar, previous.RevPar),
            Change(current.Bookings, previous.Bookings),
            Change(current.CancellationRate, previous.CancellationRate));

        var comparison = new AiRevenueComparisonDto(previous, change);
        var actions = GetActions(current, previous);
        var summary = CreateSummary(from, to, current, comparison, actions.Values.ToArray());
        if (!request.Prioritize || gemini?.IsAvailable != true || actions.Count < 2)
        {
            return summary;
        }

        // Only categorical trends leave the server. No identifiers, dates, amounts or free text.
        static string Trend(decimal now, decimal before) => now == before ? "flat" : now > before ? "up" : "down";
        var trends = JsonSerializer.Serialize(new
        {
            revenue = Trend(current.Revenue, previous.Revenue),
            occupancy = Trend(current.Occupancy, previous.Occupancy),
            adr = Trend(current.Adr, previous.Adr),
            revPar = Trend(current.RevPar, previous.RevPar),
            bookings = Trend(current.Bookings, previous.Bookings),
            cancellations = Trend(current.CancellationRate, previous.CancellationRate)
        });
        var schema = JsonSerializer.SerializeToElement(new
        {
            type = "OBJECT",
            properties = new { priority = new { type = "STRING", @enum = actions.Keys.ToArray() } },
            required = new[] { "priority" }
        });
        var call = await gemini.GenerateStructuredJsonAsync<PrioritySelection>(new GeminiStructuredRequest(
            "Choose the single most relevant hotel management action from the allowed codes based on changes vs the previous period. Prefer addressing deteriorating KPIs. Return only the required JSON.",
            trends, schema), cancellationToken);
        var code = call.Value?.Priority;
        var accepted = call.Success && code != null && actions.ContainsKey(code) && !string.IsNullOrWhiteSpace(call.ModelUsed);
        await AiHelper.TryRecordAiUsageAsync(context, currentUser, tenantId, "RevenuePriority",
            "Select priority", accepted ? code! : "fallback", accepted ? call.ModelUsed : "deterministic",
            cancellationToken, call.InputTokens, call.OutputTokens, call.DurationMs, accepted);
        return accepted ? summary with
        {
            Recommendations = actions.OrderByDescending(action => action.Key == code).Select(action => action.Value).ToArray(),
            IsFallback = false,
            ModelUsed = call.ModelUsed
        } : summary;
    }

    private sealed record PrioritySelection(string? Priority);

    private static AiRevenueMetricsDto ToMetrics(PmsKpiDto period) =>
        new(period.TotalRevenue, (decimal)period.OccupancyRate, period.AverageDailyRate.GetValueOrDefault(),
            period.RevPAR.GetValueOrDefault(), period.TotalBookings, (decimal)period.CancellationRate);

    private static decimal? Change(decimal current, decimal previous) =>
        previous == 0 ? null : Math.Round((current - previous) * 100m / previous, 1);

    private static AiRevenueSummaryDto CreateSummary(
        DateOnly from, DateOnly to, AiRevenueMetricsDto metrics, AiRevenueComparisonDto comparison,
        IReadOnlyList<string> recommendations)
    {
        var period = string.Create(Vietnamese, $"{from:dd/MM/yyyy}–{to:dd/MM/yyyy}");
        var summary = metrics.Bookings == 0
            ? $"Kỳ {period} chưa ghi nhận đơn đặt phòng đủ điều kiện tính doanh thu."
            : string.Create(Vietnamese,
                $"Kỳ {period} ghi nhận {metrics.Bookings:N0} đơn đặt phòng với doanh thu {metrics.Revenue:N0} ₫.");
        var revenueChange = comparison.PercentageChange.Revenue;
        var highlights = new[]
        {
            revenueChange.HasValue
                ? string.Create(Vietnamese, $"Doanh thu thay đổi {revenueChange.Value:+0.0;-0.0;0.0}% so với kỳ trước.")
                : "Doanh thu kỳ trước bằng 0 nên chưa có tỷ lệ chênh lệch.",
            string.Create(Vietnamese,
                $"Công suất phòng đạt {metrics.Occupancy:N1}%, ADR đạt {metrics.Adr:N0} ₫ và RevPAR đạt {metrics.RevPar:N0} ₫."),
            string.Create(Vietnamese, $"Tỷ lệ hủy đặt phòng là {metrics.CancellationRate:N1}%.")
        };

        return new AiRevenueSummaryDto(summary, highlights, recommendations, metrics, comparison, "deterministic", true);
    }

    private static Dictionary<string, string> GetActions(AiRevenueMetricsDto metrics, AiRevenueMetricsDto previous)
    {
        var actions = new Dictionary<string, string>();
        if (metrics.CancellationRate > previous.CancellationRate)
        {
            actions.Add("review_cancellations", "Rà soát lý do hủy và thời hạn đặt cọc của các đơn trong kỳ.");
        }
        if (metrics.Bookings == 0)
        {
            actions.Add("check_distribution", "Kiểm tra lịch mở bán và tình trạng hiển thị phòng trên các kênh đặt phòng.");
            return actions;
        }
        if (metrics.Occupancy < previous.Occupancy)
        {
            actions.Add("recover_occupancy", "Tìm các ngày có công suất giảm và kiểm tra số phòng còn mở bán theo từng kênh.");
        }
        if (metrics.Adr < previous.Adr)
        {
            actions.Add("review_discounts", "Đối chiếu giá bán sau ưu đãi theo hạng phòng để tìm nguyên nhân giá bình quân giảm.");
        }
        if (metrics.Bookings < previous.Bookings)
        {
            actions.Add("check_booking_channels", "So sánh lượt đặt theo kênh và kiểm tra ngày ngừng nhận đặt phòng.");
        }
        if (actions.Count == 0)
        {
            actions.Add("check_room_mix", "So sánh doanh thu từng hạng phòng để xác định hạng đóng góp nhiều nhất.");
        }
        actions.Add("monitor_revpar", "Theo dõi công suất và RevPAR theo ngày trước khi điều chỉnh giá phòng.");
        return actions;
    }
}
