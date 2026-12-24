using System.Text.Json.Serialization;

namespace HotelSaas.Application.Support;

/// <summary>Notify specific participants to re-fetch. Never send conversation content via invalidations.</summary>
public interface ISupportNotifier
{
    Task ChangedAsync(Guid ticketId, IReadOnlyCollection<Guid> userIds, CancellationToken cancellationToken);
}

/// <summary>Resolve a currently authorized destination for a single signalling exchange.</summary>
public interface ISupportPeerLookup
{
    Task<SupportPeer?> FindAsync(Guid ticketId, Guid callId, Guid userId, Guid deviceId, CancellationToken cancellationToken);
}

public sealed record SupportPeer(Guid UserId, Guid DeviceId);
public sealed record SupportAgent(Guid Id, string Name);

public sealed record SupportMessageDto(Guid Id, Guid TicketId, Guid SenderId, string SenderName,
    string Content, DateTime CreatedAt,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.Never)] Guid? ClientMessageId, string Kind);

public sealed record SupportCallbackDto(Guid Id, DateTime StartsAt, DateTime EndsAt, string Status);

public sealed record SupportCallDto(Guid Id, Guid TicketId, Guid CallerId, Guid CalleeId, string Status,
    DateTime CreatedAt,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.Never)] DateTime? AnsweredAt,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.Never)] DateTime? EndedAt, DateTime ExpiresAt,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.Never)] Guid? CallbackId);

public sealed record SupportTicketDto(Guid Id, Guid PropertyId, string PropertyName, string Subject,
    Guid OwnerId, string OwnerName,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.Never)] Guid? AdminId,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.Never)] string? AdminName, int Version, DateTime CreatedAt,
    DateTime UpdatedAt, int UnreadCount,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.Never)] SupportCallbackDto? Callback,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.Never)] SupportCallDto? Call);
