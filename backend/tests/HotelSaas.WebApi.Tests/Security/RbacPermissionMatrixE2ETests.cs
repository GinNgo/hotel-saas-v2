using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Reflection;
using System.Text.Json;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.WebApi.Authorization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace HotelSaas.WebApi.Tests.Security;

/// <summary>
/// Real HTTP/JWT/PostgreSQL RBAC Permission Matrix & Invoice SQL Integration E2E Tests (Week 08 T03 + Nhóm B + Nhóm C).
/// Covers ALL 19/19 SeedData PermissionFunction codes via LIVE HTTP controller endpoints across 6 roles
/// (HOUSEKEEPER, RECEPTIONIST, MANAGER, OWNER, SUPER_ADMIN, Customer) with STRICT HTTP 200/201/401/403 contract assertions.
/// </summary>
[Collection("RealDatabaseTests")]
public sealed class RbacPermissionMatrixE2ETests
{
    private static readonly string[] AllNineteenCodes =
    [
        "DASHBOARD", "PROPERTIES", "ROOMS", "ROOM_TYPES", "RESERVATIONS",
        "GUESTS", "CHECK_IN_OUT", "HOUSEKEEPING", "PAYMENTS", "INVOICES",
        "REPORTS", "STAFF", "ROLES", "SETTINGS", "SUBSCRIPTIONS",
        "PROMOTIONS", "REVIEWS", "AI_FEATURES", "AUDIT_LOGS"
    ];

    private sealed record Probe(string Code, string Method, string Route);

    private static List<Probe> DiscoverControllerProbes()
    {
        var probes = new List<Probe>();
        foreach (var type in typeof(Program).Assembly.GetTypes().Where(t => typeof(ControllerBase).IsAssignableFrom(t)))
        {
            var prefix = type.GetCustomAttributes<RouteAttribute>(inherit: false).FirstOrDefault()?.Template ?? "";
            foreach (var method in type.GetMethods())
            {
                var verb = method.GetCustomAttributes<HttpMethodAttribute>().FirstOrDefault();
                if (verb == null) continue;
                var requirements = method.GetCustomAttributes(inherit: true)
                    .Concat(type.GetCustomAttributes(inherit: true))
                    .OfType<IAuthorizationRequirementData>()
                    .SelectMany(attr => attr.GetRequirements())
                    .OfType<PermissionRequirement>()
                    .SelectMany(req => req.AlternativePermissions);
                foreach (var permission in requirements)
                {
                    var route = (verb.Template?.StartsWith('/') == true ? verb.Template : "/" + prefix + "/" + verb.Template).TrimEnd('/');
                    route = System.Text.RegularExpressions.Regex.Replace(route, "\\{[^}]+\\}", "11111111-1111-1111-1111-111111111111");
                    probes.Add(new Probe(permission.FunctionCode, verb.HttpMethods.First(), route));
                }
            }
        }
        return probes
            .GroupBy(p => p.Code)
            .Select(g => g
                .OrderBy(p => p.Method == "GET" ? 0 : 1)
                .ThenBy(p => p.Route.Contains("group-analytics", StringComparison.OrdinalIgnoreCase) ? 1 : 0)
                .First())
            .ToList();
    }

    /// <summary>
    /// Canonical live HTTP contract probes for ALL 19/19 PermissionFunction codes backed by real PostgreSQL fixtures.
    /// Every positive call MUST return HTTP 200 OK with valid JSON body (never masking 404/405/500).
    /// </summary>
    private static Dictionary<string, Probe> BuildCanonicalContractProbes(Guid checkInReservationId) =>
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["DASHBOARD"] = new("DASHBOARD", "GET", "/api/dashboard/summary"),
            ["PROPERTIES"] = new("PROPERTIES", "GET", "/api/properties"),
            ["ROOMS"] = new("ROOMS", "GET", "/api/rooms"),
            ["ROOM_TYPES"] = new("ROOM_TYPES", "GET", "/api/room-types"),
            ["RESERVATIONS"] = new("RESERVATIONS", "GET", "/api/reservations"),
            ["GUESTS"] = new("GUESTS", "GET", "/api/guests"),
            ["CHECK_IN_OUT"] = new("CHECK_IN_OUT", "POST", $"/api/reservations/{checkInReservationId}/check-in"),
            ["HOUSEKEEPING"] = new("HOUSEKEEPING", "GET", "/api/housekeeping"),
            ["PAYMENTS"] = new("PAYMENTS", "GET", "/api/payments"),
            ["INVOICES"] = new("INVOICES", "GET", "/api/invoices"),
            ["REPORTS"] = new("REPORTS", "GET", "/api/reports/revenue-summary"),
            ["STAFF"] = new("STAFF", "GET", "/api/staff"),
            ["ROLES"] = new("ROLES", "GET", "/api/staff/roles/detailed"),
            ["SETTINGS"] = new("SETTINGS", "GET", "/api/print/template-config"),
            ["SUBSCRIPTIONS"] = new("SUBSCRIPTIONS", "GET", "/api/subscriptions/current"),
            ["PROMOTIONS"] = new("PROMOTIONS", "GET", "/api/promotions"),
            ["REVIEWS"] = new("REVIEWS", "GET", "/api/reviews"),
            ["AI_FEATURES"] = new("AI_FEATURES", "GET", "/api/ai/dynamic-pricing/recommendations"),
            ["AUDIT_LOGS"] = new("AUDIT_LOGS", "GET", "/api/audit-logs"),
        };

    [Fact]
    public void ControllerGuards_CoverAllNineteenFunctions_IncludingRolesInvoicesAndAuditLogs()
    {
        var covered = DiscoverControllerProbes().Select(p => p.Code).ToHashSet();
        var missing = AllNineteenCodes.Where(code => !covered.Contains(code)).ToArray();
        Assert.True(missing.Length == 0, "Missing controller permission guards: " + string.Join(", ", missing));

        // Explicitly confirm AUDIT_LOGS:Read on AuditLogsController.GetList and GetById
        var auditController = typeof(Program).Assembly.GetTypes()
            .Single(t => t.Name == "AuditLogsController" && typeof(ControllerBase).IsAssignableFrom(t));
        foreach (var methodName in new[] { "GetList", "GetById" })
        {
            var method = auditController.GetMethod(methodName);
            Assert.NotNull(method);
            var hasAuditRead = method!.GetCustomAttributes(inherit: true)
                .Concat(auditController.GetCustomAttributes(inherit: true))
                .OfType<IAuthorizationRequirementData>()
                .SelectMany(attr => attr.GetRequirements())
                .OfType<PermissionRequirement>()
                .SelectMany(req => req.AlternativePermissions)
                .Any(p => p.FunctionCode == "AUDIT_LOGS" && (p.RequiredAction & PermissionAction.Read) == PermissionAction.Read);
            Assert.True(hasAuditRead, $"AuditLogsController.{methodName} must require AUDIT_LOGS:Read.");
        }

        // Explicitly confirm StaffController role management mutations require ROLES (not STAFF)
        var staffController = typeof(Program).Assembly.GetTypes()
            .Single(t => t.Name == "StaffController" && typeof(ControllerBase).IsAssignableFrom(t));
        foreach (var (methodName, expectedAction) in new[]
        {
            ("GetPermissionFunctions", PermissionAction.Read),
            ("GetRolesWithPermissions", PermissionAction.Read),
            ("CreateRole", PermissionAction.Create),
            ("UpdateRole", PermissionAction.Update),
            ("DeleteRole", PermissionAction.Delete)
        })
        {
            var method = staffController.GetMethod(methodName);
            Assert.NotNull(method);
            var reqs = method!.GetCustomAttributes(inherit: true)
                .OfType<IAuthorizationRequirementData>()
                .SelectMany(attr => attr.GetRequirements())
                .OfType<PermissionRequirement>()
                .SelectMany(req => req.AlternativePermissions)
                .ToList();
            Assert.Contains(reqs, p => p.FunctionCode == "ROLES" && p.RequiredAction == expectedAction);
            Assert.DoesNotContain(reqs, p => p.FunctionCode == "STAFF");
        }
    }

    [Theory]
    [InlineData("HOUSEKEEPER", StaffRole.Housekeeper)]
    [InlineData("RECEPTIONIST", StaffRole.Receptionist)]
    [InlineData("MANAGER", StaffRole.Manager)]
    [InlineData("OWNER", StaffRole.Owner)]
    [InlineData("SUPER_ADMIN", null)]
    [InlineData("Customer", null)]
    public async Task MissingPermissions_RejectAllNineteenFunctions_ViaLiveHttp_DespiteForgedPermissionClaims(string roleCode, StaffRole? staffRole)
    {
        await CrossBranchSecurityE2ETests.RunInIsolatedEnvironmentAsync(async fixture =>
        {
            var userId = Guid.NewGuid();
            var roleId = Guid.NewGuid();
            var globalRole = staffRole.HasValue ? GlobalUserRole.TenantStaff :
                roleCode == "SUPER_ADMIN" ? GlobalUserRole.SuperAdmin : GlobalUserRole.Customer;
            await using (var db = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantAId))
            {
                var seededCodes = await db.PermissionFunctions.Select(f => f.Code).ToListAsync();
                Assert.All(AllNineteenCodes, code => Assert.Contains(code, seededCodes));
                db.Users.Add(new User
                {
                    Id = userId,
                    Username = "matrix-" + userId.ToString("N"),
                    Email = userId + "@matrix.test",
                    FullName = roleCode,
                    PasswordHash = "unused-no-password-login",
                    IsActive = true,
                    GlobalRole = globalRole
                });
                if (staffRole.HasValue)
                {
                    // Zero DB permissions: forged JWT claims cannot grant access.
                    db.AccessRoles.Add(new AccessRole { Id = roleId, Code = "MATRIX_" + roleCode, Name = roleCode, TenantId = fixture.TenantAId });
                    db.TenantStaffMembers.Add(new TenantStaff
                    {
                        Id = Guid.NewGuid(),
                        UserId = userId,
                        TenantId = fixture.TenantAId,
                        PropertyId = fixture.BranchAId,
                        RoleId = roleId,
                        StaffRole = staffRole.Value,
                        IsActive = true
                    });
                }
                await db.SaveChangesAsync();
            }

            using var scope = fixture.Factory.Services.CreateScope();
            var jwt = scope.ServiceProvider.GetRequiredService<IJwtService>();
            var token = jwt.GenerateTokens(
                userId,
                userId + "@matrix.test",
                roleCode,
                globalRole.ToString(),
                fixture.TenantAId,
                AllNineteenCodes.Select(c => c + ":127").ToArray(),
                fixture.BranchAId,
                "property",
                staffRole?.ToString()).accessToken;

            using var client = fixture.Factory.CreateClient();
            var probes = BuildCanonicalContractProbes(fixture.ResAId);
            Assert.Equal(19, probes.Count);

            foreach (var probe in probes.Values)
            {
                using var anonymous = await client.SendAsync(Request(probe, fixture.BranchAId, null));
                Assert.True(anonymous.StatusCode == HttpStatusCode.Unauthorized, $"Anonymous {probe.Code}: expected 401, got {(int)anonymous.StatusCode}");
                using var denied = await client.SendAsync(Request(probe, fixture.BranchAId, token));
                Assert.True(denied.StatusCode == HttpStatusCode.Forbidden, $"{roleCode}/{probe.Code}: expected 403, got {(int)denied.StatusCode}");
            }

            // Verify denied CHECK_IN_OUT caused zero DB mutation
            await using (var verifyDb = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantAId))
            {
                var resA = await verifyDb.Reservations.AsNoTracking().SingleAsync(r => r.Id == fixture.ResAId);
                Assert.Equal(ReservationStatus.Confirmed, resA.Status);
            }

            if (staffRole.HasValue)
            {
                // Positive control: granting ROOMS:Read in DB immediately unlocks HTTP 200 OK
                await using var db = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantAId);
                var roomsFunction = await db.PermissionFunctions.SingleAsync(f => f.Code == "ROOMS");
                db.RolePermissions.Add(new RolePermission { RoleId = roleId, FunctionId = roomsFunction.Id, ActionMask = PermissionAction.Read });
                await db.SaveChangesAsync();
                using var allowed = await client.SendAsync(Request(new Probe("ROOMS", "GET", "/api/rooms"), fixture.BranchAId, token));
                Assert.Equal(HttpStatusCode.OK, allowed.StatusCode);
            }
        });
    }

    [Theory]
    [InlineData(
        "HOUSEKEEPER",
        StaffRole.Housekeeper,
        new[] { "DASHBOARD", "ROOMS", "HOUSEKEEPING" },
        new[] { "PROPERTIES", "ROOM_TYPES", "RESERVATIONS", "GUESTS", "CHECK_IN_OUT", "PAYMENTS", "INVOICES", "REPORTS", "STAFF", "ROLES", "SETTINGS", "SUBSCRIPTIONS", "PROMOTIONS", "REVIEWS", "AI_FEATURES", "AUDIT_LOGS" })]
    [InlineData(
        "RECEPTIONIST",
        StaffRole.Receptionist,
        new[] { "DASHBOARD", "ROOMS", "ROOM_TYPES", "RESERVATIONS", "GUESTS", "CHECK_IN_OUT", "HOUSEKEEPING", "PAYMENTS", "INVOICES" },
        new[] { "PROPERTIES", "REPORTS", "STAFF", "ROLES", "SETTINGS", "SUBSCRIPTIONS", "PROMOTIONS", "REVIEWS", "AI_FEATURES", "AUDIT_LOGS" })]
    [InlineData(
        "MANAGER",
        StaffRole.Manager,
        new[] { "DASHBOARD", "PROPERTIES", "ROOMS", "ROOM_TYPES", "RESERVATIONS", "GUESTS", "CHECK_IN_OUT", "HOUSEKEEPING", "PAYMENTS", "INVOICES", "REPORTS", "STAFF", "ROLES", "SETTINGS", "PROMOTIONS", "REVIEWS", "AI_FEATURES", "AUDIT_LOGS" },
        new[] { "SUBSCRIPTIONS" })]
    [InlineData(
        "OWNER",
        StaffRole.Owner,
        new[] { "DASHBOARD", "PROPERTIES", "ROOMS", "ROOM_TYPES", "RESERVATIONS", "GUESTS", "CHECK_IN_OUT", "HOUSEKEEPING", "PAYMENTS", "INVOICES", "REPORTS", "STAFF", "ROLES", "SETTINGS", "SUBSCRIPTIONS", "PROMOTIONS", "REVIEWS", "AI_FEATURES", "AUDIT_LOGS" },
        new string[0])]
    [InlineData(
        "SUPER_ADMIN",
        null,
        new string[0],
        new[] { "DASHBOARD", "PROPERTIES", "ROOMS", "ROOM_TYPES", "RESERVATIONS", "GUESTS", "CHECK_IN_OUT", "HOUSEKEEPING", "PAYMENTS", "INVOICES", "REPORTS", "STAFF", "ROLES", "SETTINGS", "SUBSCRIPTIONS", "PROMOTIONS", "REVIEWS", "AI_FEATURES", "AUDIT_LOGS" })]
    [InlineData(
        "Customer",
        null,
        new string[0],
        new[] { "DASHBOARD", "PROPERTIES", "ROOMS", "ROOM_TYPES", "RESERVATIONS", "GUESTS", "CHECK_IN_OUT", "HOUSEKEEPING", "PAYMENTS", "INVOICES", "REPORTS", "STAFF", "ROLES", "SETTINGS", "SUBSCRIPTIONS", "PROMOTIONS", "REVIEWS", "AI_FEATURES", "AUDIT_LOGS" })]
    public async Task SeededRoles_EnforceFull19x6HttpPermissionMatrix_StrictContract(
        string roleCode,
        StaffRole? staffRole,
        string[] expectedAllowedCodes,
        string[] expectedDeniedCodes)
    {
        // Partition invariant: every role covers all 19 HTTP controller codes without overlap or omission.
        Assert.Equal(19, expectedAllowedCodes.Length + expectedDeniedCodes.Length);
        Assert.Empty(expectedAllowedCodes.Intersect(expectedDeniedCodes, StringComparer.OrdinalIgnoreCase));

        await CrossBranchSecurityE2ETests.RunInIsolatedEnvironmentAsync(async fixture =>
        {
            var userId = Guid.NewGuid();
            var globalRole = staffRole.HasValue ? GlobalUserRole.TenantStaff :
                roleCode == "SUPER_ADMIN" ? GlobalUserRole.SuperAdmin : GlobalUserRole.Customer;
            Guid? seededRoleId = null;

            await using (var db = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantAId))
            {
                db.Users.Add(new User
                {
                    Id = userId,
                    Username = "seeded-" + userId.ToString("N"),
                    Email = userId + "@seeded.test",
                    FullName = roleCode,
                    PasswordHash = "unused-no-password-login",
                    IsActive = true,
                    GlobalRole = globalRole
                });

                if (roleCode != "Customer")
                {
                    seededRoleId = await db.AccessRoles
                        .Where(r => r.Code == roleCode)
                        .Select(r => (Guid?)r.Id)
                        .FirstOrDefaultAsync();
                    Assert.True(seededRoleId.HasValue, $"SeedData must seed AccessRole '{roleCode}'.");
                }

                if (staffRole.HasValue && seededRoleId.HasValue)
                {
                    db.TenantStaffMembers.Add(new TenantStaff
                    {
                        Id = Guid.NewGuid(),
                        UserId = userId,
                        TenantId = fixture.TenantAId,
                        PropertyId = fixture.BranchAId,
                        RoleId = seededRoleId.Value,
                        StaffRole = staffRole.Value,
                        IsActive = true
                    });
                }

                // Test role permissions independently of the subscription gate.
                db.Subscriptions.Add(new Subscription
                {
                    Id = Guid.NewGuid(), TenantId = fixture.TenantAId, Tier = SubscriptionTier.Pro,
                    Status = SubscriptionStatus.Active, CurrentPeriodStartUtc = DateTime.UtcNow.AddDays(-1),
                    CurrentPeriodEndUtc = DateTime.UtcNow.AddDays(29), Currency = "VND"
                });
                await db.SaveChangesAsync();
            }

            using var scope = fixture.Factory.Services.CreateScope();
            var jwt = scope.ServiceProvider.GetRequiredService<IJwtService>();
            var token = jwt.GenerateTokens(
                userId,
                userId + "@seeded.test",
                roleCode,
                globalRole.ToString(),
                fixture.TenantAId,
                Array.Empty<string>(),
                fixture.BranchAId,
                "property",
                staffRole?.ToString()).accessToken;

            using var client = fixture.Factory.CreateClient();
            var probesByCode = BuildCanonicalContractProbes(fixture.ResAId);

            // 1. STRICT positive HTTP 200 OK + valid JSON contract assertions
            var contractFailures = new List<string>();
            foreach (var code in expectedAllowedCodes)
            {
                var probe = probesByCode[code];
                using var resp = await client.SendAsync(Request(probe, fixture.BranchAId, token));
                var body = await resp.Content.ReadAsStringAsync();
                if (resp.StatusCode != HttpStatusCode.OK)
                {
                    contractFailures.Add($"{roleCode}/{code} ({probe.Method} {probe.Route}): expected HTTP 200 OK, got {(int)resp.StatusCode}. Body: {body}");
                    continue;
                }
                if (string.IsNullOrWhiteSpace(body))
                {
                    contractFailures.Add($"{roleCode}/{code}: returned empty response body.");
                    continue;
                }
                using var json = JsonDocument.Parse(body);
                Assert.True(json.RootElement.ValueKind is JsonValueKind.Object or JsonValueKind.Array);

                if (code == "CHECK_IN_OUT")
                {
                    await using var verifyDb = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantAId);
                    var checkedIn = await verifyDb.Reservations.AsNoTracking().SingleAsync(r => r.Id == fixture.ResAId);
                    Assert.Equal(ReservationStatus.CheckedIn, checkedIn.Status);
                }
            }
            Assert.True(contractFailures.Count == 0, string.Join(Environment.NewLine, contractFailures));

            // 2. STRICT negative HTTP 403 assertions
            foreach (var code in expectedDeniedCodes)
            {
                var probe = probesByCode[code];
                using var resp = await client.SendAsync(Request(probe, fixture.BranchAId, token));
                Assert.True(
                    resp.StatusCode == HttpStatusCode.Forbidden,
                    $"Seeded {roleCode} negative contract for {code} ({probe.Method} {probe.Route}) expected HTTP 403, got {(int)resp.StatusCode}");
            }

            // The same authorized user must lose advanced endpoints when the plan changes.
            if (roleCode == "OWNER")
            {
                await using var db = CrossBranchSecurityE2ETests.CreateSeedDbContext(
                    fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantAId);
                var subscription = await db.Subscriptions.IgnoreQueryFilters()
                    .SingleAsync(s => s.TenantId == fixture.TenantAId && s.Tier == SubscriptionTier.Pro);
                foreach (var tier in new[] { SubscriptionTier.Basic, SubscriptionTier.Enterprise })
                {
                    subscription.Tier = tier;
                    await db.SaveChangesAsync();
                    var starter = tier == SubscriptionTier.Basic;
                    foreach (var probe in new[] { probesByCode["AI_FEATURES"], new Probe("REPORTS", "GET", "/api/reports/ai-summary") })
                    {
                        using var response = await client.SendAsync(Request(probe, fixture.BranchAId, token));
                        Assert.Equal(starter ? HttpStatusCode.Forbidden : HttpStatusCode.OK, response.StatusCode);
                        if (starter) Assert.Contains("ERR_PLAN_FEATURE_REQUIRED", await response.Content.ReadAsStringAsync());
                    }
                    var kpis = new Probe("REPORTS", "GET", "/api/reports/pms-kpi");
                    using var report = await client.SendAsync(Request(kpis, fixture.BranchAId, token));
                    Assert.Equal(HttpStatusCode.OK, report.StatusCode);
                    using var json = JsonDocument.Parse(await report.Content.ReadAsStringAsync());
                    var root = json.RootElement;
                    if (root.TryGetProperty("data", out var data)) root = data;
                    Assert.True(root.TryGetProperty("occupancyRate", out _));
                    Assert.Equal(!starter, root.TryGetProperty("averageDailyRate", out _));
                    Assert.Equal(!starter, root.TryGetProperty("revPAR", out _));
                }
            }

            // 3. Platform SuperAdmin positive control vs non-SuperAdmin 403 guard
            using var platformReq = new HttpRequestMessage(HttpMethod.Get, "/api/platform/overview");
            platformReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            using var platformResp = await client.SendAsync(platformReq);
            if (roleCode == "SUPER_ADMIN")
            {
                Assert.Equal(HttpStatusCode.OK, platformResp.StatusCode);
                var platformBody = await platformResp.Content.ReadAsStringAsync();
                using var json = JsonDocument.Parse(platformBody);
                Assert.Equal(JsonValueKind.Object, json.RootElement.ValueKind);
            }
            else
            {
                Assert.Equal(HttpStatusCode.Forbidden, platformResp.StatusCode);
            }
        });
    }

    [Fact]
    public async Task RolesAndStaff_LiveHttpPolicy_EnforcesRoleCreation_Separation_And_CrossTenantIsolation()
    {
        await CrossBranchSecurityE2ETests.RunInIsolatedEnvironmentAsync(async fixture =>
        {
            var staffOnlyUserId = Guid.NewGuid();
            var staffOnlyRoleId = Guid.NewGuid();
            var rolesOnlyUserId = Guid.NewGuid();
            var rolesOnlyRoleId = Guid.NewGuid();
            var managerUserId = Guid.NewGuid();
            var ownerAUserId = Guid.NewGuid();
            var ownerBUserId = Guid.NewGuid();

            await using (var db = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantAId))
            {
                var staffFn = await db.PermissionFunctions.SingleAsync(f => f.Code == "STAFF");
                var rolesFn = await db.PermissionFunctions.SingleAsync(f => f.Code == "ROLES");
                var checkInFn = await db.PermissionFunctions.SingleAsync(f => f.Code == "CHECK_IN_OUT");
                var managerRole = await db.AccessRoles.SingleAsync(r => r.Code == "MANAGER");
                var ownerRole = await db.AccessRoles.SingleAsync(r => r.Code == "OWNER");

                db.Users.AddRange(
                    new User { Id = staffOnlyUserId, Username = "staffonly-" + staffOnlyUserId.ToString("N"), Email = staffOnlyUserId + "@matrix.test", FullName = "Staff Only", PasswordHash = "unused", IsActive = true, GlobalRole = GlobalUserRole.TenantStaff },
                    new User { Id = rolesOnlyUserId, Username = "rolesonly-" + rolesOnlyUserId.ToString("N"), Email = rolesOnlyUserId + "@matrix.test", FullName = "Roles Only", PasswordHash = "unused", IsActive = true, GlobalRole = GlobalUserRole.TenantStaff },
                    new User { Id = managerUserId, Username = "mgr-" + managerUserId.ToString("N"), Email = managerUserId + "@matrix.test", FullName = "Manager A", PasswordHash = "unused", IsActive = true, GlobalRole = GlobalUserRole.TenantStaff },
                    new User { Id = ownerAUserId, Username = "ownera-" + ownerAUserId.ToString("N"), Email = ownerAUserId + "@matrix.test", FullName = "Owner A", PasswordHash = "unused", IsActive = true, GlobalRole = GlobalUserRole.TenantStaff, TenantId = fixture.TenantAId },
                    new User { Id = ownerBUserId, Username = "ownerb-" + ownerBUserId.ToString("N"), Email = ownerBUserId + "@matrix.test", FullName = "Owner B", PasswordHash = "unused", IsActive = true, GlobalRole = GlobalUserRole.TenantStaff, TenantId = fixture.TenantBId });

                db.AccessRoles.AddRange(
                    new AccessRole { Id = staffOnlyRoleId, Code = "STAFF_ONLY_TEST", Name = "Staff Only", TenantId = fixture.TenantAId },
                    new AccessRole { Id = rolesOnlyRoleId, Code = "ROLES_ONLY_TEST", Name = "Roles Only", TenantId = fixture.TenantAId });

                db.RolePermissions.AddRange(
                    new RolePermission { RoleId = staffOnlyRoleId, FunctionId = staffFn.Id, ActionMask = PermissionAction.Read | PermissionAction.Create },
                    new RolePermission { RoleId = staffOnlyRoleId, FunctionId = checkInFn.Id, ActionMask = PermissionAction.Update },
                    new RolePermission { RoleId = rolesOnlyRoleId, FunctionId = rolesFn.Id, ActionMask = PermissionAction.Read });

                db.TenantStaffMembers.AddRange(
                    new TenantStaff { Id = Guid.NewGuid(), UserId = staffOnlyUserId, TenantId = fixture.TenantAId, PropertyId = fixture.BranchAId, RoleId = staffOnlyRoleId, StaffRole = StaffRole.Manager, IsActive = true },
                    new TenantStaff { Id = Guid.NewGuid(), UserId = rolesOnlyUserId, TenantId = fixture.TenantAId, PropertyId = fixture.BranchAId, RoleId = rolesOnlyRoleId, StaffRole = StaffRole.Manager, IsActive = true },
                    new TenantStaff { Id = Guid.NewGuid(), UserId = managerUserId, TenantId = fixture.TenantAId, PropertyId = fixture.BranchAId, RoleId = managerRole.Id, StaffRole = StaffRole.Manager, IsActive = true },
                    new TenantStaff { Id = Guid.NewGuid(), UserId = ownerAUserId, TenantId = fixture.TenantAId, PropertyId = fixture.BranchAId, RoleId = ownerRole.Id, StaffRole = StaffRole.Owner, IsActive = true });

                await db.SaveChangesAsync();
            }

            await using (var dbB = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantBId))
            {
                var ownerRoleB = await dbB.AccessRoles.SingleAsync(r => r.Code == "OWNER");
                dbB.TenantStaffMembers.Add(new TenantStaff
                {
                    Id = Guid.NewGuid(),
                    UserId = ownerBUserId,
                    TenantId = fixture.TenantBId,
                    PropertyId = fixture.BranchCId,
                    RoleId = ownerRoleB.Id,
                    StaffRole = StaffRole.Owner,
                    IsActive = true
                });
                await dbB.SaveChangesAsync();
            }

            using var scope = fixture.Factory.Services.CreateScope();
            var jwt = scope.ServiceProvider.GetRequiredService<IJwtService>();
            var staffOnlyToken = jwt.GenerateTokens(staffOnlyUserId, staffOnlyUserId + "@matrix.test", "STAFF_ONLY_TEST", nameof(GlobalUserRole.TenantStaff), fixture.TenantAId, new[] { "ROLES:127" }, fixture.BranchAId, "property", nameof(StaffRole.Manager)).accessToken;
            var rolesOnlyToken = jwt.GenerateTokens(rolesOnlyUserId, rolesOnlyUserId + "@matrix.test", "ROLES_ONLY_TEST", nameof(GlobalUserRole.TenantStaff), fixture.TenantAId, new[] { "STAFF:127" }, fixture.BranchAId, "property", nameof(StaffRole.Manager)).accessToken;
            var managerToken = jwt.GenerateTokens(managerUserId, managerUserId + "@matrix.test", "MANAGER", nameof(GlobalUserRole.TenantStaff), fixture.TenantAId, new[] { "ROLES:127" }, fixture.BranchAId, "property", nameof(StaffRole.Manager)).accessToken;
            var ownerAToken = jwt.GenerateTokens(ownerAUserId, ownerAUserId + "@matrix.test", "OWNER", nameof(GlobalUserRole.TenantStaff), fixture.TenantAId, Array.Empty<string>(), fixture.BranchAId, "property", nameof(StaffRole.Owner)).accessToken;
            var ownerBToken = jwt.GenerateTokens(ownerBUserId, ownerBUserId + "@matrix.test", "OWNER", nameof(GlobalUserRole.TenantStaff), fixture.TenantBId, Array.Empty<string>(), fixture.BranchCId, "property", nameof(StaffRole.Owner)).accessToken;

            using var client = fixture.Factory.CreateClient();

            // 1. Anonymous POST /api/staff/roles -> 401
            using (var anon = new HttpRequestMessage(HttpMethod.Post, "/api/staff/roles") { Content = JsonContent.Create(new { code = "ANON_ROLE", name = "Anon" }) })
            {
                using var anonResp = await client.SendAsync(anon);
                Assert.Equal(HttpStatusCode.Unauthorized, anonResp.StatusCode);
            }

            // 2. STAFF-only user: can read staff & role dropdown (/api/staff/roles), CANNOT read /roles/detailed or create roles (even with forged JWT ROLES:127)
            Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(Request(new Probe("STAFF", "GET", "/api/staff"), fixture.BranchAId, staffOnlyToken))).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(Request(new Probe("ROLES", "GET", "/api/staff/roles"), fixture.BranchAId, staffOnlyToken))).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(Request(new Probe("ROLES", "GET", "/api/staff/roles/detailed"), fixture.BranchAId, staffOnlyToken))).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(JsonRequest(HttpMethod.Post, "/api/staff/roles", fixture.BranchAId, staffOnlyToken, new { code = "FORBIDDEN_STAFF_ROLE", name = "Blocked" }))).StatusCode);

            // 3. ROLES:Read-only user: can read /roles, /roles/detailed, /permissions/functions; CANNOT read /api/staff or create roles (even with forged JWT STAFF:127)
            Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(Request(new Probe("ROLES", "GET", "/api/staff/roles"), fixture.BranchAId, rolesOnlyToken))).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(Request(new Probe("ROLES", "GET", "/api/staff/roles/detailed"), fixture.BranchAId, rolesOnlyToken))).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(Request(new Probe("ROLES", "GET", "/api/staff/permissions/functions"), fixture.BranchAId, rolesOnlyToken))).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(Request(new Probe("STAFF", "GET", "/api/staff"), fixture.BranchAId, rolesOnlyToken))).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(JsonRequest(HttpMethod.Post, "/api/staff/roles", fixture.BranchAId, rolesOnlyToken, new { code = "FORBIDDEN_READONLY_ROLE", name = "Blocked" }))).StatusCode);

            // 4. MANAGER (SeedData: STAFF:ReadCreate, ROLES:Read ONLY): can read /roles/detailed (200), DENIED POST /api/staff/roles (403, zero DB mutation)
            Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(Request(new Probe("ROLES", "GET", "/api/staff/roles/detailed"), fixture.BranchAId, managerToken))).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(JsonRequest(HttpMethod.Post, "/api/staff/roles", fixture.BranchAId, managerToken, new { code = "MGR_BLOCKED_ROLE", name = "Blocked Manager Role" }))).StatusCode);

            // 5. OWNER (ROLES:All): creates custom role (201 Created) and Tenant B OWNER cannot mutate/delete Tenant A's role
            using var createResp = await client.SendAsync(JsonRequest(HttpMethod.Post, "/api/staff/roles", fixture.BranchAId, ownerAToken, new { code = "NIGHT_AUDITOR", name = "Night Auditor", description = "E2E test role" }));
            var createBody = await createResp.Content.ReadAsStringAsync();
            Assert.True(createResp.StatusCode == HttpStatusCode.Created, $"Owner POST /api/staff/roles expected 201, got {(int)createResp.StatusCode}: {createBody}");
            using var createdJson = JsonDocument.Parse(createBody);
            var createdRoleId = createdJson.RootElement.GetProperty("data").GetProperty("id").GetGuid();

            // Cross-tenant delete attempt from Tenant B OWNER must fail with DeleteRoleCommand's UnauthorizedAccessException (401) and zero DB mutation
            using var crossTenantDel = await client.SendAsync(Request(new Probe("ROLES", "DELETE", $"/api/staff/roles/{createdRoleId}"), fixture.BranchCId, ownerBToken));
            Assert.Equal(HttpStatusCode.Unauthorized, crossTenantDel.StatusCode);

            // Verify zero unauthorized creations & Tenant A role still intact
            await using (var verifyDb = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantAId))
            {
                Assert.False(await verifyDb.AccessRoles.AnyAsync(r => r.Code == "FORBIDDEN_STAFF_ROLE" || r.Code == "FORBIDDEN_READONLY_ROLE" || r.Code == "MGR_BLOCKED_ROLE"));
                Assert.True(await verifyDb.AccessRoles.AnyAsync(r => r.Id == createdRoleId && r.Code == "NIGHT_AUDITOR"));
            }

            // Owner A cleans up custom role (200 OK)
            using var ownerDel = await client.SendAsync(Request(new Probe("ROLES", "DELETE", $"/api/staff/roles/{createdRoleId}"), fixture.BranchAId, ownerAToken));
            Assert.Equal(HttpStatusCode.OK, ownerDel.StatusCode);

            // 6. Cross-branch mutation check: Branch A staff trying to check-in Branch B reservation -> 403, zero mutation
            using var crossBranchCheckIn = await client.SendAsync(Request(new Probe("CHECK_IN_OUT", "POST", $"/api/reservations/{fixture.ResBId}/check-in"), fixture.BranchBId, staffOnlyToken));
            Assert.Equal(HttpStatusCode.Forbidden, crossBranchCheckIn.StatusCode);
            await using (var verifyDb = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantAId))
            {
                var resB = await verifyDb.Reservations.AsNoTracking().SingleAsync(r => r.Id == fixture.ResBId);
                Assert.Equal(ReservationStatus.Confirmed, resB.Status);
            }
        });
    }

    [Fact]
    public async Task Invoices_PostgresIntegration_TranslatesAllLedgerQueriesToSql_WithPaginationSearchArMathAndIsolation()
    {
        await CrossBranchSecurityE2ETests.RunInIsolatedEnvironmentAsync(async fixture =>
        {
            var ownerAUserId = Guid.NewGuid();
            var branchAStaffId = Guid.NewGuid();
            var vietnamNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, ReservationTimeHelper.GetVietnamTimeZone());
            var nowUtc = new DateTime(vietnamNow.Year, vietnamNow.Month, 15, 5, 0, 0, DateTimeKind.Utc);
            var invAId = Guid.NewGuid();
            var invBId = Guid.NewGuid();
            var invVoidId = Guid.NewGuid();
            var invTenantBId = Guid.NewGuid();

            await using (var db = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantAId))
            {
                var ownerRole = await db.AccessRoles.SingleAsync(r => r.Code == "OWNER");
                var receptionistRole = await db.AccessRoles.SingleAsync(r => r.Code == "RECEPTIONIST");

                db.Users.AddRange(
                    new User { Id = ownerAUserId, Username = "inv-owner-" + ownerAUserId.ToString("N"), Email = ownerAUserId + "@inv.test", FullName = "Invoice Owner A", PasswordHash = "unused", IsActive = true, GlobalRole = GlobalUserRole.TenantStaff },
                    new User { Id = branchAStaffId, Username = "inv-rec-" + branchAStaffId.ToString("N"), Email = branchAStaffId + "@inv.test", FullName = "Invoice Receptionist A", PasswordHash = "unused", IsActive = true, GlobalRole = GlobalUserRole.TenantStaff });

                db.TenantStaffMembers.AddRange(
                    new TenantStaff { Id = Guid.NewGuid(), UserId = ownerAUserId, TenantId = fixture.TenantAId, PropertyId = null, RoleId = ownerRole.Id, StaffRole = StaffRole.Owner, IsActive = true },
                    new TenantStaff { Id = Guid.NewGuid(), UserId = branchAStaffId, TenantId = fixture.TenantAId, PropertyId = fixture.BranchAId, RoleId = receptionistRole.Id, StaffRole = StaffRole.Receptionist, IsActive = true });

                db.Invoices.AddRange(
                    new Invoice
                    {
                        Id = invAId,
                        TenantId = fixture.TenantAId,
                        ReservationId = fixture.ResAId,
                        InvoiceNumber = "INV-PG-BRANCH-A",
                        IssuedAtUtc = nowUtc.AddMinutes(-5),
                        GuestName = "Nguyen Van An",
                        GuestPhone = "0901111111",
                        GuestEmail = "an@inv.test",
                        PropertyName = "Branch A",
                        PropertyAddress = "Addr A",
                        Subtotal = 1_500_000m,
                        GrandTotal = 1_500_000m,
                        PaidAmount = 0m,
                        Balance = 1_500_000m,
                        Status = InvoiceStatus.Issued,
                        CreatedAtUtc = nowUtc.AddMinutes(-5)
                    },
                    new Invoice
                    {
                        Id = invVoidId,
                        TenantId = fixture.TenantAId,
                        ReservationId = fixture.ResAId,
                        InvoiceNumber = "INV-PG-VOID-A",
                        IssuedAtUtc = nowUtc.AddMinutes(-20),
                        GuestName = "Void Guest",
                        GuestPhone = "0901111112",
                        GuestEmail = "void@inv.test",
                        PropertyName = "Branch A",
                        PropertyAddress = "Addr A",
                        Subtotal = 500_000m,
                        GrandTotal = 500_000m,
                        PaidAmount = 0m,
                        Balance = 500_000m,
                        Status = InvoiceStatus.Voided,
                        CreatedAtUtc = nowUtc.AddMinutes(-20)
                    },
                    new Invoice
                    {
                        Id = invBId,
                        TenantId = fixture.TenantAId,
                        ReservationId = fixture.ResBId,
                        InvoiceNumber = "INV-PG-BRANCH-B",
                        IssuedAtUtc = nowUtc.AddMinutes(-10),
                        GuestName = "Tran Thi Binh",
                        GuestPhone = "0902222222",
                        GuestEmail = "binh@inv.test",
                        PropertyName = "Branch B",
                        PropertyAddress = "Addr B",
                        Subtotal = 2_000_000m,
                        GrandTotal = 2_000_000m,
                        PaidAmount = 0m,
                        Balance = 2_000_000m,
                        Status = InvoiceStatus.Issued,
                        CreatedAtUtc = nowUtc.AddMinutes(-10)
                    });

                db.InvoiceItems.Add(new InvoiceItem
                {
                    Id = Guid.NewGuid(),
                    InvoiceId = invAId,
                    ItemCode = "ROOM",
                    Description = "Deluxe Night",
                    Quantity = 1,
                    UnitPrice = 1_500_000m,
                    Amount = 1_500_000m,
                    SortOrder = 1,
                    CreatedAtUtc = nowUtc.AddMinutes(-5)
                });
                await db.SaveChangesAsync();
            }

            // Seed Tenant B invoice to guarantee strict multi-tenant isolation
            await using (var dbB = CrossBranchSecurityE2ETests.CreateSeedDbContext(fixture.BaseConnectionString, fixture.TestSchema, fixture.TenantBId))
            {
                dbB.Invoices.Add(new Invoice
                {
                    Id = invTenantBId,
                    TenantId = fixture.TenantBId,
                    ReservationId = fixture.ResCId,
                    InvoiceNumber = "INV-PG-TENANT-B",
                    IssuedAtUtc = nowUtc,
                    GuestName = "Other Tenant Secret",
                    GuestPhone = "0909999999",
                    GuestEmail = "secret@tenantb.test",
                    PropertyName = "Tenant B Hotel",
                    PropertyAddress = "Addr C",
                    Subtotal = 9_999_000m,
                    GrandTotal = 9_999_000m,
                    PaidAmount = 0m,
                    Balance = 9_999_000m,
                    Status = InvoiceStatus.Issued,
                    CreatedAtUtc = nowUtc
                });
                await dbB.SaveChangesAsync();
            }

            using var scope = fixture.Factory.Services.CreateScope();
            var jwt = scope.ServiceProvider.GetRequiredService<IJwtService>();
            var ownerHqToken = jwt.GenerateTokens(ownerAUserId, ownerAUserId + "@inv.test", "OWNER", nameof(GlobalUserRole.TenantStaff), fixture.TenantAId, Array.Empty<string>(), null, "hq", nameof(StaffRole.Owner)).accessToken;
            var branchARecToken = jwt.GenerateTokens(branchAStaffId, branchAStaffId + "@inv.test", "RECEPTIONIST", nameof(GlobalUserRole.TenantStaff), fixture.TenantAId, Array.Empty<string>(), fixture.BranchAId, "property", nameof(StaffRole.Receptionist)).accessToken;

            using var client = fixture.Factory.CreateClient();

            // 1. HQ Owner GET /api/invoices: sorted newest-first, paginated, excludes Tenant B
            using (var listReq = new HttpRequestMessage(HttpMethod.Get, "/api/invoices?page=1&pageSize=2"))
            {
                listReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", ownerHqToken);
                using var listResp = await client.SendAsync(listReq);
                var body = await listResp.Content.ReadAsStringAsync();
                Assert.True(listResp.StatusCode == HttpStatusCode.OK, $"HQ GET /api/invoices expected 200, got {(int)listResp.StatusCode}: {body}");
                using var doc = JsonDocument.Parse(body);
                var data = doc.RootElement.GetProperty("data");
                Assert.Equal(3, data.GetProperty("totalCount").GetInt32());
                var items = data.GetProperty("items");
                Assert.Equal(2, items.GetArrayLength());
                Assert.Equal("INV-PG-BRANCH-A", items[0].GetProperty("invoiceNumber").GetString());
                Assert.Equal("INV-PG-BRANCH-B", items[1].GetProperty("invoiceNumber").GetString());
                Assert.DoesNotContain("INV-PG-TENANT-B", body);
            }

            // 2. Search + Status + Property filter on PostgreSQL
            using (var searchReq = new HttpRequestMessage(HttpMethod.Get, $"/api/invoices?propertyId={fixture.BranchAId}&status=Issued&search=BRANCH-A"))
            {
                searchReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", branchARecToken);
                searchReq.Headers.TryAddWithoutValidation("X-Property-Id", fixture.BranchAId.ToString());
                using var searchResp = await client.SendAsync(searchReq);
                var body = await searchResp.Content.ReadAsStringAsync();
                Assert.True(searchResp.StatusCode == HttpStatusCode.OK, $"Filtered GET /api/invoices expected 200, got {(int)searchResp.StatusCode}: {body}");
                using var doc = JsonDocument.Parse(body);
                var items = doc.RootElement.GetProperty("data").GetProperty("items");
                Assert.Equal(1, items.GetArrayLength());
                Assert.Equal("INV-PG-BRANCH-A", items[0].GetProperty("invoiceNumber").GetString());
            }

            // 3. GET /api/invoices/{id} returns full items & payments; cross-branch/cross-tenant denied (404/403)
            using (var detailReq = new HttpRequestMessage(HttpMethod.Get, $"/api/invoices/{invAId}?propertyId={fixture.BranchAId}"))
            {
                detailReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", branchARecToken);
                detailReq.Headers.TryAddWithoutValidation("X-Property-Id", fixture.BranchAId.ToString());
                using var detailResp = await client.SendAsync(detailReq);
                var body = await detailResp.Content.ReadAsStringAsync();
                Assert.True(detailResp.StatusCode == HttpStatusCode.OK, $"GET /api/invoices/{{id}} expected 200, got {(int)detailResp.StatusCode}: {body}");
                using var doc = JsonDocument.Parse(body);
                var data = doc.RootElement.GetProperty("data");
                Assert.Equal("INV-PG-BRANCH-A", data.GetProperty("invoiceNumber").GetString());
                Assert.Equal(1, data.GetProperty("items").GetArrayLength());
            }

            using (var crossBranchDetail = new HttpRequestMessage(HttpMethod.Get, $"/api/invoices/{invBId}?propertyId={fixture.BranchAId}"))
            {
                crossBranchDetail.Headers.Authorization = new AuthenticationHeaderValue("Bearer", branchARecToken);
                crossBranchDetail.Headers.TryAddWithoutValidation("X-Property-Id", fixture.BranchAId.ToString());
                using var crossResp = await client.SendAsync(crossBranchDetail);
                Assert.True(crossResp.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Forbidden);
            }

            // 4. GET /api/invoices/ar-summary translates SQL GROUP BY on PostgreSQL and computes exact totals
            using (var arReq = new HttpRequestMessage(HttpMethod.Get, $"/api/invoices/ar-summary?year={vietnamNow.Year}&month={vietnamNow.Month}"))
            {
                arReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", ownerHqToken);
                using var arResp = await client.SendAsync(arReq);
                var body = await arResp.Content.ReadAsStringAsync();
                Assert.True(arResp.StatusCode == HttpStatusCode.OK, $"GET /api/invoices/ar-summary expected 200, got {(int)arResp.StatusCode}: {body}");
                using var doc = JsonDocument.Parse(body);
                var data = doc.RootElement.GetProperty("data");
                Assert.Equal(2, data.GetProperty("issuedInvoicesCount").GetInt32());
                Assert.Equal(1, data.GetProperty("voidedInvoicesCount").GetInt32());
                Assert.Equal(3_500_000m, data.GetProperty("totalInvoicedAmount").GetDecimal());
            }
        });
    }

    private static HttpRequestMessage Request(Probe probe, Guid propertyId, string? bearer)
    {
        var route = probe.Route.Contains('?') ? probe.Route : $"{probe.Route}?propertyId={propertyId}";
        var message = new HttpRequestMessage(new HttpMethod(probe.Method), route);
        message.Headers.TryAddWithoutValidation("X-Property-Id", propertyId.ToString());
        if (bearer != null) message.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearer);
        if (probe.Method is "POST" or "PUT" or "PATCH") message.Content = JsonContent.Create(new { });
        return message;
    }

    private static HttpRequestMessage JsonRequest(HttpMethod method, string route, Guid propertyId, string bearer, object payload)
    {
        var message = new HttpRequestMessage(method, route) { Content = JsonContent.Create(payload) };
        message.Headers.TryAddWithoutValidation("X-Property-Id", propertyId.ToString());
        message.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearer);
        return message;
    }
}
