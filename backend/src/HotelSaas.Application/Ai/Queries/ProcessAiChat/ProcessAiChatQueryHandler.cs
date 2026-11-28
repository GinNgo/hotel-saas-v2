using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Ai.Common;
using HotelSaas.Application.Ai.DTOs;
using HotelSaas.Application.Ai.Queries.ProcessAiConcierge;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using MediatR;

namespace HotelSaas.Application.Ai.Queries.ProcessAiChat;

/// <summary>
/// Adapts conversational requests to the shared concierge pipeline and attaches verified map links.
/// </summary>
public sealed class ProcessAiChatQueryHandler : IRequestHandler<ProcessAiChatQuery, AiChatResponse>
{
    private readonly ISender _mediator;
    private readonly ILocationLookupService _locationService;

    /// <summary>Creates the chat query handler.</summary>
    /// <param name="mediator">Dispatches requests through the concierge pipeline.</param>
    /// <param name="locationService">Resolves location labels and known landmarks.</param>
    public ProcessAiChatQueryHandler(ISender mediator, ILocationLookupService locationService)
    {
        _mediator = mediator ?? throw new ArgumentNullException(nameof(mediator));
        _locationService = locationService ?? throw new ArgumentNullException(nameof(locationService));
    }

    /// <summary>Processes the latest user turn with the relevant recent conversation.</summary>
    /// <param name="request">The current turn, optional preceding messages, and optional coordinates.</param>
    /// <param name="cancellationToken">Cancels the operation when the caller disconnects.</param>
    /// <returns>A grounded reply, room recommendations, map links, and generation metadata.</returns>
    /// <remarks>All room and policy data comes from the scoped concierge query. Map links are created locally.</remarks>
    public async Task<AiChatResponse> Handle(ProcessAiChatQuery request, CancellationToken cancellationToken)
    {
        var (message, history) = ReadConversation(request);
        if (string.IsNullOrWhiteSpace(message))
        {
            throw new BadRequestException("ERR_EMPTY_MESSAGE", "Nội dung câu hỏi không được để trống.");
        }

        var location = request.Location is { Latitude: >= -90 and <= 90, Longitude: >= -180 and <= 180 }
            ? request.Location
            : null;

        var result = await _mediator.Send(
            new ProcessAiConciergeQuery(message, History: history, Location: location),
            cancellationToken);

        var label = location is null ? null : _locationService.ReverseGeocode(location.Latitude, location.Longitude)?.DisplayLabel;
        var text = string.IsNullOrWhiteSpace(label)
            ? result.Reply
            : $"Hệ thống ghi nhận vị trí của Quý khách tại {label}. {result.Reply}";

        return new AiChatResponse
        {
            Text = text,
            GroundingChunks = BuildMapLinks(result),
            RecommendedRooms = result.RecommendedRooms,
            ExtractedFilters = result.ExtractedFilters,
            ModelUsed = result.ModelUsed,
            IsFallback = result.IsFallback
        };
    }

    /// <summary>Selects the latest user turn and retains only earlier, sanitized context.</summary>
    /// <param name="request">A request with a standalone message or a history ending with the latest user message.</param>
    /// <returns>The current message and the preceding conversation after applying the privacy limits.</returns>
    private static (string Message, IReadOnlyList<AiChatHistoryMessage> History) ReadConversation(ProcessAiChatQuery request)
    {
        var message = AiHelper.SanitizePrompt(request.Message);
        if (request.Messages is not { Count: > 0 } messages)
        {
            return (message, Array.Empty<AiChatHistoryMessage>());
        }

        var historyCount = messages.Count;
        if (string.IsNullOrWhiteSpace(message))
        {
            for (var i = messages.Count - 1; i >= 0; i--)
            {
                var turn = messages[i];
                if (string.Equals(turn?.Role?.Trim(), "user", StringComparison.OrdinalIgnoreCase)
                    && !string.IsNullOrWhiteSpace(turn?.Content))
                {
                    message = AiHelper.SanitizePrompt(turn.Content);
                    historyCount = i;
                    break;
                }
            }
        }
        else if (messages[^1] is { } last
                 && string.Equals(last.Role?.Trim(), "user", StringComparison.OrdinalIgnoreCase)
                 && string.Equals(AiHelper.SanitizePrompt(last.Content), message, StringComparison.Ordinal))
        {
            historyCount--;
        }

        return (message, AiHelper.SanitizeHistory(messages.Take(historyCount)));
    }

    /// <summary>Builds up to three map links from grounded properties, or a link to the known landmark.</summary>
    /// <param name="result">The scoped concierge result and its resolved search criteria.</param>
    /// <returns>Map links with display titles and safe Google Maps search URIs.</returns>
    private List<AiChatGroundingChunk> BuildMapLinks(AiConciergeResponse result)
    {
        var links = result.RecommendedRooms
            .DistinctBy(room => room.PropertySlug)
            .Take(3)
            .Select(room =>
            {
                var query = room is { Latitude: >= -90 and <= 90, Longitude: >= -180 and <= 180 }
                    ? FormattableString.Invariant($"{room.Latitude},{room.Longitude}")
                    : Uri.EscapeDataString($"{room.PropertyName}, {room.Address}, {room.City}");
                var title = string.IsNullOrWhiteSpace(room.DistanceFormatted)
                    ? room.PropertyName
                    : $"{room.PropertyName} ({room.DistanceFormatted})";
                return MapLink(title, query);
            })
            .ToList();

        if (links.Count == 0 && result.ExtractedFilters.LandmarkSlug is { } slug
                             && _locationService.GetLandmarkBySlug(slug) is { } landmark)
        {
            links.Add(MapLink(landmark.Name, FormattableString.Invariant($"{landmark.Latitude},{landmark.Longitude}")));
        }

        return links;
    }

    /// <summary>Creates a Google Maps search link from one validated or URI-escaped query value.</summary>
    /// <param name="title">The public property or landmark name.</param>
    /// <param name="query">Coordinates in invariant format or escaped address text.</param>
    /// <returns>A single grounded map link.</returns>
    private static AiChatGroundingChunk MapLink(string title, string query) => new()
    {
        Maps = new AiChatMapsChunk
        {
            Title = title,
            Uri = $"https://www.google.com/maps/search/?api=1&query={query}"
        }
    };
}
