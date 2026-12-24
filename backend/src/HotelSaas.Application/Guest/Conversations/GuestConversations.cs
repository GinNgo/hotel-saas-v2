using FluentValidation;
using HotelSaas.Application.Ai.DTOs;
using MediatR;

namespace HotelSaas.Application.Guest.Conversations;

public sealed record ConversationSummary(Guid Id, string Title, DateTime ExpiresAt, DateTime UpdatedAt);
public sealed record ConversationMessage(Guid Id, string Role, string Content, DateTime CreatedAt, AiChatResponse? Response);

public sealed record GetGuestConversationsQuery : IRequest<List<ConversationSummary>>;
public sealed record StartGuestConversationCommand(Guid ClientRequestId) : IRequest<ConversationSummary>;
public sealed record GetGuestMessagesQuery(Guid ConversationId) : IRequest<List<ConversationMessage>>;
public sealed record SendGuestMessageCommand(Guid ConversationId, Guid ClientMessageId, string Message, AiChatLocation? Location = null) : IRequest<AiChatResponse>;
public sealed record DeleteGuestConversationCommand(Guid ConversationId) : IRequest<bool>;

public sealed class StartGuestConversationValidator : AbstractValidator<StartGuestConversationCommand>
{
    public StartGuestConversationValidator() => RuleFor(c => c.ClientRequestId).NotEmpty();
}

public sealed class SendGuestMessageValidator : AbstractValidator<SendGuestMessageCommand>
{
    public SendGuestMessageValidator()
    {
        RuleFor(c => c.ConversationId).NotEmpty();
        RuleFor(c => c.ClientMessageId).NotEmpty();
        RuleFor(c => c.Message).NotEmpty().MaximumLength(500).Must(s => s?.Contains('\0') != true);
        RuleFor(c => c.Location).Must(p => p is null or { Latitude: >= -90 and <= 90, Longitude: >= -180 and <= 180 });
    }
}

public sealed class DeleteGuestConversationValidator : AbstractValidator<DeleteGuestConversationCommand>
{
    public DeleteGuestConversationValidator() => RuleFor(c => c.ConversationId).NotEmpty();
}

/// <summary>All operations are scoped to the authenticated customer by the store.</summary>
public interface IGuestConversationStore
{
    Task<List<ConversationSummary>> ListAsync(CancellationToken ct);
    Task<ConversationSummary> StartAsync(Guid requestId, CancellationToken ct);
    Task<List<ConversationMessage>> ReadAsync(Guid conversationId, CancellationToken ct);
    Task<AiChatResponse> SendAsync(SendGuestMessageCommand message, CancellationToken ct);
    Task<bool> DeleteAsync(Guid conversationId, CancellationToken ct);
}

public sealed class GuestConversationHandlers(IGuestConversationStore store) :
    IRequestHandler<GetGuestConversationsQuery, List<ConversationSummary>>,
    IRequestHandler<StartGuestConversationCommand, ConversationSummary>,
    IRequestHandler<GetGuestMessagesQuery, List<ConversationMessage>>,
    IRequestHandler<SendGuestMessageCommand, AiChatResponse>,
    IRequestHandler<DeleteGuestConversationCommand, bool>
{
    public Task<List<ConversationSummary>> Handle(GetGuestConversationsQuery request, CancellationToken ct) =>
        store.ListAsync(ct);
    public Task<ConversationSummary> Handle(StartGuestConversationCommand request, CancellationToken ct) =>
        store.StartAsync(request.ClientRequestId, ct);
    public Task<List<ConversationMessage>> Handle(GetGuestMessagesQuery request, CancellationToken ct) =>
        store.ReadAsync(request.ConversationId, ct);
    public Task<AiChatResponse> Handle(SendGuestMessageCommand request, CancellationToken ct) =>
        store.SendAsync(request, ct);
    public Task<bool> Handle(DeleteGuestConversationCommand request, CancellationToken ct) =>
        store.DeleteAsync(request.ConversationId, ct);
}
