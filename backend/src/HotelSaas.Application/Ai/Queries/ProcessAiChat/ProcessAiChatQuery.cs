using System.Collections.Generic;
using HotelSaas.Application.Ai.DTOs;
using MediatR;

namespace HotelSaas.Application.Ai.Queries.ProcessAiChat;

public sealed record ProcessAiChatQuery(
    string? Message = null,
    IReadOnlyList<AiChatHistoryMessage>? Messages = null,
    AiChatLocation? Location = null
) : IRequest<AiChatResponse>
{
    /// <summary>Optional sink for incremental reply text.</summary>
    [System.Text.Json.Serialization.JsonIgnore]
    public System.Func<string, System.Threading.Tasks.Task>? OnDelta { get; init; }
}
