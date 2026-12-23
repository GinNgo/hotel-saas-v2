using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Linq.Expressions;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using HotelSaas.WebApi.Controllers;
using HotelSaas.WebApi.Middleware;
using HotelSaas.WebApi.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Serilog;
using Serilog.Core;
using Serilog.Events;
using Xunit;

namespace HotelSaas.WebApi.Tests;

public sealed class PlatformMonitoringControllerTests
{
    private sealed class TestHeaderAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public TestHeaderAuthHandler(
            IOptionsMonitor<AuthenticationSchemeOptions> options,
            ILoggerFactory logger,
            UrlEncoder encoder)
            : base(options, logger, encoder)
        {
        }

        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            if (!Request.Headers.TryGetValue("X-Test-User", out var userVal) || string.IsNullOrWhiteSpace(userVal))
            {
                return Task.FromResult(AuthenticateResult.NoResult());
            }

            var role = Request.Headers.TryGetValue("X-Test-Role", out var roleVal) && !string.IsNullOrWhiteSpace(roleVal)
                ? roleVal.ToString()
                : "TenantStaff";

            var claims = new List<Claim>
            {
                new("sub", userVal.ToString()),
                new("globalRole", role)
            };

            if (Request.Headers.TryGetValue("X-Test-Tenant", out var tenantVal) && !string.IsNullOrWhiteSpace(tenantVal))
            {
                claims.Add(new Claim("tenantId", tenantVal.ToString()));
            }

            var identity = new ClaimsIdentity(claims, "TestBearer", ClaimTypes.Name, "globalRole");
            var ticket = new AuthenticationTicket(new ClaimsPrincipal(identity), "TestBearer");
            return Task.FromResult(AuthenticateResult.Success(ticket));
        }
    }

    private sealed class StubTenantService : ICurrentTenantService
    {
        public Guid? TenantId { get; set; }
    }

    private sealed class StubPropertyService : ICurrentPropertyService
    {
        public Guid? PropertyId { get; set; }
        public bool IsTenantWide { get; set; }
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; set; } = Array.Empty<Guid>();
        public Guid? HeaderPropertyId { get; set; }
        public Guid? TokenPropertyId { get; set; }
    }

    private sealed class StubMembershipLookupService : IMembershipLookupService
    {
        public Task<MembershipLookupResult> ResolveMembershipAsync(
            Guid tenantId,
            Guid userId,
            Guid? targetPropertyId,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(MembershipLookupResult.Succeeded(Guid.NewGuid(), StaffRole.Owner, targetPropertyId, true));
    }

    private sealed class StubFirebaseAuthService : IFirebaseAuthService
    {
        public Task<FirebasePhoneVerificationResult> VerifyIdTokenAsync(string idToken, CancellationToken cancellationToken = default) =>
            Task.FromResult(new FirebasePhoneVerificationResult(false, null, null, "stub"));
    }

    private sealed class StubHttpClientFactory : IHttpClientFactory
    {
        private readonly HttpMessageHandler _handler;
        public StubHttpClientFactory(HttpMessageHandler handler) => _handler = handler;
        public HttpClient CreateClient(string name) => new(_handler, disposeHandler: false);
    }

    private sealed class DelegatingStubHandler : HttpMessageHandler
    {
        private readonly Func<HttpRequestMessage, HttpResponseMessage> _responder;
        public DelegatingStubHandler(Func<HttpRequestMessage, HttpResponseMessage> responder) => _responder = responder;
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(_responder(request));
    }

    private sealed class MonitoringFakeDbContext : IApplicationDbContext
    {
        public MonitoringFakeDbContext(
            IEnumerable<Tenant>? tenants = null,
            IEnumerable<Payment>? payments = null,
            IEnumerable<Subscription>? subscriptions = null,
            IEnumerable<SubscriptionPayment>? subscriptionPayments = null,
            IEnumerable<SubscriptionPlan>? subscriptionPlans = null,
            IEnumerable<AiUsageLog>? aiUsageLogs = null,
            IEnumerable<AuditLog>? auditLogs = null)
        {
            Tenants = new AsyncDbSet<Tenant>(tenants ?? Array.Empty<Tenant>());
            Payments = new AsyncDbSet<Payment>(payments ?? Array.Empty<Payment>());
            Subscriptions = new AsyncDbSet<Subscription>(subscriptions ?? Array.Empty<Subscription>());
            SubscriptionPayments = new AsyncDbSet<SubscriptionPayment>(subscriptionPayments ?? Array.Empty<SubscriptionPayment>());
            SubscriptionPlans = new AsyncDbSet<SubscriptionPlan>(subscriptionPlans ?? Array.Empty<SubscriptionPlan>());
            AiUsageLogs = new AsyncDbSet<AiUsageLog>(aiUsageLogs ?? Array.Empty<AiUsageLog>());
            AuditLogs = new AsyncDbSet<AuditLog>(auditLogs ?? Array.Empty<AuditLog>());
        }

        public DbSet<User> Users => throw new NotImplementedException();
        public DbSet<RefreshToken> RefreshTokens => throw new NotImplementedException();
        public DbSet<Tenant> Tenants { get; }
        public DbSet<Property> Properties => throw new NotImplementedException();
        public DbSet<AccessRole> AccessRoles => throw new NotImplementedException();
        public DbSet<PermissionFunction> PermissionFunctions => throw new NotImplementedException();
        public DbSet<RolePermission> RolePermissions => throw new NotImplementedException();
        public DbSet<TenantStaff> TenantStaffMembers => throw new NotImplementedException();
        public DbSet<RoomType> RoomTypes => throw new NotImplementedException();
        public DbSet<Room> Rooms => throw new NotImplementedException();
        public DbSet<Reservation> Reservations => throw new NotImplementedException();
        public DbSet<Payment> Payments { get; }
        public DbSet<Subscription> Subscriptions { get; }
        public DbSet<SubscriptionPayment> SubscriptionPayments { get; }
        public DbSet<SubscriptionPlan> SubscriptionPlans { get; }
        public DbSet<SystemBanner> SystemBanners => throw new NotImplementedException();
        public DbSet<PropertySurchargePolicy> PropertySurchargePolicies => throw new NotImplementedException();
        public DbSet<RoomTypeRate> RoomTypeRates => throw new NotImplementedException();
        public DbSet<RoomTypeRateAudit> RoomTypeRateAudits => throw new NotImplementedException();
        public DbSet<AuditLog> AuditLogs { get; }
        public DbSet<Invoice> Invoices => throw new NotImplementedException();
        public DbSet<InvoiceItem> InvoiceItems => throw new NotImplementedException();
        public DbSet<GuestLoyaltyMembership> GuestLoyaltyMemberships => throw new NotImplementedException();
        public DbSet<LoyaltyPointTransaction> LoyaltyPointTransactions => throw new NotImplementedException();
        public DbSet<TenantContract> TenantContracts => throw new NotImplementedException();
        public DbSet<PrintTemplateConfig> PrintTemplateConfigs => throw new NotImplementedException();
        public DbSet<SocialIdentity> SocialIdentities => throw new NotImplementedException();
        public DbSet<GuestReview> GuestReviews => throw new NotImplementedException();
        public DbSet<AiUsageLog> AiUsageLogs { get; }

        public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockUserRowAsync(Guid userId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockRoomTypeRowAsync(Guid roomTypeId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockRoomRowAsync(Guid roomId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockReservationRowAsync(Guid reservationId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockIdempotencyKeyAsync(Guid propertyId, string idempotencyKey, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<int> UpdateRoomStatusAtomicAsync(Guid roomId, Guid tenantId, Guid propertyId, RoomStatus expectedOldStatus, RoomStatus newStatus, DateTime updatedAtUtc, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => Task.FromResult(1);

        private sealed class AsyncDbSet<T> : DbSet<T>, IOrderedQueryable<T>, IAsyncEnumerable<T> where T : class
        {
            private readonly IQueryable<T> _queryable;
            private readonly AsyncQueryProvider<T> _provider;

            public AsyncDbSet(IEnumerable<T> items)
            {
                _queryable = items.ToList().AsQueryable();
                _provider = new AsyncQueryProvider<T>(_queryable);
            }

            public override IEntityType EntityType => null!;
            Type IQueryable.ElementType => typeof(T);
            Expression IQueryable.Expression => _queryable.Expression;
            IQueryProvider IQueryable.Provider => _provider;
            IEnumerator<T> IEnumerable<T>.GetEnumerator() => _queryable.GetEnumerator();
            IEnumerator IEnumerable.GetEnumerator() => _queryable.GetEnumerator();
            public override IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default) =>
                new AsyncEnumerator<T>(_queryable.GetEnumerator());
        }

        private sealed class AsyncQueryProvider<TEntity> : IAsyncQueryProvider
        {
            private readonly IQueryable _root;
            public AsyncQueryProvider(IQueryable root) => _root = root;
            public IQueryable CreateQuery(Expression expression) =>
                (IQueryable)Activator.CreateInstance(typeof(AsyncQueryable<>).MakeGenericType(expression.Type.GetGenericArguments().FirstOrDefault() ?? typeof(TEntity)), expression, this)!;
            public IQueryable<TElement> CreateQuery<TElement>(Expression expression) => new AsyncQueryable<TElement>(expression, this);
            public object? Execute(Expression expression) => _root.Provider.Execute(StripVisitor.Rewrite(expression, _root));
            public TResult Execute<TResult>(Expression expression) => _root.Provider.Execute<TResult>(StripVisitor.Rewrite(expression, _root));
            public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
            {
                var rewritten = StripVisitor.Rewrite(expression, _root);
                var expectedType = typeof(TResult).GetGenericArguments()[0];
                var result = typeof(IQueryProvider).GetMethods()
                    .First(m => m.Name == nameof(IQueryProvider.Execute) && m.IsGenericMethod)
                    .MakeGenericMethod(expectedType)
                    .Invoke(_root.Provider, new object[] { rewritten });
                return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                    .MakeGenericMethod(expectedType)
                    .Invoke(null, new[] { result })!;
            }
        }

        private sealed class AsyncQueryable<T> : EnumerableQuery<T>, IOrderedQueryable<T>, IAsyncEnumerable<T>
        {
            private readonly IQueryProvider _provider;
            public AsyncQueryable(Expression expression, IQueryProvider provider) : base(expression) => _provider = provider;
            IQueryProvider IQueryable.Provider => _provider;
            public IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default) =>
                new AsyncEnumerator<T>(_provider.Execute<IEnumerable<T>>(((IQueryable)this).Expression).GetEnumerator());
        }

        private sealed class StripVisitor : ExpressionVisitor
        {
            private readonly IQueryable _root;
            private StripVisitor(IQueryable root) => _root = root;
            public static Expression Rewrite(Expression expr, IQueryable root) => new StripVisitor(root).Visit(expr);
            protected override Expression VisitMethodCall(MethodCallExpression node) =>
                node.Method.Name is "IgnoreQueryFilters" or "AsNoTracking" ? Visit(node.Arguments[0]) : base.VisitMethodCall(node);
            protected override Expression VisitConstant(ConstantExpression node)
            {
                if (node.Value != null && node.Value.GetType().IsGenericType)
                {
                    var def = node.Value.GetType().GetGenericTypeDefinition();
                    if (def == typeof(AsyncDbSet<>) || def == typeof(AsyncQueryable<>))
                    {
                        return _root.Expression;
                    }
                }
                return base.VisitConstant(node);
            }
        }

        private sealed class AsyncEnumerator<T> : IAsyncEnumerator<T>
        {
            private readonly IEnumerator<T> _inner;
            public AsyncEnumerator(IEnumerator<T> inner) => _inner = inner;
            public T Current => _inner.Current;
            public ValueTask<bool> MoveNextAsync() => ValueTask.FromResult(_inner.MoveNext());
            public ValueTask DisposeAsync() { _inner.Dispose(); return ValueTask.CompletedTask; }
        }
    }

    private static ObservabilityControlService CreateObservabilityService(
        Func<HttpRequestMessage, HttpResponseMessage>? responder = null,
        Dictionary<string, string?>? configOverrides = null)
    {
        var cfgValues = new Dictionary<string, string?>
        {
            ["Observability:LokiUrl"] = "http://loki.test:3100",
            ["Observability:PrometheusUrl"] = "http://prom.test:9090",
            ["Observability:GrafanaUrl"] = "http://grafana.test:3000"
        };
        if (configOverrides != null)
        {
            foreach (var (k, v) in configOverrides)
            {
                cfgValues[k] = v;
            }
        }

        var config = new ConfigurationBuilder().AddInMemoryCollection(cfgValues).Build();
        var sw = new LoggingLevelSwitch(LogEventLevel.Information);
        var handler = new DelegatingStubHandler(responder ?? (_ => new HttpResponseMessage(HttpStatusCode.OK)));
        return new ObservabilityControlService(sw, new StubHttpClientFactory(handler), config);
    }

    private static async Task<WebApplication> BuildControllerTestAppAsync(
        MonitoringFakeDbContext fakeDb,
        ObservabilityControlService obsService,
        PlatformTelemetryStore telemetryStore,
        Dictionary<string, string?>? configOverrides = null)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Testing" });
        builder.WebHost.UseTestServer();

        var cfgValues = new Dictionary<string, string?>
        {
            ["Smtp:Enabled"] = "true",
            ["Smtp:Host"] = "smtp.gmail.com",
            ["Smtp:Port"] = "587",
            ["Smtp:Username"] = "smtp-user-secret@gmail.com",
            ["Smtp:Password"] = "super-secret-app-password",
            ["Payment:Sepay:ApiKey"] = "sepay-live-secret-key-999",
            ["Payment:Sepay:PlatformBankName"] = "MBBank",
            ["Payment:Sepay:PlatformAccountNumber"] = "19034567890123",
            ["Gemini:Model"] = "gemini-3.5-flash-lite"
        };
        if (configOverrides != null)
        {
            foreach (var (k, v) in configOverrides)
            {
                cfgValues[k] = v;
            }
        }
        builder.Configuration.AddInMemoryCollection(cfgValues);

        builder.Services.AddAuthentication("TestBearer")
            .AddScheme<AuthenticationSchemeOptions, TestHeaderAuthHandler>("TestBearer", _ => { });
        builder.Services.AddAuthorizationBuilder();
        builder.Services.AddRateLimiter(options =>
        {
            options.AddPolicy("webhooks", _ => System.Threading.RateLimiting.RateLimitPartition.GetNoLimiter("test"));
        });
        builder.Services.AddControllers()
            .AddApplicationPart(typeof(PlatformMonitoringController).Assembly)
            .AddJsonOptions(options =>
            {
                options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
                options.JsonSerializerOptions.DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull;
            });

        builder.Services.AddMemoryCache();
        builder.Services.AddSingleton<IObservabilityControlService>(obsService);
        builder.Services.AddSingleton<IPlatformTelemetryStore>(telemetryStore);
        builder.Services.AddSingleton<IFirebaseAuthService, StubFirebaseAuthService>();
        builder.Services.AddScoped<IApplicationDbContext>(_ => fakeDb);
        builder.Services.AddScoped<ICurrentTenantService, StubTenantService>();
        builder.Services.AddScoped<ICurrentPropertyService, StubPropertyService>();
        builder.Services.AddScoped<ICurrentUserContext, CurrentUserContext>();
        builder.Services.AddScoped<IPlatformMonitoringService, PlatformMonitoringService>();
        builder.Services.AddSingleton<IMembershipLookupService, StubMembershipLookupService>();

        var app = builder.Build();
        app.UseMiddleware<CorrelationAndStructuredLogMiddleware>();
        app.UseMiddleware<ExceptionHandlingMiddleware>();
        app.UseRouting();
        app.UseRateLimiter();
        app.UseAuthentication();
        app.UseMiddleware<TenantPropertyContextMiddleware>();
        app.UseAuthorization();
        app.MapControllers();

        await app.StartAsync();
        return app;
    }

    [Fact]
    public async Task Endpoints_EnforceFailClosedRbac_SuperAdminForMonitoring_AnyAuthForClientErrors()
    {
        var fakeDb = new MonitoringFakeDbContext();
        var obs = CreateObservabilityService();
        var store = new PlatformTelemetryStore();

        await using var app = await BuildControllerTestAppAsync(fakeDb, obs, store);
        using var client = app.GetTestClient();

        // Anonymous GET -> 401
        foreach (var path in new[]
        {
            "/api/platform/monitoring/health",
            "/api/platform/monitoring/traces",
            "/api/platform/monitoring/overview"
        })
        {
            var anonRes = await client.GetAsync(path);
            Assert.Equal(HttpStatusCode.Unauthorized, anonRes.StatusCode);
        }

        // Anonymous POST client-errors -> 401
        var anonPost = await client.PostAsJsonAsync("/api/platform/monitoring/client-errors", new { message = "boom" });
        Assert.Equal(HttpStatusCode.Unauthorized, anonPost.StatusCode);

        // Non-SuperAdmin GET -> 403
        foreach (var path in new[]
        {
            "/api/platform/monitoring/health",
            "/api/platform/monitoring/traces",
            "/api/platform/monitoring/overview"
        })
        {
            using var req = new HttpRequestMessage(HttpMethod.Get, path);
            req.Headers.Add("X-Test-User", Guid.NewGuid().ToString());
            req.Headers.Add("X-Test-Role", "TenantStaff");
            var res = await client.SendAsync(req);
            Assert.Equal(HttpStatusCode.Forbidden, res.StatusCode);
        }

        // Non-SuperAdmin authenticated POST client-errors (Owner / TenantStaff / Customer) -> 202 Accepted
        foreach (var nonAdminRole in new[] { "TenantStaff", "Customer" })
        {
            using var staffPost = new HttpRequestMessage(HttpMethod.Post, "/api/platform/monitoring/client-errors");
            staffPost.Headers.Add("X-Test-User", Guid.NewGuid().ToString());
            staffPost.Headers.Add("X-Test-Role", nonAdminRole);
            staffPost.Content = JsonContent.Create(new
            {
                correlationId = $"cli-{nonAdminRole.ToLowerInvariant()}-001",
                route = "/bookings",
                errorCode = "HTTP_500",
                httpStatus = 500,
                message = "Lỗi tải danh sách đặt phòng"
            });
            var staffPostRes = await client.SendAsync(staffPost);
            Assert.Equal(HttpStatusCode.Accepted, staffPostRes.StatusCode);
            using var doc = JsonDocument.Parse(await staffPostRes.Content.ReadAsStringAsync());
            Assert.True(doc.RootElement.GetProperty("accepted").GetBoolean());
            Assert.Equal($"cli-{nonAdminRole.ToLowerInvariant()}-001", doc.RootElement.GetProperty("correlationId").GetString());
        }

        // Non-SuperAdmin Customer GET /health -> strictly 403 ERR_FORBIDDEN via TenantPropertyContextMiddleware
        using var customerHealthReq = new HttpRequestMessage(HttpMethod.Get, "/api/platform/monitoring/health");
        customerHealthReq.Headers.Add("X-Test-User", Guid.NewGuid().ToString());
        customerHealthReq.Headers.Add("X-Test-Role", "Customer");
        var customerHealthRes = await client.SendAsync(customerHealthReq);
        Assert.Equal(HttpStatusCode.Forbidden, customerHealthRes.StatusCode);
        using (var errDoc = JsonDocument.Parse(await customerHealthRes.Content.ReadAsStringAsync()))
        {
            Assert.Equal("ERR_FORBIDDEN", errDoc.RootElement.GetProperty("errorCode").GetString());
        }

        // Empty message -> 400 BadRequest
        using var emptyPost = new HttpRequestMessage(HttpMethod.Post, "/api/platform/monitoring/client-errors");
        emptyPost.Headers.Add("X-Test-User", Guid.NewGuid().ToString());
        emptyPost.Headers.Add("X-Test-Role", "SuperAdmin");
        emptyPost.Content = JsonContent.Create(new { message = "   " });
        var emptyPostRes = await client.SendAsync(emptyPost);
        Assert.Equal(HttpStatusCode.BadRequest, emptyPostRes.StatusCode);
    }

    [Fact]
    public async Task GetHealth_ProbesAll5Services_AndNeverLeaksSecrets()
    {
        var tempFirebasePath = Path.GetTempFileName();
        await File.WriteAllTextAsync(tempFirebasePath, "{\"private_key\":\"SUPER_SECRET_FIREBASE_PRIVATE_KEY\"}");
        try
        {
            var fakeDb = new MonitoringFakeDbContext(
                payments: new[]
                {
                    new Payment
                    {
                        Id = Guid.NewGuid(),
                        Amount = 500000m,
                        Status = PaymentStatus.Completed,
                        TransactionRef = "SEPAY-12345678",
                        PaidAtUtc = DateTime.UtcNow.AddHours(-1),
                        CreatedAtUtc = DateTime.UtcNow.AddHours(-1)
                    }
                });

            var obs = CreateObservabilityService(req =>
            {
                var url = req.RequestUri!.ToString();
                if (url.EndsWith("/ready")) return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("ready") };
                if (url.EndsWith("/loki/api/v1/labels")) return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("{\"data\":[\"container\"]}", Encoding.UTF8, "application/json") };
                if (url.EndsWith("/-/ready")) return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("ok") };
                if (url.EndsWith("/api/v1/targets")) return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("{\"data\":{\"activeTargets\":[{\"labels\":{\"job\":\"hotelsaas-backend-api\"},\"health\":\"up\",\"lastError\":\"\"}]}}", Encoding.UTF8, "application/json") };
                if (url.EndsWith("/api/health")) return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("{\"database\":\"ok\",\"version\":\"11.2.0\"}", Encoding.UTF8, "application/json") };
                return new HttpResponseMessage(HttpStatusCode.NotFound);
            });

            var store = new PlatformTelemetryStore();
            await using var app = await BuildControllerTestAppAsync(
                fakeDb,
                obs,
                store,
                new Dictionary<string, string?>
                {
                    ["FIREBASE_CONFIG_PATH"] = tempFirebasePath
                });

            using var client = app.GetTestClient();
            using var req = new HttpRequestMessage(HttpMethod.Get, "/api/platform/monitoring/health");
            req.Headers.Add("X-Test-User", Guid.NewGuid().ToString());
            req.Headers.Add("X-Test-Role", "SuperAdmin");

            var res = await client.SendAsync(req);
            Assert.Equal(HttpStatusCode.OK, res.StatusCode);

            var body = await res.Content.ReadAsStringAsync();
            Assert.DoesNotContain("smtp-user-secret@gmail.com", body);
            Assert.DoesNotContain("super-secret-app-password", body);
            Assert.DoesNotContain("sepay-live-secret-key-999", body);
            Assert.DoesNotContain("19034567890123", body);
            Assert.DoesNotContain("SUPER_SECRET_FIREBASE_PRIVATE_KEY", body);

            using var doc = JsonDocument.Parse(body);
            Assert.Equal("healthy", doc.RootElement.GetProperty("overallStatus").GetString());
            var services = doc.RootElement.GetProperty("services").EnumerateArray().ToList();
            Assert.Equal(5, services.Count);

            var keys = services.Select(s => s.GetProperty("key").GetString()).ToList();
            Assert.Equal(new[] { "postgres", "cache", "firebase", "smtp", "sepay" }, keys);

            var smtp = services.Single(s => s.GetProperty("key").GetString() == "smtp");
            Assert.Equal("healthy", smtp.GetProperty("status").GetString());
            Assert.Contains("smtp.gmail.com:587", smtp.GetProperty("details").GetString());

            var sepay = services.Single(s => s.GetProperty("key").GetString() == "sepay");
            Assert.Equal("healthy", sepay.GetProperty("status").GetString());
            Assert.Contains("1 giao dịch 24h", sepay.GetProperty("details").GetString());

            Assert.Equal("up", doc.RootElement.GetProperty("observabilityStack").GetProperty("prometheusScrapeHealth").GetString());
        }
        finally
        {
            File.Delete(tempFirebasePath);
        }
    }

    [Fact]
    public void ScrubSensitiveText_RedactsAllPiiAndSecrets_WhilePreservingCorrelationIds()
    {
        const string dirty =
            "User guest@luxustay.vn phone 0901234567 or +84987654321 failed " +
            "Authorization: Bearer abc.def.ghi Apikey my-sepay-secret-123 " +
            "jwt=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig123 " +
            "url=/api/public?lookupToken=tok_999&pin=482910 " +
            "cccd=079200012345 bank=19034567890123 corr=req-550e8400e29b41d4a716446655440000 status=500";

        var scrubbed = PlatformTelemetryStore.ScrubSensitiveText(dirty);

        Assert.DoesNotContain("guest@luxustay.vn", scrubbed);
        Assert.DoesNotContain("0901234567", scrubbed);
        Assert.DoesNotContain("+84987654321", scrubbed);
        Assert.DoesNotContain("abc.def.ghi", scrubbed);
        Assert.DoesNotContain("my-sepay-secret-123", scrubbed);
        Assert.DoesNotContain("eyJhbGciOiJIUzI1NiJ9", scrubbed);
        Assert.DoesNotContain("tok_999", scrubbed);
        Assert.DoesNotContain("482910", scrubbed);
        Assert.DoesNotContain("079200012345", scrubbed);
        Assert.DoesNotContain("19034567890123", scrubbed);
        Assert.Contains("[REDACTED]", scrubbed);
        Assert.Contains("req-550e8400e29b41d4a716446655440000", scrubbed);
        Assert.Contains("status=500", scrubbed);
    }

    [Fact]
    public async Task GetTraces_MergesLokiAndInProcessTelemetry_AndClassifiesAll4TiersWithVietnameseDiagnosis()
    {
        var now = DateTime.UtcNow;
        var lokiPayload = JsonSerializer.Serialize(new
        {
            status = "success",
            data = new
            {
                resultType = "streams",
                result = new[]
                {
                    new
                    {
                        stream = new { container = "hotelsaas-backend-api", level = "Error" },
                        values = new[]
                        {
                            new[]
                            {
                                $"{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() * 1_000_000L}",
                                JsonSerializer.Serialize(new
                                {
                                    Timestamp = now.ToString("O"),
                                    Level = "Error",
                                    RenderedMessage = "System error ERR_RATE_OVERLAP on POST /api/room-types/rates PostgresException 23P01",
                                    Properties = new
                                    {
                                        CorrelationId = "corr-tier4-overlap",
                                        StatusCode = 409,
                                        ElapsedMs = 34.5,
                                        ErrorCode = "ERR_RATE_OVERLAP"
                                    }
                                })
                            },
                            new[]
                            {
                                $"{DateTimeOffset.UtcNow.AddSeconds(-5).ToUnixTimeMilliseconds() * 1_000_000L}",
                                JsonSerializer.Serialize(new
                                {
                                    Timestamp = now.AddSeconds(-5).ToString("O"),
                                    Level = "Warning",
                                    RenderedMessage = "Client error ERR_OUTSTANDING_BALANCE (422) on POST /api/reservations/check-out D23",
                                    Properties = new
                                    {
                                        CorrelationId = "corr-tier3-d23",
                                        StatusCode = 422,
                                        ElapsedMs = 19.2,
                                        ErrorCode = "ERR_OUTSTANDING_BALANCE"
                                    }
                                })
                            }
                        }
                    }
                }
            }
        });

        var obs = CreateObservabilityService(req =>
        {
            if (req.RequestUri!.ToString().Contains("/loki/api/v1/query_range"))
            {
                return new HttpResponseMessage(HttpStatusCode.OK)
                {
                    Content = new StringContent(lokiPayload, Encoding.UTF8, "application/json")
                };
            }
            return new HttpResponseMessage(HttpStatusCode.OK);
        });

        var store = new PlatformTelemetryStore();
        // Tier 1 Client + Tier 2 Controller sharing same correlationId
        store.RecordClientError(new ReportClientErrorRequest(
            CorrelationId: "corr-tier1-2",
            Route: "/checkout?lookupToken=secret123",
            ErrorCode: "HTTP_0",
            HttpStatus: 0,
            Message: "Failed to fetch for guest@luxustay.vn",
            ClientTimestampUtc: now.AddSeconds(2)));

        store.RecordHttpEvent(
            now.AddSeconds(1),
            "corr-tier2-sepay",
            "POST",
            "/api/webhooks/sepay",
            401,
            8.4,
            "ERR_SEPAY_UNAUTHORIZED");

        var fakeDb = new MonitoringFakeDbContext();
        await using var app = await BuildControllerTestAppAsync(fakeDb, obs, store);
        using var client = app.GetTestClient();

        using var req = new HttpRequestMessage(HttpMethod.Get, "/api/platform/monitoring/traces?minutes=120&limit=50");
        req.Headers.Add("X-Test-User", Guid.NewGuid().ToString());
        req.Headers.Add("X-Test-Role", "SuperAdmin");

        var res = await client.SendAsync(req);
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);

        var json = await res.Content.ReadAsStringAsync();
        Assert.DoesNotContain("secret123", json);
        Assert.DoesNotContain("guest@luxustay.vn", json);

        using var doc = JsonDocument.Parse(json);
        Assert.True(doc.RootElement.GetProperty("lokiAvailable").GetBoolean());
        var traces = doc.RootElement.GetProperty("traces").EnumerateArray().ToList();
        Assert.Equal(4, traces.Count);

        var t4 = traces.Single(t => t.GetProperty("correlationId").GetString() == "corr-tier4-overlap");
        Assert.Equal(4, t4.GetProperty("failedTier").GetInt32());
        Assert.Contains("23P01", t4.GetProperty("vietnameseDiagnosis").GetString());
        Assert.Equal(4, t4.GetProperty("tiers").GetArrayLength());

        var t3 = traces.Single(t => t.GetProperty("correlationId").GetString() == "corr-tier3-d23");
        Assert.Equal(3, t3.GetProperty("failedTier").GetInt32());
        Assert.Contains("D23", t3.GetProperty("vietnameseDiagnosis").GetString());

        var t2 = traces.Single(t => t.GetProperty("correlationId").GetString() == "corr-tier2-sepay");
        Assert.Equal(2, t2.GetProperty("failedTier").GetInt32());
        Assert.Contains("SePay", t2.GetProperty("vietnameseDiagnosis").GetString());

        var t1 = traces.Single(t => t.GetProperty("correlationId").GetString() == "corr-tier1-2");
        Assert.Equal(1, t1.GetProperty("failedTier").GetInt32());
        Assert.Contains("kết nối", t1.GetProperty("vietnameseDiagnosis").GetString());
    }

    [Fact]
    public async Task GetTraces_WhenLokiOffline_DegradesGracefullyUsingInProcessTelemetry()
    {
        var obs = CreateObservabilityService(_ => throw new HttpRequestException("Loki offline"));
        var store = new PlatformTelemetryStore();
        store.RecordClientError(new ReportClientErrorRequest(
            CorrelationId: "corr-offline-1",
            Route: "/rooms",
            ErrorCode: "CLIENT_RUNTIME_ERROR",
            Message: "TypeError in Angular view"));

        await using var app = await BuildControllerTestAppAsync(new MonitoringFakeDbContext(), obs, store);
        using var client = app.GetTestClient();

        using var req = new HttpRequestMessage(HttpMethod.Get, "/api/platform/monitoring/traces?correlationId=corr-offline-1");
        req.Headers.Add("X-Test-User", Guid.NewGuid().ToString());
        req.Headers.Add("X-Test-Role", "SuperAdmin");

        var res = await client.SendAsync(req);
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);

        using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync());
        Assert.False(doc.RootElement.GetProperty("lokiAvailable").GetBoolean());
        Assert.Equal(1, doc.RootElement.GetProperty("totalTraces").GetInt32());
        var trace = doc.RootElement.GetProperty("traces")[0];
        Assert.Equal("corr-offline-1", trace.GetProperty("correlationId").GetString());
        Assert.Equal(1, trace.GetProperty("failedTier").GetInt32());
    }

    [Fact]
    public async Task GetOverview_ReturnsHttpPercentilesSepayAiPendingSubscriptionsAndAuditLogs()
    {
        // Populate SystemMetricsRegistry with known samples
        SystemMetricsRegistry.RecordHttpRequest("GET", "/api/rooms", 200, 25.5, null, null);
        SystemMetricsRegistry.RecordHttpRequest("POST", "/api/bookings", 429, 120.0, null, null, "ERR_RATE_LIMITED");
        SystemMetricsRegistry.RecordHttpRequest("POST", "/api/payments", 500, 610.0, null, null, "ERR_SYSTEM");

        var tenantId = Guid.NewGuid();
        var subId = Guid.NewGuid();
        var fakeDb = new MonitoringFakeDbContext(
            tenants: new[]
            {
                new Tenant { Id = tenantId, Name = "LuxeStay Saigon", Code = "LS-SG", Slug = "luxestay-sg" }
            },
            payments: new[]
            {
                new Payment
                {
                    Id = Guid.NewGuid(),
                    TenantId = tenantId,
                    Amount = 1500000m,
                    Status = PaymentStatus.Completed,
                    TransactionRef = "SEPAY-99887766",
                    PaidAtUtc = DateTime.UtcNow.AddMinutes(-20),
                    CreatedAtUtc = DateTime.UtcNow.AddMinutes(-20),
                    Reservation = new Reservation { ConfirmationCode = "RES-SEPAY1" }
                }
            },
            subscriptions: new[]
            {
                new Subscription { Id = subId, TenantId = tenantId, Tier = SubscriptionTier.Basic }
            },
            subscriptionPayments: new[]
            {
                new SubscriptionPayment
                {
                    Id = Guid.NewGuid(),
                    TenantId = tenantId,
                    SubscriptionId = subId,
                    Amount = 699000m,
                    Method = PaymentMethod.BankTransfer,
                    Status = PaymentStatus.Pending,
                    TransactionRef = "SUB_2_1_PRO999",
                    CreatedAtUtc = DateTime.UtcNow.AddMinutes(-10)
                }
            },
            subscriptionPlans: new[]
            {
                new SubscriptionPlan { Id = Guid.NewGuid(), Code = "PRO", Name = "Gói Chuyên Nghiệp (Pro)", MonthlyPrice = 699000m }
            },
            aiUsageLogs: new[]
            {
                new AiUsageLog
                {
                    Id = Guid.NewGuid(),
                    TenantId = tenantId,
                    Feature = "Concierge",
                    ModelUsed = "gemini-3.5-flash-lite",
                    InputTokens = 120,
                    OutputTokens = 80,
                    DurationMs = 450,
                    IsSuccess = true,
                    CreatedAtUtc = DateTime.UtcNow.AddMinutes(-30)
                },
                new AiUsageLog
                {
                    Id = Guid.NewGuid(),
                    TenantId = tenantId,
                    Feature = "SmartSearch",
                    ModelUsed = "rule-fallback",
                    InputTokens = 0,
                    OutputTokens = 0,
                    DurationMs = 15,
                    IsSuccess = false,
                    CreatedAtUtc = DateTime.UtcNow.AddMinutes(-15)
                }
            },
            auditLogs: new[]
            {
                new AuditLog
                {
                    Id = Guid.NewGuid(),
                    TenantId = tenantId,
                    Action = AuditActions.LoginFailed,
                    EntityName = "User",
                    EntityId = Guid.NewGuid(),
                    CreatedAtUtc = DateTime.UtcNow.AddMinutes(-5)
                }
            });

        await using var app = await BuildControllerTestAppAsync(fakeDb, CreateObservabilityService(), new PlatformTelemetryStore());
        using var client = app.GetTestClient();

        using var req = new HttpRequestMessage(HttpMethod.Get, "/api/platform/monitoring/overview?minutes=60");
        req.Headers.Add("X-Test-User", Guid.NewGuid().ToString());
        req.Headers.Add("X-Test-Role", "SuperAdmin");

        var res = await client.SendAsync(req);
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);

        using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync());
        var httpSummary = doc.RootElement.GetProperty("httpSummary");
        Assert.True(httpSummary.GetProperty("totalRequests").GetInt64() >= 3);
        Assert.True(httpSummary.GetProperty("count2xx").GetInt64() >= 1);
        Assert.True(httpSummary.GetProperty("count429").GetInt64() >= 1);
        Assert.True(httpSummary.GetProperty("count5xx").GetInt64() >= 1);
        Assert.True(httpSummary.GetProperty("p95LatencyMs").GetDouble() > 0);
        Assert.True(httpSummary.GetProperty("p99LatencyMs").GetDouble() >= httpSummary.GetProperty("p95LatencyMs").GetDouble());

        var sepaySummary = doc.RootElement.GetProperty("sepaySummary");
        Assert.Equal(1, sepaySummary.GetProperty("recent24hCount").GetInt32());
        Assert.Equal(1500000m, sepaySummary.GetProperty("totalAmount24hVnd").GetDecimal());
        Assert.Equal("RES-SEPAY1", sepaySummary.GetProperty("recentTransactions")[0].GetProperty("confirmationCode").GetString());
        Assert.Equal("SEPAY-****7766", sepaySummary.GetProperty("recentTransactions")[0].GetProperty("maskedReference").GetString());

        var aiSummary = doc.RootElement.GetProperty("aiSummary");
        Assert.Equal("gemini-3.5-flash-lite", aiSummary.GetProperty("modelName").GetString());
        Assert.Equal(2, aiSummary.GetProperty("calls24h").GetInt32());
        Assert.Equal(200, aiSummary.GetProperty("totalTokens24h").GetInt64());
        Assert.Equal(1, aiSummary.GetProperty("fallbackCount24h").GetInt32());

        var pendingSubs = doc.RootElement.GetProperty("pendingSubscriptionPayments");
        Assert.Equal(1, pendingSubs.GetArrayLength());
        Assert.Equal("LuxeStay Saigon", pendingSubs[0].GetProperty("tenantName").GetString());
        Assert.Equal(2, pendingSubs[0].GetProperty("targetTier").GetInt32());
        Assert.Equal("Gói Chuyên Nghiệp (Pro)", pendingSubs[0].GetProperty("targetTierName").GetString());

        var audits = doc.RootElement.GetProperty("recentSecurityAuditLogs");
        Assert.Equal(1, audits.GetArrayLength());
        Assert.Equal("LoginFailed", audits[0].GetProperty("action").GetString());

        // Verify Prometheus output remains valid
        var promText = SystemMetricsRegistry.ExportPrometheusText();
        Assert.Contains("hotelsaas_http_requests_total", promText);
    }

    [Theory]
    [InlineData("23505", "UX_Room_PropertyId_RoomNumber", 409, "ERR_CONFLICT", 4)]
    [InlineData("23P01", "EXCLUDE_RoomTypeRates_NoOverlap", 409, "ERR_RATE_OVERLAP", 4)]
    [InlineData("23514", "private_check", 500, "ERR_SYSTEM", 4)]
    [InlineData(null, null, 409, "ERR_CONFLICT", 3)]
    public async Task HandledFailures_KeepDatabaseOriginSeparateFromBusinessConflict(
        string? sqlState, string? constraint, int status, string errorCode, int expectedTier)
    {
        const string correlation = "req-test-classification";
        const string detail = "private-row-value";
        Exception failure = sqlState == null
            ? new HotelSaas.Application.Common.Exceptions.ConflictException("Business conflict")
            : new DbUpdateException("Write failed", new Npgsql.PostgresException(
                detail, "ERROR", "ERROR", sqlState, constraintName: constraint));

        var store = new PlatformTelemetryStore();
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Testing" });
        builder.WebHost.UseTestServer();
        builder.Services.AddSingleton<IPlatformTelemetryStore>(store);
        builder.Services.AddScoped<ICurrentTenantService, StubTenantService>();
        builder.Services.AddScoped<ICurrentPropertyService, StubPropertyService>();
        builder.Services.AddScoped<ICurrentUserContext, CurrentUserContext>();
        using var output = new StringWriter();
        using var logger = new Serilog.LoggerConfiguration()
            .Enrich.FromLogContext()
            .WriteTo.Sink(new MonitoringLogSink(output))
            .CreateLogger();
        builder.Logging.ClearProviders().AddSerilog(logger);

        await using var app = builder.Build();
        app.UseMiddleware<CorrelationAndStructuredLogMiddleware>();
        app.UseMiddleware<ExceptionHandlingMiddleware>();
        app.Run(_ => Task.FromException(failure));
        await app.StartAsync();
        using var client = app.GetTestClient();
        client.DefaultRequestHeaders.Add(CorrelationAndStructuredLogMiddleware.CorrelationIdHeaderName, correlation);
        using var response = await client.GetAsync("/api/test/write");
        Assert.Equal(status, (int)response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);
        Assert.Equal(errorCode, doc.RootElement.GetProperty("errorCode").GetString());
        Assert.DoesNotContain(detail, body);
        if (sqlState != null)
        {
            Assert.DoesNotContain(sqlState, body);
            Assert.DoesNotContain(detail, output.ToString());
            Assert.DoesNotContain(constraint!, output.ToString());
        }

        var evt = Assert.Single(store.GetRecentEvents(15, correlation));
        Assert.Equal(expectedTier, evt.TierNumber);
        Assert.Equal(status == 409 ? "Warning" : "Error", evt.Level);
        Assert.Equal(errorCode, evt.ErrorCode);
        Assert.DoesNotContain(detail, evt.Message);
        if (sqlState != null) Assert.Contains(sqlState, evt.Message);

        // Re-read the actual rendered Serilog line with an empty in-process buffer.
        var payload = JsonSerializer.Serialize(new
        {
            status = "success",
            data = new { resultType = "streams", result = new[] { new
            {
                stream = new { container = "hotelsaas-backend-api" },
                values = new[] { new[] { (DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() * 1_000_000L).ToString(), output.ToString() } }
            } } }
        });
        var obs = CreateObservabilityService(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(payload, Encoding.UTF8, "application/json")
        });
        var service = new PlatformMonitoringService(new MonitoringFakeDbContext(), obs,
            new PlatformTelemetryStore(), builder.Configuration);
        var trace = Assert.Single((await service.GetTracesAsync(correlation)).Traces);
        Assert.Equal(expectedTier, trace.FailedTier);
        Assert.Equal(errorCode, Assert.Single(trace.Tiers[expectedTier - 1].Events).ErrorCode);
        if (sqlState is "23505" or "23P01")
            Assert.Contains(sqlState, trace.VietnameseDiagnosis);
    }

    private sealed class MonitoringLogSink(TextWriter output) : ILogEventSink
    {
        public void Emit(LogEvent logEvent)
        {
            if (logEvent.Properties.ContainsKey("ErrorCode"))
                new HotelSaas.WebApi.Logging.RenderedJsonFormatter().Format(logEvent, output);
        }
    }

    [Fact]
    public async Task CorrelationMiddleware_RecordsHttpFailuresInTelemetryStore_AndSkipsHealthProbes()
    {
        var store = new PlatformTelemetryStore();
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Testing" });
        builder.WebHost.UseTestServer();
        builder.Services.AddSingleton<IPlatformTelemetryStore>(store);
        builder.Services.AddScoped<ICurrentTenantService, StubTenantService>();
        builder.Services.AddScoped<ICurrentPropertyService, StubPropertyService>();
        builder.Services.AddScoped<ICurrentUserContext, CurrentUserContext>();

        await using var app = builder.Build();
        app.UseMiddleware<CorrelationAndStructuredLogMiddleware>();
        app.MapGet("/health", () => Results.Ok(new { status = "healthy" }));
        app.MapGet("/api/test/forbidden", (HttpContext ctx) =>
        {
            ctx.Items["ErrorCode"] = "ERR_PROPERTY_FORBIDDEN";
            return Results.Json(new { errorCode = "ERR_PROPERTY_FORBIDDEN" }, statusCode: StatusCodes.Status403Forbidden);
        });

        await app.StartAsync();
        using var client = app.GetTestClient();

        await client.GetAsync("/health");
        Assert.Empty(store.GetRecentEvents(60));

        using var req = new HttpRequestMessage(HttpMethod.Get, "/api/test/forbidden?lookupToken=secret_tok");
        req.Headers.Add(CorrelationAndStructuredLogMiddleware.CorrelationIdHeaderName, "corr-mw-403");
        var res = await client.SendAsync(req);
        Assert.Equal(HttpStatusCode.Forbidden, res.StatusCode);

        var events = store.GetRecentEvents(60, "corr-mw-403");
        var evt = Assert.Single(events);
        Assert.Equal(2, evt.TierNumber);
        Assert.Equal("ERR_PROPERTY_FORBIDDEN", evt.ErrorCode);
        Assert.Equal(403, evt.StatusCode);
    }

    [Fact]
    public void RecordClientError_ClampsSpoofedTimestamps_AndConvertsLocalTimeToUtc()
    {
        var store = new PlatformTelemetryStore();
        var nowUtc = DateTime.UtcNow;

        // 1. Far-future spoofed timestamp -> clamped back to server UtcNow
        store.RecordClientError(new ReportClientErrorRequest(
            CorrelationId: "cli-spoof-2099",
            Message: "Spoofed future timestamp",
            ClientTimestampUtc: new DateTime(2099, 1, 1, 0, 0, 0, DateTimeKind.Utc)));

        var spoofedEvt = Assert.Single(store.GetRecentEvents(60, "cli-spoof-2099"));
        Assert.InRange(spoofedEvt.TimestampUtc, nowUtc.AddSeconds(-10), DateTime.UtcNow.AddSeconds(10));

        // 2. Local timestamp within 5 minutes -> properly converted to UTC (not SpecifyKind shift)
        var localRecent = DateTime.Now.AddMinutes(-1);
        var expectedUtc = localRecent.ToUniversalTime();
        store.RecordClientError(new ReportClientErrorRequest(
            CorrelationId: "cli-local-tz",
            Message: "Local TZ error",
            ClientTimestampUtc: localRecent));

        var localEvt = Assert.Single(store.GetRecentEvents(60, "cli-local-tz"));
        Assert.Equal(DateTimeKind.Utc, localEvt.TimestampUtc.Kind);
        Assert.True(Math.Abs((localEvt.TimestampUtc - expectedUtc).TotalSeconds) < 1.0);
    }
}
