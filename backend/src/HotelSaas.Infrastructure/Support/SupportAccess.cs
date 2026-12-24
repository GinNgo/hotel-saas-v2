using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Support;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace HotelSaas.Infrastructure.Support;

internal sealed record SupportActor(Guid Id, string Name, bool IsAdmin, Guid? TenantId, Guid? PropertyId);

/// <summary>
/// Access for the help desk is independent of operational diagnostic grants. Platform
/// claims authorize only queue discovery and the administrator's assigned conversations.
/// </summary>
internal sealed class SupportAccess(ApplicationDbContext db, ICurrentUserContext current,
    IOptions<ExperienceOptions> features, TimeProvider time) : ISupportPeerLookup
{
    public DateTime Now => time.GetUtcNow().UtcDateTime;

    public static IQueryable<User> ActiveUsers(ApplicationDbContext context, DateTime now) =>
        context.Users.AsNoTracking().Where(u => u.IsActive && (u.LockoutEndUtc == null || u.LockoutEndUtc <= now));

    public static IQueryable<Property> Properties(ApplicationDbContext context) =>
        context.Properties.IgnoreQueryFilters().AsNoTracking()
            .Where(p => p.Status == PropertyStatus.Active &&
                context.Tenants.Any(t => t.Id == p.TenantId && t.Status == TenantStatus.Active));

    // An explicitly suspended local assignment always overrides a tenant-wide assignment.
    public static IQueryable<User> Staff(ApplicationDbContext context, Guid tenantId, Guid propertyId, DateTime now)
    {
        var members = context.TenantStaffMembers.IgnoreQueryFilters().AsNoTracking().Where(m => m.TenantId == tenantId);
        return ActiveUsers(context, now).Where(u =>
            u.GlobalRole == GlobalUserRole.TenantStaff &&
            members.Any(m => m.UserId == u.Id && m.IsActive &&
                (m.PropertyId == propertyId || m.PropertyId == null) &&
                (m.StaffRole == StaffRole.Owner || m.StaffRole == StaffRole.Manager ||
                 m.StaffRole == StaffRole.Receptionist || m.StaffRole == StaffRole.Housekeeper)) &&
            !members.Any(m => m.UserId == u.Id && m.PropertyId == propertyId && !m.IsActive));
    }

    public async Task<SupportActor> ActorAsync(CancellationToken ct)
    {
        if (!features.Value.Support) throw new NotFoundException();
        if (!current.IsAuthenticated || current.UserId == Guid.Empty) throw new ForbiddenException();

        var users = ActiveUsers(db, Now);
        var admin = current.GlobalRole == GlobalUserRole.SuperAdmin;
        if (admin)
        {
            users = users.Where(u => u.GlobalRole == GlobalUserRole.SuperAdmin);
        }
        else
        {
            if (current.GlobalRole != GlobalUserRole.TenantStaff ||
                current.TenantId is not Guid tenant || current.PropertyId is not Guid property ||
                current.ExcludedPropertyIds.Contains(property) ||
                !await Properties(db).AnyAsync(p => p.TenantId == tenant && p.Id == property, ct))
                throw new ForbiddenException("ERR_PROPERTY_REQUIRED", "Vui lòng chọn cơ sở đang được phân công.");

            users = Staff(db, tenant, property, Now);
        }

        var name = await users.Where(u => u.Id == current.UserId).Select(u => u.FullName).SingleOrDefaultAsync(ct)
            ?? throw new ForbiddenException();
        return new(current.UserId, name, admin, current.TenantId, current.PropertyId);
    }

    public static IQueryable<SupportTicket> Visible(ApplicationDbContext context, SupportActor actor, bool queue)
    {
        var tickets = context.Set<SupportTicket>();
        if (!actor.IsAdmin)
            return tickets.Where(t => t.OwnerId == actor.Id && t.TenantId == actor.TenantId && t.PropertyId == actor.PropertyId);

        var properties = Properties(context);
        return tickets.IgnoreQueryFilters()
            .Where(t => (t.AdminId == actor.Id || (queue && t.AdminId == null)) &&
                properties.Any(p => p.Id == t.PropertyId && p.TenantId == t.TenantId));
    }

    // Hub calls do not rely on a tenant selected in a different HTTP request. Resolve both
    // participants from the persisted call, re-checking account status on every exchange.
    public async Task<SupportPeer?> FindAsync(Guid ticketId, Guid callId, Guid userId, Guid deviceId, CancellationToken cancellationToken)
    {
        if (!features.Value.Support || !features.Value.Voice || userId == Guid.Empty || deviceId == Guid.Empty)
            return null;

        var now = Now;
        var session = await (
            from call in db.Set<SupportCall>().IgnoreQueryFilters().AsNoTracking()
            join ticket in db.Set<SupportTicket>().IgnoreQueryFilters().AsNoTracking() on call.TicketId equals ticket.Id
            where ticket.Id == ticketId && call.Id == callId && ticket.LatestCallId == call.Id &&
                call.Status == SupportCallStatus.Active && call.ExpiresAtUtc > now &&
                ((call.CallerId == userId && call.CallerDeviceId == deviceId) ||
                 (call.CalleeId == userId && call.CalleeDeviceId == deviceId)) &&
                ((call.CallerId == ticket.AdminId && call.CalleeId == ticket.OwnerId) ||
                 (call.CallerId == ticket.OwnerId && call.CalleeId == ticket.AdminId))
            select new { call, ticket.AdminId, ticket.OwnerId, ticket.PropertyId, ticket.TenantId }
        ).SingleOrDefaultAsync(cancellationToken);

        if (session is null || session.call.CalleeDeviceId is not Guid receiver ||
            !await Properties(db).AnyAsync(p => p.Id == session.PropertyId && p.TenantId == session.TenantId, cancellationToken) ||
            !await ActiveUsers(db, now).AnyAsync(u => u.Id == session.AdminId && u.GlobalRole == GlobalUserRole.SuperAdmin, cancellationToken) ||
            !await Staff(db, session.TenantId, session.PropertyId, now).AnyAsync(u => u.Id == session.OwnerId, cancellationToken))
            return null;

        return userId == session.call.CallerId
            ? new SupportPeer(session.call.CalleeId, receiver)
            : new SupportPeer(session.call.CallerId, session.call.CallerDeviceId);
    }
}
