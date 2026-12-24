namespace HotelSaas.Domain.Entities;

/// <summary>Account-owned guest portal data, independent of staff or operating property.</summary>
public sealed class GuestConversation
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid GuestUserId { get; set; }
    public Guid ClientRequestId { get; set; }
    public string Title { get; set; } = "Cuộc trò chuyện mới";
    public DateTime UpdatedAt { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public long Revision { get; private set; }

    public static GuestConversation Create(Guid owner, Guid requestId, DateTime now) =>
        new() { GuestUserId = owner, ClientRequestId = requestId, UpdatedAt = now, ExpiresAt = now.AddDays(90) };

    /// <summary>Only a completed turn renews the deadline. Never revive expired history.</summary>
    public bool TryAppend(DateTime now)
    {
        if (now >= ExpiresAt) return false;
        UpdatedAt = now;
        ExpiresAt = now.AddDays(90);
        Revision++;
        return true;
    }
}

public sealed class GuestMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ConversationId { get; set; }
    public GuestConversation Conversation { get; set; } = null!;
    public Guid ClientMessageId { get; set; }
    public long Turn { get; set; }
    public DateTime CreatedAt { get; set; }
    public bool IsAssistant { get; set; }
    public bool IsPersonal { get; set; }
    public string Content { get; set; } = string.Empty;
    public string? ResponseJson { get; set; }
}
