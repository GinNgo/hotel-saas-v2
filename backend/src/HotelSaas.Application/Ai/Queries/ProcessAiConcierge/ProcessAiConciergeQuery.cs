using System.Collections.Generic;
using HotelSaas.Application.Ai.DTOs;
using MediatR;

namespace HotelSaas.Application.Ai.Queries.ProcessAiConcierge;

/// <summary>Requests a reply and room recommendations grounded in booking inventory.</summary>
/// <param name="Message">The latest customer message.</param>
/// <param name="PropertySlug">An optional property to which the conversation is scoped.</param>
/// <param name="History">Earlier chat turns, in chronological order.</param>
/// <param name="Location">Optional coordinates for a nearby search.</param>
public sealed record ProcessAiConciergeQuery(
    string Message,
    string? PropertySlug = null,
    IReadOnlyList<AiChatHistoryMessage>? History = null,
    AiChatLocation? Location = null
) : IRequest<AiConciergeResponse>
{
    /// <summary>Optional sink for incremental reply text.</summary>
    [System.Text.Json.Serialization.JsonIgnore]
    public System.Func<string, System.Threading.Tasks.Task>? OnDelta { get; init; }
}
