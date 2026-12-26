using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Support;
using HotelSaas.Domain.Entities;
using HotelSaas.Infrastructure.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace HotelSaas.Infrastructure.Support;

internal sealed partial class SupportTickets(
    ApplicationDbContext db, SupportAccess access, IServiceScopeFactory scopes,
    IOptions<ExperienceOptions> features, ISupportNotifier notifier, ILogger<SupportTickets> logger) :
    IRequestHandler<ListSupportTickets, SupportTicketDto[]>,
    IRequestHandler<GetSupportAttentionCount, int>,
    IRequestHandler<GetSupportTicket, SupportTicketDto>,
    IRequestHandler<GetSupportStaff, SupportAgent[]>,
    IRequestHandler<GetSupportMessages, SupportMessageDto[]>,
    IRequestHandler<GetSupportCall, SupportCallDto>,
    IRequestHandler<CreateSupportTicket, SupportTicketDto>,
    IRequestHandler<PostSupportMessage, SupportMessageDto>,
    IRequestHandler<ReadSupportMessages, SupportTicketDto>,
    IRequestHandler<ChangeSupportTicket, SupportTicketDto>
{
    private static ConflictException Stale() =>
        new("ERR_SUPPORT_CHANGED", "Yêu cầu đã thay đổi. Vui lòng tải lại trước khi tiếp tục.");

    private static IQueryable<SupportMessage> Messages(ApplicationDbContext context, SupportTicket t) =>
        context.Set<SupportMessage>().IgnoreQueryFilters()
            .Where(m => m.TicketId == t.Id && m.TenantId == t.TenantId && m.PropertyId == t.PropertyId);

    private static SupportMessageDto ToDto(SupportMessage m) =>
        new(m.Id, m.TicketId, m.SenderId, m.SenderName, m.Content, m.CreatedAtUtc,
            m.ClientMessageId, m.ClientMessageId.HasValue ? "Text" : "System");

    private static SupportCallDto ToDto(SupportCall c, DateTime now)
    {
        var status = EffectiveStatus(c, now);
        return new(c.Id, c.TicketId, c.CallerId, c.CalleeId, status.ToString(), c.CreatedAtUtc,
            c.AnsweredAtUtc, c.EndedAtUtc ?? (status != c.Status ? c.ExpiresAtUtc : null), c.ExpiresAtUtc, c.CallbackId);
    }

    private async Task<SupportTicketDto[]> TicketsAsync(SupportActor actor, Guid? id, CancellationToken ct)
    {
        var visible = SupportAccess.Visible(db, actor, queue: true).AsNoTracking();
        if (id.HasValue) visible = visible.Where(t => t.Id == id.Value);
        var messages = db.Set<SupportMessage>().IgnoreQueryFilters();
        var calls = db.Set<SupportCall>().IgnoreQueryFilters();
        var callbacks = db.Set<SupportCallback>().IgnoreQueryFilters();
        var user = actor.Id;
        var admin = actor.IsAdmin;
        var rows = await (
            from t in visible
            join c in calls on t.LatestCallId equals c.Id into latest
            from call in latest.DefaultIfEmpty()
            join cb in callbacks on t.LatestCallbackId equals cb.Id into scheduled
            from callback in scheduled.DefaultIfEmpty()
            orderby t.ActivityAtUtc descending, t.Id
            select new
            {
                Ticket = t, Call = call, Callback = callback,
                Unread = admin && t.AdminId == null ? 0 : messages.Count(m =>
                    m.TicketId == t.Id && m.SenderId != user &&
                    m.Sequence > (admin ? t.AdminReadThrough : t.OwnerReadThrough))
            }).AsNoTracking().ToListAsync(ct);

        var now = access.Now;
        return rows.Select(row =>
        {
            var t = row.Ticket;
            var queueOnly = admin && t.AdminId == null;
            var call = !queueOnly && row.Call?.TicketId == t.Id ? ToDto(row.Call, now) : null;
            var cb = queueOnly ? null : row.Callback;
            var callback = cb is null || cb.TicketId != t.Id ? null :
                new SupportCallbackDto(cb.Id, cb.StartsAtUtc, cb.EndsAtUtc, EffectiveStatus(cb, row.Call, now).ToString());
            return new SupportTicketDto(t.Id, t.PropertyId, t.PropertyName, t.Subject, t.OwnerId, t.OwnerName,
                t.AdminId, t.AdminName, t.Version, t.CreatedAtUtc, t.ActivityAtUtc, row.Unread, callback, call);
        }).ToArray();
    }

    public async Task<SupportTicketDto[]> Handle(ListSupportTickets request, CancellationToken ct)
        => await TicketsAsync(await access.ActorAsync(ct), null, ct);

    public async Task<int> Handle(GetSupportAttentionCount request, CancellationToken ct)
    {
        var actor = await access.ActorAsync(ct);
        var visible = SupportAccess.Visible(db, actor, queue: true).AsNoTracking();
        var messages = db.Set<SupportMessage>().IgnoreQueryFilters();
        // A waiting ticket needs attention before its content can be read. Count each
        // visible conversation once regardless of how many messages are unread.
        return await visible.CountAsync(t => (actor.IsAdmin && t.AdminId == null) ||
            messages.Any(m => m.TicketId == t.Id && m.TenantId == t.TenantId && m.PropertyId == t.PropertyId &&
                m.SenderId != actor.Id && m.Sequence > (actor.IsAdmin ? t.AdminReadThrough : t.OwnerReadThrough)), ct);
    }

    public async Task<SupportTicketDto> Handle(GetSupportTicket request, CancellationToken ct)
        => (await TicketsAsync(await access.ActorAsync(ct), request.Id, ct)).SingleOrDefault() ?? throw new NotFoundException();

    public async Task<SupportAgent[]> Handle(GetSupportStaff request, CancellationToken ct)
    {
        var actor = await access.ActorAsync(ct);
        if (actor.IsAdmin || !features.Value.Handover) throw new ForbiddenException();
        var t = await SupportAccess.Visible(db, actor, false).AsNoTracking().SingleOrDefaultAsync(t => t.Id == request.Id, ct)
            ?? throw new NotFoundException();
        return await SupportAccess.Staff(db, t.TenantId, t.PropertyId, access.Now)
            .Where(u => u.Id != actor.Id).OrderBy(u => u.FullName)
            .Select(u => new SupportAgent(u.Id, u.FullName)).ToArrayAsync(ct);
    }

    public async Task<SupportMessageDto[]> Handle(GetSupportMessages request, CancellationToken ct)
    {
        var actor = await access.ActorAsync(ct);
        var tickets = SupportAccess.Visible(db, actor, false).Where(t => t.Id == request.Id);
        if (!await tickets.AnyAsync(ct)) throw new NotFoundException();
        // Re-evaluate ownership as part of the final SELECT, even after resolving a cursor.
        var query = db.Set<SupportMessage>().IgnoreQueryFilters().AsNoTracking()
            .Where(m => tickets.Any(t => t.Id == m.TicketId && t.TenantId == m.TenantId && t.PropertyId == m.PropertyId));
        if (request.AfterId is Guid after)
        {
            var sequence = await query.Where(m => m.Id == after).Select(m => (int?)m.Sequence).SingleOrDefaultAsync(ct)
                ?? throw new NotFoundException();
            query = query.Where(m => m.Sequence > sequence);
        }
        var rows = await query.OrderBy(m => m.Sequence).ToArrayAsync(ct);
        return rows.Select(ToDto).ToArray();
    }

    public async Task<SupportCallDto> Handle(GetSupportCall request, CancellationToken ct)
    {
        var actor = await access.ActorAsync(ct);
        if (!features.Value.Voice) throw new ForbiddenException();
        var tickets = SupportAccess.Visible(db, actor, false).Where(t => t.Id == request.Id);
        var call = await db.Set<SupportCall>().IgnoreQueryFilters().AsNoTracking()
            .SingleOrDefaultAsync(c => c.Id == request.CallId && tickets.Any(t => t.Id == c.TicketId), ct)
            ?? throw new NotFoundException();
        return ToDto(call, access.Now);
    }
}
