using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Support;
using HotelSaas.Infrastructure.Hubs;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Options;

namespace HotelSaas.Application.Tests.Notifications;

public sealed class SupportHubTests
{
    private sealed class Connection(Guid userId) : HubCallerContext
    {
        public override string ConnectionId => "source";
        public override string? UserIdentifier => userId.ToString();
        public override ClaimsPrincipal User => new(new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, userId.ToString())], "Bearer"));
        public override IDictionary<object, object?> Items { get; } = new Dictionary<object, object?>();
        public override IFeatureCollection Features { get; } = new FeatureCollection();
        public override CancellationToken ConnectionAborted => CancellationToken.None;
        public override void Abort() { }
    }

    private sealed class Groups : IGroupManager
    {
        public HashSet<string> Joined { get; } = [];
        public Task AddToGroupAsync(string connectionId, string groupName, CancellationToken cancellationToken = default)
        {
            Joined.Add(groupName);
            return Task.CompletedTask;
        }
        public Task RemoveFromGroupAsync(string connectionId, string groupName, CancellationToken cancellationToken = default)
        {
            Joined.Remove(groupName);
            return Task.CompletedTask;
        }
    }

    private sealed class Lookup : ISupportPeerLookup
    {
        public Guid User { get; } = Guid.NewGuid();
        public Guid Ticket { get; } = Guid.NewGuid();
        public Guid Call { get; } = Guid.NewGuid();
        public Guid Device { get; } = Guid.NewGuid();
        public bool Active { get; set; } = true;
        public Task<SupportPeer?> FindAsync(Guid ticketId, Guid callId, Guid userId, Guid deviceId, CancellationToken cancellationToken) =>
            Task.FromResult(Active && ticketId == Ticket && callId == Call && userId == User && deviceId == Device
                ? new SupportPeer(Guid.NewGuid(), Guid.NewGuid()) : null);
    }

    private readonly Lookup _lookup = new();
    private readonly Groups _groups = new();

    private SupportHub Hub(bool enabled = true) => new(_lookup,
        Options.Create(new ExperienceOptions { Voice = enabled }), Options.Create(new SupportIceOptions()))
    {
        Context = new Connection(_lookup.User),
        Groups = _groups
    };

    [Fact]
    public async Task WrongDeviceOrTicket_CannotReceiveCredentialsOrSignal()
    {
        var hub = Hub();
        Assert.Null(await hub.JoinCall(_lookup.Ticket, _lookup.Call, Guid.NewGuid()));
        Assert.Null(await hub.JoinCall(Guid.NewGuid(), _lookup.Call, _lookup.Device));
        Assert.Empty(_groups.Joined);
        await Assert.ThrowsAsync<HubException>(() => hub.Signal(_lookup.Call, new("ready")));
    }

    [Fact]
    public async Task RevocationAndLeave_InvalidateSignalsOnOpenConnection()
    {
        var hub = Hub();
        var ice = await hub.JoinCall(_lookup.Ticket, _lookup.Call, _lookup.Device);
        Assert.NotNull(ice);
        Assert.Empty(ice.IceServers);
        Assert.Single(_groups.Joined);
        Assert.True(await hub.CheckCall(_lookup.Call));
        await Assert.ThrowsAsync<HubException>(() => hub.Signal(Guid.NewGuid(), new("ready")));
        await Assert.ThrowsAsync<HubException>(() => hub.Signal(_lookup.Call, new("offer", "v=0\nm=audio 9\nm=video 9")));
        await Assert.ThrowsAsync<HubException>(() => hub.Signal(_lookup.Call, new("candidate", new string('x', 2049))));
        _lookup.Active = false;
        Assert.False(await hub.CheckCall(_lookup.Call));
        await Assert.ThrowsAsync<HubException>(() => hub.Signal(_lookup.Call, new("ready")));
        await hub.LeaveCall();
        Assert.Empty(_groups.Joined);
        _lookup.Active = true;
        await Assert.ThrowsAsync<HubException>(() => hub.CheckCall(_lookup.Call));
    }

    [Fact]
    public async Task VoiceDisabled_OnlyReceivesInvalidations()
    {
        var hub = Hub(false);
        await hub.OnConnectedAsync();
        Assert.Equal($"support:{_lookup.User:N}", Assert.Single(_groups.Joined));
        await Assert.ThrowsAsync<HubException>(() => hub.JoinCall(_lookup.Ticket, _lookup.Call, _lookup.Device));
        Assert.Single(_groups.Joined);
    }

    [Fact]
    public void RelayOnly_RequiresTurnAndBoundedTemporaryCredentials()
    {
        var options = new SupportIceOptions { RelayOnly = true };
        Assert.Throws<HubException>(() => options.Issue(DateTimeOffset.UnixEpoch));
        options.Urls = ["stun:example.test", "turns:example.test"];
        Assert.Throws<HubException>(() => options.Issue(DateTimeOffset.UnixEpoch));
        options.SharedSecret = Guid.NewGuid().ToString();
        var config = options.Issue(DateTimeOffset.UnixEpoch);
        Assert.Equal("relay", config.IceTransportPolicy);
        var turn = Assert.Single(config.IceServers);
        Assert.Equal("turns:example.test", Assert.Single(turn.Urls));
        Assert.StartsWith("600:", turn.Username);
        Assert.Equal(Convert.ToBase64String(HMACSHA1.HashData(Encoding.UTF8.GetBytes(options.SharedSecret),
            Encoding.UTF8.GetBytes(turn.Username!))), turn.Credential);
        options.TtlSeconds = 99999;
        Assert.Throws<HubException>(() => options.Issue(DateTimeOffset.UnixEpoch));
    }
}
