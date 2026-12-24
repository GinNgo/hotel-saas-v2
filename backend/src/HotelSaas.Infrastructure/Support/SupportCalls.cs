using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Support;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Infrastructure.Support;

internal sealed partial class SupportTickets
{
    private static SupportCallStatus EffectiveStatus(SupportCall c, DateTime now) =>
        c.ExpiresAtUtc > now ? c.Status : c.Status switch
        {
            SupportCallStatus.Ringing => SupportCallStatus.Missed,
            SupportCallStatus.Active => SupportCallStatus.Ended,
            _ => c.Status
        };

    private static SupportCallbackStatus EffectiveStatus(SupportCallback callback, SupportCall? call, DateTime now)
    {
        if (callback.Status is not (SupportCallbackStatus.Pending or SupportCallbackStatus.Confirmed))
            return callback.Status;
        if (call?.CallbackId == callback.Id && call.AnsweredAtUtc.HasValue)
            return SupportCallbackStatus.Completed;
        return callback.EndsAtUtc <= now ? SupportCallbackStatus.Missed : callback.Status;
    }

    // Reads project timeout deterministically even when no device remains online.
    // The next mutation persists the terminal state before starting any replacement.
    private static void Expire(Mutation m)
    {
        if (m.Call is { } call && EffectiveStatus(call, m.Now) != call.Status)
        {
            call.Status = EffectiveStatus(call, m.Now);
            call.EndedAtUtc = call.ExpiresAtUtc;
        }
        if (m.Callback is { } cb) cb.Status = EffectiveStatus(cb, m.Call, m.Now);
    }

    private static void EnsureIdle(Mutation m)
    {
        if (m.Call?.Status is SupportCallStatus.Active or SupportCallStatus.Ringing)
            throw new ConflictException("ERR_CALL_BUSY", "Hãy kết thúc cuộc gọi trước.");
    }

    private static async Task ChangeVoiceAsync(Mutation m, ChangeSupportTicket request, CancellationToken ct)
    {
        var t = m.Ticket;
        var cb = m.Callback;
        switch (request.Action)
        {
            case SupportAction.Schedule:
                if (m.Actor.IsAdmin) throw new ForbiddenException();
                EnsureIdle(m);
                if (request.StartsAt?.UtcDateTime is not DateTime start ||
                    request.EndsAt?.UtcDateTime is not DateTime end || start <= m.Now ||
                    end - start < TimeSpan.FromMinutes(1) || end - start > TimeSpan.FromDays(1))
                    throw new BadRequestException("ERR_SUPPORT_WINDOW", "Chọn khung giờ tương lai dài từ một phút đến 24 giờ.");
                if (cb != null)
                {
                    if (cb.Status is SupportCallbackStatus.Pending or SupportCallbackStatus.Confirmed)
                        cb.Status = SupportCallbackStatus.Cancelled;
                    await PersistAsync(m.Context, ct);
                }
                var next = new SupportCallback
                {
                    Id = Guid.NewGuid(), TenantId = t.TenantId, PropertyId = t.PropertyId, TicketId = t.Id,
                    StartsAtUtc = start, EndsAtUtc = end, CreatedAtUtc = m.Now, Status = SupportCallbackStatus.Pending
                };
                m.Context.Add(next);
                t.LatestCallbackId = next.Id;
                m.AddMessage("Cơ sở đã đề nghị khung giờ gọi lại.");
                break;
            case SupportAction.Confirm:
                if (!m.Actor.IsAdmin) throw new ForbiddenException();
                if (cb?.Status != SupportCallbackStatus.Pending) throw Stale();
                cb.Status = SupportCallbackStatus.Confirmed;
                m.AddMessage("Quản trị viên đã xác nhận lịch gọi lại.");
                break;
            case SupportAction.CancelCallback:
                EnsureIdle(m);
                if (cb?.Status is not (SupportCallbackStatus.Pending or SupportCallbackStatus.Confirmed))
                    throw Stale();
                cb.Status = SupportCallbackStatus.Cancelled;
                m.AddMessage($"{m.Actor.Name} đã hủy lịch gọi lại.");
                break;
            case SupportAction.Dial:
                await DialAsync(m, request, ct);
                break;
            default:
                Transition(m, request);
                break;
        }
    }

    private static async Task DialAsync(Mutation m, ChangeSupportTicket request, CancellationToken ct)
    {
        EnsureIdle(m);
        var t = m.Ticket;
        if (t.AdminId is not Guid admin || !await SupportAccess.ActiveUsers(m.Context, m.Now)
                .AnyAsync(u => u.Id == admin && u.GlobalRole == GlobalUserRole.SuperAdmin, ct))
            throw new ConflictException("ERR_SUPPORT_UNASSIGNED", "Chưa có quản trị viên sẵn sàng nhận cuộc gọi.");

        if (m.Actor.IsAdmin)
        {
            if (m.Callback is not { Status: SupportCallbackStatus.Confirmed } cb ||
                cb.Id != request.CallbackId || cb.StartsAtUtc > m.Now || cb.EndsAtUtc <= m.Now)
                throw new ConflictException("ERR_SUPPORT_WINDOW", "Chỉ gọi lại trong khung giờ đã xác nhận.");
        }
        else if (request.CallbackId.HasValue) throw new ForbiddenException();

        // Serialize overlapping participants as well as tickets so a busy administrator
        // cannot take simultaneous calls from two different properties.
        if (m.Context.Database.IsNpgsql())
        {
            await m.Context.LockIdempotencyKeyAsync(admin, "support-admin", ct);
            await m.Context.LockIdempotencyKeyAsync(t.OwnerId, "support-staff", ct);
        }
        if (await m.Context.Set<SupportCall>().IgnoreQueryFilters().AnyAsync(c =>
            (c.CalleeId == admin || c.CallerId == admin || c.CalleeId == t.OwnerId || c.CallerId == t.OwnerId) &&
            (c.Status == SupportCallStatus.Ringing || c.Status == SupportCallStatus.Active) && c.ExpiresAtUtc > m.Now, ct))
            throw new ConflictException("ERR_CALL_BUSY", "Người nhận đang bận. Bạn có thể nhắn tin hoặc hẹn gọi lại.");

        if (m.Call != null) await PersistAsync(m.Context, ct);
        var call = new SupportCall
        {
            Id = Guid.NewGuid(), TicketId = t.Id, TenantId = t.TenantId, PropertyId = t.PropertyId,
            CallerId = m.Actor.Id, CalleeId = m.Actor.IsAdmin ? t.OwnerId : admin,
            CallerDeviceId = request.DeviceId ?? throw new BadRequestException(), CallbackId = request.CallbackId,
            CreatedAtUtc = m.Now, ExpiresAtUtc = m.Now.AddSeconds(45), Status = SupportCallStatus.Ringing
        };
        m.Context.Add(call);
        t.LatestCallId = call.Id;
        m.AddMessage(m.Actor.IsAdmin ? "Quản trị viên đang gọi lại." : "Cơ sở đang gọi hỗ trợ.");
    }

    private static void Transition(Mutation m, ChangeSupportTicket request)
    {
        var call = m.Call;
        if (call == null || request.CallId != call.Id) throw Stale();
        var caller = call.CallerId == m.Actor.Id && call.CallerDeviceId == request.DeviceId;
        var recipient = call.CalleeId == m.Actor.Id;
        if (request.Action == SupportAction.Hangup)
        {
            if (call.Status != SupportCallStatus.Active) throw Stale();
            if (!caller && !(recipient && call.CalleeDeviceId == request.DeviceId)) throw new ForbiddenException();
            call.Status = SupportCallStatus.Ended;
            call.EndedAtUtc = m.Now;
            m.AddMessage("Cuộc gọi đã kết thúc.");
            return;
        }
        if (call.Status != SupportCallStatus.Ringing) throw Stale();

        switch (request.Action)
        {
            case SupportAction.Answer when recipient:
                call.Status = SupportCallStatus.Active;
                call.CalleeDeviceId = request.DeviceId ?? throw new BadRequestException();
                call.AnsweredAtUtc = m.Now;
                call.ExpiresAtUtc = m.Now.AddHours(2);
                if (call.CallbackId.HasValue && m.Callback is { } cb && cb.Id == call.CallbackId)
                    cb.Status = SupportCallbackStatus.Completed;
                m.AddMessage("Người nhận đã nghe máy.");
                return;
            case SupportAction.Busy when recipient:
                call.Status = SupportCallStatus.Busy;
                m.AddMessage("Người nhận đang bận. Bạn có thể nhắn tin hoặc hẹn gọi lại.");
                break;
            case SupportAction.Cancel when caller:
                call.Status = SupportCallStatus.Cancelled;
                m.AddMessage("Người gọi đã hủy cuộc gọi.");
                break;
            case SupportAction.Timeout:
                if (m.Now < call.ExpiresAtUtc) throw Stale();
                call.Status = SupportCallStatus.Missed;
                m.AddMessage("Cuộc gọi không được trả lời.");
                break;
            default:
                throw new ForbiddenException();
        }
        call.EndedAtUtc = request.Action == SupportAction.Timeout ? call.ExpiresAtUtc : m.Now;
    }
}
