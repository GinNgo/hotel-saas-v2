using System.Text.Json;
using HotelSaas.Application.Ai.DTOs;
using HotelSaas.Application.Ai.Queries.ProcessAiChat;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Guest.Conversations;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;

namespace HotelSaas.Infrastructure.GuestConversations;

public sealed class GuestConversationStore(ApplicationDbContext db, ICurrentUserContext current,
    IOptions<ExperienceOptions> options, TimeProvider clock, ISender sender, ILocationLookupService locations)
    : IGuestConversationStore
{
    private DateTime Now => clock.GetUtcNow().UtcDateTime;
    private static NotFoundException Missing() => new("Cuộc trò chuyện đã hết hạn hoặc không tồn tại.");
    private static ConflictException Changed() => new("ERR_CONVERSATION_CHANGED", "Cuộc trò chuyện đã thay đổi. Vui lòng tải lại.");

    private async Task<Guid> RequireCustomerAsync(CancellationToken ct)
    {
        if (!options.Value.History || !options.Value.Chat) throw Missing();
        if (!current.IsAuthenticated || current.UserId == Guid.Empty) throw new UnauthorizedAccessException();
        var id = current.UserId;
        if (current.GlobalRole != GlobalUserRole.Customer ||
            !await db.Users.AsNoTracking().AnyAsync(u => u.Id == id && u.IsActive && u.GlobalRole == GlobalUserRole.Customer, ct))
            throw new ForbiddenException();
        return id;
    }

    private IQueryable<GuestConversation> Owned(Guid userId)
    {
        var now = Now;
        return db.Set<GuestConversation>().AsNoTracking().Where(c => c.GuestUserId == userId && c.ExpiresAt > now);
    }

    private IQueryable<GuestMessage> Messages(Guid userId, Guid conversationId)
    {
        var now = Now;
        return db.Set<GuestMessage>().AsNoTracking().Where(m => m.ConversationId == conversationId &&
            m.Conversation.GuestUserId == userId && m.Conversation.ExpiresAt > now);
    }

    public async Task<List<ConversationSummary>> ListAsync(CancellationToken ct)
    {
        var user = await RequireCustomerAsync(ct);
        return await Owned(user).OrderByDescending(c => c.UpdatedAt).ThenBy(c => c.Id)
            .Select(c => new ConversationSummary(c.Id, c.Title, c.ExpiresAt, c.UpdatedAt)).ToListAsync(ct);
    }

    public async Task<ConversationSummary> StartAsync(Guid requestId, CancellationToken ct)
    {
        var user = await RequireCustomerAsync(ct);
        var item = await Owned(user).SingleOrDefaultAsync(c => c.ClientRequestId == requestId, ct);
        if (item == null)
        {
            item = GuestConversation.Create(user, requestId, Now);
            db.Add(item);
            try
            {
                await db.SaveChangesAsync(ct);
                db.Entry(item).State = EntityState.Detached;
            }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                db.Entry(item).State = EntityState.Detached;
                item = await Owned(user).SingleOrDefaultAsync(c => c.ClientRequestId == requestId, ct) ?? throw Missing();
            }
        }
        return new(item.Id, item.Title, item.ExpiresAt, item.UpdatedAt);
    }

    public async Task<List<ConversationMessage>> ReadAsync(Guid conversationId, CancellationToken ct)
    {
        var user = await RequireCustomerAsync(ct);
        var rows = await Messages(user, conversationId).OrderBy(m => m.Turn).ThenBy(m => m.IsAssistant).ToListAsync(ct);
        if (!await Owned(user).AnyAsync(c => c.Id == conversationId, ct)) throw Missing();
        return rows.Select(m => new ConversationMessage(m.Id, m.IsAssistant ? "assistant" : "user",
            m.Content, m.CreatedAt, m.ResponseJson is null ? null : Restore(m.ResponseJson))).ToList();
    }

    private AiChatResponse Restore(string json)
    {
        var reply = JsonSerializer.Deserialize<AiChatResponse>(json, JsonSerializerOptions.Web) ?? throw Changed();
        return ApplyFlags(reply);
    }

    private AiChatResponse ApplyFlags(AiChatResponse response)
    {
        if (!options.Value.Images)
        {
            response.DestinationImages.Clear();
            foreach (var room in response.RecommendedRooms) room.ImageUrl = null;
        }
        return response;
    }

    public async Task<bool> DeleteAsync(Guid conversationId, CancellationToken ct)
    {
        var user = await RequireCustomerAsync(ct);
        if (await Owned(user).Where(c => c.Id == conversationId).ExecuteDeleteAsync(ct) == 0) throw Missing();
        return true;
    }

    private async Task<AiChatResponse?> ReplayAsync(Guid user, SendGuestMessageCommand command, CancellationToken ct)
    {
        var pair = await Messages(user, command.ConversationId).Where(m => m.ClientMessageId == command.ClientMessageId)
            .OrderBy(m => m.IsAssistant).ToListAsync(ct);
        if (pair.Count == 0) return null;
        if (pair.Count != 2 || pair[0].Content != command.Message.Trim() || pair[1].ResponseJson is not { } response)
            throw Changed();
        var replay = Restore(response);
        replay.ConversationExpiresAt = await Owned(user)
            .Where(c => c.Id == command.ConversationId).Select(c => (DateTime?)c.ExpiresAt)
            .SingleOrDefaultAsync(ct) ?? throw Missing();
        return replay;
    }

    public async Task<AiChatResponse> SendAsync(SendGuestMessageCommand command, CancellationToken ct)
    {
        var user = await RequireCustomerAsync(ct);
        if (GuestHistoryClassifier.Detect(command.Message) == GuestHistoryIntent.Sensitive)
            throw new BadRequestException("ERR_PRIVATE_CHAT_DATA", "Không gửi mật khẩu, mã đặt phòng hay thông tin định danh trong trò chuyện. Vui lòng kiểm tra trong tài khoản.");
        var id = command.ConversationId;
        var conversation = await Owned(user).SingleOrDefaultAsync(c => c.Id == id, ct) ?? throw Missing();
        if (await ReplayAsync(user, command, ct) is { } previous) return previous;

        var question = command.Message.Trim();
        var personal = await new GuestHistoryAnswers(db, locations, clock).AnswerAsync(user, question, ct);
        AiChatResponse result;
        if (personal is null)
        {
            var history = await Messages(user, id).Where(m => !m.IsPersonal)
                .OrderByDescending(m => m.Turn).ThenByDescending(m => m.IsAssistant).Take(6)
                .Select(m => new AiChatHistoryMessage { Role = m.IsAssistant ? "assistant" : "user", Content = m.Content })
                .ToListAsync(ct);
            history.Reverse();
            result = await sender.Send(new ProcessAiChatQuery(question, history, command.Location), ct);
        }
        else
        {
            result = new AiChatResponse { Text = personal.Text, GuestBookingId = personal.BookingId, ModelUsed = "account-history", IsFallback = false };
        }

        // No database lock during provider I/O. Check ownership, expiry, account status and
        // revision again before persisting the pair atomically. Deleted chats cannot reappear.
        if (await RequireCustomerAsync(ct) != user) throw new ForbiddenException();
        var live = await Owned(user).SingleOrDefaultAsync(c => c.Id == id, ct) ?? throw Missing();
        if (live.Revision != conversation.Revision)
            return await ReplayAsync(user, command, ct) ?? throw Changed();

        var now = Now;
        db.Attach(live);
        if (!live.TryAppend(now)) throw Missing();
        if (live.Revision == 1)
        {
            var length = Math.Min(80, question.Length);
            if (length > 0 && char.IsHighSurrogate(question[length - 1])) length--;
            live.Title = question[..length];
        }

        // Do not copy quoted text into a second conversation with a different deadline.
        var snapshot = GuestHistoryClassifier.Detect(question) == GuestHistoryIntent.PriorQuestion
            ? new AiChatResponse { Text = "Bạn đã tra cứu tin nhắn trước đó. Hãy hỏi lại để xem lịch sử còn lưu.", ModelUsed = "account-history", IsFallback = false }
            : result;

        GuestMessage Message(bool assistant) => new()
        {
            ConversationId = id,
            ClientMessageId = command.ClientMessageId,
            CreatedAt = now,
            Turn = live.Revision,
            IsAssistant = assistant,
            IsPersonal = personal != null,
            Content = assistant ? snapshot.Text : question,
            ResponseJson = assistant ? JsonSerializer.Serialize(snapshot, JsonSerializerOptions.Web) : null
        };
        var prompt = Message(false);
        var answer = Message(true);
        db.AddRange(prompt, answer);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (ex is DbUpdateConcurrencyException ||
            ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation or PostgresErrorCodes.ForeignKeyViolation })
        {
            if (!await Owned(user).AnyAsync(c => c.Id == id, ct)) throw Missing();
            return await ReplayAsync(user, command, ct) ?? throw Changed();
        }
        finally
        {
            db.Entry(prompt).State = EntityState.Detached;
            db.Entry(answer).State = EntityState.Detached;
            db.Entry(live).State = EntityState.Detached;
        }
        result.ConversationExpiresAt = live.ExpiresAt;
        return ApplyFlags(result);
    }
}
