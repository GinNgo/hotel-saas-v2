using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Support;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace HotelSaas.WebApi.Tests;

/// <summary>Routes, membership middleware, database transactions and device authorization against PostgreSQL.</summary>
[Collection("RealDatabaseTests")]
public sealed class SupportInboxHttpPipelineTests
{
    private const string Tickets = "/api/support/tickets";
    private const string Attention = Tickets + "/attention-count";
    private const string Text = "Không lưu được giá cuối tuần";
    private static readonly Guid Lan = Guid.NewGuid(), Huy = Guid.NewGuid(), Minh = Guid.NewGuid(),
        OtherAdmin = Guid.NewGuid(), DisabledAdmin = Guid.NewGuid(), LockedAdmin = Guid.NewGuid(),
        OtherBranch = Guid.NewGuid(), OtherTenant = Guid.NewGuid(),
        Revoked = Guid.NewGuid(), Guest = Guid.NewGuid(), SecondGuest = Guid.NewGuid(), Branch = Guid.NewGuid(),
        SecondBranch = Guid.NewGuid(), ExternalBranch = Guid.NewGuid(), TenantA = Guid.NewGuid(), TenantB = Guid.NewGuid();

    private sealed class InboxNotifications : ISupportNotifier
    {
        public List<(Guid Ticket, Guid[] Recipients)> Events { get; } = [];

        public Task ChangedAsync(Guid ticketId, IReadOnlyCollection<Guid> userIds, CancellationToken cancellationToken)
        {
            Events.Add((ticketId, userIds.Order().ToArray()));
            return Task.CompletedTask;
        }
    }

    [PostgresFact]
    public async Task Inbox_RefreshesActiveAdminsOnCreateAndClaim_ThenOnlyParticipantsForPrivateMessages()
    {
        var notifications = new InboxNotifications();
        await using var app = await SupportHost.StartAsync(notifier: notifications);
        using var lan = app.Client(Lan);
        using var minh = app.Client(Minh);
        var create = new { subject = "Giá phòng", content = Text, clientMessageId = Guid.NewGuid() };
        var ticket = await Post(lan, Tickets, create);
        Assert.Equal(Id(ticket), Id(await Post(lan, Tickets, create)));
        var path = Path(ticket);
        await Post(minh, path + "/claim", Version(ticket));
        var reply = Message();
        await Post(minh, path + "/messages", reply);
        await Post(minh, path + "/messages", reply);

        var queue = new[] { Lan, Minh, OtherAdmin }.Order().ToArray();
        Assert.All(notifications.Events, e => Assert.Equal(Id(ticket), e.Ticket));
        Assert.Collection(notifications.Events,
            created => Assert.Equal(queue, created.Recipients),
            claimed => Assert.Equal(queue, claimed.Recipients),
            sent => Assert.Equal(new[] { Lan, Minh }.Order().ToArray(), sent.Recipients));
    }

    [PostgresFact]
    public async Task Inbox_RestrictsContentToParticipants_AndRecoversOneCopyAfterReconnect()
    {
        await using var app = await SupportHost.StartAsync();
        using var lan = app.Client(Lan);
        using var minh = app.Client(Minh);
        using var other = app.Client(OtherAdmin);
        using var anonymous = app.CreateClient();
        await Reject(anonymous.GetAsync(Tickets), HttpStatusCode.Unauthorized);
        await Reject(anonymous.GetAsync(Attention), HttpStatusCode.Unauthorized);
        await Reject(anonymous.PostAsync("/hubs/support/negotiate?negotiateVersion=1", null), HttpStatusCode.Unauthorized);
        using var negotiation = await minh.PostAsync("/hubs/support/negotiate?negotiateVersion=1", null);
        negotiation.EnsureSuccessStatusCode();
        using var mismatch = app.Client(Lan);
        mismatch.DefaultRequestHeaders.Add("X-Property-Id", SecondBranch.ToString());
        await Reject(mismatch.GetAsync(Tickets), HttpStatusCode.Forbidden);
        await Reject(lan.PostAsJsonAsync(Tickets, new { subject = "", content = Text, clientMessageId = Guid.NewGuid() }),
            HttpStatusCode.BadRequest);

        var ticket = await Open(lan);
        var path = Path(ticket);
        Assert.Equal(Branch, Id(ticket, "propertyId"));
        Assert.Equal(Lan, Id(ticket, "ownerId"));
        Assert.Equal(0, (await Get(lan, Attention)).GetInt32());
        Assert.Equal(1, (await Get(minh, Attention)).GetInt32());
        Assert.Equal(1, (await Get(other, Attention)).GetInt32());
        var summary = Assert.Single((await Get(minh, Tickets)).EnumerateArray());
        Assert.Equal(Id(ticket), Id(summary));
        Assert.DoesNotContain(Text, summary.ToString());
        await Deny(minh.GetAsync(path + "/messages"));
        await Deny(lan.PostAsJsonAsync(path + "/claim", Version(ticket)));
        foreach (var id in new[] { Huy, OtherBranch, OtherTenant, Revoked, Guest })
        {
            using var peer = app.Client(id);
            await Deny(peer.GetAsync(path + "/messages"));
            await Deny(peer.PostAsJsonAsync(path + "/messages", Message()));
        }

        var claims = await Task.WhenAll(minh.PostAsJsonAsync(path + "/claim", Version(ticket)),
            other.PostAsJsonAsync(path + "/claim", Version(ticket)));
        var winnerIndex = SingleWinner(claims);
        var winner = winnerIndex == 0 ? minh : other;
        var loser = winnerIndex == 0 ? other : minh;
        Assert.Equal(0, (await Get(loser, Attention)).GetInt32());
        Assert.Equal(1, (await Get(winner, Attention)).GetInt32());
        await Deny(loser.GetAsync(path + "/messages"));
        Assert.Empty((await Get(loser, Tickets)).EnumerateArray());
        var initial = (await Get(winner, path + "/messages")).EnumerateArray().Single(x => Content(x) == Text);
        Assert.Equal(Lan, Id(initial, "senderId"));

        var message = Message();
        var responses = await Task.WhenAll(Post(winner, path + "/messages", message), Post(winner, path + "/messages", message));
        Assert.Equal(Id(responses[0]), Id(responses[1]));
        var unread = await Get(lan, path);
        Assert.Equal(2, unread.GetProperty("unreadCount").GetInt32());
        Assert.Equal(1, (await Get(lan, Attention)).GetInt32());
        foreach (var id in new[] { Huy, OtherBranch, OtherTenant })
        {
            using var peer = app.Client(id);
            Assert.Equal(0, (await Get(peer, Attention)).GetInt32());
        }
        var since = await Get(lan, path + "/messages?afterId=" + Id(initial));
        var reply = Assert.Single(since.EnumerateArray(), x => Content(x) == message.content);
        Assert.Equal(Id(responses[0]), Id(reply));
        var read = await Post(lan, path + "/read", new { messageId = Id(reply) });
        Assert.Equal(0, read.GetProperty("unreadCount").GetInt32());
        Assert.Equal(0, (await Get(lan, Attention)).GetInt32());
        await Reject(winner.GetAsync("/api/rooms"), HttpStatusCode.Forbidden);
        Assert.False(await app.Db.SupportAccessGrants.IgnoreQueryFilters().AnyAsync());
    }

    [PostgresFact]
    public async Task Handover_PreservesAppointment_StaleTabRefreshesBeforeCallingNewOwnerOnly()
    {
        await using var app = await SupportHost.StartAsync();
        using var lan = app.Client(Lan);
        using var huy = app.Client(Huy);
        using var minh = app.Client(Minh);
        var ticket = await Open(lan);
        var path = Path(ticket);
        var unrelated = await Open(lan);
        var claimed = await Post(minh, path + "/claim", Version(ticket));
        var busy = await StartCall(lan, claimed, Guid.NewGuid());
        var afterBusy = await Post(minh, CallPath(busy) + "/busy", Device(busy, Guid.NewGuid()));
        Assert.Equal("Busy", Status(afterBusy, "call"));
        var scheduled = await Schedule(lan, afterBusy, app);
        var confirmed = await Post(minh, path + "/callback/confirm", Version(scheduled));
        var callbackId = Id(confirmed.GetProperty("callback"));
        var candidate = Assert.Single((await Get(lan, path + "/staff")).EnumerateArray());
        Assert.Equal(Huy, Id(candidate));
        foreach (var id in new[] { OtherBranch, OtherTenant, Revoked })
        {
            await Reject(lan.PostAsJsonAsync(path + "/handover", Transfer(confirmed, id)),
                HttpStatusCode.Forbidden, HttpStatusCode.NotFound, HttpStatusCode.BadRequest);
        }
        var moved = await Post(lan, path + "/handover", Transfer(confirmed, Huy));
        Assert.Equal(Huy, Id(moved, "ownerId"));
        Assert.Equal(callbackId, Id(moved.GetProperty("callback")));
        Assert.Equal("Confirmed", Status(moved, "callback"));
        await Deny(lan.GetAsync(path + "/messages"));
        await Deny(lan.PostAsJsonAsync(path + "/messages", Message()));
        await Deny(huy.GetAsync(Path(unrelated) + "/messages"));
        var history = await Get(huy, path + "/messages");
        Assert.Contains(history.EnumerateArray(), x => Content(x) == Text && Id(x, "senderId") == Lan);
        app.Clock.Advance(TimeSpan.FromMinutes(15));
        var caller = Guid.NewGuid();
        await Reject(minh.PostAsJsonAsync(path + "/calls", Dial(confirmed, caller, callbackId)), HttpStatusCode.Conflict);
        var refreshed = await Get(minh, path);
        var ringing = await StartCall(minh, refreshed, caller, callbackId);
        Assert.Equal(Huy, Id(ringing.GetProperty("call"), "calleeId"));
        await Deny(lan.GetAsync(CallPath(ringing)));
        await Deny(lan.PostAsJsonAsync(CallPath(ringing) + "/answer", Device(ringing, Guid.NewGuid())));
        await Reject(huy.PostAsJsonAsync(path + "/handover", Transfer(ringing, Lan)), HttpStatusCode.Conflict);
        var devices = new[] { Guid.NewGuid(), Guid.NewGuid() };
        var answers = await Task.WhenAll(devices.Select(d => huy.PostAsJsonAsync(CallPath(ringing) + "/answer", Device(ringing, d))));
        var winner = SingleWinner(answers);
        var active = await Get(huy, path);
        Assert.Equal("Active", Status(active, "call"));
        foreach (var id in devices.Append(caller))
            Assert.DoesNotContain(id.ToString(), active.ToString());
        Assert.Null(await app.Peer(active, Huy, devices[1 - winner]));
        Assert.Null(await app.Peer(active, Lan, devices[winner]));
        Assert.Equal(new SupportPeer(Huy, devices[winner]), await app.Peer(active, Minh, caller));
        Assert.Equal(new SupportPeer(Minh, caller), await app.Peer(active, Huy, devices[winner]));
        await Reject(huy.PostAsJsonAsync(path + "/handover", Transfer(active, Lan)), HttpStatusCode.Conflict);
        var ended = await Post(huy, CallPath(active) + "/hangup", Device(active, devices[winner]));
        Assert.Equal("Ended", Status(ended, "call"));
        Assert.Null(await app.Peer(active, Minh, caller));
        Assert.False(await app.Db.SupportAccessGrants.IgnoreQueryFilters().AnyAsync());
    }

    [PostgresFact]
    public async Task CancelledSchedule_RejectsEvenRefreshedCallback_AndRevocationStopsExistingCallSignals()
    {
        await using var app = await SupportHost.StartAsync();
        using var lan = app.Client(Lan);
        using var minh = app.Client(Minh);
        var ticket = await Open(lan);
        var path = Path(ticket);
        var claimed = await Post(minh, path + "/claim", Version(ticket));
        var scheduled = await Schedule(lan, claimed, app);
        var confirmed = await Post(minh, path + "/callback/confirm", Version(scheduled));
        var callbackId = Id(confirmed.GetProperty("callback"));
        var cancelled = await Post(lan, path + "/callback/cancel", Version(confirmed));
        app.Clock.Advance(TimeSpan.FromMinutes(15));
        var device = Guid.NewGuid();
        await Reject(minh.PostAsJsonAsync(path + "/calls", Dial(confirmed, device, callbackId)), HttpStatusCode.Conflict);
        await Reject(minh.PostAsJsonAsync(path + "/calls", Dial(cancelled, device, callbackId)),
            HttpStatusCode.Conflict, HttpStatusCode.BadRequest, HttpStatusCode.Forbidden);
        var ringing = await StartCall(lan, cancelled, device);
        var receiver = Guid.NewGuid();
        var active = await Post(minh, CallPath(ringing) + "/answer", Device(ringing, receiver));
        Assert.Equal(new SupportPeer(Lan, device), await app.Peer(active, Minh, receiver));
        var changed = await app.Db.TenantStaffMembers.IgnoreQueryFilters().Where(x => x.UserId == Lan)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.IsActive, false));
        Assert.Equal(1, changed);
        await Deny(lan.GetAsync(path + "/messages"));
        Assert.Null(await app.Peer(active, Minh, receiver));
        Assert.Null(await app.Peer(active, Lan, device));
    }

    [PostgresFact]
    public async Task GuestHistory_RequiresOwner_ReplaysOnce_ExpiresAndDeletesMessages()
    {
        await using var app = await SupportHost.StartAsync();
        using var guest = app.Client(Guest);
        using var other = app.Client(SecondGuest);
        using var anonymous = app.CreateClient();
        const string conversations = "/api/guest/conversations";
        await Reject(anonymous.GetAsync(conversations), HttpStatusCode.Unauthorized);
        var request = new { clientRequestId = Guid.NewGuid() };
        var first = await Post(guest, conversations, request);
        Assert.Equal(Id(first), Id(await Post(guest, conversations, request)));
        var path = $"{conversations}/{Id(first)}";
        var messages = path + "/messages";
        var query = new { clientMessageId = Guid.NewGuid(), message = "Ở Đà Nẵng nên đi biển nào?" };
        var response = await Post(guest, messages, query);
        Assert.Contains("Mỹ Khê", response.GetProperty("text").GetString());
        Assert.NotEmpty(response.GetProperty("destinationImages").EnumerateArray());
        var replay = await Post(guest, messages, query);
        Assert.Equal(response.GetProperty("text").GetString(), replay.GetProperty("text").GetString());
        Assert.Equal((await Get(guest, conversations))[0].GetProperty("expiresAt").GetDateTime(),
            replay.GetProperty("conversationExpiresAt").GetDateTime());
        Assert.Equal(2, (await Get(guest, messages)).GetArrayLength());
        await Reject(guest.PostAsJsonAsync(messages, new { query.clientMessageId, message = "Chào" }), HttpStatusCode.Conflict);
        Assert.Empty((await Get(other, conversations)).EnumerateArray());
        await Deny(other.GetAsync(messages));
        await Deny(other.PostAsJsonAsync(messages, query));
        await Deny(other.DeleteAsync(path));
        for (var i = 0; i < 4; i++)
            await Post(guest, messages, new { clientMessageId = Guid.NewGuid(), message = "Chào bạn" });
        var recall = await Post(guest, messages, new { clientMessageId = Guid.NewGuid(), message = "Mình từng hỏi ở đâu?" });
        Assert.Contains("Tin nhắn của bạn", recall.GetProperty("text").GetString());
        Assert.Contains("Đà Nẵng", recall.GetProperty("text").GetString());
        var noStay = await Post(guest, messages, new { clientMessageId = Guid.NewGuid(), message = "Lần trước mình ở đâu?" });
        Assert.Contains("Chưa tìm thấy", noStay.GetProperty("text").GetString());
        app.Clock.Advance(TimeSpan.FromDays(89));
        var late = await Post(guest, messages, new { clientMessageId = Guid.NewGuid(), message = "Chào bạn" });
        Assert.Equal("Chào bạn! Mình có thể giúp gì cho chuyến đi của bạn?", late.GetProperty("text").GetString());
        app.Clock.Advance(TimeSpan.FromDays(2));
        Assert.Single((await Get(guest, conversations)).EnumerateArray());
        Assert.True((await Data(guest.DeleteAsync(path))).GetBoolean());
        await Deny(guest.GetAsync(messages));
        await Deny(guest.PostAsJsonAsync(messages, query));
        Assert.Empty(await app.Db.Set<GuestMessage>().ToListAsync());
        var next = await Post(guest, conversations, new { clientRequestId = Guid.NewGuid() });
        var expired = $"{conversations}/{Id(next)}/messages";
        await Post(guest, expired, query);
        app.Clock.Advance(TimeSpan.FromDays(90));
        Assert.Empty((await Get(guest, conversations)).EnumerateArray());
        await Deny(guest.GetAsync(expired));
        await Deny(guest.PostAsJsonAsync(expired, query));
        Assert.Equal(1, await HotelSaas.Infrastructure.GuestConversations.GuestConversationCleanup.PurgeBatchAsync(
            app.Db, app.Clock.GetUtcNow().UtcDateTime, CancellationToken.None));
        Assert.Empty(await app.Db.Set<GuestMessage>().ToListAsync());
    }

    [PostgresFact]
    public async Task VoiceDisabled_KeepsPendingCallbackVisibleAndCancellable()
    {
        await using var app = await SupportHost.StartAsync();
        using var lan = app.Client(Lan);
        using var minh = app.Client(Minh);
        var ticket = await Open(lan);
        var path = Path(ticket);
        var assigned = await Post(minh, path + "/claim", Version(ticket));
        var pending = await Schedule(lan, assigned, app);
        app.Services.GetRequiredService<Microsoft.Extensions.Options.IOptions<HotelSaas.Application.Common.Models.ExperienceOptions>>().Value.Voice = false;
        await Reject(minh.PostAsJsonAsync(path + "/callback/confirm", Version(pending)), HttpStatusCode.Forbidden);
        var saved = await Get(lan, path);
        Assert.Equal("Pending", Status(saved, "callback"));
        var cancelled = await Post(lan, path + "/callback/cancel", Version(saved));
        Assert.Equal("Cancelled", Status(cancelled, "callback"));
        await Reject(lan.PostAsJsonAsync(path + "/calls", Dial(cancelled, Guid.NewGuid(), null)), HttpStatusCode.Forbidden);
    }

    [BrowserFact]
    public async Task GuestAndSupport_UseAuthenticatedApiAndExchangeAudioInChromium()
    {
        await using var app = await SupportHost.StartAsync(true);
        using var lan = app.Client(Lan);
        using var minh = app.Client(Minh);
        using var mai = app.Client(Guest);
        var ticket = await Open(lan);
        ticket = await Post(minh, Path(ticket) + "/claim", Version(ticket));
        var workspace = Environment.GetEnvironmentVariable("LUXE_QA_ROOT")!;
        var start = new System.Diagnostics.ProcessStartInfo("node")
        {
            UseShellExecute = false, RedirectStandardInput = true, RedirectStandardOutput = true,
            RedirectStandardError = true, CreateNoWindow = true, WorkingDirectory = workspace
        };
        start.ArgumentList.Add("frontend/e2e/experience-live.cjs");
        start.Environment.Clear();
        foreach (var name in new[] { "PATH", "LOCALAPPDATA", "USERPROFILE", "SYSTEMROOT", "TEMP", "TMP", "APPDATA", "LUXE_EVIDENCE", "PLAYWRIGHT_BROWSERS_PATH" })
            start.Environment[name] = Environment.GetEnvironmentVariable(name);
        using var proc = System.Diagnostics.Process.Start(start)!;
        var output = proc.StandardOutput.ReadToEndAsync();
        var errors = proc.StandardError.ReadToEndAsync();
        await proc.StandardInput.WriteLineAsync(JsonSerializer.Serialize(new
        {
            url = lan.BaseAddress!.GetLeftPart(UriPartial.Authority),
            tenantId = TenantA, propertyId = Branch, title = ticket.GetProperty("subject").GetString(),
            sessions = new[] { lan, minh, mai }.Select(c => c.DefaultRequestHeaders.Authorization!.Parameter)
        }));
        proc.StandardInput.Close();
        using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(3));
        try
        {
            await proc.WaitForExitAsync(timeout.Token);
        }
        catch (OperationCanceledException) when (timeout.IsCancellationRequested)
        {
            if (!proc.HasExited) proc.Kill(entireProcessTree: true);
            throw;
        }
        var message = await output + await errors;
        Assert.True(proc.ExitCode == 0, message);
    }

    private static int SingleWinner(HttpResponseMessage[] responses)
    {
        try
        {
            var winner = Assert.Single(responses, x => x.IsSuccessStatusCode);
            Assert.Contains(Assert.Single(responses, x => !x.IsSuccessStatusCode).StatusCode,
                new[] { HttpStatusCode.Conflict, HttpStatusCode.NotFound, HttpStatusCode.Forbidden });
            return Array.IndexOf(responses, winner);
        }
        finally
        {
            foreach (var response in responses) response.Dispose();
        }
    }

    private static Task<JsonElement> Open(HttpClient client) => Post(client, Tickets,
        new { subject = "Giá phòng", content = Text, clientMessageId = Guid.NewGuid() });
    private static Task<JsonElement> Schedule(HttpClient client, JsonElement t, SupportHost host) =>
        Post(client, Path(t) + "/callback", new
        {
            expectedVersion = Number(t), startsAt = host.Clock.GetUtcNow().AddMinutes(10),
            endsAt = host.Clock.GetUtcNow().AddHours(1)
        });
    private static Task<JsonElement> StartCall(HttpClient client, JsonElement t, Guid device, Guid? callback = null) =>
        Post(client, Path(t) + "/calls", Dial(t, device, callback));
    private static object Dial(JsonElement t, Guid deviceId, Guid? callbackId) =>
        new { expectedVersion = Number(t), deviceId, callbackId };
    private static object Transfer(JsonElement t, Guid toStaffId) => new { expectedVersion = Number(t), toStaffId };
    private static object Device(JsonElement t, Guid deviceId) => new { expectedVersion = Number(t), deviceId };
    private static object Version(JsonElement t) => new { expectedVersion = Number(t) };
    private static long Number(JsonElement t) => t.GetProperty("version").GetInt64();
    private static Guid Id(JsonElement t, string name = "id") => t.GetProperty(name).GetGuid();
    private static string? Status(JsonElement t, string key) => t.GetProperty(key).GetProperty("status").GetString();
    private static string? Content(JsonElement t) => t.GetProperty("content").GetString();
    private static string Path(JsonElement t) => $"{Tickets}/{Id(t)}";
    private static string CallPath(JsonElement t) => $"{Path(t)}/calls/{Id(t.GetProperty("call"))}";
    private sealed record Reply(Guid clientMessageId, string content);
    private static Reply Message() => new(Guid.NewGuid(), "Đã nhận yêu cầu");
    private static Task<JsonElement> Get(HttpClient client, string path) => Data(client.GetAsync(path));
    private static Task<JsonElement> Post(HttpClient client, string path, object payload) =>
        Data(client.PostAsJsonAsync(path, payload));
    private static async Task<JsonElement> Data(Task<HttpResponseMessage> request)
    {
        using var response = await request;
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.IsSuccessStatusCode, $"{response.RequestMessage?.RequestUri} {response.StatusCode} {body}");
        using var document = JsonDocument.Parse(body);
        Assert.True(document.RootElement.GetProperty("success").GetBoolean());
        return document.RootElement.GetProperty("data").Clone();
    }

    private static Task Deny(Task<HttpResponseMessage> request) =>
        Reject(request, HttpStatusCode.Unauthorized, HttpStatusCode.Forbidden, HttpStatusCode.NotFound);
    private static async Task Reject(Task<HttpResponseMessage> request, params HttpStatusCode[] allowed)
    {
        using var response = await request;
        Assert.Contains(response.StatusCode, allowed);
        Assert.DoesNotContain(Text, await response.Content.ReadAsStringAsync());
    }

    private sealed class BrowserFactAttribute : PostgresFactAttribute
    {
        public BrowserFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("LUXE_QA_ROOT")))
                Skip = "Set LUXE_QA_ROOT to the checkout after building Angular and installing Chromium.";
        }
    }

    private class PostgresFactAttribute : FactAttribute
    {
        public PostgresFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("TEST_DB_CONNECTION")))
                Skip = "Set TEST_DB_CONNECTION to the PostgreSQL test database.";
        }
    }

    private sealed class SupportClock : TimeProvider
    {
        private long _ticks = DateTime.UtcNow.Ticks;
        public override DateTimeOffset GetUtcNow() => new(Interlocked.Add(ref _ticks, 100), TimeSpan.Zero);
        public void Advance(TimeSpan duration) => Interlocked.Add(ref _ticks, duration.Ticks);
    }

    private sealed class SupportHost(ISupportNotifier? notifier) : WebApplicationFactory<Program>
    {
        private readonly string _schema = $"support_qa_{Guid.NewGuid():N}";
        private readonly NpgsqlConnectionStringBuilder _connection = new(Environment.GetEnvironmentVariable("TEST_DB_CONNECTION"))
        {
            Pooling = false
        };
        private bool _created;
        private bool _scoped;
        private AsyncServiceScope _scope;
        public SupportClock Clock { get; } = new();
        public ApplicationDbContext Db { get; private set; } = null!;

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Testing")
                .UseSetting("ConnectionStrings:DefaultConnection", _connection.ConnectionString)
                .UseSetting("JwtSettings:SecretKey", Convert.ToHexString(RandomNumberGenerator.GetBytes(48)))
                .UseSetting("SkipStartupDatabaseInit", "true")
                .UseSetting("Experience:Support", "true")
                .UseSetting("Experience:Voice", "true")
                .UseSetting("Experience:Handover", "true")
                .ConfigureServices(services =>
                {
                    services.AddSingleton<TimeProvider>(Clock);
                    if (notifier is not null) services.AddSingleton(notifier);
                });
        }

        public static async Task<SupportHost> StartAsync(bool live = false, ISupportNotifier? notifier = null)
        {
            var app = new SupportHost(notifier);
            if (live) app.UseKestrel(0);
            if (app._connection.Database != "hotel_saas_p1b01a_test")
                throw new InvalidOperationException("Only the dedicated test database may host a support fixture.");
            app._connection.SearchPath = app._schema;
            try
            {
                await app.ExecuteSchemaCommand($"CREATE SCHEMA \"{app._schema}\"");
                app._created = true;
                app._scope = app.Services.CreateAsyncScope();
                app._scoped = true;
                app.Db = app._scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                var target = new NpgsqlConnectionStringBuilder(app.Db.Database.GetConnectionString());
                Assert.Equal(app._schema, target.SearchPath);
                Assert.Equal(app._connection.Database, target.Database);
                await app.Db.Database.MigrateAsync();
                await app.SeedAsync();
                return app;
            }
            catch
            {
                await app.DisposeAsync();
                throw;
            }
        }

        private async Task ExecuteSchemaCommand(string sql)
        {
            await using var connection = new NpgsqlConnection(_connection.ConnectionString);
            await connection.OpenAsync();
            await using var command = new NpgsqlCommand(sql, connection);
            await command.ExecuteNonQueryAsync();
        }

        public override async ValueTask DisposeAsync()
        {
            try
            {
                if (_scoped)
                {
                    _scoped = false;
                    await _scope.DisposeAsync();
                }
                await base.DisposeAsync();
            }
            finally
            {
                if (_created)
                {
                    _created = false;
                    await ExecuteSchemaCommand($"DROP SCHEMA \"{_schema}\" CASCADE");
                }
            }
        }

        private static GlobalUserRole Role(Guid id) => id == Guest || id == SecondGuest ? GlobalUserRole.Customer :
            id == Minh || id == OtherAdmin || id == DisabledAdmin || id == LockedAdmin ? GlobalUserRole.SuperAdmin : GlobalUserRole.TenantStaff;

        private static Guid PropertyOf(Guid id) =>
            id == OtherTenant ? ExternalBranch : id == OtherBranch ? SecondBranch : Branch;

        public HttpClient Client(Guid id)
        {
            var client = CreateClient();
            var staff = Role(id) == GlobalUserRole.TenantStaff;
            var jwt = _scope.ServiceProvider.GetRequiredService<IJwtService>();
            var token = jwt.GenerateTokens(id, $"{id:N}@example.test", "Support QA", Role(id).ToString(),
                staff ? (id == OtherTenant ? TenantB : TenantA) : null, null,
                staff ? PropertyOf(id) : null, staff ? "Property" : null, staff ? "Manager" : null);
            client.DefaultRequestHeaders.Authorization = new("Bearer", token.accessToken);
            return client;
        }

        public async Task<SupportPeer?> Peer(JsonElement ticket, Guid user, Guid device)
        {
            await using var scope = Services.CreateAsyncScope();
            return await scope.ServiceProvider.GetRequiredService<ISupportPeerLookup>()
                .FindAsync(Id(ticket), Id(ticket.GetProperty("call")), user, device, CancellationToken.None);
        }

        private async Task SeedAsync()
        {
            var currentTenant = _scope.ServiceProvider.GetRequiredService<ICurrentTenantService>();
            var currentProperty = _scope.ServiceProvider.GetRequiredService<ICurrentPropertyService>();
            currentProperty.IsTenantWide = true;
            foreach (var tenant in new[] { TenantA, TenantB })
            {
                currentTenant.TenantId = tenant;
                var key = tenant == TenantA ? "qa-a" : "qa-b";
                Db.Tenants.Add(new Tenant
                {
                    Id = tenant, Code = key, Slug = key, Name = key, Status = TenantStatus.Active
                });
                foreach (var property in tenant == TenantA ? new[] { Branch, SecondBranch } : new[] { ExternalBranch })
                {
                    var code = property.ToString("N")[..12];
                    Db.Properties.Add(new Property
                    {
                        Id = property, TenantId = tenant, Code = code, Slug = code, Name = code, Status = PropertyStatus.Active
                    });
                }
                var roleId = Guid.NewGuid();
                Db.AccessRoles.Add(new AccessRole { Id = roleId, Code = "MANAGER", Name = "Manager", TenantId = tenant });
                foreach (var id in tenant == TenantA
                    ? new[] { Lan, Huy, Revoked, OtherBranch, Guest, SecondGuest, Minh, OtherAdmin, DisabledAdmin, LockedAdmin } : new[] { OtherTenant })
                {
                    var name = id.ToString("N");
                    Db.Users.Add(new User
                    {
                        Id = id, FullName = id == Lan ? "Lan" : id == Minh ? "Minh" : id == Huy ? "Huy" : name, Username = name, Email = $"{name}@example.test",
                        PasswordHash = Guid.NewGuid().ToString("N"), IsActive = id != DisabledAdmin, GlobalRole = Role(id),
                        LockoutEndUtc = id == LockedAdmin ? Clock.GetUtcNow().UtcDateTime.AddHours(1) : null
                    });
                    if (Role(id) == GlobalUserRole.TenantStaff)
                        Db.TenantStaffMembers.Add(new TenantStaff
                        {
                            Id = Guid.NewGuid(), UserId = id, TenantId = tenant, RoleId = roleId,
                            PropertyId = PropertyOf(id), StaffRole = StaffRole.Manager, IsActive = id != Revoked
                        });
                }
                await Db.SaveChangesAsync();
                Db.ChangeTracker.Clear();
            }
        }
    }
}
