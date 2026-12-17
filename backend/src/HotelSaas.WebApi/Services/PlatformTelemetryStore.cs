using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using HotelSaas.Application.Common.Interfaces;

namespace HotelSaas.WebApi.Services;

public sealed record PlatformTelemetryEvent(
    DateTime TimestampUtc,
    string CorrelationId,
    int TierNumber,
    string Level,
    string Source,
    string? ErrorCode,
    string Message,
    string? HttpMethod,
    string? Path,
    int? StatusCode,
    double? ElapsedMs);

/// <summary>
/// Thread-safe bounded in-memory telemetry buffer for Tier-1 client errors and in-process HTTP diagnostics,
/// ensuring 4-tier tracing operates seamlessly both with Loki on Staging and in isolated unit/dev environments.
/// </summary>
public interface IPlatformTelemetryStore
{
    void RecordHttpEvent(
        DateTime timestampUtc,
        string correlationId,
        string method,
        string path,
        int statusCode,
        double elapsedMs,
        string? errorCode,
        string? exceptionType = null,
        string? exceptionMessage = null);

    string RecordClientError(ReportClientErrorRequest request);

    IReadOnlyList<PlatformTelemetryEvent> GetRecentEvents(
        int minutes,
        string? correlationId = null,
        string? level = null);
}

public sealed class PlatformTelemetryStore : IPlatformTelemetryStore
{
    private const int MaxEvents = 2000;
    private const string Redacted = "[REDACTED]";

    private static readonly Regex AuthSchemeTokenRegex = new(
        @"\b(Bearer|Apikey)\s+[A-Za-z0-9\-_\.=+/]+",
        RegexOptions.IgnoreCase | RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private static readonly Regex JwtRegex = new(
        @"\beyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\b",
        RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private static readonly Regex SensitiveKeyValueRegex = new(
        @"(?<key>lookupToken|access_token|accessToken|refresh_token|refreshToken|idToken|id_token|apiKey|api_key|secret|password|passwd|pinCode|doorPin|smartLockPin|pin|cccd|idNumber|identityNumber|bankAccount|accountNumber|cardNumber|cvv)\s*(?<sep>[=:])\s*[""']?(?<val>[^""'\s&,;}\]]+)[""']?",
        RegexOptions.IgnoreCase | RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private static readonly Regex PinLabelRegex = new(
        @"\b(?<label>(?:mã\s*)?pin(?:\s*code)?)\s*[:=#-]?\s*\d{4,8}\b",
        RegexOptions.IgnoreCase | RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private static readonly Regex EmailRegex = new(
        @"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}",
        RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private static readonly Regex VnPhoneRegex = new(
        @"(?<!\d)(?:\+?84|0)(?:3|5|7|8|9)(?:[\s.\-]?\d){8}(?!\d)",
        RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private static readonly Regex LongNumericSecretRegex = new(
        @"(?<![0-9a-fA-F\-])\d{9,19}(?![0-9a-fA-F\-])",
        RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private readonly object _sync = new();
    private readonly Queue<PlatformTelemetryEvent> _events = new(MaxEvents);

    /// <summary>
    /// Redacts PII and secrets (emails, VN phones, Bearer/Apikey tokens, JWTs, lookupTokens, PINs, CCCD, bank numbers)
    /// from telemetry strings before storage or exposure.
    /// </summary>
    public static string ScrubSensitiveText(string? input)
    {
        if (string.IsNullOrEmpty(input))
        {
            return string.Empty;
        }

        var result = AuthSchemeTokenRegex.Replace(input, "$1 " + Redacted);
        result = JwtRegex.Replace(result, Redacted);
        result = SensitiveKeyValueRegex.Replace(result, "${key}${sep}" + Redacted);
        result = PinLabelRegex.Replace(result, "${label}: " + Redacted);
        result = EmailRegex.Replace(result, Redacted);
        result = VnPhoneRegex.Replace(result, Redacted);
        result = LongNumericSecretRegex.Replace(result, Redacted);
        return result;
    }

    public static string CapLength(string? input, int maxLength)
    {
        if (string.IsNullOrEmpty(input))
        {
            return string.Empty;
        }

        return input.Length <= maxLength ? input : input[..maxLength];
    }

    public void RecordHttpEvent(
        DateTime timestampUtc,
        string correlationId,
        string method,
        string path,
        int statusCode,
        double elapsedMs,
        string? errorCode,
        string? exceptionType = null,
        string? exceptionMessage = null)
    {
        var safeCorrId = string.IsNullOrWhiteSpace(correlationId)
            ? $"req-{Guid.NewGuid():N}"
            : CapLength(ScrubSensitiveText(correlationId.Trim()), 64);

        var safeMethod = string.IsNullOrWhiteSpace(method) ? "GET" : CapLength(method.Trim().ToUpperInvariant(), 16);
        var safePath = CapLength(ScrubSensitiveText(path), 200);
        var safeErrorCode = string.IsNullOrWhiteSpace(errorCode)
            ? null
            : CapLength(ScrubSensitiveText(errorCode.Trim()), 64);

        var level = statusCode >= 500 || !string.IsNullOrWhiteSpace(exceptionType)
            ? "Error"
            : statusCode >= 400 || elapsedMs >= 500d
                ? "Warning"
                : "Information";

        var (tier, source) = ClassifyServerTier(statusCode, safeErrorCode, exceptionType, exceptionMessage);

        var rawMessage = !string.IsNullOrWhiteSpace(exceptionMessage)
            ? $"HTTP {safeMethod} {safePath} -> {statusCode} ({safeErrorCode ?? exceptionType}): {exceptionMessage}"
            : $"HTTP {safeMethod} {safePath} responded {statusCode} in {Math.Round(elapsedMs, 2)}ms" +
              (safeErrorCode != null ? $" [{safeErrorCode}]" : string.Empty);

        var safeMessage = CapLength(ScrubSensitiveText(rawMessage), 500);

        Enqueue(new PlatformTelemetryEvent(
            TimestampUtc: DateTime.SpecifyKind(timestampUtc, DateTimeKind.Utc),
            CorrelationId: safeCorrId,
            TierNumber: tier,
            Level: level,
            Source: source,
            ErrorCode: safeErrorCode,
            Message: safeMessage,
            HttpMethod: safeMethod,
            Path: safePath,
            StatusCode: statusCode,
            ElapsedMs: Math.Round(elapsedMs, 2)));
    }

    public string RecordClientError(ReportClientErrorRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        var rawCorr = string.IsNullOrWhiteSpace(request.CorrelationId)
            ? $"cli-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds():x}-{Guid.NewGuid().ToString("N")[..6]}"
            : request.CorrelationId.Trim();

        var safeCorrId = CapLength(ScrubSensitiveText(rawCorr), 64);
        if (string.IsNullOrWhiteSpace(safeCorrId))
        {
            safeCorrId = $"cli-{Guid.NewGuid():N}"[..24];
        }

        var safeRoute = string.IsNullOrWhiteSpace(request.Route)
            ? "/"
            : CapLength(ScrubSensitiveText(request.Route.Trim()), 200);

        var safeErrorCode = string.IsNullOrWhiteSpace(request.ErrorCode)
            ? "CLIENT_RUNTIME_ERROR"
            : CapLength(ScrubSensitiveText(request.ErrorCode.Trim()), 64);

        var safeMessage = CapLength(ScrubSensitiveText(request.Message?.Trim()), 500);

        var nowUtc = DateTime.UtcNow;
        var timestamp = nowUtc;
        if (request.ClientTimestampUtc.HasValue)
        {
            var rawTs = request.ClientTimestampUtc.Value;
            var normalizedTs = rawTs.Kind == DateTimeKind.Local
                ? rawTs.ToUniversalTime()
                : DateTime.SpecifyKind(rawTs, DateTimeKind.Utc);

            if (Math.Abs((normalizedTs - nowUtc).TotalMinutes) <= 5.0)
            {
                timestamp = normalizedTs;
            }
        }

        var level = request.HttpStatus is 0 or >= 500 ||
                    string.Equals(safeErrorCode, "CLIENT_RUNTIME_ERROR", StringComparison.OrdinalIgnoreCase)
            ? "Error"
            : "Warning";

        Enqueue(new PlatformTelemetryEvent(
            TimestampUtc: timestamp,
            CorrelationId: safeCorrId,
            TierNumber: 1,
            Level: level,
            Source: "AngularClient",
            ErrorCode: safeErrorCode,
            Message: safeMessage,
            HttpMethod: "CLIENT",
            Path: safeRoute,
            StatusCode: request.HttpStatus,
            ElapsedMs: null));

        return safeCorrId;
    }

    public IReadOnlyList<PlatformTelemetryEvent> GetRecentEvents(
        int minutes,
        string? correlationId = null,
        string? level = null)
    {
        var clampedMinutes = Math.Clamp(minutes, 5, 1440);
        var cutoff = DateTime.UtcNow.AddMinutes(-clampedMinutes);
        var corrFilter = string.IsNullOrWhiteSpace(correlationId) ? null : correlationId.Trim();
        var levelFilter = string.IsNullOrWhiteSpace(level) ? null : level.Trim();

        List<PlatformTelemetryEvent> snapshot;
        lock (_sync)
        {
            snapshot = new List<PlatformTelemetryEvent>(_events.Count);
            foreach (var evt in _events)
            {
                if (evt.TimestampUtc < cutoff)
                {
                    continue;
                }

                if (corrFilter != null &&
                    !evt.CorrelationId.Contains(corrFilter, StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                if (levelFilter != null && !MatchesLevel(evt.Level, levelFilter))
                {
                    continue;
                }

                snapshot.Add(evt);
            }
        }

        snapshot.Sort((a, b) => b.TimestampUtc.CompareTo(a.TimestampUtc));
        return snapshot;
    }

    internal static (int TierNumber, string Source) ClassifyServerTier(
        int? statusCode,
        string? errorCode,
        string? exceptionType,
        string? message)
    {
        var code = errorCode ?? string.Empty;
        var ex = exceptionType ?? string.Empty;
        var msg = message ?? string.Empty;

        // Tier 4: Data / PostgreSQL / EF Core
        if (code.Contains("RATE_OVERLAP", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("23505", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("23P01", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("DATABASE", StringComparison.OrdinalIgnoreCase) ||
            ex.Contains("Npgsql", StringComparison.OrdinalIgnoreCase) ||
            ex.Contains("DbUpdate", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("23505", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("23P01", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("Npgsql", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("PostgresException", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("DbUpdateException", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("database", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("connection pool", StringComparison.OrdinalIgnoreCase))
        {
            return (4, "PostgreSQL");
        }

        // Tier 3: Application CQRS / Business / Integrations (Firebase, SMTP, Gemini)
        if (code.Contains("OUTSTANDING_BALANCE", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("D23", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("VALIDATION", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("NOT_FOUND", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("CONFLICT", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("FIREBASE", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("SMTP", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("GEMINI", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("VNPAY", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("QUOTA", StringComparison.OrdinalIgnoreCase) ||
            code.Contains("PAYMENT_INVALID_STATE", StringComparison.OrdinalIgnoreCase) ||
            ex.Contains("ValidationException", StringComparison.OrdinalIgnoreCase) ||
            ex.Contains("UnprocessableEntity", StringComparison.OrdinalIgnoreCase) ||
            ex.Contains("ConflictException", StringComparison.OrdinalIgnoreCase) ||
            ex.Contains("NotFoundException", StringComparison.OrdinalIgnoreCase) ||
            ex.Contains("BadRequestException", StringComparison.OrdinalIgnoreCase) ||
            ex.Contains("ServiceUnavailableException", StringComparison.OrdinalIgnoreCase) ||
            statusCode is 409 or 422 ||
            msg.Contains("Firebase", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("SMTP", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("Gemini", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("FluentValidation", StringComparison.OrdinalIgnoreCase) ||
            msg.Contains("D23", StringComparison.OrdinalIgnoreCase))
        {
            return (3, "ApplicationService");
        }

        // Tier 2: Controller / Middleware / Auth / RateLimit / SePay Webhook Auth
        return (2, "WebApiMiddleware");
    }

    private static bool MatchesLevel(string eventLevel, string filterLevel)
    {
        if (string.Equals(filterLevel, "Error", StringComparison.OrdinalIgnoreCase))
        {
            return string.Equals(eventLevel, "Error", StringComparison.OrdinalIgnoreCase) ||
                   string.Equals(eventLevel, "Fatal", StringComparison.OrdinalIgnoreCase);
        }

        return string.Equals(eventLevel, filterLevel, StringComparison.OrdinalIgnoreCase);
    }

    private void Enqueue(PlatformTelemetryEvent evt)
    {
        lock (_sync)
        {
            if (_events.Count >= MaxEvents)
            {
                _events.Dequeue();
            }

            _events.Enqueue(evt);
        }
    }
}
