namespace HotelSaas.Application.Common.Options;

/// <summary>
/// Configures the Gemini REST client.
/// </summary>
/// <remarks>Supply credentials from local user secrets or runtime configuration.</remarks>
public sealed class GeminiOptions
{
    /// <summary>The configuration section used to bind the Gemini options.</summary>
    public const string SectionName = "Gemini";

    /// <summary>The optional credential used to authenticate requests.</summary>
    /// <remarks>An empty value allows the client to read the GEMINI_API_KEY environment variable.</remarks>
    public string ApiKey { get; set; } = "";

    /// <summary>The model identifier sent to the Gemini API.</summary>
    public string Model { get; set; } = "gemini-3.5-flash-lite";

    /// <summary>The maximum number of seconds to wait for one Gemini call.</summary>
    public int TimeoutSeconds { get; set; } = 10;

    /// <summary>The versioned Gemini API endpoint.</summary>
    public string BaseUrl { get; set; } = "https://generativelanguage.googleapis.com/v1beta";
}
