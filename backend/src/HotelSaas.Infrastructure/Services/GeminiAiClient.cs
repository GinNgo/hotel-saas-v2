using System.Diagnostics;
using System.Net.ServerSentEvents;
using System.Text;
using System.Net.Http.Json;
using System.Text.Json;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace HotelSaas.Infrastructure.Services;

/// <summary>
/// Calls Gemini over REST for search intent extraction and grounded reply generation.
/// </summary>
/// <remarks>
/// Each request owns its API-key header and deadline. Diagnostics contain only stable error codes.
/// </remarks>
public sealed class GeminiAiClient : IGeminiAiClient
{
    private static readonly HttpClient SharedHttpClient = new(new SocketsHttpHandler
    {
        PooledConnectionLifetime = TimeSpan.FromMinutes(2),
        AllowAutoRedirect = false
    })
    {
        Timeout = TimeSpan.FromSeconds(10)
    };

    private readonly GeminiOptions _options;
    private readonly HttpClient _httpClient;
    private readonly ILogger<GeminiAiClient>? _logger;
    private readonly string? _apiKey;

    /// <summary>Creates a client that uses the configured credential and a shared HTTP connection pool.</summary>
    /// <param name="options">The runtime Gemini configuration.</param>
    /// <param name="httpClient">An optional caller-owned HTTP client for controlled transports.</param>
    /// <param name="logger">An optional destination for sanitized failure diagnostics.</param>
    public GeminiAiClient(
        IOptions<GeminiOptions> options,
        HttpClient? httpClient = null,
        ILogger<GeminiAiClient>? logger = null)
    {
        _options = options.Value;
        _httpClient = httpClient ?? SharedHttpClient;
        _logger = logger;
        _apiKey = string.IsNullOrWhiteSpace(_options.ApiKey)
            ? Environment.GetEnvironmentVariable("GEMINI_API_KEY")?.Trim()
            : _options.ApiKey.Trim();
    }

    /// <inheritdoc />
    public bool IsAvailable => !string.IsNullOrWhiteSpace(_apiKey);

    /// <inheritdoc />
    public async Task<GeminiCallResult<T>> GenerateStructuredJsonAsync<T>(
        GeminiStructuredRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await GenerateAsync(
            request.SystemInstruction, request.Prompt, request.ResponseSchema, cancellationToken);
        var errorCode = result.ErrorCode;
        T? value = default;

        if (result.Success && result.Text is not null)
        {
            try
            {
                value = JsonSerializer.Deserialize<T>(result.Text, JsonSerializerOptions.Web);
                if (value is null)
                {
                    errorCode = "invalid_structured_json";
                }
            }
            catch (JsonException)
            {
                errorCode = "invalid_structured_json";
            }
        }

        return new GeminiCallResult<T>
        {
            Success = result.Success && errorCode is null,
            Text = errorCode is null ? result.Text : null,
            ModelUsed = result.ModelUsed,
            InputTokens = result.InputTokens,
            OutputTokens = result.OutputTokens,
            DurationMs = result.DurationMs,
            ErrorCode = errorCode,
            Value = value
        };
    }

    /// <inheritdoc />
    public Task<GeminiCallResult> GenerateGroundedReplyAsync(
        GeminiReplyRequest request,
        CancellationToken cancellationToken = default)
        => GenerateAsync(request.SystemInstruction, request.GroundingSummary, null, cancellationToken, request.OnDelta);

    /// <summary>Sends sanitized content, applies the request deadline, and reads the first candidate and usage.</summary>
    /// <param name="systemInstruction">The instructions that govern the model response.</param>
    /// <param name="prompt">Sanitized input or an approved database summary.</param>
    /// <param name="responseSchema">The optional Gemini schema used for structured output.</param>
    /// <param name="cancellationToken">The caller's cancellation token.</param>
    /// <param name="onDelta">Optional consumer of streamed answer parts.</param>
    /// <returns>A usable candidate or a sanitized failure with available timing and token counts.</returns>
    private async Task<GeminiCallResult> GenerateAsync(
        string systemInstruction,
        string prompt,
        JsonElement? responseSchema,
        CancellationToken cancellationToken,
        Func<string, Task>? onDelta = null)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (!IsAvailable)
        {
            return new GeminiCallResult { ErrorCode = "unavailable" };
        }

        var timer = Stopwatch.StartNew();
        if (!Uri.TryCreate(_options.BaseUrl, UriKind.Absolute, out var baseUri) ||
            baseUri.Scheme != Uri.UriSchemeHttps || baseUri.Query.Length != 0 ||
            baseUri.Fragment.Length != 0 || baseUri.UserInfo.Length != 0 ||
            string.IsNullOrWhiteSpace(_options.Model))
        {
            return Failure("invalid_endpoint", timer);
        }

        var method = onDelta == null ? "generateContent" : "streamGenerateContent?alt=sse";
        var endpoint = new Uri($"{baseUri.AbsoluteUri.TrimEnd('/')}/models/{Uri.EscapeDataString(_options.Model)}:{method}");
        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint);
        try
        {
            request.Headers.Add("x-goog-api-key", _apiKey!);
        }
        catch (FormatException)
        {
            return Failure("invalid_api_key", timer);
        }

        var generationConfig = new Dictionary<string, object>
        {
            ["temperature"] = 0.1
        };

        if (_options.Model.StartsWith("gemini-2.5", StringComparison.OrdinalIgnoreCase))
        {
            generationConfig["thinkingConfig"] = new { thinkingBudget = 0 };
        }

        if (responseSchema is { } schema)
        {
            generationConfig["responseMimeType"] = "application/json";
            generationConfig["responseSchema"] = schema;
        }

        request.Content = JsonContent.Create(new
        {
            systemInstruction = new { parts = new[] { new { text = systemInstruction } } },
            contents = new[] { new { role = "user", parts = new[] { new { text = prompt } } } },
            generationConfig
        });

        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        deadline.CancelAfter(TimeSpan.FromSeconds(_options.TimeoutSeconds > 0
            ? Math.Min(_options.TimeoutSeconds, 10) : 10));

        try
        {
            using var response = await _httpClient.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, deadline.Token);
            if (!response.IsSuccessStatusCode)
            {
                return Failure($"http_{(int)response.StatusCode}", timer);
            }

            GenerateContentResponse? payload;
            string text;
            if (onDelta == null)
            {
                payload = await response.Content.ReadFromJsonAsync<GenerateContentResponse>(deadline.Token);
                text = PublicText(payload);
            }
            else
            {
                await using var stream = await response.Content.ReadAsStreamAsync(deadline.Token);
                var answer = new StringBuilder();
                payload = null;
                var finished = false;
                await foreach (var item in SseParser.Create(stream).EnumerateAsync(deadline.Token))
                {
                    payload = JsonSerializer.Deserialize<GenerateContentResponse>(item.Data, JsonSerializerOptions.Web);
                    var reason = payload?.Candidates?.FirstOrDefault()?.FinishReason;
                    if (reason != null && reason != "STOP")
                    {
                        return Failure("incomplete_candidate", timer, payload?.UsageMetadata);
                    }
                    finished |= reason == "STOP";
                    var delta = PublicText(payload);
                    if (delta.Length == 0) continue;
                    answer.Append(delta);
                    await onDelta(delta);
                }
                if (!finished) return Failure("incomplete_candidate", timer, payload?.UsageMetadata);
                text = answer.ToString();
            }

            if (string.IsNullOrWhiteSpace(text))
            {
                return Failure("empty_candidate", timer, payload?.UsageMetadata);
            }

            return new GeminiCallResult
            {
                Success = true,
                Text = text,
                ModelUsed = _options.Model,
                InputTokens = payload?.UsageMetadata?.PromptTokenCount ?? 0,
                OutputTokens = payload?.UsageMetadata?.CandidatesTokenCount ?? 0,
                DurationMs = timer.ElapsedMilliseconds
            };
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            return Failure("timeout", timer);
        }
        catch (Exception exception) when (exception is HttpRequestException or IOException)
        {
            return Failure("transport_error", timer);
        }
        catch (JsonException)
        {
            return Failure("invalid_response_json", timer);
        }
    }

    /// <summary>Records a failure without disclosing the request, API key, or remote error body.</summary>
    /// <param name="errorCode">A stable failure code generated by this client.</param>
    /// <param name="timer">The elapsed-time measurement for this attempt.</param>
    /// <param name="usage">Usage metadata, when Gemini provided it before a candidate was rejected.</param>
    /// <returns>The diagnostic metadata available to the application fallback path.</returns>
    private GeminiCallResult Failure(string errorCode, Stopwatch timer, UsageMetadata? usage = null)
    {
        _logger?.LogWarning("Gemini generation failed with code {ErrorCode} on model {ModelUsed} in {DurationMs}ms.", errorCode, _options.Model, timer.ElapsedMilliseconds);
        return new GeminiCallResult
        {
            ModelUsed = _options.Model,
            InputTokens = usage?.PromptTokenCount ?? 0,
            OutputTokens = usage?.CandidatesTokenCount ?? 0,
            DurationMs = timer.ElapsedMilliseconds,
            ErrorCode = errorCode
        };
    }

    /// <summary>Projects the relevant fields of the Gemini response envelope.</summary>
    /// <param name="Candidates">The generated candidates, when present.</param>
    /// <param name="UsageMetadata">The provider-reported token counts, when present.</param>
    private sealed record GenerateContentResponse(Candidate?[]? Candidates, UsageMetadata? UsageMetadata);

    private static string PublicText(GenerateContentResponse? payload) =>
        string.Concat((payload?.Candidates?.FirstOrDefault()?.Content?.Parts ?? [])
            .OfType<ContentPart>().Where(part => !part.Thought).Select(part => part.Text));

    /// <summary>Projects a generated candidate.</summary>
    /// <param name="Content">The candidate's content, when present.</param>
    /// <param name="FinishReason">Signals whether the streamed candidate completed normally.</param>
    private sealed record Candidate(CandidateContent? Content, string? FinishReason);

    /// <summary>Projects the content collection of a candidate.</summary>
    /// <param name="Parts">The ordered content parts, when present.</param>
    private sealed record CandidateContent(ContentPart?[]? Parts);

    /// <summary>Projects a text or internal thought part.</summary>
    /// <param name="Text">The part's text, if present.</param>
    /// <param name="Thought">Whether the part contains an internal thought.</param>
    private sealed record ContentPart(string? Text, bool Thought);

    /// <summary>Projects Gemini's usage metadata for application telemetry.</summary>
    /// <param name="PromptTokenCount">The reported number of input tokens.</param>
    /// <param name="CandidatesTokenCount">The reported number of output tokens.</param>
    private sealed record UsageMetadata(int PromptTokenCount, int CandidatesTokenCount);
}
