using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Support;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Npgsql;

namespace HotelSaas.Infrastructure.Support;

internal sealed partial class SupportTickets
{
    private sealed record Mutation(SupportTicket Ticket, SupportActor Actor, ApplicationDbContext Context, DateTime Now)
    {
        public SupportMessage? Message { get; private set; }
        public bool Changed { get; set; }
        public SupportCall? Call { get; set; }
        public SupportCallback? Callback { get; set; }

        public void AddMessage(string content, Guid? clientId = null)
        {
            Message = new SupportMessage
            {
                Id = Guid.NewGuid(), TicketId = Ticket.Id, TenantId = Ticket.TenantId, PropertyId = Ticket.PropertyId,
                CreatedAtUtc = Now, Sequence = ++Ticket.LastSequence, ClientMessageId = clientId,
                SenderId = Actor.Id, SenderName = Actor.Name, Content = content
            };
            Context.Add(Message);
            Changed = true;
            Ticket.ActivityAtUtc = Now;
        }
    }

    private async Task NotifyAsync(SupportTicket ticket, Guid previousOwner, bool queueChanged, CancellationToken ct)
    {
        var users = new HashSet<Guid> { ticket.OwnerId, previousOwner };
        if (ticket.AdminId is Guid admin) users.Add(admin);
        try
        {
            // SuperAdmins can discover unassigned tickets. Refresh their queue on entry/exit
            // only. The hub sends no content and REST checks visibility again on every read.
            if (queueChanged)
            {
                users.UnionWith(await SupportAccess.ActiveUsers(db, access.Now)
                    .Where(u => u.GlobalRole == GlobalUserRole.SuperAdmin)
                    .Select(u => u.Id).ToArrayAsync(ct));
            }
            await notifier.ChangedAsync(ticket.Id, users, ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // Commit has already succeeded. Reconnection/polling recovers missed invalidations.
            logger.LogWarning("Support notification unavailable for {TicketId} ({Failure})", ticket.Id, ex.GetType().Name);
        }
    }

    public async Task<SupportTicketDto> Handle(CreateSupportTicket request, CancellationToken ct)
    {
        var actor = await access.ActorAsync(ct);
        if (actor.IsAdmin || actor.TenantId is not Guid tenant || actor.PropertyId is not Guid property)
            throw new ForbiddenException();
        await using var tx = db.Database.IsRelational() ? await db.Database.BeginTransactionAsync(ct) : null;
        if (db.Database.IsNpgsql())
            await db.LockIdempotencyKeyAsync(property, $"support-{actor.Id:N}-{request.ClientMessageId:N}", ct);

        var prior = await db.Set<SupportTicket>().AsNoTracking().SingleOrDefaultAsync(t =>
            t.TenantId == tenant && t.PropertyId == property && t.CreatedById == actor.Id &&
            t.ClientRequestId == request.ClientMessageId, ct);
        if (prior is not null)
        {
            if (prior.OwnerId != actor.Id) throw new NotFoundException();
            if (prior.Subject != request.Subject.Trim() ||
                !await Messages(db, prior).AnyAsync(m => m.Sequence == 1 && m.Content == request.Content.Trim(), ct))
                throw Stale();
            return await Handle(new GetSupportTicket(prior.Id), ct);
        }

        var now = access.Now;
        var ticket = new SupportTicket
        {
            Id = Guid.NewGuid(), TenantId = tenant, PropertyId = property,
            PropertyName = await db.Properties.Where(p => p.Id == property && p.TenantId == tenant)
                .Select(p => p.Name).SingleAsync(ct),
            Subject = request.Subject.Trim(), OwnerId = actor.Id, OwnerName = actor.Name,
            CreatedById = actor.Id, ClientRequestId = request.ClientMessageId, CreatedAtUtc = now
        };
        db.Add(ticket);
        new Mutation(ticket, actor, db, now).AddMessage(request.Content.Trim(), request.ClientMessageId);
        await PersistAsync(db, ct);
        if (tx != null) await tx.CommitAsync(ct);
        await NotifyAsync(ticket, actor.Id, queueChanged: true, ct);
        return await Handle(new GetSupportTicket(ticket.Id), ct);
    }

    private static async Task PersistAsync(ApplicationDbContext context, CancellationToken ct)
    {
        try
        {
            await context.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw Stale();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            throw Stale();
        }
    }

    // A separate scope pins the interceptor to the partition resolved from the authorized
    // ticket. Never modify the HTTP caller's tenant context or any operational entities.
    private async Task<Mutation> MutateAsync(Guid id, bool claim, Func<Mutation, Task> apply, CancellationToken ct)
    {
        var actor = await access.ActorAsync(ct);
        var target = await SupportAccess.Visible(db, actor, claim).AsNoTracking()
            .Where(t => t.Id == id).Select(t => new { t.TenantId, t.PropertyId }).SingleOrDefaultAsync(ct)
            ?? throw new NotFoundException();
        await using var scope = scopes.CreateAsyncScope();
        var services = scope.ServiceProvider;
        services.GetRequiredService<ICurrentTenantService>().TenantId = target.TenantId;
        services.GetRequiredService<ICurrentPropertyService>().PropertyId = target.PropertyId;
        var context = services.GetRequiredService<ApplicationDbContext>();
        await using var tx = context.Database.IsRelational() ? await context.Database.BeginTransactionAsync(ct) : null;
        if (context.Database.IsNpgsql())
            await context.LockIdempotencyKeyAsync(target.PropertyId, $"support-{id:N}", ct);

        // Recheck after locking, including the claimant and owner, before creating any child row.
        var ticket = await context.Set<SupportTicket>().SingleOrDefaultAsync(t =>
            t.Id == id && t.TenantId == target.TenantId && t.PropertyId == target.PropertyId, ct)
            ?? throw new NotFoundException();
        var now = access.Now;
        if (actor.IsAdmin)
        {
            if (ticket.AdminId != actor.Id && !(claim && ticket.AdminId == null)) throw new NotFoundException();
            if (!await SupportAccess.ActiveUsers(context, now)
                .AnyAsync(u => u.Id == actor.Id && u.GlobalRole == GlobalUserRole.SuperAdmin, ct))
                throw new ForbiddenException();
        }
        else if (ticket.OwnerId != actor.Id) throw new NotFoundException();

        if (!await SupportAccess.Properties(context).AnyAsync(p => p.Id == ticket.PropertyId && p.TenantId == ticket.TenantId, ct) ||
            !await SupportAccess.Staff(context, ticket.TenantId, ticket.PropertyId, now).AnyAsync(u => u.Id == ticket.OwnerId, ct))
            throw new ForbiddenException();

        var before = ticket.OwnerId;
        var mutation = new Mutation(ticket, actor, context, now);
        await apply(mutation);
        if (mutation.Changed) await PersistAsync(context, ct);
        if (tx != null) await tx.CommitAsync(ct);
        if (mutation.Changed) await NotifyAsync(ticket, before, queueChanged: claim, ct);
        return mutation;
    }

    public async Task<SupportMessageDto> Handle(PostSupportMessage request, CancellationToken ct)
    {
        SupportMessage? prior = null;
        var mutation = await MutateAsync(request.Id, false, async m =>
        {
            prior = await Messages(m.Context, m.Ticket).AsNoTracking()
                .SingleOrDefaultAsync(x => x.SenderId == m.Actor.Id && x.ClientMessageId == request.ClientMessageId, ct);
            if (prior is null) m.AddMessage(request.Content.Trim(), request.ClientMessageId);
            else if (prior.Content != request.Content.Trim()) throw Stale();
        }, ct);
        return ToDto(prior ?? mutation.Message!);
    }

    public async Task<SupportTicketDto> Handle(ReadSupportMessages request, CancellationToken ct)
    {
        await MutateAsync(request.Id, false, async m =>
        {
            var seq = await Messages(m.Context, m.Ticket).Where(x => x.Id == request.MessageId)
                .Select(x => (int?)x.Sequence).SingleOrDefaultAsync(ct) ?? throw new NotFoundException();
            var t = m.Ticket;
            if (m.Actor.IsAdmin && t.AdminReadThrough < seq)
            {
                t.AdminReadThrough = seq;
                m.Changed = true;
            }
            if (!m.Actor.IsAdmin && t.OwnerReadThrough < seq)
            {
                t.OwnerReadThrough = seq;
                m.Changed = true;
            }
        }, ct);
        return await Handle(new GetSupportTicket(request.Id), ct);
    }

    public async Task<SupportTicketDto> Handle(ChangeSupportTicket request, CancellationToken ct)
    {
        var result = await MutateAsync(request.Id, request.Action == SupportAction.Claim, async m =>
        {
            var t = m.Ticket;
            if (request.ExpectedVersion != t.Version) throw Stale();
            t.Version++;
            if (t.LatestCallId is Guid callId)
                m.Call = await m.Context.Set<SupportCall>().SingleAsync(c => c.Id == callId && c.TicketId == t.Id, ct);
            if (t.LatestCallbackId is Guid callbackId)
                m.Callback = await m.Context.Set<SupportCallback>().SingleAsync(c => c.Id == callbackId && c.TicketId == t.Id, ct);

            if (request.Action != SupportAction.Timeout) Expire(m);
            switch (request.Action)
            {
                case SupportAction.Claim:
                    if (!m.Actor.IsAdmin) throw new ForbiddenException();
                    if (t.AdminId.HasValue) throw Stale();
                    t.AdminId = m.Actor.Id;
                    t.AdminName = m.Actor.Name;
                    m.AddMessage($"{m.Actor.Name} đã nhận xử lý yêu cầu.");
                    break;
                case SupportAction.Handover:
                    if (m.Actor.IsAdmin || !features.Value.Handover ||
                        request.ToStaffId == m.Actor.Id || request.ToStaffId is null) throw new ForbiddenException();
                    EnsureIdle(m);
                    var next = await SupportAccess.Staff(m.Context, t.TenantId, t.PropertyId, m.Now)
                        .SingleOrDefaultAsync(u => u.Id == request.ToStaffId, ct) ?? throw new ForbiddenException();
                    m.Context.Add(new SupportHandover
                    {
                        Id = Guid.NewGuid(), TenantId = t.TenantId, PropertyId = t.PropertyId, TicketId = t.Id,
                        FromStaffId = t.OwnerId, ToStaffId = next.Id, Version = t.Version, CreatedAtUtc = m.Now
                    });
                    t.OwnerId = next.Id;
                    t.OwnerName = next.FullName;
                    t.OwnerReadThrough = 0;
                    m.AddMessage($"{m.Actor.Name} đã bàn giao yêu cầu cho {next.FullName}.");
                    break;
                default:
                    if (!features.Value.Voice && request.Action != SupportAction.CancelCallback)
                        throw new ForbiddenException();
                    await ChangeVoiceAsync(m, request, ct);
                    break;
            }
        }, ct);

        // The former owner cannot re-read this ticket. Return only the snapshot they just approved.
        if (request.Action == SupportAction.Handover)
        {
            var t = result.Ticket;
            return new(t.Id, t.PropertyId, t.PropertyName, t.Subject, t.OwnerId, t.OwnerName,
                t.AdminId, t.AdminName, t.Version, t.CreatedAtUtc, t.ActivityAtUtc, 0,
                result.Callback is { } c ? new(c.Id, c.StartsAtUtc, c.EndsAtUtc, c.Status.ToString()) : null, null);
        }
        return await Handle(new GetSupportTicket(request.Id), ct);
    }
}
