using System.Linq.Expressions;
using System.Net;
using System.Reflection;
using System.Security.Claims;
using System.Text.Json;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using HotelSaas.WebApi.Middleware;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace HotelSaas.WebApi.Tests;

/// <summary>
/// Targeted security &amp; isolation branch tests for <see cref="TenantPropertyContextMiddleware"/>:
/// /metrics access guard, public booking confirm fail-closed check, SupportAccessGrant header/scope/property
/// edge branches, and public print endpoint authenticated context hydration.
/// </summary>
public sealed class TenantPropertyContextMiddlewareBranchTests
{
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

    private sealed class StubMembershipLookup : IMembershipLookupService
    {
        public int Calls { get; private set; }
        public MembershipLookupResult Result { get; set; } =
            MembershipLookupResult.Succeeded(Guid.NewGuid(), StaffRole.Receptionist, null, false);

        public Task<MembershipLookupResult> ResolveMembershipAsync(Guid tenantId, Guid userId, Guid? targetPropertyId, CancellationToken cancellationToken = default)
        {
            Calls++;
            return Task.FromResult(Result);
        }
    }

    private static (DefaultHttpContext Context, MemoryStream Body) CreateContext(string path, ClaimsPrincipal? principal = null, IPAddress? remoteIp = null)
    {
        var ctx = new DefaultHttpContext();
        ctx.Request.Path = path;
        ctx.Connection.RemoteIpAddress = remoteIp;
        if (principal != null) ctx.User = principal;
        var ms = new MemoryStream();
        ctx.Response.Body = ms;
        return (ctx, ms);
    }

    private static async Task<string> ReadErrorCodeAsync(MemoryStream ms)
    {
        ms.Seek(0, SeekOrigin.Begin);
        using var reader = new StreamReader(ms);
        var doc = JsonDocument.Parse(await reader.ReadToEndAsync());
        return doc.RootElement.GetProperty("errorCode").GetString() ?? string.Empty;
    }

    [Fact]
    public async Task MetricsEndpoint_EnforcesLoopbackKeyAndSuperAdminFailClosed()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Metrics:ApiKey"] = "sec-metrics-2026" })
            .Build();
        using var sp = new ServiceCollection().AddSingleton<IConfiguration>(config).BuildServiceProvider();

        // 1. Remote anonymous without key -> 401
        var (anonCtx, anonBody) = CreateContext("/metrics", remoteIp: IPAddress.Parse("203.0.113.10"));
        anonCtx.RequestServices = sp;
        var called = false;
        var mw = new TenantPropertyContextMiddleware(_ => { called = true; return Task.CompletedTask; }, NullLogger<TenantPropertyContextMiddleware>.Instance);
        await mw.InvokeAsync(anonCtx, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.False(called);
        Assert.Equal(StatusCodes.Status401Unauthorized, anonCtx.Response.StatusCode);
        Assert.Equal("ERR_UNAUTHORIZED", await ReadErrorCodeAsync(anonBody));

        // 2. Remote authenticated non-SuperAdmin -> 403
        var staffPrincipal = new ClaimsPrincipal(new ClaimsIdentity([
            new Claim("sub", Guid.NewGuid().ToString()),
            new Claim("globalRole", "TenantStaff")
        ], "TestAuth"));
        var (staffCtx, staffBody) = CreateContext("/metrics", staffPrincipal, IPAddress.Parse("203.0.113.10"));
        staffCtx.RequestServices = sp;
        await mw.InvokeAsync(staffCtx, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.False(called);
        Assert.Equal(StatusCodes.Status403Forbidden, staffCtx.Response.StatusCode);
        Assert.Equal("ERR_FORBIDDEN", await ReadErrorCodeAsync(staffBody));

        // 3. Remote IP with valid X-Metrics-Key -> 200 pass-through
        var (keyCtx, _) = CreateContext("/metrics", remoteIp: IPAddress.Parse("203.0.113.10"));
        keyCtx.RequestServices = sp;
        keyCtx.Request.Headers["X-Metrics-Key"] = "sec-metrics-2026";
        await mw.InvokeAsync(keyCtx, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.True(called);

        // 4. IPv6-mapped loopback -> 200 pass-through
        called = false;
        var (loopCtx, _) = CreateContext("/metrics", remoteIp: IPAddress.Parse("::ffff:127.0.0.1"));
        loopCtx.RequestServices = sp;
        await mw.InvokeAsync(loopCtx, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.True(called);

        // 5. Remote authenticated SuperAdmin -> 200 pass-through
        called = false;
        var superPrincipal = new ClaimsPrincipal(new ClaimsIdentity([
            new Claim("sub", Guid.NewGuid().ToString()),
            new Claim("globalRole", "SuperAdmin")
        ], "TestAuth"));
        var (superCtx, _) = CreateContext("/metrics", superPrincipal, IPAddress.Parse("203.0.113.10"));
        superCtx.RequestServices = sp;
        await mw.InvokeAsync(superCtx, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.True(called);
    }

    [Fact]
    public async Task PublicBookingConfirm_IsNeverAnonymous_AndInvalidSubClaimReturns401()
    {
        var mw = new TenantPropertyContextMiddleware(_ => Task.CompletedTask, NullLogger<TenantPropertyContextMiddleware>.Instance);

        // 1. Anonymous POST /api/public/bookings/{id}/confirm -> 401
        var (anonCtx, anonBody) = CreateContext($"/api/public/bookings/{Guid.NewGuid()}/confirm");
        anonCtx.Request.Method = HttpMethods.Post;
        await mw.InvokeAsync(anonCtx, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.Equal(StatusCodes.Status401Unauthorized, anonCtx.Response.StatusCode);
        Assert.Equal("ERR_UNAUTHORIZED", await ReadErrorCodeAsync(anonBody));

        // 2. Authenticated token with malformed sub claim -> 401
        var badPrincipal = new ClaimsPrincipal(new ClaimsIdentity([new Claim("sub", "not-a-guid")], "TestAuth"));
        var (badCtx, badBody) = CreateContext("/api/rooms", badPrincipal);
        badCtx.Items[CorrelationAndStructuredLogMiddleware.CorrelationIdHeaderName] = "corr-branch-test";
        await mw.InvokeAsync(badCtx, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.Equal(StatusCodes.Status401Unauthorized, badCtx.Response.StatusCode);
        Assert.Equal("ERR_UNAUTHORIZED", await ReadErrorCodeAsync(badBody));
    }

    [Fact]
    public async Task SupportAccessGrant_RejectsTenantMismatch_InvalidScope_BadPropertyGuid_AndMissingProperty()
    {
        var supportId = Guid.NewGuid();
        var tenantId = Guid.NewGuid();
        var grantId = Guid.NewGuid();
        var proxy = DispatchProxy.Create<IApplicationDbContext, SupportDbProxy>();
        var data = (SupportDbProxy)proxy;
        data.Grants.Add(new SupportAccessGrant
        {
            Id = grantId,
            TenantId = tenantId,
            GrantedByUserId = Guid.NewGuid(),
            TargetSupportUserId = supportId,
            Scope = "READ_ONLY",
            Reason = "Inspect",
            ExpiresAtUtc = DateTime.UtcNow.AddHours(1)
        });
        using var sp = new ServiceCollection().AddScoped<IApplicationDbContext>(_ => proxy).BuildServiceProvider();
        var principal = new ClaimsPrincipal(new ClaimsIdentity([
            new Claim("sub", supportId.ToString()),
            new Claim("globalRole", "SuperAdmin")
        ], "TestAuth"));
        var mw = new TenantPropertyContextMiddleware(_ => Task.CompletedTask, NullLogger<TenantPropertyContextMiddleware>.Instance);

        // 1. X-Tenant-Id mismatch -> 400 ERR_CONTEXT_MISMATCH
        var (ctx1, body1) = CreateContext("/api/rooms", principal);
        ctx1.Request.Method = HttpMethods.Get;
        ctx1.RequestServices = sp;
        ctx1.Request.Headers["X-Support-Grant-Id"] = grantId.ToString();
        ctx1.Request.Headers["X-Tenant-Id"] = Guid.NewGuid().ToString();
        await mw.InvokeAsync(ctx1, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.Equal(StatusCodes.Status400BadRequest, ctx1.Response.StatusCode);
        Assert.Equal("ERR_CONTEXT_MISMATCH", await ReadErrorCodeAsync(body1));

        // 2. Invalid X-Property-Id GUID -> 400 ERR_CONTEXT_MISMATCH
        var (ctx2, body2) = CreateContext("/api/rooms", principal);
        ctx2.Request.Method = HttpMethods.Get;
        ctx2.RequestServices = sp;
        ctx2.Request.Headers["X-Support-Grant-Id"] = grantId.ToString();
        ctx2.Request.Headers["X-Property-Id"] = "bad-guid";
        await mw.InvokeAsync(ctx2, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.Equal(StatusCodes.Status400BadRequest, ctx2.Response.StatusCode);
        Assert.Equal("ERR_CONTEXT_MISMATCH", await ReadErrorCodeAsync(body2));

        // 3. Valid X-Property-Id GUID but not in tenant -> 404 ERR_PROPERTY_NOT_FOUND
        var (ctx3, body3) = CreateContext("/api/rooms", principal);
        ctx3.Request.Method = HttpMethods.Get;
        ctx3.RequestServices = sp;
        ctx3.Request.Headers["X-Support-Grant-Id"] = grantId.ToString();
        ctx3.Request.Headers["X-Property-Id"] = Guid.NewGuid().ToString();
        await mw.InvokeAsync(ctx3, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.Equal(StatusCodes.Status404NotFound, ctx3.Response.StatusCode);
        Assert.Equal("ERR_PROPERTY_NOT_FOUND", await ReadErrorCodeAsync(body3));

        // 4. Unsupported grant scope -> 403 ERR_SUPPORT_GRANT_INVALID
        data.Grants[0].Scope = "FULL_WRITE";
        var (ctx4, body4) = CreateContext("/api/rooms", principal);
        ctx4.Request.Method = HttpMethods.Get;
        ctx4.RequestServices = sp;
        ctx4.Request.Headers["X-Support-Grant-Id"] = grantId.ToString();
        await mw.InvokeAsync(ctx4, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.Equal(StatusCodes.Status403Forbidden, ctx4.Response.StatusCode);
        Assert.Equal("ERR_SUPPORT_GRANT_INVALID", await ReadErrorCodeAsync(body4));

        // 5. No IApplicationDbContext registered -> 403 ERR_FORBIDDEN
        var (ctx5, body5) = CreateContext("/api/rooms", principal);
        ctx5.Request.Method = HttpMethods.Get;
        ctx5.Request.Headers["X-Support-Grant-Id"] = grantId.ToString();
        await mw.InvokeAsync(ctx5, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), new StubMembershipLookup());
        Assert.Equal(StatusCodes.Status403Forbidden, ctx5.Response.StatusCode);
        Assert.Equal("ERR_FORBIDDEN", await ReadErrorCodeAsync(body5));
    }

    [Fact]
    public async Task PublicPrintInvoice_HydratesValidStaff_SkipsAliasMismatchAndCustomer()
    {
        var userId = Guid.NewGuid();
        var tenantId = Guid.NewGuid();
        var propId = Guid.NewGuid();
        var mw = new TenantPropertyContextMiddleware(_ => Task.CompletedTask, NullLogger<TenantPropertyContextMiddleware>.Instance);

        // 1. Authenticated Customer -> sets user, skips membership lookup
        var customerPrincipal = new ClaimsPrincipal(new ClaimsIdentity([
            new Claim("sub", userId.ToString()),
            new Claim("globalRole", "Customer")
        ], "TestAuth"));
        var lookup1 = new StubMembershipLookup();
        var u1 = new CurrentUserContext(new StubTenantService(), new StubPropertyService());
        var (c1, _) = CreateContext("/api/print/invoice/123", customerPrincipal);
        await mw.InvokeAsync(c1, new StubTenantService(), new StubPropertyService(), u1, lookup1);
        Assert.Equal(userId, u1.UserId);
        Assert.Equal(0, lookup1.Calls);

        // 2. Staff with tampered tenantId != tid -> aborts hydration cleanly without lookup
        var tamperedPrincipal = new ClaimsPrincipal(new ClaimsIdentity([
            new Claim("sub", userId.ToString()),
            new Claim("globalRole", "TenantStaff"),
            new Claim("tenantId", tenantId.ToString()),
            new Claim("tid", Guid.NewGuid().ToString())
        ], "TestAuth"));
        var lookup2 = new StubMembershipLookup();
        var (c2, _) = CreateContext("/api/print/voucher/123", tamperedPrincipal);
        await mw.InvokeAsync(c2, new StubTenantService(), new StubPropertyService(),
            new CurrentUserContext(new StubTenantService(), new StubPropertyService()), lookup2);
        Assert.Equal(0, lookup2.Calls);

        // 3. Valid Staff -> hydrates membership context on public print route
        var validStaff = new ClaimsPrincipal(new ClaimsIdentity([
            new Claim("sub", userId.ToString()),
            new Claim("globalRole", "TenantStaff"),
            new Claim("tenantId", tenantId.ToString()),
            new Claim("propertyId", propId.ToString())
        ], "TestAuth"));
        var lookup3 = new StubMembershipLookup
        {
            Result = MembershipLookupResult.Succeeded(Guid.NewGuid(), StaffRole.Receptionist, propId, false)
        };
        var u3 = new CurrentUserContext(new StubTenantService(), new StubPropertyService());
        var (c3, _) = CreateContext("/api/print/invoice/123", validStaff);
        await mw.InvokeAsync(c3, new StubTenantService(), new StubPropertyService(), u3, lookup3);
        Assert.Equal(1, lookup3.Calls);
        Assert.Equal(tenantId, u3.TenantId);
        Assert.Equal(propId, u3.PropertyId);
    }

    public class SupportDbProxy : DispatchProxy
    {
        public List<SupportAccessGrant> Grants { get; } = [];
        public List<Property> Properties { get; } = [];
        public List<AccessRole> Roles { get; } = [];

        protected override object? Invoke(MethodInfo? method, object?[]? args)
            => method?.Name switch
            {
                "get_SupportAccessGrants" => new AsyncSet<SupportAccessGrant>(Grants),
                "get_Properties" => new AsyncSet<Property>(Properties),
                "get_AccessRoles" => new AsyncSet<AccessRole>(Roles),
                _ => throw new NotSupportedException(method?.Name)
            };
    }

    private sealed class AsyncSet<T>(List<T> data) : DbSet<T>, IQueryable<T>, IAsyncEnumerable<T> where T : class
    {
        private readonly IQueryable<T> _query = data.AsQueryable();
        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => null!;
        Type IQueryable.ElementType => typeof(T);
        Expression IQueryable.Expression => _query.Expression;
        IQueryProvider IQueryable.Provider => new AsyncProvider(_query.Provider);
        IEnumerator<T> IEnumerable<T>.GetEnumerator() => data.GetEnumerator();
        System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => data.GetEnumerator();
        public override IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => data.ToAsyncEnumerable().GetAsyncEnumerator(cancellationToken);
    }

    private sealed class AsyncProvider(IQueryProvider source) : IAsyncQueryProvider
    {
        public IQueryable CreateQuery(Expression expression) => throw new NotSupportedException();
        public IQueryable<T> CreateQuery<T>(Expression expression) => new AsyncQuery<T>(expression, this);
        public object? Execute(Expression expression) => source.Execute(Strip(expression));
        public TResult Execute<TResult>(Expression expression) => source.Execute<TResult>(Strip(expression));
        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            var expected = typeof(TResult).GetGenericArguments()[0];
            var result = typeof(IQueryProvider).GetMethod(nameof(IQueryProvider.Execute), 1, [typeof(Expression)])!
                .MakeGenericMethod(expected)
                .Invoke(source, [Strip(expression)]);
            return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                .MakeGenericMethod(expected)
                .Invoke(null, [result])!;
        }

        private static Expression Strip(Expression expr) => new EfStripVisitor().Visit(expr);
    }

    private sealed class AsyncQuery<T>(Expression expression, IQueryProvider provider) : IOrderedQueryable<T>, IAsyncEnumerable<T>
    {
        public Type ElementType => typeof(T);
        public Expression Expression => expression;
        public IQueryProvider Provider => provider;
        public IEnumerator<T> GetEnumerator() => provider.Execute<IEnumerable<T>>(expression).GetEnumerator();
        System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => GetEnumerator();
        public IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => provider.Execute<IEnumerable<T>>(expression).ToAsyncEnumerable().GetAsyncEnumerator(cancellationToken);
    }

    private sealed class EfStripVisitor : ExpressionVisitor
    {
        protected override Expression VisitMethodCall(MethodCallExpression node)
            => node.Method.Name is "IgnoreQueryFilters" or "AsNoTracking" or "Include" or "ThenInclude"
                ? Visit(node.Arguments[0])
                : base.VisitMethodCall(node);
    }
}
