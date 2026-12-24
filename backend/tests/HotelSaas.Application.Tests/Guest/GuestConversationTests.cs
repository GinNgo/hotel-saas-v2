using HotelSaas.Application.Ai.DTOs;
using HotelSaas.Application.Ai.Queries.ProcessAiChat;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Guest.Conversations;
using HotelSaas.Application.Tests.MigrationFixtures;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.GuestConversations;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Services;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Npgsql;

namespace HotelSaas.Application.Tests.Guest;

public sealed class GuestConversationTests
{
    private static readonly DateTime Epoch = new(2026, 1, 2, 3, 4, 5, DateTimeKind.Utc);

    [Theory]
    [InlineData("Lần trước mình hỏi khách sạn nào?", GuestHistoryIntent.PriorQuestion)]
    [InlineData("Mình từng hỏi ở đâu?", GuestHistoryIntent.PriorQuestion)]
    [InlineData("Mình đã hỏi gì về Hội An?", GuestHistoryIntent.PriorQuestion)]
    [InlineData("Lần trước mình ở đâu?", GuestHistoryIntent.LastStay)]
    [InlineData("Lan truoc minh o dau", GuestHistoryIntent.LastStay)]
    [InlineData("Tôi từng lưu trú chỗ nào?", GuestHistoryIntent.LastStay)]
    [InlineData("Mình đã đặt chỗ nào sắp tới?", GuestHistoryIntent.Upcoming)]
    [InlineData("Mã đặt phòng của mình là gì?", GuestHistoryIntent.Sensitive)]
    [InlineData("Chào bạn, tìm phòng ở Huế", GuestHistoryIntent.General)]
    [InlineData("Ở Đà Nẵng nên đi biển nào?", GuestHistoryIntent.General)]
    [InlineData("Có phòng nào gần đó?", GuestHistoryIntent.General)]
    public void SeparatesAccountQuestionsFromOrdinaryPrompts(string text, GuestHistoryIntent expected) =>
        Assert.Equal(expected, GuestHistoryClassifier.Detect(text));

    [Fact]
    public void ExpiryUsesLastSuccessfulTurnAndRejectsBoundary()
    {
        var chat = GuestConversation.Create(Guid.NewGuid(), Guid.NewGuid(), Epoch);
        Assert.Equal(Epoch.AddDays(90), chat.ExpiresAt);
        Assert.True(chat.TryAppend(Epoch.AddDays(89)));
        var deadline = Epoch.AddDays(179);
        Assert.Equal(deadline, chat.ExpiresAt);
        Assert.False(chat.TryAppend(deadline));
        Assert.False(chat.TryAppend(deadline.AddTicks(1)));
        Assert.Equal(1, chat.Revision);
        Assert.Equal(deadline, chat.ExpiresAt);
    }

    [Fact]
    public void MessageValidationRejectsEmptyOversizedAndInvalidLocation()
    {
        var validator = new SendGuestMessageValidator();
        var valid = new SendGuestMessageCommand(Guid.NewGuid(), Guid.NewGuid(), new string('a', 500));
        Assert.True(validator.Validate(valid).IsValid);
        Assert.False(validator.Validate(valid with { ClientMessageId = Guid.Empty }).IsValid);
        Assert.False(validator.Validate(valid with { Message = "  " }).IsValid);
        Assert.False(validator.Validate(valid with { Message = "abc\0" }).IsValid);
        Assert.False(validator.Validate(valid with { Message = valid.Message + "a" }).IsValid);
        Assert.False(validator.Validate(valid with { Location = new AiChatLocation { Latitude = 91 } }).IsValid);
    }

    [Fact]
    public void ModelEnforcesIdempotencyConcurrencyAndCascade()
    {
        using var db = new ApplicationDbContext(
            new DbContextOptionsBuilder<ApplicationDbContext>().UseNpgsql().Options,
            new CurrentTenantService());
        var chat = db.Model.FindEntityType(typeof(GuestConversation))!;
        Assert.True(chat.FindProperty("Revision")!.IsConcurrencyToken);
        Assert.Contains(chat.GetIndexes(), i => i.Properties.Select(p => p.Name).SequenceEqual(["ExpiresAt", "Id"]));
        var message = db.Model.FindEntityType(typeof(GuestMessage))!;
        Assert.Contains(message.GetIndexes(), i => i.IsUnique &&
            i.Properties.Select(p => p.Name).SequenceEqual(["ConversationId", "ClientMessageId", "IsAssistant"]));
        Assert.Equal(DeleteBehavior.Cascade, Assert.Single(message.GetForeignKeys()).DeleteBehavior);
    }

    private sealed class FakeClock : TimeProvider
    {
        public DateTime Now { get; set; } = Epoch;
        public override DateTimeOffset GetUtcNow() => new(Now);
    }

    private sealed class ChatStub : IRequestHandler<ProcessAiChatQuery, AiChatResponse>
    {
        public List<ProcessAiChatQuery> Requests { get; } = [];
        public Func<Task>? OnReply { get; set; }
        public async Task<AiChatResponse> Handle(ProcessAiChatQuery request, CancellationToken cancellationToken)
        {
            Requests.Add(request);
            if (OnReply != null) await OnReply();
            return new AiChatResponse { Text = "Gợi ý phòng ở Hội An." };
        }
    }

    private sealed class GuestPostgresFactAttribute : FactAttribute
    {
        public GuestPostgresFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("TEST_DB_CONNECTION")))
                Skip = "Requires a guarded PostgreSQL TEST_DB_CONNECTION. All tables are session-local.";
        }
    }

    [GuestPostgresFact]
    public async Task Postgres_ExpiryIsolationDeletionIdempotencyAndPrivateAnswers()
    {
        var connectionString = Environment.GetEnvironmentVariable("TEST_DB_CONNECTION")!;
        PostgresTestDatabaseGuard.ValidateConnectionTarget(connectionString);
        var cs = new NpgsqlConnectionStringBuilder(connectionString) { SearchPath = "pg_temp", Pooling = false };
        await using var connection = new NpgsqlConnection(cs.ConnectionString);
        await connection.OpenAsync();
        var owner = Guid.NewGuid();
        var other = Guid.NewGuid();
        var tenant = new CurrentTenantService();
        var current = new CurrentUserContext(tenant, new CurrentPropertyService()) { UserId = owner };
        await using var db = new ApplicationDbContext(
            new DbContextOptionsBuilder<ApplicationDbContext>().UseNpgsql(connection).Options, tenant);
        // Never use deployed tables. pg_temp is the sole search path, discarded on disconnect.
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TEMP TABLE "Users" ("Id" uuid PRIMARY KEY, "IsActive" boolean, "GlobalRole" integer);
            CREATE TEMP TABLE "Properties" ("Id" uuid PRIMARY KEY, "TenantId" uuid, "Name" text,
                "City" text, "TouristZoneSlug" text, "TouristZoneName" text);
            CREATE TEMP TABLE "Reservations" ("Id" uuid PRIMARY KEY, "TenantId" uuid, "PropertyId" uuid,
                "GuestUserId" uuid, "Status" integer, "CheckOutDate" date, "CheckInDate" date, "CreatedAtUtc" timestamptz);
            CREATE TEMP TABLE "GuestConversations" ("Id" uuid PRIMARY KEY, "GuestUserId" uuid,
                "ClientRequestId" uuid, "Title" text, "UpdatedAt" timestamptz, "ExpiresAt" timestamptz,
                "Revision" bigint, UNIQUE ("GuestUserId","ClientRequestId"));
            CREATE TEMP TABLE "GuestMessages" ("Id" uuid PRIMARY KEY, "ConversationId" uuid REFERENCES
                "GuestConversations"("Id") ON DELETE CASCADE, "ClientMessageId" uuid, "Turn" bigint,
                "CreatedAt" timestamptz, "IsAssistant" boolean, "IsPersonal" boolean, "Content" text,
                "ResponseJson" jsonb, UNIQUE ("ConversationId","ClientMessageId","IsAssistant"));
            """);
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO "Users" VALUES ({owner},true,2),({other},true,2);
            INSERT INTO "Properties" VALUES
                ({owner},{owner},'Hội An','Hội An','hoi-an',NULL),
                ({other},{owner},'Hạ Long','Quảng Ninh','ha-long','Hạ Long');
            INSERT INTO "Reservations" VALUES
                (gen_random_uuid(),{owner},{other},{owner},3,'2026-01-03','2026-01-02',now()),
                (gen_random_uuid(),{owner},{other},{owner},4,'2026-02-03','2026-02-02',now()),
                (gen_random_uuid(),{owner},{other},{owner},5,'2026-01-01','2025-12-30',now()),
                (gen_random_uuid(),{owner},{other},{owner},6,'2026-01-01','2025-12-30',now()),
                (gen_random_uuid(),{owner},{other},{other},4,'2026-01-01','2025-12-30',now()),
                (gen_random_uuid(),{owner},{other},{owner},2,'2026-02-01','2026-01-30',now());
            """);
        var services = new ServiceCollection();
        var stub = new ChatStub();
        services.AddLogging();
        services.AddMediatR(c => c.RegisterServicesFromAssembly(typeof(ProcessAiChatQuery).Assembly));
        services.AddSingleton<IRequestHandler<ProcessAiChatQuery, AiChatResponse>>(stub);
        await using var provider = services.BuildServiceProvider();
        var clock = new FakeClock();
        var flags = new ExperienceOptions { Chat = true, History = true };
        var store = new GuestConversationStore(db, current, Options.Create(flags), clock,
            provider.GetRequiredService<ISender>(), new LocationLookupService());
        var ct = CancellationToken.None;
        var key = Guid.NewGuid();
        var a = await store.StartAsync(key, ct);
        Assert.Equal(a, await store.StartAsync(key, ct));
        var b = await store.StartAsync(Guid.NewGuid(), ct);
        var first = new SendGuestMessageCommand(a.Id, Guid.NewGuid(), "Tìm phòng Hội An");
        Assert.Contains("Hội An", (await store.SendAsync(first, ct)).Text);
        current.UserId = other;
        Assert.Empty(await store.ListAsync(ct));
        await Assert.ThrowsAsync<NotFoundException>(() => store.ReadAsync(a.Id, ct));
        await Assert.ThrowsAsync<NotFoundException>(() => store.SendAsync(first, ct));
        await Assert.ThrowsAsync<NotFoundException>(() => store.DeleteAsync(a.Id, ct));
        current.UserId = owner;
        current.GlobalRole = GlobalUserRole.TenantStaff;
        await Assert.ThrowsAsync<ForbiddenException>(() => store.ListAsync(ct));
        current.GlobalRole = GlobalUserRole.Customer;
        flags.History = false;
        await Assert.ThrowsAsync<NotFoundException>(() => store.ListAsync(ct));
        await Assert.ThrowsAsync<NotFoundException>(() => store.SendAsync(first, ct));
        flags.History = true;
        Task<AiChatResponse> Ask(string q) => store.SendAsync(new(b.Id, Guid.NewGuid(), q), ct);
        await Assert.ThrowsAsync<BadRequestException>(() => Ask("Mật khẩu tài khoản của mình là gì?"));
        Assert.Empty(await store.ReadAsync(b.Id, ct));
        Assert.Contains("Chưa tìm thấy", (await Ask("Lần trước mình ở đâu?")).Text);
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO "Reservations" VALUES
                (gen_random_uuid(),{owner},{owner},{owner},4,'2025-12-01','2025-11-30',now());
            """);
        Assert.Contains("Hội An", (await Ask("Lần trước mình ở đâu?")).Text);
        Assert.Contains("Chưa tìm thấy", (await Ask("Lần trước tôi ở khách sạn nào tại Đà Nẵng?")).Text);
        Assert.Contains("Hội An", (await Ask("Lan truoc toi o khach san nao tai Hoi An?")).Text);
        Assert.Null((await Ask("Mình đã đặt phòng ở Hội An sắp tới chưa?")).GuestBookingId);
        Assert.Contains("Hạ Long", (await Ask("Mình đã đặt phòng ở Hạ Long sắp tới chưa?")).Text);
        Assert.Contains("Chưa tìm thấy", (await Ask("Mình đã hỏi gì về Đà Nẵng?")).Text);
        Assert.Contains("Tìm phòng Hội An", (await Ask("Mình đã hỏi gì về Hội An?")).Text);
        var upcoming = await Ask("Mình đã đặt chỗ nào sắp tới?");
        Assert.Contains("Hạ Long", upcoming.Text);
        Assert.NotNull(upcoming.GuestBookingId);
        Assert.Equal(owner, await db.Reservations.IgnoreQueryFilters()
            .Where(r => r.Id == upcoming.GuestBookingId).Select(r => r.GuestUserId).SingleAsync(ct));
        Assert.Single(stub.Requests);
        for (var i = 0; i < 4; i++) await Ask("Đi biển nhé");
        Assert.Empty(stub.Requests[1].Messages!);
        Assert.Equal(6, stub.Requests[^1].Messages!.Count);
        Assert.Contains("Tìm phòng Hội An", (await Ask("Lần trước mình hỏi khách sạn nào?")).Text);
        clock.Now = Epoch.AddDays(89);
        await store.SendAsync(first, ct);
        Assert.Equal(2, (await store.ReadAsync(a.Id, ct)).Count);
        await Ask("Xin chào");
        clock.Now = Epoch.AddDays(90).AddMilliseconds(-1);
        Assert.Equal(2, (await store.ReadAsync(a.Id, ct)).Count);
        clock.Now = Epoch.AddDays(90);
        Assert.Equal(b.Id, Assert.Single(await store.ListAsync(ct)).Id);
        await Assert.ThrowsAsync<NotFoundException>(() => store.ReadAsync(a.Id, ct));
        await Assert.ThrowsAsync<NotFoundException>(() => store.SendAsync(first, ct));
        Assert.Contains("Chưa tìm thấy", (await Ask("Lần trước mình hỏi khách sạn nào?")).Text);
        Assert.Equal(1, await GuestConversationCleanup.PurgeBatchAsync(db, clock.Now, ct));
        Assert.Equal(0, await GuestConversationCleanup.PurgeBatchAsync(db, clock.Now, ct));
        Assert.False(await db.Set<GuestMessage>().AnyAsync(m => m.ConversationId == a.Id, ct));
        Assert.DoesNotContain(await store.ReadAsync(b.Id, ct), m => m.Content.Contains(first.Message));
        stub.OnReply = () => store.DeleteAsync(b.Id, ct);
        await Assert.ThrowsAsync<NotFoundException>(() => Ask("Tìm phòng Huế"));
        Assert.Empty(await store.ListAsync(ct));
        var delayed = await store.StartAsync(Guid.NewGuid(), ct);
        stub.OnReply = () => { clock.Now = delayed.ExpiresAt; return Task.CompletedTask; };
        await Assert.ThrowsAsync<NotFoundException>(() => store.SendAsync(new(delayed.Id, Guid.NewGuid(), "Xin chào"), ct));
        Assert.Empty(await store.ListAsync(ct));
        Assert.False(await db.Set<GuestMessage>().AnyAsync(ct));
        Assert.Equal(7, await db.Reservations.IgnoreQueryFilters().CountAsync(ct));
    }

}
