using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace HotelSaas.Application.Common.Interfaces;

public sealed record PlatformServiceHealthDto(
    string Key,
    string Name,
    string Status,
    long LatencyMs,
    string Details);

public sealed record PlatformMonitoringHealthDto(
    DateTime CheckedAtUtc,
    string OverallStatus,
    IReadOnlyList<PlatformServiceHealthDto> Services,
    ObservabilityStackStatusDto ObservabilityStack);

public sealed record PlatformTraceEventDto(
    DateTime TimestampUtc,
    string Level,
    string Source,
    string? ErrorCode,
    string Message,
    int? StatusCode,
    double? ElapsedMs);

public sealed record PlatformTraceTierDto(
    int TierNumber,
    string TierKey,
    string TierLabel,
    string Status,
    int EventCount,
    IReadOnlyList<PlatformTraceEventDto> Events);

public sealed record PlatformTraceDto(
    string CorrelationId,
    DateTime StartedAtUtc,
    DateTime LastEventAtUtc,
    string? HttpMethod,
    string? Path,
    int? StatusCode,
    double? ElapsedMs,
    string HighestLevel,
    int? FailedTier,
    string? FailedTierLabel,
    string? VietnameseDiagnosis,
    string? SuggestedAction,
    IReadOnlyList<PlatformTraceTierDto> Tiers);

public sealed record PlatformMonitoringTraceResultDto(
    DateTime CheckedAtUtc,
    bool LokiAvailable,
    string? LokiError,
    int WindowMinutes,
    int TotalTraces,
    IReadOnlyList<PlatformTraceDto> Traces);

public sealed record PlatformHttpSummaryDto(
    long TotalRequests,
    long Count2xx,
    long Count4xx,
    long Count429,
    long Count5xx,
    double AvgLatencyMs,
    double P95LatencyMs,
    double P99LatencyMs);

public sealed record PlatformSepayTransactionItemDto(
    Guid PaymentId,
    string ConfirmationCode,
    decimal AmountVnd,
    string MaskedReference,
    DateTime PaidAtUtc);

public sealed record PlatformSepaySummaryDto(
    int Recent24hCount,
    decimal TotalAmount24hVnd,
    IReadOnlyList<PlatformSepayTransactionItemDto> RecentTransactions);

public sealed record PlatformAiLogItemDto(
    Guid Id,
    string Feature,
    string ModelUsed,
    int Tokens,
    int DurationMs,
    bool IsFallback,
    DateTime CreatedAtUtc);

public sealed record PlatformAiSummaryDto(
    string ModelName,
    int Calls24h,
    long TotalTokens24h,
    int FallbackCount24h,
    IReadOnlyList<PlatformAiLogItemDto> RecentLogs);

public sealed record PlatformPendingSubscriptionPaymentDto(
    Guid PaymentId,
    Guid TenantId,
    string TenantName,
    int TargetTier,
    string TargetTierName,
    decimal AmountVnd,
    string ReferenceCode,
    DateTime CreatedAtUtc,
    string Status);

public sealed record PlatformSecurityAuditItemDto(
    Guid Id,
    string Action,
    string EntityName,
    DateTime CreatedAtUtc);

public sealed record PlatformMonitoringOverviewDto(
    DateTime CheckedAtUtc,
    int WindowMinutes,
    PlatformHttpSummaryDto HttpSummary,
    PlatformSepaySummaryDto SepaySummary,
    PlatformAiSummaryDto AiSummary,
    IReadOnlyList<PlatformPendingSubscriptionPaymentDto> PendingSubscriptionPayments,
    IReadOnlyList<PlatformSecurityAuditItemDto> RecentSecurityAuditLogs);

public sealed record ReportClientErrorRequest(
    string? CorrelationId = null,
    string? Route = null,
    string? ErrorCode = null,
    int? HttpStatus = null,
    string? Message = null,
    DateTime? ClientTimestampUtc = null);

public sealed record ReportClientErrorResponse(
    bool Accepted,
    string CorrelationId);

/// <summary>
/// Provides real-time 4-tier platform health, distributed correlation tracing, and operational overview
/// telemetry for SuperAdmin monitoring.
/// </summary>
public interface IPlatformMonitoringService
{
    Task<PlatformMonitoringHealthDto> GetHealthAsync(CancellationToken cancellationToken = default);

    Task<PlatformMonitoringTraceResultDto> GetTracesAsync(
        string? correlationId = null,
        string? level = null,
        int minutes = 120,
        int limit = 50,
        CancellationToken cancellationToken = default);

    Task<PlatformMonitoringOverviewDto> GetOverviewAsync(
        int minutes = 60,
        CancellationToken cancellationToken = default);
}
