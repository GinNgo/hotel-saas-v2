using System.Security.Claims;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Support;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Options;

namespace HotelSaas.Infrastructure.Hubs;

/// <summary>Only invalidations travel to the user's other tabs. REST rechecks ticket access.</summary>
public sealed class SupportNotifier(IHubContext<SupportHub> hub) : ISupportNotifier
{
    public Task ChangedAsync(Guid ticketId, IReadOnlyCollection<Guid> userIds, CancellationToken cancellationToken) =>
        hub.Clients.Groups(userIds.Where(id => id != Guid.Empty).Distinct().Select(SupportHub.Inbox).ToArray())
            .SendAsync("SupportChanged", cancellationToken);
}

public sealed record SupportSignal(string Kind, string? Value = null);

/// <summary>Never accept a destination from a browser. Both active endpoints are resolved on each signal.</summary>
[Authorize]
public sealed class SupportHub(
    ISupportPeerLookup lookup,
    IOptions<ExperienceOptions> features,
    IOptions<SupportIceOptions> ice) : Hub
{
    private static readonly object CurrentSession = new();
    private sealed record Session(Guid TicketId, Guid CallId, Guid UserId, Guid DeviceId);
    internal static string Inbox(Guid userId) => $"support:{userId:N}";
    private static string Endpoint(Session s) => $"voice:{s.CallId:N}:{s.UserId:N}:{s.DeviceId:N}";

    public override async Task OnConnectedAsync()
    {
        var user = AuthenticatedUser();
        await Groups.AddToGroupAsync(Context.ConnectionId, Inbox(user), Context.ConnectionAborted);
        await base.OnConnectedAsync();
    }

    // Null while a call is still ringing. Neither endpoint can get credentials until the answer wins.
    public async Task<SupportIceConfiguration?> JoinCall(Guid ticketId, Guid callId, Guid deviceId)
    {
        var session = new Session(ticketId, callId, AuthenticatedUser(), deviceId);
        if (await Peer(session) == null) return null;
        var configuration = ice.Value.Issue(DateTimeOffset.UtcNow);
        await LeaveCall();
        await Groups.AddToGroupAsync(Context.ConnectionId, Endpoint(session), Context.ConnectionAborted);
        Context.Items[CurrentSession] = session;
        return configuration;
    }

    public async Task Signal(Guid callId, SupportSignal signal)
    {
        if (signal == null || !Valid(signal)) throw new HubException("ERR_SUPPORT_SIGNAL");
        var session = Joined(callId);
        var peer = await Peer(session) ?? throw Denied();
        var destination = session with { UserId = peer.UserId, DeviceId = peer.DeviceId };
        await Clients.Group(Endpoint(destination)).SendAsync("SupportSignal", callId, signal, Context.ConnectionAborted);
    }

    public async Task<bool> CheckCall(Guid callId) => await Peer(Joined(callId)) != null;

    public async Task LeaveCall()
    {
        if (Context.Items.Remove(CurrentSession, out var value) && value is Session session)
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, Endpoint(session));
    }

    private Session Joined(Guid callId)
    {
        if (!Context.Items.TryGetValue(CurrentSession, out var value) || value is not Session session ||
            session.CallId != callId || session.UserId != AuthenticatedUser())
            throw Denied();
        return session;
    }

    private Task<SupportPeer?> Peer(Session session)
    {
        if (!features.Value.Voice || session.TicketId == Guid.Empty || session.CallId == Guid.Empty ||
            session.DeviceId == Guid.Empty) throw Denied();
        return lookup.FindAsync(session.TicketId, session.CallId, session.UserId, session.DeviceId, Context.ConnectionAborted);
    }

    private Guid AuthenticatedUser()
    {
        var principal = Context.User;
        if (!features.Value.Support || principal?.Identity?.IsAuthenticated != true ||
            !Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? principal.FindFirstValue("sub"), out var user) ||
            user == Guid.Empty) throw Denied();
        return user;
    }

    private static HubException Denied() => new("ERR_SUPPORT_ACCESS");

    private static bool Valid(SupportSignal signal) => signal.Kind switch
    {
        "ready" => signal.Value == null,
        "offer" or "answer" => signal.Value is { Length: > 0 and <= 20000 } sdp &&
            sdp.StartsWith("v=0", StringComparison.Ordinal) &&
            sdp.Contains("\nm=audio ", StringComparison.Ordinal) &&
            !sdp.Contains("\nm=video ", StringComparison.Ordinal) &&
            !sdp.Contains("\nm=application ", StringComparison.Ordinal),
        "candidate" => signal.Value is { Length: > 0 and <= 2048 },
        _ => false
    };
}
