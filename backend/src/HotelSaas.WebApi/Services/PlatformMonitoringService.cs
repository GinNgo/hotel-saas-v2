using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.WebApi.Middleware;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;

namespace HotelSaas.WebApi.Services;

/// <summary>
/// Aggregates real-time infrastructure health probes, 4-tier Clean Architecture correlation traces
/// (merging Loki logs with in-process telemetry), HTTP latency percentiles, SePay, Gemini AI,
/// pending SaaS subscription payments, and security audit logs for SuperAdmin monitoring.
/// </summary>
public sealed class PlatformMonitoringService : IPlatformMonitoringService
{
    private const string CacheProbeKey = "__platform_monitoring_health_probe__";

    private static readonly Regex HttpMethodPathRegex = new(
        @"(?:\bHTTP(?:\s+Payload)?|\bon)\s+(?<method>GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(?<path>/[^\s\]\[""',;]+)",
        RegexOptions.IgnoreCase | RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private static readonly Regex StatusCodeInMessageRegex = new(
        @"\bresponded\s+(?<code>\d{3})\b",
        RegexOptions.IgnoreCase | RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private readonly IApplicationDbContext _context;
    private readonly IObservabilityControlService _observabilityControl;
    private readonly IPlatformTelemetryStore _telemetryStore;
    private readonly IConfiguration _configuration;
    private readonly IMemoryCache? _memoryCache;
    private readonly IFirebaseAuthService? _firebaseAuthService;

    public PlatformMonitoringService(
        IApplicationDbContext context,
        IObservabilityControlService observabilityControl,
        IPlatformTelemetryStore telemetryStore,
        IConfiguration configuration,
        IMemoryCache? memoryCache = null,
        IFirebaseAuthService? firebaseAuthService = null)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _observabilityControl = observabilityControl ?? throw new ArgumentNullException(nameof(observabilityControl));
        _telemetryStore = telemetryStore ?? throw new ArgumentNullException(nameof(telemetryStore));
        _configuration = configuration ?? throw new ArgumentNullException(nameof(configuration));
        _memoryCache = memoryCache;
        _firebaseAuthService = firebaseAuthService;
    }

    public async Task<PlatformMonitoringHealthDto> GetHealthAsync(CancellationToken cancellationToken = default)
    {
        var checkedAtUtc = DateTime.UtcNow;

        var postgresProbe = await ProbePostgresAsync(cancellationToken);
        var cacheProbe = ProbeMemoryCache();
        var firebaseProbe = ProbeFirebase();
        var smtpProbe = ProbeSmtp();
        var sepayProbe = await ProbeSepayAsync(checkedAtUtc, cancellationToken);
        var stackStatus = await _observabilityControl.GetStackStatusAsync(cancellationToken);

        var services = new List<PlatformServiceHealthDto>
        {
            postgresProbe,
            cacheProbe,
            firebaseProbe,
            smtpProbe,
            sepayProbe
        };

        var overallStatus = ResolveOverallHealthStatus(services);

        return new PlatformMonitoringHealthDto(
            CheckedAtUtc: checkedAtUtc,
            OverallStatus: overallStatus,
            Services: services,
            ObservabilityStack: stackStatus);
    }

    public async Task<PlatformMonitoringTraceResultDto> GetTracesAsync(
        string? correlationId = null,
        string? level = null,
        int minutes = 120,
        int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var checkedAtUtc = DateTime.UtcNow;
        var clampedMinutes = Math.Clamp(minutes, 5, 1440);
        var clampedLimit = Math.Clamp(limit, 1, 200);
        var corrFilter = string.IsNullOrWhiteSpace(correlationId) ? null : correlationId.Trim();
        var levelFilter = string.IsNullOrWhiteSpace(level) ? null : level.Trim();

        LokiLogQueryResultDto lokiResult;
        try
        {
            lokiResult = await _observabilityControl.QueryLokiLogsAsync(
                levelFilter,
                corrFilter,
                clampedMinutes,
                Math.Min(200, clampedLimit * 4),
                cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception)
        {
            lokiResult = new LokiLogQueryResultDto(
                Available: false,
                ErrorMessage: "Không thể truy vấn dữ liệu log từ Loki.",
                Query: string.Empty,
                WindowMinutes: clampedMinutes,
                TotalReturned: 0,
                Entries: Array.Empty<LokiLogEntryDto>());
        }

        var mergedEvents = new List<PlatformTelemetryEvent>();

        // 1. Add in-process events (already scrubbed on ingestion, filtered cleanly)
        var inProcessEvents = _telemetryStore.GetRecentEvents(clampedMinutes, corrFilter, levelFilter);
        mergedEvents.AddRange(inProcessEvents);

        // 2. Merge Loki log entries
        if (lokiResult.Available && lokiResult.Entries.Count > 0)
        {
            foreach (var entry in lokiResult.Entries)
            {
                if (string.IsNullOrWhiteSpace(entry.CorrelationId) || entry.CorrelationId == "-")
                {
                    continue;
                }

                var scrubbedCorr = PlatformTelemetryStore.CapLength(
                    PlatformTelemetryStore.ScrubSensitiveText(entry.CorrelationId.Trim()),
                    64);

                if (corrFilter != null &&
                    !scrubbedCorr.Contains(corrFilter, StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                var scrubbedMsg = PlatformTelemetryStore.CapLength(
                    PlatformTelemetryStore.ScrubSensitiveText(entry.Message),
                    500);
                var scrubbedErrorCode = string.IsNullOrWhiteSpace(entry.ErrorCode)
                    ? null
                    : PlatformTelemetryStore.CapLength(
                        PlatformTelemetryStore.ScrubSensitiveText(entry.ErrorCode),
                        64);

                var (method, rawPath) = ExtractMethodAndPath(entry.Message);
                var scrubbedPath = string.IsNullOrWhiteSpace(rawPath)
                    ? null
                    : PlatformTelemetryStore.CapLength(PlatformTelemetryStore.ScrubSensitiveText(rawPath), 200);

                var statusCode = entry.StatusCode ?? ExtractStatusCode(entry.Message);
                var normalizedLevel = NormalizeLevel(entry.Level);

                if (levelFilter != null && !MatchesFilterLevel(normalizedLevel, levelFilter))
                {
                    continue;
                }

                var (tierNumber, source) = ClassifyLokiEntryTier(entry, statusCode, scrubbedErrorCode, scrubbedMsg);

                var candidate = new PlatformTelemetryEvent(
                    TimestampUtc: DateTime.SpecifyKind(entry.TimestampUtc, DateTimeKind.Utc),
                    CorrelationId: scrubbedCorr,
                    TierNumber: tierNumber,
                    Level: normalizedLevel,
                    Source: source,
                    ErrorCode: scrubbedErrorCode,
                    Message: scrubbedMsg,
                    HttpMethod: method,
                    Path: scrubbedPath,
                    StatusCode: statusCode,
                    ElapsedMs: entry.ElapsedMs);

                if (!IsNearDuplicateEvent(mergedEvents, candidate))
                {
                    mergedEvents.Add(candidate);
                }
            }
        }

        var traces = mergedEvents
            .GroupBy(e => e.CorrelationId, StringComparer.OrdinalIgnoreCase)
            .Select(BuildTraceDto)
            .OrderByDescending(t => t.LastEventAtUtc)
            .Take(clampedLimit)
            .ToList();

        return new PlatformMonitoringTraceResultDto(
            CheckedAtUtc: checkedAtUtc,
            LokiAvailable: lokiResult.Available,
            LokiError: lokiResult.ErrorMessage,
            WindowMinutes: clampedMinutes,
            TotalTraces: traces.Count,
            Traces: traces);
    }

    public async Task<PlatformMonitoringOverviewDto> GetOverviewAsync(
        int minutes = 60,
        CancellationToken cancellationToken = default)
    {
        var checkedAtUtc = DateTime.UtcNow;
        var clampedMinutes = Math.Clamp(minutes, 5, 1440);
        var since24h = checkedAtUtc.AddHours(-24);

        var httpSummary = SystemMetricsRegistry.GetHttpSummarySnapshot();
        var sepaySummary = await BuildSepaySummaryAsync(since24h, cancellationToken);
        var aiSummary = await BuildAiSummaryAsync(since24h, cancellationToken);
        var pendingSubscriptions = await BuildPendingSubscriptionPaymentsAsync(cancellationToken);
        var auditLogs = await BuildRecentSecurityAuditLogsAsync(cancellationToken);

        return new PlatformMonitoringOverviewDto(
            CheckedAtUtc: checkedAtUtc,
            WindowMinutes: clampedMinutes,
            HttpSummary: httpSummary,
            SepaySummary: sepaySummary,
            AiSummary: aiSummary,
            PendingSubscriptionPayments: pendingSubscriptions,
            RecentSecurityAuditLogs: auditLogs);
    }

    private async Task<PlatformServiceHealthDto> ProbePostgresAsync(CancellationToken cancellationToken)
    {
        var sw = Stopwatch.StartNew();
        try
        {
            if (_context is DbContext efDb)
            {
                var canConnect = await efDb.Database.CanConnectAsync(cancellationToken);
                sw.Stop();
                return canConnect
                    ? new PlatformServiceHealthDto("postgres", "PostgreSQL 17", "healthy", sw.ElapsedMilliseconds, "Kết nối PostgreSQL thành công")
                    : new PlatformServiceHealthDto("postgres", "PostgreSQL 17", "down", sw.ElapsedMilliseconds, "Không thể kết nối cơ sở dữ liệu PostgreSQL");
            }

            // Fallback probe for non-DbContext test stubs implementing IApplicationDbContext
            _ = await _context.Tenants.IgnoreQueryFilters().AsNoTracking().Take(1).ToListAsync(cancellationToken);
            sw.Stop();
            return new PlatformServiceHealthDto("postgres", "PostgreSQL 17", "healthy", sw.ElapsedMilliseconds, "Truy vấn PostgreSQL thành công");
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (NotImplementedException)
        {
            sw.Stop();
            return new PlatformServiceHealthDto("postgres", "PostgreSQL 17", "degraded", sw.ElapsedMilliseconds, "DbContext stub chưa triển khai kết nối thực");
        }
        catch (Exception)
        {
            sw.Stop();
            return new PlatformServiceHealthDto("postgres", "PostgreSQL 17", "down", sw.ElapsedMilliseconds, "Không thể kết nối cơ sở dữ liệu PostgreSQL");
        }
    }

    private PlatformServiceHealthDto ProbeMemoryCache()
    {
        if (_memoryCache is null)
        {
            return new PlatformServiceHealthDto("cache", "Bộ nhớ đệm Cache", "unconfigured", 0, "IMemoryCache chưa được đăng ký trong DI");
        }

        var sw = Stopwatch.StartNew();
        try
        {
            var probeValue = Guid.NewGuid().ToString("N");
            _memoryCache.Set(CacheProbeKey, probeValue, TimeSpan.FromSeconds(5));
            var hit = _memoryCache.TryGetValue(CacheProbeKey, out string? readValue) &&
                      string.Equals(readValue, probeValue, StringComparison.Ordinal);
            _memoryCache.Remove(CacheProbeKey);
            sw.Stop();

            return hit
                ? new PlatformServiceHealthDto("cache", "Bộ nhớ đệm Cache", "healthy", sw.ElapsedMilliseconds, "IMemoryCache đọc/ghi bình thường")
                : new PlatformServiceHealthDto("cache", "Bộ nhớ đệm Cache", "degraded", sw.ElapsedMilliseconds, "IMemoryCache không phản hồi giá trị kiểm thử");
        }
        catch (Exception)
        {
            sw.Stop();
            return new PlatformServiceHealthDto("cache", "Bộ nhớ đệm Cache", "down", sw.ElapsedMilliseconds, "Lỗi kiểm tra IMemoryCache");
        }
    }

    private PlatformServiceHealthDto ProbeFirebase()
    {
        var sw = Stopwatch.StartNew();
        try
        {
            if (_firebaseAuthService is null)
            {
                sw.Stop();
                return new PlatformServiceHealthDto("firebase", "Firebase Admin", "down", sw.ElapsedMilliseconds, "IFirebaseAuthService chưa được đăng ký");
            }

            var configuredPath = _configuration["Firebase:CredentialsPath"]
                ?? _configuration["FIREBASE_CONFIG_PATH"]
                ?? Environment.GetEnvironmentVariable("FIREBASE_CONFIG_PATH")
                ?? Environment.GetEnvironmentVariable("GOOGLE_APPLICATION_CREDENTIALS");

            var hasInlineJson = !string.IsNullOrWhiteSpace(_configuration["Firebase:CredentialsJson"]) ||
                                !string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("FIREBASE_CREDENTIALS_JSON"));

            var candidatePath = !string.IsNullOrWhiteSpace(configuredPath)
                ? configuredPath.Trim()
                : Path.Combine(Directory.GetCurrentDirectory(), "secrets", "firebase-adminsdk.json");

            var fileExistsAndNonEmpty = false;
            if (!string.IsNullOrWhiteSpace(candidatePath) && File.Exists(candidatePath))
            {
                try
                {
                    using var fs = new FileStream(candidatePath, FileMode.Open, FileAccess.Read, FileShare.Read);
                    fileExistsAndNonEmpty = fs.Length > 0;
                }
                catch (UnauthorizedAccessException)
                {
                    sw.Stop();
                    return new PlatformServiceHealthDto(
                        "firebase",
                        "Firebase Admin",
                        "degraded",
                        sw.ElapsedMilliseconds,
                        "Tệp FIREBASE_CONFIG_PATH không có quyền đọc bởi tiến trình API; đang dự phòng Google JWKS");
                }
            }

            sw.Stop();

            if (fileExistsAndNonEmpty || hasInlineJson)
            {
                var modeDetail = fileExistsAndNonEmpty
                    ? "Firebase Admin SDK sẵn sàng (tệp credentials hợp lệ)"
                    : "Firebase Admin SDK sẵn sàng (inline credentials)";
                return new PlatformServiceHealthDto("firebase", "Firebase Admin", "healthy", sw.ElapsedMilliseconds, modeDetail);
            }

            if (!string.IsNullOrWhiteSpace(configuredPath))
            {
                return new PlatformServiceHealthDto("firebase", "Firebase Admin", "degraded", sw.ElapsedMilliseconds, "Không tìm thấy hoặc rỗng tệp FIREBASE_CONFIG_PATH; đang dự phòng Google JWKS");
            }

            return new PlatformServiceHealthDto("firebase", "Firebase Admin", "unconfigured", sw.ElapsedMilliseconds, "Chưa cấu hình FIREBASE_CONFIG_PATH (dùng Google JWKS công khai)");
        }
        catch (Exception)
        {
            sw.Stop();
            return new PlatformServiceHealthDto("firebase", "Firebase Admin", "degraded", sw.ElapsedMilliseconds, "Không thể kiểm tra trạng thái tệp cấu hình Firebase");
        }
    }

    private PlatformServiceHealthDto ProbeSmtp()
    {
        var isEnabled = _configuration.GetValue("Smtp:Enabled", true);
        var rawHost = _configuration["Smtp:Host"];
        var host = string.IsNullOrWhiteSpace(rawHost) ? "smtp.gmail.com" : rawHost.Trim();
        var atIdx = host.LastIndexOf('@');
        if (atIdx >= 0 && atIdx + 1 < host.Length)
        {
            host = host[(atIdx + 1)..];
        }
        var safeHost = PlatformTelemetryStore.ScrubSensitiveText(host);
        var port = _configuration.GetValue("Smtp:Port", 587);

        if (!isEnabled)
        {
            return new PlatformServiceHealthDto("smtp", "Gmail SMTP", "unconfigured", 0, "SMTP đang tắt (Smtp:Enabled=false)");
        }

        var hasUsername = !string.IsNullOrWhiteSpace(_configuration["Smtp:Username"]);
        var hasPassword = !string.IsNullOrWhiteSpace(_configuration["Smtp:Password"]);

        if (hasUsername && hasPassword)
        {
            return new PlatformServiceHealthDto("smtp", "Gmail SMTP", "healthy", 0, $"{safeHost}:{port} (đã cấu hình xác thực)");
        }

        if (hasUsername || hasPassword)
        {
            return new PlatformServiceHealthDto("smtp", "Gmail SMTP", "degraded", 0, $"{safeHost}:{port} (thiếu username hoặc password)");
        }

        return new PlatformServiceHealthDto("smtp", "Gmail SMTP", "unconfigured", 0, $"{safeHost}:{port} (chưa cấu hình thông tin xác thực)");
    }

    private async Task<PlatformServiceHealthDto> ProbeSepayAsync(DateTime nowUtc, CancellationToken cancellationToken)
    {
        var hasApiKey = !string.IsNullOrWhiteSpace(_configuration["Payment:Sepay:ApiKey"]);
        var bankName = _configuration["Payment:Sepay:PlatformBankName"]?.Trim();
        var hasBankName = !string.IsNullOrWhiteSpace(bankName);
        var since24h = nowUtc.AddHours(-24);

        var sw = Stopwatch.StartNew();
        var count24h = 0;
        var dbQueryOk = true;
        try
        {
            count24h = await _context.Payments
                .IgnoreQueryFilters()
                .AsNoTracking()
                .CountAsync(
                    p => p.TransactionRef != null &&
                         p.TransactionRef.StartsWith("SEPAY-") &&
                         (p.PaidAtUtc ?? p.CreatedAtUtc) >= since24h,
                    cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (NotImplementedException)
        {
            dbQueryOk = false;
        }
        catch (Exception)
        {
            dbQueryOk = false;
        }
        sw.Stop();

        if (!hasApiKey && !hasBankName)
        {
            return new PlatformServiceHealthDto("sepay", "SePay Webhook", "unconfigured", sw.ElapsedMilliseconds, "Chưa cấu hình SePay API Key & ngân hàng nền tảng");
        }

        if (!hasApiKey || !hasBankName)
        {
            return new PlatformServiceHealthDto("sepay", "SePay Webhook", "degraded", sw.ElapsedMilliseconds, "Cấu hình SePay chưa đầy đủ (thiếu ApiKey hoặc PlatformBankName)");
        }

        var safeBank = PlatformTelemetryStore.ScrubSensitiveText(bankName);
        var detail = dbQueryOk
            ? $"{safeBank} · {count24h} giao dịch 24h"
            : $"{safeBank} · đã cấu hình";

        return new PlatformServiceHealthDto("sepay", "SePay Webhook", "healthy", sw.ElapsedMilliseconds, detail);
    }

    private static string ResolveOverallHealthStatus(IReadOnlyList<PlatformServiceHealthDto> services)
    {
        var postgres = services.FirstOrDefault(s => s.Key == "postgres");
        var cache = services.FirstOrDefault(s => s.Key == "cache");
        if (postgres?.Status == "down" || cache?.Status == "down")
        {
            return "down";
        }

        if (services.Any(s => s.Status is "down" or "degraded" or "unconfigured"))
        {
            return "degraded";
        }

        return "healthy";
    }

    private async Task<PlatformSepaySummaryDto> BuildSepaySummaryAsync(DateTime since24h, CancellationToken cancellationToken)
    {
        try
        {
            var payments = await _context.Payments
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(p => p.TransactionRef != null &&
                            p.TransactionRef.StartsWith("SEPAY-") &&
                            p.Status == PaymentStatus.Completed &&
                            (p.PaidAtUtc ?? p.CreatedAtUtc) >= since24h)
                .OrderByDescending(p => p.PaidAtUtc ?? p.CreatedAtUtc)
                .Select(p => new
                {
                    p.Id,
                    ConfirmationCode = p.Reservation != null ? p.Reservation.ConfirmationCode : "-",
                    p.Amount,
                    p.TransactionRef,
                    PaidAt = p.PaidAtUtc ?? p.CreatedAtUtc
                })
                .ToListAsync(cancellationToken);

            var recentItems = payments
                .Take(10)
                .Select(p => new PlatformSepayTransactionItemDto(
                    PaymentId: p.Id,
                    ConfirmationCode: string.IsNullOrWhiteSpace(p.ConfirmationCode) ? "-" : p.ConfirmationCode,
                    AmountVnd: p.Amount,
                    MaskedReference: MaskSepayReference(p.TransactionRef),
                    PaidAtUtc: DateTime.SpecifyKind(p.PaidAt, DateTimeKind.Utc)))
                .ToList();

            return new PlatformSepaySummaryDto(
                Recent24hCount: payments.Count,
                TotalAmount24hVnd: payments.Sum(p => p.Amount),
                RecentTransactions: recentItems);
        }
        catch (NotImplementedException)
        {
            return new PlatformSepaySummaryDto(0, 0m, Array.Empty<PlatformSepayTransactionItemDto>());
        }
    }

    private async Task<PlatformAiSummaryDto> BuildAiSummaryAsync(DateTime since24h, CancellationToken cancellationToken)
    {
        var configuredModel = _configuration["Gemini:Model"];
        if (string.IsNullOrWhiteSpace(configuredModel))
        {
            configuredModel = Environment.GetEnvironmentVariable("GEMINI_MODEL");
        }
        var modelName = string.IsNullOrWhiteSpace(configuredModel) ? "gemini-3.5-flash-lite" : configuredModel.Trim();

        try
        {
            var logs = await _context.AiUsageLogs
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(l => l.CreatedAtUtc >= since24h)
                .OrderByDescending(l => l.CreatedAtUtc)
                .Select(l => new
                {
                    l.Id,
                    l.Feature,
                    l.ModelUsed,
                    l.InputTokens,
                    l.OutputTokens,
                    l.DurationMs,
                    l.IsSuccess,
                    l.CreatedAtUtc
                })
                .ToListAsync(cancellationToken);

            var totalTokens = logs.Sum(l => (long)l.InputTokens + l.OutputTokens);
            var fallbackCount = logs.Count(l => IsFallbackLog(l.IsSuccess, l.ModelUsed));

            var recentLogs = logs
                .Take(10)
                .Select(l => new PlatformAiLogItemDto(
                    Id: l.Id,
                    Feature: l.Feature,
                    ModelUsed: l.ModelUsed,
                    Tokens: l.InputTokens + l.OutputTokens,
                    DurationMs: l.DurationMs,
                    IsFallback: IsFallbackLog(l.IsSuccess, l.ModelUsed),
                    CreatedAtUtc: DateTime.SpecifyKind(l.CreatedAtUtc, DateTimeKind.Utc)))
                .ToList();

            return new PlatformAiSummaryDto(
                ModelName: modelName,
                Calls24h: logs.Count,
                TotalTokens24h: totalTokens,
                FallbackCount24h: fallbackCount,
                RecentLogs: recentLogs);
        }
        catch (NotImplementedException)
        {
            return new PlatformAiSummaryDto(modelName, 0, 0L, 0, Array.Empty<PlatformAiLogItemDto>());
        }
    }

    private async Task<IReadOnlyList<PlatformPendingSubscriptionPaymentDto>> BuildPendingSubscriptionPaymentsAsync(
        CancellationToken cancellationToken)
    {
        try
        {
            var pendingPayments = await _context.SubscriptionPayments
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(p => p.Status == PaymentStatus.Pending)
                .OrderByDescending(p => p.CreatedAtUtc)
                .Take(20)
                .ToListAsync(cancellationToken);

            if (pendingPayments.Count == 0)
            {
                return Array.Empty<PlatformPendingSubscriptionPaymentDto>();
            }

            var tenantIds = pendingPayments.Select(p => p.TenantId).Distinct().ToList();
            var subIds = pendingPayments.Select(p => p.SubscriptionId).Distinct().ToList();

            var tenantNames = await _context.Tenants
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(t => tenantIds.Contains(t.Id))
                .ToDictionaryAsync(t => t.Id, t => t.Name, cancellationToken);

            var subscriptions = await _context.Subscriptions
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(s => subIds.Contains(s.Id))
                .ToDictionaryAsync(s => s.Id, cancellationToken);

            List<SubscriptionPlan> plans;
            try
            {
                plans = await _context.SubscriptionPlans
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .ToListAsync(cancellationToken);
            }
            catch (NotImplementedException)
            {
                plans = new List<SubscriptionPlan>();
            }

            var results = new List<PlatformPendingSubscriptionPaymentDto>(pendingPayments.Count);
            foreach (var p in pendingPayments)
            {
                subscriptions.TryGetValue(p.SubscriptionId, out var sub);
                var parsedTier = ParseUpgradeTargetTier(p.TransactionRef, p.InvoiceNumber) ?? sub?.Tier ?? SubscriptionTier.Pro;
                var tierName = ResolveTierDisplayName(parsedTier, plans);
                var tenantName = tenantNames.TryGetValue(p.TenantId, out var name) ? name : "Khách sạn đối tác";
                var referenceCode = !string.IsNullOrWhiteSpace(p.TransactionRef)
                    ? p.TransactionRef
                    : !string.IsNullOrWhiteSpace(p.InvoiceNumber)
                        ? p.InvoiceNumber
                        : p.Id.ToString("N")[..8].ToUpperInvariant();

                results.Add(new PlatformPendingSubscriptionPaymentDto(
                    PaymentId: p.Id,
                    TenantId: p.TenantId,
                    TenantName: tenantName,
                    TargetTier: (int)parsedTier,
                    TargetTierName: tierName,
                    AmountVnd: p.Amount,
                    ReferenceCode: referenceCode,
                    CreatedAtUtc: DateTime.SpecifyKind(p.CreatedAtUtc, DateTimeKind.Utc),
                    Status: p.Status.ToString()));
            }

            return results;
        }
        catch (NotImplementedException)
        {
            return Array.Empty<PlatformPendingSubscriptionPaymentDto>();
        }
    }

    private async Task<IReadOnlyList<PlatformSecurityAuditItemDto>> BuildRecentSecurityAuditLogsAsync(
        CancellationToken cancellationToken)
    {
        try
        {
            var logs = await _context.AuditLogs
                .IgnoreQueryFilters()
                .AsNoTracking()
                .OrderByDescending(a => a.CreatedAtUtc)
                .Take(15)
                .Select(a => new
                {
                    a.Id,
                    a.Action,
                    a.EntityName,
                    a.CreatedAtUtc
                })
                .ToListAsync(cancellationToken);

            return logs
                .Select(a => new PlatformSecurityAuditItemDto(
                    a.Id,
                    a.Action,
                    a.EntityName,
                    DateTime.SpecifyKind(a.CreatedAtUtc, DateTimeKind.Utc)))
                .ToList();
        }
        catch (NotImplementedException)
        {
            return Array.Empty<PlatformSecurityAuditItemDto>();
        }
    }

    private static PlatformTraceDto BuildTraceDto(IGrouping<string, PlatformTelemetryEvent> group)
    {
        var ordered = group.OrderBy(e => e.TimestampUtc).ToList();
        var startedAt = ordered[0].TimestampUtc;
        var lastEventAt = ordered[^1].TimestampUtc;

        var httpMethod = ordered.Select(e => e.HttpMethod).FirstOrDefault(m => !string.IsNullOrWhiteSpace(m) && m != "CLIENT")
                         ?? ordered.Select(e => e.HttpMethod).FirstOrDefault(m => !string.IsNullOrWhiteSpace(m));
        var path = ordered.Select(e => e.Path).FirstOrDefault(p => !string.IsNullOrWhiteSpace(p));
        var statusCode = ordered.Select(e => e.StatusCode).LastOrDefault(s => s.HasValue);
        var elapsedMs = ordered.Select(e => e.ElapsedMs).LastOrDefault(ms => ms.HasValue);

        var highestLevel = ordered
            .Select(e => e.Level)
            .OrderByDescending(GetLevelSeverityRank)
            .FirstOrDefault() ?? "Information";

        var tierDefs = new (int Number, string Key, string Label)[]
        {
            (1, "client", "Tầng 1: Client (Angular)"),
            (2, "controller", "Tầng 2: Controller / Middleware"),
            (3, "service", "Tầng 3: Service / Nghiệp vụ (CQRS)"),
            (4, "data", "Tầng 4: Data (EF Core / PostgreSQL)")
        };

        var tiers = new List<PlatformTraceTierDto>(4);
        foreach (var (number, key, label) in tierDefs)
        {
            var tierEvents = ordered
                .Where(e => e.TierNumber == number)
                .Select(e => new PlatformTraceEventDto(
                    TimestampUtc: e.TimestampUtc,
                    Level: e.Level,
                    Source: e.Source,
                    ErrorCode: e.ErrorCode,
                    Message: e.Message,
                    StatusCode: e.StatusCode,
                    ElapsedMs: e.ElapsedMs))
                .ToList();

            var tierStatus = ResolveTierStatus(tierEvents);
            tiers.Add(new PlatformTraceTierDto(
                TierNumber: number,
                TierKey: key,
                TierLabel: label,
                Status: tierStatus,
                EventCount: tierEvents.Count,
                Events: tierEvents));
        }

        // Identify the deepest root-cause tier with an error, or fallback to deepest warning tier
        var failedTierObj = tiers.LastOrDefault(t => t.Status == "error")
                            ?? tiers.LastOrDefault(t => t.Status == "warn");

        string? diagnosis = null;
        string? suggestedAction = null;
        if (failedTierObj != null)
        {
            var representativeEvent = failedTierObj.Events
                .OrderByDescending(e => GetLevelSeverityRank(e.Level))
                .FirstOrDefault();

            (diagnosis, suggestedAction) = BuildVietnameseDiagnosis(
                failedTierObj.TierNumber,
                representativeEvent?.ErrorCode,
                representativeEvent?.StatusCode ?? statusCode,
                representativeEvent?.Message,
                representativeEvent?.ElapsedMs ?? elapsedMs);
        }

        return new PlatformTraceDto(
            CorrelationId: group.Key,
            StartedAtUtc: startedAt,
            LastEventAtUtc: lastEventAt,
            HttpMethod: httpMethod,
            Path: path,
            StatusCode: statusCode,
            ElapsedMs: elapsedMs,
            HighestLevel: highestLevel,
            FailedTier: failedTierObj?.TierNumber,
            FailedTierLabel: failedTierObj?.TierLabel,
            VietnameseDiagnosis: diagnosis,
            SuggestedAction: suggestedAction,
            Tiers: tiers);
    }

    internal static (string Diagnosis, string SuggestedAction) BuildVietnameseDiagnosis(
        int tierNumber,
        string? errorCode,
        int? statusCode,
        string? message,
        double? elapsedMs)
    {
        var code = errorCode ?? string.Empty;
        var msg = message ?? string.Empty;

        if (tierNumber == 1)
        {
            if (statusCode == 0 ||
                msg.Contains("Failed to fetch", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("Http failure", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("NetworkError", StringComparison.OrdinalIgnoreCase))
            {
                return (
                    "Trình duyệt không thể kết nối tới máy chủ API (mất mạng, CORS hoặc backend tạm gián đoạn).",
                    "Kiểm tra trạng thái container backend, cấu hình CORS/Caddy trên VPS và đường truyền mạng phía khách.");
            }

            return (
                "Phát sinh ngoại lệ runtime tại ứng dụng Angular phía trình duyệt (Tầng 1 Client).",
                "Kiểm tra thông báo lỗi trên route Angular tương ứng, dữ liệu form hoặc phiên bản bundle frontend.");
        }

        if (tierNumber == 4)
        {
            if (code.Contains("RATE_OVERLAP", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("23P01", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("EXCLUDE", StringComparison.OrdinalIgnoreCase))
            {
                return (
                    "Vi phạm ràng buộc loại trừ PostgreSQL (23P01): khoảng thời gian hoặc bảng giá bị chồng lấn.",
                    "Điều chỉnh khoảng ngày hiệu lực giá phòng/đặt phòng hoặc kiểm tra khóa đồng thời.");
            }

            if (msg.Contains("23505", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("duplicate key", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("unique constraint", StringComparison.OrdinalIgnoreCase))
            {
                return (
                    "Xung đột khóa duy nhất PostgreSQL (23505) khi ghi dữ liệu.",
                    "Kiểm tra trùng lặp số phòng, mã loại phòng, mã giao dịch hoặc khóa idempotency.");
            }

            if (msg.Contains("timeout", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("57014", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("CanConnect", StringComparison.OrdinalIgnoreCase))
            {
                return (
                    "Lỗi kết nối hoặc quá thời gian thực thi truy vấn tại PostgreSQL 17.",
                    "Kiểm tra sức khỏe database server, connection pool Npgsql và các truy vấn chậm.");
            }

            return (
                "Lỗi truy xuất hoặc lưu trữ dữ liệu tại Tầng 4 Infrastructure (EF Core / PostgreSQL).",
                "Kiểm tra log chi tiết của PostgreSQL, migration và các ràng buộc toàn vẹn dữ liệu.");
        }

        if (tierNumber == 3)
        {
            if (code.Contains("OUTSTANDING_BALANCE", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("D23", StringComparison.OrdinalIgnoreCase))
            {
                return (
                    "Nghiệp vụ Check-out bị chặn theo quy tắc D23 vì hóa đơn/folio vẫn còn dư nợ chưa thanh toán.",
                    "Thu đủ phần công nợ còn lại hoặc xác nhận thanh toán bổ sung trước khi hoàn tất trả phòng.");
            }

            if (code.Contains("VALIDATION", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("FluentValidation", StringComparison.OrdinalIgnoreCase))
            {
                return (
                    "Dữ liệu đầu vào không hợp lệ theo bộ quy tắc kiểm định FluentValidation.",
                    "Kiểm tra lại các trường bắt buộc, định dạng ngày giờ hoặc giá trị số trên request.");
            }

            if (code.Contains("FIREBASE", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("Firebase", StringComparison.OrdinalIgnoreCase))
            {
                return (
                    "Lỗi xác thực OTP / ID Token thông qua dịch vụ Firebase Admin hoặc Google JWKS.",
                    "Kiểm tra tệp FIREBASE_CONFIG_PATH và khả năng kết nối tới Google Identity Platform.");
            }

            if (code.Contains("SMTP", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("SMTP", StringComparison.OrdinalIgnoreCase))
            {
                return (
                    "Lỗi gửi thư điện tử thông báo qua dịch vụ Gmail SMTP.",
                    "Kiểm tra lại Smtp:Username, App Password và kết nối STARTTLS tới cổng 587.");
            }

            if (code.Contains("GEMINI", StringComparison.OrdinalIgnoreCase) ||
                msg.Contains("Gemini", StringComparison.OrdinalIgnoreCase))
            {
                return (
                    "Yêu cầu Gemini AI gặp lỗi hoặc hết hạn mức; hệ thống chuyển sang rule-fallback.",
                    "Kiểm tra GEMINI_API_KEY, hạn mức token và độ trễ API Google Generative Language.");
            }

            return (
                "Lỗi xử lý nghiệp vụ trong Tầng 3 Application (MediatR Command / Query Handler).",
                "Đối chiếu mã lỗi nghiệp vụ và trạng thái bản ghi liên quan trước khi thực hiện lại.");
        }

        // Tier 2: Controller / Middleware
        if (string.Equals(code, "ERR_SEPAY_UNAUTHORIZED", StringComparison.OrdinalIgnoreCase))
        {
            return (
                "Webhook SePay bị từ chối xác thực (401) do thiếu hoặc sai Apikey / chữ ký HMAC-SHA256.",
                "Đối chiếu biến môi trường SEPAY_API_KEY trên Staging với cấu hình Webhook trên cổng SePay.");
        }

        if (code.Contains("CONTEXT_MISMATCH", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("PROPERTY_FORBIDDEN", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("TENANT_REQUIRED", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("TOKEN_TAMPERED", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("MEMBERSHIP_REVOKED", StringComparison.OrdinalIgnoreCase))
        {
            return (
                "Cổng bảo mật đa tầng (Multi-Tenant Isolation Gate) chặn yêu cầu do sai ngữ cảnh Tenant/Chi nhánh.",
                "Kiểm tra claims (tenantId, propertyId) trong JWT, header X-Tenant-Id/X-Property-Id và quyền chi nhánh.");
        }

        if (statusCode == 401 || string.Equals(code, "ERR_UNAUTHORIZED", StringComparison.OrdinalIgnoreCase))
        {
            return (
                "Yêu cầu bị từ chối xác thực (HTTP 401) do thiếu hoặc hết hạn JWT token.",
                "Đăng nhập lại hoặc làm mới access token qua /api/auth/refresh-token.");
        }

        if (statusCode == 403 || string.Equals(code, "ERR_FORBIDDEN", StringComparison.OrdinalIgnoreCase))
        {
            return (
                "Truy cập bị từ chối phân quyền RBAC hoặc rào cản SuperAdmin/Tenant (HTTP 403).",
                "Kiểm tra vai trò GlobalUserRole, quyền AccessRole hoặc SupportAccessGrant.");
        }

        if (statusCode == 429 || string.Equals(code, "ERR_RATE_LIMITED", StringComparison.OrdinalIgnoreCase))
        {
            return (
                "Yêu cầu vượt quá giới hạn tần suất cho phép (HTTP 429 Rate Limit).",
                "Kiểm tra IP nguồn gửi request liên tiếp hoặc điều chỉnh ngưỡng RateLimiting nếu là lưu lượng hợp lệ.");
        }

        if (elapsedMs >= 500d && (statusCode is null or < 400))
        {
            return (
                "Thời gian xử lý API chậm bất thường (>= 500ms) tại Tầng 2 WebApi.",
                "Kiểm tra truy vấn EF Core, độ trễ database hoặc tài nguyên CPU/RAM của container backend.");
        }

        return (
            "Lỗi tại Tầng 2 WebApi Controller hoặc Middleware xử lý yêu cầu.",
            "Kiểm tra route, tham số truy vấn và mã phản hồi HTTP trong trace log.");
    }

    private static (int TierNumber, string Source) ClassifyLokiEntryTier(
        LokiLogEntryDto entry,
        int? statusCode,
        string? errorCode,
        string message)
    {
        if (entry.Container.Contains("frontend", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(errorCode, "CLIENT_RUNTIME_ERROR", StringComparison.OrdinalIgnoreCase))
        {
            return (1, "AngularClient");
        }

        return PlatformTelemetryStore.ClassifyServerTier(statusCode, errorCode, null, message);
    }

    private static (string? Method, string? Path) ExtractMethodAndPath(string? message)
    {
        if (string.IsNullOrWhiteSpace(message))
        {
            return (null, null);
        }

        var match = HttpMethodPathRegex.Match(message);
        if (!match.Success)
        {
            return (null, null);
        }

        return (
            match.Groups["method"].Value.ToUpperInvariant(),
            match.Groups["path"].Value);
    }

    private static int? ExtractStatusCode(string? message)
    {
        if (string.IsNullOrWhiteSpace(message))
        {
            return null;
        }

        var match = StatusCodeInMessageRegex.Match(message);
        return match.Success && int.TryParse(match.Groups["code"].Value, NumberStyles.Integer, CultureInfo.InvariantCulture, out var code)
            ? code
            : null;
    }

    private static string ResolveTierStatus(IReadOnlyList<PlatformTraceEventDto> events)
    {
        if (events.Count == 0)
        {
            return "idle";
        }

        if (events.Any(e =>
                string.Equals(e.Level, "Error", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(e.Level, "Fatal", StringComparison.OrdinalIgnoreCase) ||
                e.StatusCode >= 500 ||
                e.StatusCode == 0))
        {
            return "error";
        }

        if (events.Any(e =>
                string.Equals(e.Level, "Warning", StringComparison.OrdinalIgnoreCase) ||
                e.StatusCode >= 400 ||
                e.ElapsedMs >= 500d))
        {
            return "warn";
        }

        return "ok";
    }

    private static string NormalizeLevel(string? level)
    {
        if (string.IsNullOrWhiteSpace(level))
        {
            return "Information";
        }

        return level.Trim().ToLowerInvariant() switch
        {
            "fatal" or "ftl" or "critical" => "Fatal",
            "error" or "err" => "Error",
            "warning" or "warn" or "wrn" => "Warning",
            "debug" or "dbg" => "Debug",
            "verbose" or "vrb" or "trace" => "Verbose",
            _ => "Information"
        };
    }

    private static int GetLevelSeverityRank(string? level) => NormalizeLevel(level) switch
    {
        "Fatal" => 5,
        "Error" => 4,
        "Warning" => 3,
        "Information" => 2,
        "Debug" => 1,
        _ => 0
    };

    private static bool MatchesFilterLevel(string normalizedLevel, string filterLevel)
    {
        if (string.Equals(filterLevel, "Error", StringComparison.OrdinalIgnoreCase))
        {
            return normalizedLevel is "Error" or "Fatal";
        }

        return string.Equals(normalizedLevel, filterLevel, StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsNearDuplicateEvent(
        IReadOnlyList<PlatformTelemetryEvent> existing,
        PlatformTelemetryEvent candidate)
    {
        foreach (var item in existing)
        {
            if (string.Equals(item.CorrelationId, candidate.CorrelationId, StringComparison.OrdinalIgnoreCase) &&
                item.TierNumber == candidate.TierNumber &&
                item.StatusCode == candidate.StatusCode &&
                string.Equals(item.ErrorCode, candidate.ErrorCode, StringComparison.OrdinalIgnoreCase) &&
                Math.Abs((item.TimestampUtc - candidate.TimestampUtc).TotalSeconds) <= 2.0)
            {
                return true;
            }
        }

        return false;
    }

    private static bool IsFallbackLog(bool isSuccess, string? modelUsed) =>
        !isSuccess || string.Equals(modelUsed, "rule-fallback", StringComparison.OrdinalIgnoreCase);

    private static string MaskSepayReference(string? rawRef)
    {
        if (string.IsNullOrWhiteSpace(rawRef))
        {
            return "SEPAY-****";
        }

        var trimmed = PlatformTelemetryStore.ScrubSensitiveText(rawRef.Trim());
        if (trimmed.Length <= 10)
        {
            return trimmed;
        }

        var suffix = trimmed[^4..];
        if (trimmed.StartsWith("SEPAY-", StringComparison.OrdinalIgnoreCase))
        {
            return $"SEPAY-****{suffix}";
        }

        return $"{trimmed[..4]}****{suffix}";
    }

    private static SubscriptionTier? ParseUpgradeTargetTier(string? transactionRef, string? invoiceNumber)
    {
        if (!string.IsNullOrWhiteSpace(transactionRef) &&
            transactionRef.StartsWith("SUB_", StringComparison.OrdinalIgnoreCase))
        {
            var parts = transactionRef.Split('_', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length >= 2 &&
                int.TryParse(parts[1], NumberStyles.Integer, CultureInfo.InvariantCulture, out var tierVal) &&
                Enum.IsDefined(typeof(SubscriptionTier), tierVal))
            {
                return (SubscriptionTier)tierVal;
            }
        }

        if (!string.IsNullOrWhiteSpace(invoiceNumber) &&
            invoiceNumber.StartsWith("INV-SUB-", StringComparison.OrdinalIgnoreCase))
        {
            var parts = invoiceNumber.Split('-', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length >= 4 &&
                int.TryParse(parts[3], NumberStyles.Integer, CultureInfo.InvariantCulture, out var tierVal) &&
                Enum.IsDefined(typeof(SubscriptionTier), tierVal))
            {
                return (SubscriptionTier)tierVal;
            }
        }

        return null;
    }

    private static string ResolveTierDisplayName(SubscriptionTier tier, IReadOnlyList<SubscriptionPlan> plans)
    {
        var matched = plans.FirstOrDefault(p =>
        {
            var code = p.Code?.Trim().ToUpperInvariant() ?? string.Empty;
            return tier switch
            {
                SubscriptionTier.Basic => code is "STARTER" or "BASIC",
                SubscriptionTier.Pro => code == "PRO",
                SubscriptionTier.Enterprise => code is "ENTERPRISE" or "ENT",
                _ => false
            };
        });

        if (!string.IsNullOrWhiteSpace(matched?.Name))
        {
            return matched.Name;
        }

        return tier switch
        {
            SubscriptionTier.Enterprise => "Enterprise",
            SubscriptionTier.Pro => "Pro",
            _ => "Starter"
        };
    }
}
