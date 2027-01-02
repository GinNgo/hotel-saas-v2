using System.Net;
using System.Text;
using System.Text.Json;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Options;
using HotelSaas.Infrastructure.Services;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace HotelSaas.Application.Tests.Ai;

/// <summary>
/// Verifies Gemini request and response handling with an in-process HTTP transport.
/// </summary>
public sealed class GeminiAiClientTests
{
    /// <summary>Verifies header-only authentication, generation settings, and provider usage metadata.</summary>
    [Fact]
    public async Task GenerateStructuredJsonAsync_PostsSchemaAndReturnsUsageFromSuccessfulResponse()
    {
        using var httpClient = new HttpClient(new StubHandler(async (request, cancellationToken) =>
        {
            Assert.Equal(HttpMethod.Post, request.Method);
            Assert.NotNull(request.RequestUri);
            Assert.Equal(
                "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
                request.RequestUri.AbsoluteUri);
            Assert.Empty(request.RequestUri.Query);
            Assert.Equal("synthetic-test-key", Assert.Single(request.Headers.GetValues("x-goog-api-key")));

            var content = Assert.IsAssignableFrom<HttpContent>(request.Content);
            using var payload = JsonDocument.Parse(await content.ReadAsStringAsync(cancellationToken));
            var root = payload.RootElement;
            var generation = root.GetProperty("generationConfig");
            Assert.Equal("application/json", generation.GetProperty("responseMimeType").GetString());
            Assert.Equal("OBJECT", generation.GetProperty("responseSchema").GetProperty("type").GetString());
            Assert.Equal(0.1, generation.GetProperty("temperature").GetDouble());
            Assert.False(generation.TryGetProperty("thinkingConfig", out _));
            Assert.Equal("Extract intent", root.GetProperty("systemInstruction").GetProperty("parts")[0].GetProperty("text").GetString());
            Assert.Equal("rooms for 2 guests", root.GetProperty("contents")[0].GetProperty("parts")[0].GetProperty("text").GetString());
            Assert.DoesNotContain("synthetic-test-key", root.GetRawText(), StringComparison.Ordinal);

            return JsonResponse("""
                {
                  "candidates": [{"content": {"parts": [
                    {"thought": true, "text": "internal notes"},
                    {"text": "{\"guests\":2}"}
                  ]}}],
                  "modelVersion": "provider-model-revision",
                  "usageMetadata": {"promptTokenCount": 14, "candidatesTokenCount": 5}
                }
                """);
        }));
        var client = new GeminiAiClient(Options.Create(new GeminiOptions { ApiKey = "synthetic-test-key" }), httpClient);
        using var schema = JsonDocument.Parse("""{"type":"OBJECT","properties":{"guests":{"type":"INTEGER"}}}""");

        var result = await client.GenerateStructuredJsonAsync<GuestIntent>(
            new GeminiStructuredRequest("Extract intent", "rooms for 2 guests", schema.RootElement));

        Assert.True(client.IsAvailable);
        Assert.True(result.Success);
        Assert.Equal(2, result.Value?.Guests);
        Assert.Equal("gemini-3.5-flash-lite", result.ModelUsed);
        Assert.Equal(14, result.InputTokens);
        Assert.Equal(5, result.OutputTokens);
        Assert.True(result.DurationMs >= 0);
        Assert.Null(result.ErrorCode);
    }

    [Fact]
    public async Task StreamedReplyForwardsOnlyPublicTextAndReadsFinalUsage()
    {
        using var http = new HttpClient(new StubHandler((request, _) =>
        {
            Assert.EndsWith(":streamGenerateContent?alt=sse", request.RequestUri!.AbsoluteUri);
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("""
                    data: {"candidates":[{"content":{"parts":[{"text":"hidden","thought":true},{"text":"Chào "}]}}]}

                    data: {"candidates":[{"content":{"parts":[{"text":"bạn!"}]},"finishReason":"STOP"}],"usageMetadata":{"promptTokenCount":12,"candidatesTokenCount":4}}

                    """ + "\n", Encoding.UTF8, "text/event-stream")
            });
        }));
        var client = new GeminiAiClient(Options.Create(new GeminiOptions { ApiKey = "synthetic-test-key" }), http);
        var parts = new List<string>();
        var result = await client.GenerateGroundedReplyAsync(new GeminiReplyRequest("Reply", "Facts")
        {
            OnDelta = part => { parts.Add(part); return Task.CompletedTask; }
        });
        Assert.True(result.Success);
        Assert.Equal(["Chào ", "bạn!"], parts);
        Assert.Equal("Chào bạn!", result.Text);
        Assert.Equal(4, result.OutputTokens);
    }

    /// <summary>Verifies legacy Gemini 2.5 models retain zero thinkingBudget in generationConfig.</summary>
    [Fact]
    public async Task GenerateStructuredJsonAsync_Gemini25ModelIncludesZeroThinkingBudget()
    {
        using var httpClient = new HttpClient(new StubHandler(async (request, cancellationToken) =>
        {
            Assert.Equal(
                "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
                request.RequestUri!.AbsoluteUri);
            using var payload = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
            var generation = payload.RootElement.GetProperty("generationConfig");
            Assert.Equal(0, generation.GetProperty("thinkingConfig").GetProperty("thinkingBudget").GetInt32());

            return JsonResponse("""
                {"candidates":[{"content":{"parts":[{"text":"{\"guests\":2}"}]}}]}
                """);
        }));
        var client = new GeminiAiClient(
            Options.Create(new GeminiOptions { ApiKey = "synthetic-test-key", Model = "gemini-2.5-flash" }),
            httpClient);
        using var schema = JsonDocument.Parse("""{"type":"OBJECT","properties":{"guests":{"type":"INTEGER"}}}""");

        var result = await client.GenerateStructuredJsonAsync<GuestIntent>(
            new GeminiStructuredRequest("Extract intent", "rooms for 2 guests", schema.RootElement));

        Assert.True(result.Success);
        Assert.Equal("gemini-2.5-flash", result.ModelUsed);
    }

    /// <summary>Verifies the client makes no outgoing request when both runtime key sources are empty.</summary>
    [Fact]
    public async Task GenerateGroundedReplyAsync_EmptyKeyReturnsUnavailableWithoutCallingHttp()
    {
        const string variable = "GEMINI_API_KEY";
        var previousValue = Environment.GetEnvironmentVariable(variable);
        try
        {
            Environment.SetEnvironmentVariable(variable, null);
            using var httpClient = new HttpClient(new StubHandler((_, _) =>
                throw new InvalidOperationException("The unavailable client must skip HTTP.")));
            var client = new GeminiAiClient(Options.Create(new GeminiOptions { ApiKey = "  " }), httpClient);

            var result = await client.GenerateGroundedReplyAsync(new GeminiReplyRequest("Reply from facts", "No rooms"));

            Assert.False(client.IsAvailable);
            Assert.False(result.Success);
            Assert.Equal("unavailable", result.ErrorCode);
            Assert.Equal(0, result.InputTokens);
            Assert.Equal(0, result.OutputTokens);
        }
        finally
        {
            Environment.SetEnvironmentVariable(variable, previousValue);
        }
    }

    /// <summary>Verifies the environment fallback uses the same header when the configuration key is empty.</summary>
    [Fact]
    public async Task GenerateGroundedReplyAsync_ReadsEnvironmentKeyAndReturnsCandidate()
    {
        const string variable = "GEMINI_API_KEY";
        var previousValue = Environment.GetEnvironmentVariable(variable);
        try
        {
            Environment.SetEnvironmentVariable(variable, "synthetic-environment-key");
            using var httpClient = new HttpClient(new StubHandler((request, _) =>
            {
                Assert.Equal("synthetic-environment-key", Assert.Single(request.Headers.GetValues("x-goog-api-key")));
                return Task.FromResult(JsonResponse("""
                    {"candidates":[{"content":{"parts":[{"text":"One room remains."}]}}]}
                    """));
            }));
            var client = new GeminiAiClient(Options.Create(new GeminiOptions()), httpClient);

            var result = await client.GenerateGroundedReplyAsync(new GeminiReplyRequest("Reply from facts", "1 room"));

            Assert.True(client.IsAvailable);
            Assert.True(result.Success);
            Assert.Equal("One room remains.", result.Text);
        }
        finally
        {
            Environment.SetEnvironmentVariable(variable, previousValue);
        }
    }

    /// <summary>Verifies HTTP 500 results expose only a stable error code.</summary>
    [Fact]
    public async Task GenerateGroundedReplyAsync_HttpFailureEnablesFallback()
    {
        using var httpClient = new HttpClient(new StubHandler((_, _) =>
            Task.FromResult(new HttpResponseMessage(HttpStatusCode.InternalServerError)
            {
                Content = new StringContent("Provider error body")
            })));
        var client = new GeminiAiClient(Options.Create(new GeminiOptions { ApiKey = "synthetic-test-key" }), httpClient);

        var result = await client.GenerateGroundedReplyAsync(new GeminiReplyRequest("Reply from facts", "1 room"));

        Assert.False(result.Success);
        Assert.Null(result.Text);
        Assert.Equal("http_500", result.ErrorCode);
    }

    /// <summary>Verifies internal timeouts return a fallback result while caller cancellation propagates.</summary>
    [Fact]
    public async Task GenerateGroundedReplyAsync_DistinguishesDeadlineAndCallerCancellation()
    {
        using var httpClient = new HttpClient(new StubHandler(async (_, token) =>
        {
            await Task.Delay(Timeout.InfiniteTimeSpan, token);
            return JsonResponse("{}");
        }))
        {
            Timeout = TimeSpan.FromMilliseconds(25)
        };
        var client = new GeminiAiClient(Options.Create(new GeminiOptions { ApiKey = "synthetic-test-key" }), httpClient);
        var request = new GeminiReplyRequest("Reply from facts", "1 room");

        var result = await client.GenerateGroundedReplyAsync(request);

        Assert.False(result.Success);
        Assert.Equal("timeout", result.ErrorCode);

        using var callerCancellation = new CancellationTokenSource();
        await callerCancellation.CancelAsync();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => client.GenerateGroundedReplyAsync(request, callerCancellation.Token));
    }

    /// <summary>Verifies malformed candidate JSON cannot become an intent and preserves actual token usage.</summary>
    [Fact]
    public async Task GenerateStructuredJsonAsync_MalformedJsonPreservesUsageAndEnablesFallback()
    {
        using var httpClient = new HttpClient(new StubHandler((_, _) => Task.FromResult(JsonResponse("""
            {"candidates":[{"content":{"parts":[{"text":"not-json"}]}}],
             "usageMetadata":{"promptTokenCount":23,"candidatesTokenCount":7}}
            """))));
        var client = new GeminiAiClient(Options.Create(new GeminiOptions { ApiKey = "synthetic-test-key" }), httpClient);
        using var schema = JsonDocument.Parse("""{"type":"OBJECT"}""");

        var result = await client.GenerateStructuredJsonAsync<GuestIntent>(
            new GeminiStructuredRequest("Extract intent", "rooms", schema.RootElement));

        Assert.False(result.Success);
        Assert.Null(result.Value);
        Assert.Equal("invalid_structured_json", result.ErrorCode);
        Assert.Equal(23, result.InputTokens);
        Assert.Equal(7, result.OutputTokens);
    }

    /// <summary>Verifies HTTP 500, HTTP 429, and invalid response JSON log a Warning with error code and model name without leaking the API key or prompt.</summary>
    [Theory]
    [InlineData(HttpStatusCode.InternalServerError, "Provider error body", "http_500")]
    [InlineData(HttpStatusCode.TooManyRequests, "Rate limit exceeded", "http_429")]
    [InlineData(HttpStatusCode.OK, "{not-valid-json", "invalid_response_json")]
    public async Task GenerateGroundedReplyAsync_LogsWarningWithoutLeakingApiKeyOnFailure(
        HttpStatusCode statusCode,
        string responseBody,
        string expectedErrorCode)
    {
        const string syntheticKey = "synthetic-test-key";
        const string modelName = "gemini-3.5-flash-lite";
        const string systemPrompt = "Sensitive system instruction";
        const string groundingSummary = "Sensitive prompt body";

        var logger = new SpyLogger<GeminiAiClient>();
        using var httpClient = new HttpClient(new StubHandler((_, _) =>
            Task.FromResult(new HttpResponseMessage(statusCode)
            {
                Content = new StringContent(responseBody, Encoding.UTF8, "application/json")
            })));
        var client = new GeminiAiClient(
            Options.Create(new GeminiOptions { ApiKey = syntheticKey, Model = modelName }),
            httpClient,
            logger);

        var result = await client.GenerateGroundedReplyAsync(new GeminiReplyRequest(systemPrompt, groundingSummary));

        Assert.False(result.Success);
        Assert.Equal(expectedErrorCode, result.ErrorCode);

        var warning = Assert.Single(logger.Entries, entry => entry.Level == LogLevel.Warning);
        Assert.Contains(expectedErrorCode, warning.Message, StringComparison.Ordinal);
        Assert.Contains(modelName, warning.Message, StringComparison.Ordinal);
        Assert.DoesNotContain(syntheticKey, warning.Message, StringComparison.Ordinal);
        Assert.DoesNotContain(systemPrompt, warning.Message, StringComparison.Ordinal);
        Assert.DoesNotContain(groundingSummary, warning.Message, StringComparison.Ordinal);
    }

    /// <summary>Wraps fixture JSON in a successful Gemini response.</summary>
    /// <param name="json">The synthetic response body.</param>
    /// <returns>An HTTP 200 response for the stub transport.</returns>
    private static HttpResponseMessage JsonResponse(string json) => new(HttpStatusCode.OK)
    {
        Content = new StringContent(json, Encoding.UTF8, "application/json")
    };

    /// <summary>Represents the fixture's structured extraction output.</summary>
    /// <param name="Guests">The guest count returned by the synthetic Gemini response.</param>
    private sealed record GuestIntent(int Guests);

    /// <summary>Delegates HTTP requests to a fixture callback without contacting Gemini.</summary>
    /// <param name="send">The synthetic request handler.</param>
    internal sealed class StubHandler(Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> send)
        : HttpMessageHandler
    {
        /// <summary>Runs the fixture callback using the same token provided by the client transport.</summary>
        /// <param name="request">The outgoing request.</param>
        /// <param name="cancellationToken">The token supplied by HttpClient.</param>
        /// <returns>The fixture's response.</returns>
        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken) => send(request, cancellationToken);
    }

    private sealed class SpyLogger<T> : ILogger<T>
    {
        public List<(LogLevel Level, string Message)> Entries { get; } = [];

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(
            LogLevel logLevel,
            EventId eventId,
            TState state,
            Exception? exception,
            Func<TState, Exception?, string> formatter)
        {
            Entries.Add((logLevel, formatter(state, exception)));
        }
    }
}
