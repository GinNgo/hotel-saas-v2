using System.Text.Json;

namespace HotelSaas.Application.Common.Interfaces;

/// <summary>
/// Generates structured intent and grounded replies through Gemini.
/// </summary>
/// <remarks>Callers sanitize user input and own validation, authorization, and fallback behavior.</remarks>
public interface IGeminiAiClient
{
    /// <summary>Indicates whether a credential is configured for Gemini requests.</summary>
    bool IsAvailable { get; }

    /// <summary>Requests and deserializes JSON constrained by the supplied response schema.</summary>
    /// <typeparam name="T">The expected response type.</typeparam>
    /// <param name="request">The sanitized prompt, system instruction, and response schema.</param>
    /// <param name="cancellationToken">The caller's cancellation token.</param>
    /// <returns>The parsed value or an unsuccessful result with any available call metadata.</returns>
    Task<GeminiCallResult<T>> GenerateStructuredJsonAsync<T>(
        GeminiStructuredRequest request,
        CancellationToken cancellationToken = default);

    /// <summary>Requests a natural-language reply from database-grounded facts.</summary>
    /// <param name="request">The reply instructions and permitted database summary.</param>
    /// <param name="cancellationToken">The caller's cancellation token.</param>
    /// <returns>The generated reply or an unsuccessful result with any available call metadata.</returns>
    Task<GeminiCallResult> GenerateGroundedReplyAsync(
        GeminiReplyRequest request,
        CancellationToken cancellationToken = default);
}

/// <summary>Describes a schema-constrained Gemini request.</summary>
/// <param name="SystemInstruction">The instructions that govern intent extraction.</param>
/// <param name="Prompt">The sanitized conversation context used to infer intent.</param>
/// <param name="ResponseSchema">The expected response structure in Gemini's schema format.</param>
public sealed record GeminiStructuredRequest(string SystemInstruction, string Prompt, JsonElement ResponseSchema);

/// <summary>Describes a request to compose a reply from verified data.</summary>
/// <param name="SystemInstruction">The instructions that constrain the model to the supplied facts.</param>
/// <param name="GroundingSummary">The database facts approved for disclosure to the model.</param>
public sealed record GeminiReplyRequest(string SystemInstruction, string GroundingSummary)
{
    /// <summary>Receives public text parts as the provider generates them.</summary>
    [System.Text.Json.Serialization.JsonIgnore]
    public System.Func<string, System.Threading.Tasks.Task>? OnDelta { get; init; }
}

/// <summary>Describes the result and recorded metadata of one Gemini call.</summary>
public record GeminiCallResult
{
    /// <summary>Indicates whether a usable response was received.</summary>
    public bool Success { get; init; }

    /// <summary>The candidate text returned by Gemini, if usable.</summary>
    public string? Text { get; init; }

    /// <summary>The configured model used for the request.</summary>
    public string ModelUsed { get; init; } = "";

    /// <summary>The prompt token count reported by Gemini.</summary>
    public int InputTokens { get; init; }

    /// <summary>The candidate token count reported by Gemini.</summary>
    public int OutputTokens { get; init; }

    /// <summary>The elapsed time of the Gemini call in milliseconds.</summary>
    public long DurationMs { get; init; }

    /// <summary>A stable, sanitized failure code for use in fallback or diagnostics.</summary>
    public string? ErrorCode { get; init; }
}

/// <summary>Describes a Gemini call that returns a deserialized JSON value.</summary>
/// <typeparam name="T">The expected response type.</typeparam>
public sealed record GeminiCallResult<T> : GeminiCallResult
{
    /// <summary>The deserialized candidate when structured generation succeeds.</summary>
    public T? Value { get; init; }
}
