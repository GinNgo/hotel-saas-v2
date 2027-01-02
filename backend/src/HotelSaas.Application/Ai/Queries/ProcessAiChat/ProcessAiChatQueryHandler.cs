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
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Guest.Conversations;
using MediatR;
using Microsoft.Extensions.Options;

namespace HotelSaas.Application.Ai.Queries.ProcessAiChat;

/// <summary>
/// Adapts conversational requests to the shared concierge pipeline and attaches verified map links.
/// </summary>
public sealed class ProcessAiChatQueryHandler : IRequestHandler<ProcessAiChatQuery, AiChatResponse>
{
    private readonly ISender _mediator;
    private readonly ILocationLookupService _locationService;
    private readonly ExperienceOptions _features;

    /// <summary>Creates the chat query handler.</summary>
    /// <param name="mediator">Dispatches requests through the concierge pipeline.</param>
    /// <param name="locationService">Resolves location labels and known landmarks.</param>
    /// <param name="features">Independent rollout controls for conversational replies and imagery.</param>
    public ProcessAiChatQueryHandler(ISender mediator, ILocationLookupService locationService, IOptions<ExperienceOptions>? features = null)
    {
        _mediator = mediator ?? throw new ArgumentNullException(nameof(mediator));
        _locationService = locationService ?? throw new ArgumentNullException(nameof(locationService));
        _features = features?.Value ?? new();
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

        // Public requests have no verified account context. Do not forward personal
        // questions or their answers to the model on subsequent turns either.
        var intent = GuestHistoryClassifier.Detect(message);
        if (intent != GuestHistoryIntent.General)
        {
            var sensitive = intent == GuestHistoryIntent.Sensitive;
            var enabled = _features.Chat && _features.History;
            return new AiChatResponse
            {
                ModelUsed = sensitive || !enabled ? "account-help" : "sign-in-required",
                IsFallback = false,
                Text = sensitive
                    ? "Bạn hãy giữ kín mã và thông tin cá nhân. Vui lòng kiểm tra trong tài khoản của bạn."
                    : enabled
                        ? "Bạn đăng nhập để mình tra lịch sử của bạn nhé. Bạn vẫn có thể hỏi về phòng và điểm đến."
                        : "Hiện chưa thể tra lịch sử qua trợ lý. Bạn có thể xem đơn trong tài khoản."
            };
        }

        var location = request.Location is { Latitude: >= -90 and <= 90, Longitude: >= -180 and <= 180 }
            ? request.Location
            : null;

        var result = await _mediator.Send(
            new ProcessAiConciergeQuery(message, History: history, Location: location) { OnDelta = request.OnDelta },
            cancellationToken);

        var label = location is null || result.Intent is "Greeting" or "DestinationAdvice" or "Clarification"
            ? null : _locationService.ReverseGeocode(location.Latitude, location.Longitude)?.DisplayLabel;
        var text = string.IsNullOrWhiteSpace(label)
            ? result.Reply
            : $"Hệ thống ghi nhận vị trí của Quý khách tại {label}. {result.Reply}";

        return new AiChatResponse
        {
            Text = text,
            DestinationImages = _features.Images && result.Intent == "DestinationAdvice"
                ? DestinationAdvice.Images(result.ExtractedFilters.LandmarkSlug) : [],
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

        var context = AiHelper.SanitizeHistory(messages.Take(historyCount));
        var safe = new List<AiChatHistoryMessage>();
        var privateTurn = false;
        foreach (var turn in context)
        {
            if (turn.Role == "user")
                privateTurn = GuestHistoryClassifier.Detect(turn.Content ?? string.Empty) != GuestHistoryIntent.General;
            if (!privateTurn) safe.Add(turn);
        }
        return (message, safe);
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
