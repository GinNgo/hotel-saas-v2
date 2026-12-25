using System.Security.Claims;
using System.Text.Json;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using HotelSaas.WebApi.Middleware;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;

namespace HotelSaas.WebApi.Tests;

public sealed class TenantRequestBoundaryTests
{
    private readonly Guid _userId = Guid.NewGuid();
    private readonly Guid _tenantId = Guid.NewGuid();
    private readonly Guid _propertyId = Guid.NewGuid();
    private readonly CurrentTenantService _tenant = new();
    private readonly CurrentPropertyService _property = new();
    private readonly DefaultHttpContext _http = new();
    private readonly MembershipLookup _lookup = new();

    private sealed class MembershipLookup : IMembershipLookupService
    {
        public List<(Guid Tenant, Guid User, Guid? Property)> Calls { get; } = [];
        public MembershipLookupResult? Result { get; set; }

        public Task<MembershipLookupResult> ResolveMembershipAsync(
            Guid tenantId, Guid userId, Guid? targetPropertyId, CancellationToken cancellationToken = default)
        {
            Calls.Add((tenantId, userId, targetPropertyId));
            return Task.FromResult(Result ?? throw new TimeoutException("Membership service unavailable"));
        }
    }

    private void SignIn(string role, params Claim[] claims)
    {
        _http.User = new ClaimsPrincipal(new ClaimsIdentity(
            [new Claim("sub", _userId.ToString()), new Claim("globalRole", role), .. claims], "Test"));
    }

    private async Task<CurrentUserContext> InvokeAsync(
        string path, int status = 200, string? errorCode = null, string method = "GET")
    {
        var user = new CurrentUserContext(_tenant, _property);
        _http.Request.Path = path;
        _http.Request.Method = method;
        using var body = new MemoryStream();
        _http.Response.Body = body;
        var called = false;
        var middleware = new TenantPropertyContextMiddleware(_ =>
        {
            called = true;
            return Task.CompletedTask;
        }, NullLogger<TenantPropertyContextMiddleware>.Instance);

        await middleware.InvokeAsync(_http, _tenant, _property, user, _lookup);

        Assert.Equal(status, _http.Response.StatusCode);
        Assert.Equal(status == 200, called);
        if (errorCode != null)
        {
            Assert.Null(user.RoleId);
            Assert.Null(user.StaffRole);
            Assert.Null(user.PropertyId);
            Assert.False(user.IsTenantWide);
            using var json = JsonDocument.Parse(body.ToArray());
            Assert.Equal(errorCode, json.RootElement.GetProperty("errorCode").GetString());
            Assert.Equal(status, json.RootElement.GetProperty("status").GetInt32());
            Assert.False(string.IsNullOrWhiteSpace(json.RootElement.GetProperty("title").GetString()));
            Assert.Equal(_http.Items["X-Correlation-Id"] ?? _http.TraceIdentifier,
                json.RootElement.GetProperty("correlationId").GetString());
        }

        return user;
    }

    [Theory]
    [InlineData(MembershipLookupStatus.UserNotFoundOrInactive, 401, "ERR_USER_DEACTIVATED")]
    [InlineData(MembershipLookupStatus.TenantNotFoundOrInactive, 403, "ERR_TENANT_INACTIVE")]
    [InlineData(MembershipLookupStatus.PropertyNotFound, 404, "ERR_PROPERTY_NOT_FOUND")]
    [InlineData(MembershipLookupStatus.PropertyInactive, 409, "ERR_PROPERTY_INACTIVE")]
    [InlineData(MembershipLookupStatus.MembershipRevoked, 403, "ERR_MEMBERSHIP_REVOKED")]
    [InlineData(MembershipLookupStatus.PropertyForbidden, 403, "ERR_PROPERTY_FORBIDDEN")]
    [InlineData(MembershipLookupStatus.NoMembership, 403, "ERR_FORBIDDEN")]
    [InlineData((MembershipLookupStatus)0, 403, "ERR_FORBIDDEN")]
    public async Task TenantWideSwitch_RequiresFreshMembershipBeforeGrantingAccess(
        MembershipLookupStatus result, int status, string error)
    {
        SignIn("TenantStaff", new Claim("tid", _tenantId.ToString()), new Claim("pid", Guid.NewGuid().ToString()),
            new Claim("scope", "TenantWide"), new Claim("role", "OWNER"));
        _http.Request.Headers["X-Property-Id"] = _propertyId.ToString();
        _http.Items["X-Correlation-Id"] = "branch-switch";
        _lookup.Result = new MembershipLookupResult { Status = result };

        await InvokeAsync("/api/payments", status, error);

        Assert.Equal((_tenantId, _userId, (Guid?)_propertyId), Assert.Single(_lookup.Calls));
    }

    [Fact]
    public async Task TenantWideSwitch_UsesVerifiedBranchRoleAndPreservesOriginalScope()
    {
        var original = Guid.NewGuid();
        var roleId = Guid.NewGuid();
        SignIn("TenantStaff", new Claim("tenantId", _tenantId.ToString()), new Claim("tid", _tenantId.ToString("D").ToUpperInvariant()),
            new Claim("propertyId", original.ToString()), new Claim("pid", original.ToString()), new Claim("scope", "TenantWide"));
        _http.Request.Headers["X-Tenant-Id"] = _tenantId.ToString();
        _http.Request.Headers["X-Property-Id"] = _propertyId.ToString();
        _lookup.Result = MembershipLookupResult.Succeeded(roleId, StaffRole.Housekeeper, _propertyId, false,
            propertyStatus: PropertyStatus.Active);

        var user = await InvokeAsync("/api/housekeeping");

        Assert.Equal((_tenantId, _userId, (Guid?)_propertyId), Assert.Single(_lookup.Calls));
        Assert.Equal(original, _property.TokenPropertyId);
        Assert.Equal(_propertyId, _property.HeaderPropertyId);
        Assert.Equal(_propertyId, user.PropertyId);
        Assert.Equal(StaffRole.Housekeeper, user.StaffRole);
        Assert.Equal(roleId, user.RoleId);
        Assert.False(user.IsTenantWide);
    }

    [Theory]
    [InlineData("X-Tenant-Id")]
    [InlineData("X-Property-Id")]
    public async Task InvalidScopeHeader_StopsBeforeMembershipLookup(string header)
    {
        SignIn("TenantStaff", new Claim("tid", _tenantId.ToString()));
        _http.Request.Headers[header] = "unknown";

        await InvokeAsync("/api/rooms", 400, "ERR_CONTEXT_MISMATCH");

        Assert.Empty(_lookup.Calls);
    }

    [Theory]
    [InlineData("invalid")]
    [InlineData("00000000-0000-0000-0000-000000000000")]
    public async Task InvalidSupportGrant_StopsBeforeAnyTenantIsAssigned(string grant)
    {
        SignIn("SuperAdmin");
        _http.Request.Headers["X-Support-Grant-Id"] = grant;
        _http.Request.Headers["X-Tenant-Id"] = _tenantId.ToString();

        await InvokeAsync("/api/rooms", 403, "ERR_SUPPORT_GRANT_INVALID");

        Assert.Null(_tenant.TenantId);
        Assert.Empty(_lookup.Calls);
    }

    [Fact]
    public async Task ConfirmBooking_RequiresAuthenticationEvenWithAnonymousMetadata()
    {
        _http.SetEndpoint(new Endpoint(null, new EndpointMetadataCollection(new AllowAnonymousAttribute()), "confirm"));

        await InvokeAsync("/api/public/bookings/RES-TEST/confirm", 401, "ERR_UNAUTHORIZED", "POST");

        Assert.Empty(_lookup.Calls);
    }

    [Theory]
    [InlineData("POST", 200, null)]
    [InlineData("GET", 403, "ERR_FORBIDDEN")]
    [InlineData("DELETE", 403, "ERR_FORBIDDEN")]
    public async Task StaffMayOnlyPostClientTelemetry(string method, int status, string? error)
    {
        SignIn("TenantStaff");

        var user = await InvokeAsync("/api/platform/monitoring/client-errors/", status, error, method);

        Assert.Equal(_userId, user.UserId);
        Assert.Null(user.TenantId);
        Assert.Empty(_lookup.Calls);
    }

    [Theory]
    [InlineData("invoice", true)]
    [InlineData("voucher", false)]
    public async Task PublicPrint_UsesVerifiedMembershipAndPrefersTokenProperty(string document, bool withTokenProperty)
    {
        var header = Guid.NewGuid();
        _http.Request.Headers["X-Property-Id"] = header.ToString();
        var selected = withTokenProperty ? _propertyId : header;
        SignIn("TenantStaff", new Claim("tid", _tenantId.ToString()));
        if (withTokenProperty)
        {
            ((ClaimsIdentity)_http.User.Identity!).AddClaim(new Claim("pid", _propertyId.ToString()));
        }
        var roleId = Guid.NewGuid();
        _lookup.Result = MembershipLookupResult.Succeeded(roleId, StaffRole.Receptionist, selected, false);

        var user = await InvokeAsync($"/api/print/{document}/RES-TEST");

        Assert.Equal((_tenantId, _userId, (Guid?)selected), Assert.Single(_lookup.Calls));
        Assert.Equal(_tenantId, user.TenantId);
        Assert.Equal(selected, user.PropertyId);
        Assert.Equal(roleId, user.RoleId);
        Assert.Equal(StaffRole.Receptionist, user.StaffRole);
    }

    [Theory]
    [InlineData("customer", false)]
    [InlineData("invalid-tenant", false)]
    [InlineData("conflicting-tenant", false)]
    [InlineData("conflicting-property", false)]
    [InlineData("revoked", true)]
    [InlineData("lookup-timeout", true)]
    public async Task PublicPrint_NeverSetsStaffScopeWithoutVerifiedMembership(string reason, bool expectsLookup)
    {
        var tid = reason == "invalid-tenant" ? "unknown" : _tenantId.ToString();
        SignIn(reason == "customer" ? "Customer" : "TenantStaff",
            new Claim("tenantId", tid), new Claim("tid", reason == "conflicting-tenant" ? Guid.NewGuid().ToString() : tid),
            new Claim("propertyId", _propertyId.ToString()),
            new Claim("pid", reason == "conflicting-property" ? Guid.NewGuid().ToString() : _propertyId.ToString()));
        if (reason == "revoked")
        {
            _lookup.Result = MembershipLookupResult.Failed(MembershipLookupStatus.MembershipRevoked, "Revoked");
        }

        var user = await InvokeAsync("/api/print/invoice/RES-TEST");

        Assert.Equal(expectsLookup, _lookup.Calls.Count > 0);
        Assert.Null(user.TenantId);
        Assert.Null(user.PropertyId);
        Assert.Null(user.RoleId);
        Assert.Null(user.StaffRole);
    }

    [Theory]
    [InlineData("tenantId", "tid")]
    [InlineData("propertyId", "pid")]
    public async Task MismatchedAliases_DoNotResolveAnyMembership(string primary, string alias)
    {
        var tenant = new Claim("tenantId", _tenantId.ToString());
        SignIn("TenantStaff", tenant,
            new Claim(primary, _tenantId.ToString()), new Claim(alias, _propertyId.ToString()));

        await InvokeAsync("/api/reservations", 401, "ERR_TOKEN_TAMPERED");

        Assert.Empty(_lookup.Calls);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("invalid")]
    public async Task StaffWithoutValidTenant_CannotSelectOneUsingHeaders(string? tenant)
    {
        SignIn("TenantStaff", tenant == null ? [] : [new Claim("tenantId", tenant)]);
        _http.Request.Headers["X-Tenant-Id"] = _tenantId.ToString();

        await InvokeAsync("/api/rooms", 401, "ERR_TENANT_REQUIRED");

        Assert.Null(_tenant.TenantId);
        Assert.Empty(_lookup.Calls);
    }

    [Fact]
    public async Task BranchEmployee_CannotSwitchPropertyByHeader()
    {
        SignIn("TenantStaff", new Claim("tid", _tenantId.ToString()), new Claim("pid", _propertyId.ToString()),
            new Claim("scope", "Property"));
        _http.Request.Headers["X-Property-Id"] = Guid.NewGuid().ToString();

        await InvokeAsync("/api/rooms", 403, "ERR_PROPERTY_FORBIDDEN");

        Assert.Empty(_lookup.Calls);
        Assert.Equal(_tenantId, _tenant.TenantId);
    }

    [Theory]
    [InlineData(false, 403, "ERR_PROPERTY_REQUIRED")]
    [InlineData(true, 503, "ERR_SERVICE_UNAVAILABLE")]
    public async Task MissingBranchOrMembershipOutage_DoesNotGrantChainAccess(
        bool outage, int status, string error)
    {
        SignIn("TenantStaff", new Claim("tid", _tenantId.ToString()));
        if (!outage) _lookup.Result = new MembershipLookupResult { Status = MembershipLookupStatus.PropertyRequired };

        await InvokeAsync("/api/invoices", status, error);

        Assert.Equal((_tenantId, _userId, (Guid?)null), Assert.Single(_lookup.Calls));
    }

    [Theory]
    [InlineData("/api/auth/me/memberships", "GET", "TenantStaff")]
    [InlineData("/api/auth/switch-context", "POST", "TenantStaff")]
    [InlineData("/api/auth/partner-register", "POST", "Customer")]
    [InlineData("/api/guest/bookings", "GET", "Customer")]
    [InlineData("/api/v1/loyalty", "GET", "Customer")]
    [InlineData("/api/support/tickets", "GET", "SuperAdmin")]
    [InlineData("/api/print/templates", "HEAD", "SuperAdmin")]
    public async Task AccountAndPlatformRoutes_PreserveIdentityWithoutAttachingTenant(
        string path, string method, string role)
    {
        SignIn(role);
        _http.Request.Headers["X-Tenant-Id"] = _tenantId.ToString();
        _http.Request.Headers["X-Property-Id"] = _propertyId.ToString();

        var user = await InvokeAsync(path, method: method);

        Assert.Equal(_userId, user.UserId);
        Assert.Null(user.TenantId);
        Assert.Null(user.PropertyId);
        Assert.Empty(_lookup.Calls);
    }

    [Theory]
    [InlineData("/api/payments", "GET")]
    [InlineData("/api/print/templates", "PUT")]
    public async Task PlatformAdmin_NeedsSupportGrantForBusinessAccess(string path, string method)
    {
        SignIn("SuperAdmin");

        await InvokeAsync(path, 403, "ERR_FORBIDDEN", method);

        Assert.Null(_tenant.TenantId);
        Assert.Empty(_lookup.Calls);
    }

    [Theory]
    [InlineData("127.0.0.1", null, 200, null)]
    [InlineData("::ffff:127.0.0.1", null, 200, null)]
    [InlineData("192.0.2.1", null, 401, "ERR_UNAUTHORIZED")]
    [InlineData("192.0.2.1", "SuperAdmin", 200, null)]
    [InlineData("192.0.2.1", "TenantStaff", 403, "ERR_FORBIDDEN")]
    public async Task Monitoring_UsesConnectionAddressAndPlatformRole(
        string ip, string? role, int status, string? error)
    {
        if (role != null) SignIn(role);
        _http.Connection.RemoteIpAddress = System.Net.IPAddress.Parse(ip);
        _http.Request.Headers["X-Forwarded-For"] = "127.0.0.1";

        await InvokeAsync("/metrics", status, error);

        Assert.Empty(_lookup.Calls);
        Assert.Null(_tenant.TenantId);
    }
}
