using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Auth.Commands.GoogleLogin;
using HotelSaas.Application.Auth.Commands.RegisterPartner;
using HotelSaas.Application.Auth.Commands.Login;
using HotelSaas.Application.Auth.Commands.ResetPasswordByPhone;
using HotelSaas.Application.Auth.Commands.UpdateDisplayName;
using HotelSaas.Application.Auth.Commands.VerifyPhoneFirebase;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using Xunit;

namespace HotelSaas.Application.Tests.Auth;

/// <summary>
/// Comprehensive test suite for Gói A Auth reliability and UX upgrades:
/// - Google Sign-In P0 23505 fix (legacy SocialIdentity in-place update), username collision fallback, multi-branch TenantWide & RememberMe
/// - Unified LoginCommand (Email, Phone 09.../+84..., Username, ambiguous phone fail-closed 401, RememberMe TTL)
/// - Streamlined Phone OTP login (matching local 09... user, IsNewUser flag, RememberMe TTL)
/// - Phone SMS OTP Password Reset (reset + lockout clear + token revocation, 503 unavailable, 400 invalid/unknown/ambiguous, validator)
/// - Authenticated Display Name PATCH (updates only own FullName, 2-100 char validation)
/// </summary>
[Collection("RealDatabaseTests")]
public sealed class AuthGoiAUpgradeTests
{
    private static string GetConnectionString()
    {
        var envConn = Environment.GetEnvironmentVariable("TEST_DB_CONNECTION");
        var port = Environment.GetEnvironmentVariable("TEST_POSTGRES_PORT") ?? "5435";
        var baseConn = !string.IsNullOrWhiteSpace(envConn)
            ? envConn
            : $"Host=localhost;Port={port};Database=hotel_saas_p1b01a_test;Username=postgres;Password=postgres;";
        return new NpgsqlConnectionStringBuilder(baseConn) { Pooling = false, PersistSecurityInfo = true }.ConnectionString;
    }

    private static ApplicationDbContext CreateContext(string schema)
    {
        var builder = new NpgsqlConnectionStringBuilder(GetConnectionString()) { SearchPath = schema };
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseNpgsql(builder.ConnectionString)
            .Options;
        return new ApplicationDbContext(options, new DummyTenantService(), new DummyPropertyService());
    }

    private static async Task WithIsolatedSchemaAsync(string prefix, Func<ApplicationDbContext, Task> testAction)
    {
        var schema = $"{prefix}_{Guid.NewGuid():N}";
        await using var conn = new NpgsqlConnection(GetConnectionString());
        await conn.OpenAsync();
        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = $"CREATE SCHEMA IF NOT EXISTS \"{schema}\";";
            await cmd.ExecuteNonQueryAsync();
        }

        try
        {
            await using var context = CreateContext(schema);
            await context.Database.MigrateAsync();
            await testAction(context);
        }
        finally
        {
            await using var cleanupConn = new NpgsqlConnection(GetConnectionString());
            await cleanupConn.OpenAsync();
            await using var dropCmd = cleanupConn.CreateCommand();
            dropCmd.CommandText = $"DROP SCHEMA IF EXISTS \"{schema}\" CASCADE;";
            await dropCmd.ExecuteNonQueryAsync();
        }
    }

    private sealed class DummyTenantService : ICurrentTenantService { public Guid? TenantId { get; set; } }
    private sealed class DummyPropertyService : ICurrentPropertyService
    {
        public Guid? PropertyId { get; set; }
        public bool IsTenantWide { get; set; } = true;
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; set; } = Array.Empty<Guid>();
        public Guid? HeaderPropertyId { get; set; }
        public Guid? TokenPropertyId { get; set; }
    }

    private static CurrentUserContext CreateUserContext(Guid? userId = null, string email = "")
    {
        var ctx = new CurrentUserContext(new DummyTenantService(), new DummyPropertyService());
        if (userId.HasValue && userId.Value != Guid.Empty)
        {
            ctx.SetUser(userId.Value, email, GlobalUserRole.Customer);
        }
        return ctx;
    }

    private static IJwtService CreateJwtService()
    {
        var dict = new Dictionary<string, string?>
        {
            ["JwtSettings:SecretKey"] = "SuperSecretKeyForAuthGoiAUpgradeUnitTesting1234567890!",
            ["JwtSettings:Issuer"] = "HotelSaas",
            ["JwtSettings:Audience"] = "HotelSaasAudience",
            ["JwtSettings:AccessTokenExpirationMinutes"] = "60",
            ["JwtSettings:RefreshTokenExpirationDays"] = "7"
        };
        var config = new ConfigurationBuilder().AddInMemoryCollection(dict).Build();
        return new JwtService(config);
    }

    private sealed class FixedGoogleAuthService(GoogleTokenVerificationResult result) : IGoogleAuthService
    {
        public Task<GoogleTokenVerificationResult> VerifyGoogleTokenAsync(string idToken, CancellationToken cancellationToken = default) =>
            Task.FromResult(result);
    }

    private sealed class StubFirebaseAuthService(Func<string, FirebasePhoneVerificationResult> responder) : IFirebaseAuthService
    {
        public Task<FirebasePhoneVerificationResult> VerifyIdTokenAsync(string idToken, CancellationToken cancellationToken = default) =>
            Task.FromResult(responder(idToken));
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 1. GOOGLE SIGN-IN P0 FIX: LEGACY SOCIAL IDENTITY UPSERT & USERNAME FALLBACK
    // ──────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task GoogleLogin_ExistingLegacyGoogleSubject_UpdatesInPlaceWithout23505()
    {
        await WithIsolatedSchemaAsync("test_google_legacy_sub", async context =>
        {
            var hasher = new PasswordHasherService();
            var user = new User
            {
                Id = Guid.NewGuid(),
                Email = "an.staging@gmail.com",
                Username = "an.staging@gmail.com",
                FullName = "Ngô Võ Tuấn An",
                PasswordHash = hasher.Hash("StrongPass@123"),
                GlobalRole = GlobalUserRole.Customer,
                IsActive = true,
                EmailVerifiedAtUtc = DateTime.UtcNow.AddDays(-30)
            };
            context.Users.Add(user);

            // Seed legacy non-numeric Google subject row from November 2026
            var legacySocial = new SocialIdentity
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                Provider = "Google",
                ProviderSubject = "legacy-non-numeric-sub-nov2026",
                ProviderEmail = "an.staging@gmail.com",
                AvatarUrl = "https://old.example/avatar.png",
                LastLoginAtUtc = DateTime.UtcNow.AddDays(-30)
            };
            context.SocialIdentities.Add(legacySocial);
            await context.SaveChangesAsync();

            var newNumericSub = "108765432109876543210";
            var googleAuth = new FixedGoogleAuthService(new GoogleTokenVerificationResult(
                true,
                newNumericSub,
                "an.staging@gmail.com",
                "Ngô Võ Tuấn An",
                "https://lh3.googleusercontent.com/new-avatar.png"));

            var handler = new GoogleLoginCommandHandler(
                context,
                googleAuth,
                hasher,
                CreateJwtService(),
                NullLogger<GoogleLoginCommandHandler>.Instance);

            var response = await handler.Handle(new GoogleLoginCommand("live-gis-jwt-token", RememberMe: true), CancellationToken.None);

            Assert.NotNull(response);
            Assert.False(response.IsNewUser);
            Assert.Equal(user.Id, response.User.Id);

            // Verify only ONE SocialIdentity row exists and ProviderSubject was updated in place
            var identities = await context.SocialIdentities
                .Where(si => si.UserId == user.Id && si.Provider == "Google")
                .ToListAsync();
            var updated = Assert.Single(identities);
            Assert.Equal(legacySocial.Id, updated.Id);
            Assert.Equal(newNumericSub, updated.ProviderSubject);
            Assert.Equal("https://lh3.googleusercontent.com/new-avatar.png", updated.AvatarUrl);
        });
    }

    [Fact]
    public async Task GoogleLogin_NewUserWhenUsernameCollides_AppendsHexSuffixAndSetsIsNewUserTrue()
    {
        await WithIsolatedSchemaAsync("test_google_uname_col", async context =>
        {
            var hasher = new PasswordHasherService();
            // Occupy UX_User_Username with another account whose Username equals the incoming Google email
            var blocker = new User
            {
                Id = Guid.NewGuid(),
                Email = "different.email@example.com",
                Username = "fresh.google@gmail.com",
                FullName = "Existing Username Owner",
                PasswordHash = hasher.Hash("StrongPass@123"),
                GlobalRole = GlobalUserRole.Customer,
                IsActive = true
            };
            context.Users.Add(blocker);
            await context.SaveChangesAsync();

            var googleAuth = new FixedGoogleAuthService(new GoogleTokenVerificationResult(
                true,
                "112233445566778899001",
                "fresh.google@gmail.com",
                "Fresh Google Guest",
                null));

            var handler = new GoogleLoginCommandHandler(
                context,
                googleAuth,
                hasher,
                CreateJwtService(),
                NullLogger<GoogleLoginCommandHandler>.Instance);

            var response = await handler.Handle(new GoogleLoginCommand("gis-token", RememberMe: false), CancellationToken.None);

            Assert.True(response.IsNewUser);
            var createdUser = await context.Users.FirstAsync(u => u.Email == "fresh.google@gmail.com");
            Assert.StartsWith("fresh.google@gmail.com_", createdUser.Username, StringComparison.Ordinal);
            Assert.NotEqual(blocker.Username, createdUser.Username);

            // RememberMe: false => 1-day refresh token TTL
            var rt = await context.RefreshTokens.FirstAsync(r => r.UserId == createdUser.Id);
            var ttlDays = (rt.ExpiresAtUtc - DateTime.UtcNow).TotalDays;
            Assert.InRange(ttlDays, 0.9, 1.1);
        });
    }

    [Fact]
    public async Task GoogleLogin_ManagementRequiresAccess_PartnerUpgradeKeepsSameAccount()
    {
        await WithIsolatedSchemaAsync("google_partner", async context =>
        {
            const string email = "owner@example.test";
            var hasher = new PasswordHasherService();
            var google = new GoogleLoginCommandHandler(context,
                new FixedGoogleAuthService(new GoogleTokenVerificationResult(true, "partner-subject", email, "Chủ cơ sở", null)),
                hasher, CreateJwtService(), NullLogger<GoogleLoginCommandHandler>.Instance);
            var management = new GoogleLoginCommand("test-id", RememberMe: false, ManagementOnly: true);
            var denied = await Assert.ThrowsAsync<ForbiddenException>(() => google.Handle(management, default));
            Assert.Equal("ERR_GOOGLE_MANAGEMENT_ACCESS", denied.ErrorCode);
            Assert.False(await context.Users.AnyAsync(u => u.Email == email));

            var guest = await google.Handle(management with { ManagementOnly = false }, default);
            var id = guest.User.Id;
            Assert.True(guest.IsNewUser);
            await Assert.ThrowsAsync<ForbiddenException>(() => google.Handle(management, default));
            Assert.Equal(1, await context.RefreshTokens.CountAsync(t => t.UserId == id));

            if (!await context.AccessRoles.IgnoreQueryFilters().AnyAsync(r => r.IsSystemRole && r.Code == "OWNER"))
            {
                context.AccessRoles.Add(new AccessRole { Id = Guid.NewGuid(), Code = "OWNER", Name = "Owner", IsSystemRole = true });
                await context.SaveChangesAsync();
            }
            var locations = new LocationLookupService();
            var registration = new RegisterPartnerCommandHandler(context, hasher, locations,
                CreateUserContext(id, email), new DummyTenantService(), new DummyPropertyService());
            var request = new RegisterPartnerCommand("Chủ cơ sở", email, null, "0912345678",
                "An Hotel", "25 Hàng Bè", locations.GetProvinces().First().Code, null);
            await Assert.ThrowsAsync<BadRequestException>(() =>
                registration.Handle(request with { Email = "different@example.test" }, default));
            var registered = await registration.Handle(request, default);
            Assert.Equal(id, registered.UserId);
            context.ChangeTracker.Clear();
            var owner = await google.Handle(management, default);
            Assert.Equal(id, owner.User.Id);
            Assert.Equal("TenantStaff", owner.User.GlobalRole);
            Assert.Equal(registered.TenantId, owner.User.TenantId);
            Assert.Equal("Owner", Assert.Single(owner.Memberships!).StaffRole);
            Assert.Null((await context.Users.SingleAsync(u => u.Id == id)).PhoneVerifiedAtUtc);
            Assert.Equal(1, await context.SocialIdentities.CountAsync(s => s.UserId == id));
            var staff = await context.TenantStaffMembers.IgnoreQueryFilters().SingleAsync(s => s.UserId == id);
            staff.IsActive = false;
            await context.SaveChangesAsync();
            await Assert.ThrowsAsync<ForbiddenException>(() => google.Handle(management, default));
            Assert.Equal(2, await context.RefreshTokens.CountAsync(t => t.UserId == id));
        });
    }

    [Fact]
    public async Task GoogleLogin_MultiBranchWithTenantWideProfile_ResolvesTenantWideScope()
    {
        await WithIsolatedSchemaAsync("test_google_multibranch", async context =>
        {
            var hasher = new PasswordHasherService();
            var tenant = new Tenant
            {
                Id = Guid.NewGuid(),
                Code = "T-MB",
                Name = "Multi Branch Tenant",
                Slug = $"mb-{Guid.NewGuid():N}",
                Status = TenantStatus.Active
            };
            var prop1 = new Property
            {
                Id = Guid.NewGuid(),
                TenantId = tenant.Id,
                Code = "P1",
                Name = "Branch 1",
                Slug = $"p1-{Guid.NewGuid():N}",
                Status = PropertyStatus.Active
            };
            var user = new User
            {
                Id = Guid.NewGuid(),
                Email = "owner.google@hotel.vn",
                Username = "owner.google@hotel.vn",
                FullName = "Hotel Owner",
                PasswordHash = hasher.Hash("OwnerPass@123"),
                GlobalRole = GlobalUserRole.TenantStaff,
                TenantId = tenant.Id,
                IsActive = true,
                EmailVerifiedAtUtc = DateTime.UtcNow
            };
            var role = new AccessRole
            {
                Id = Guid.NewGuid(),
                Code = "OWNER_TEST",
                Name = "Owner Test Role",
                TenantId = tenant.Id,
                IsSystemRole = false
            };
            context.Tenants.Add(tenant);
            context.Properties.Add(prop1);
            context.AccessRoles.Add(role);
            context.Users.Add(user);
            context.TenantStaffMembers.AddRange(
                new TenantStaff
                {
                    Id = Guid.NewGuid(),
                    TenantId = tenant.Id,
                    PropertyId = prop1.Id,
                    UserId = user.Id,
                    RoleId = role.Id,
                    StaffRole = StaffRole.Manager,
                    IsActive = true
                },
                new TenantStaff
                {
                    Id = Guid.NewGuid(),
                    TenantId = tenant.Id,
                    PropertyId = null, // TenantWide
                    UserId = user.Id,
                    RoleId = role.Id,
                    StaffRole = StaffRole.Owner,
                    IsActive = true
                });
            await context.SaveChangesAsync();

            var googleAuth = new FixedGoogleAuthService(new GoogleTokenVerificationResult(
                true,
                "109988776655443322110",
                "owner.google@hotel.vn",
                "Hotel Owner",
                null));

            var handler = new GoogleLoginCommandHandler(
                context,
                googleAuth,
                hasher,
                CreateJwtService(),
                NullLogger<GoogleLoginCommandHandler>.Instance);

            var response = await handler.Handle(new GoogleLoginCommand("gis-token", RememberMe: true), CancellationToken.None);

            Assert.False(response.IsNewUser);
            Assert.Equal(2, response.Memberships!.Count);
            var jwt = new JwtSecurityTokenHandler().ReadJwtToken(response.AccessToken);
            Assert.Equal("TenantWide", jwt.Claims.FirstOrDefault(c => c.Type == "scope")?.Value);
            Assert.Equal(tenant.Id.ToString(), jwt.Claims.FirstOrDefault(c => c.Type == "tenantId")?.Value);

            var rt = await context.RefreshTokens.FirstAsync(r => r.UserId == user.Id);
            var ttlDays = (rt.ExpiresAtUtc - DateTime.UtcNow).TotalDays;
            Assert.InRange(ttlDays, 29.9, 30.1);
        });
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 2. UNIFIED LOGIN COMMAND (EMAIL, PHONE 09.../+84..., USERNAME, REMEMBER ME)
    // ──────────────────────────────────────────────────────────────────────────

    [Fact]
    public void LoginCommandValidator_AcceptsEmailPhoneAndUsername_RejectsEmpty()
    {
        var validator = new LoginCommandValidator();

        Assert.True(validator.Validate(new LoginCommand(Email: "guest@hotel.vn", Password: "Secret1!")).IsValid);
        Assert.True(validator.Validate(new LoginCommand(Identifier: "0912345678", Password: "Secret1!")).IsValid);
        Assert.True(validator.Validate(new LoginCommand(Identifier: "+84912345678", Password: "Secret1!")).IsValid);
        Assert.True(validator.Validate(new LoginCommand(Identifier: "admin", Password: "Secret1!")).IsValid);
        Assert.True(validator.Validate(new LoginCommand(Email: "admin", Password: "Secret1!")).IsValid);

        Assert.False(validator.Validate(new LoginCommand(Email: "", Password: "Secret1!", Identifier: "   ")).IsValid);
        Assert.False(validator.Validate(new LoginCommand(Identifier: "admin", Password: "")).IsValid);
    }

    [Fact]
    public async Task Login_ByEmailPhoneFormatsAndUsername_WorksAndHonorsRememberMeTtl()
    {
        await WithIsolatedSchemaAsync("test_unified_login", async context =>
        {
            var hasher = new PasswordHasherService();
            var user = new User
            {
                Id = Guid.NewGuid(),
                Email = "admin.unified@hotelsaas.local",
                Username = "admin",
                FullName = "Admin Unified",
                PhoneNumber = "0912345678", // stored in local VN format
                PasswordHash = hasher.Hash("AdminPass@123"),
                GlobalRole = GlobalUserRole.SuperAdmin,
                IsActive = true,
                EmailVerifiedAtUtc = DateTime.UtcNow
            };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var handler = new LoginCommandHandler(context, hasher, CreateJwtService());

            // 1. Email + RememberMe = true (30d)
            var byEmail = await handler.Handle(
                new LoginCommand(Identifier: "ADMIN.UNIFIED@HOTELSAAS.LOCAL", Password: "AdminPass@123", RememberMe: true),
                CancellationToken.None);
            Assert.Equal(user.Id, byEmail.User.Id);
            Assert.False(byEmail.IsNewUser);

            // 2. Local VN phone + RememberMe = false (1d)
            var byLocalPhone = await handler.Handle(
                new LoginCommand(Identifier: "0912345678", Password: "AdminPass@123", RememberMe: false),
                CancellationToken.None);
            Assert.Equal(user.Id, byLocalPhone.User.Id);

            // 3. E.164 phone matching local VN stored phone
            var byE164Phone = await handler.Handle(
                new LoginCommand(Identifier: "+84912345678", Password: "AdminPass@123", RememberMe: true),
                CancellationToken.None);
            Assert.Equal(user.Id, byE164Phone.User.Id);

            // 4. Formatted phone with spaces
            var bySpacedPhone = await handler.Handle(
                new LoginCommand(Identifier: "0912 345 678", Password: "AdminPass@123", RememberMe: false),
                CancellationToken.None);
            Assert.Equal(user.Id, bySpacedPhone.User.Id);

            // 5. Username (case-insensitive)
            var byUsername = await handler.Handle(
                new LoginCommand(Identifier: "ADMIN", Password: "AdminPass@123", RememberMe: true),
                CancellationToken.None);
            Assert.Equal(user.Id, byUsername.User.Id);

            // Verify 30d vs 1d RefreshToken expiries persisted
            var tokens = await context.RefreshTokens.Where(rt => rt.UserId == user.Id).ToListAsync();
            Assert.Equal(5, tokens.Count);
            Assert.Equal(3, tokens.Count(t => (t.ExpiresAtUtc - DateTime.UtcNow).TotalDays > 25));
            Assert.Equal(2, tokens.Count(t => (t.ExpiresAtUtc - DateTime.UtcNow).TotalDays is > 0.5 and < 1.5));
        });
    }

    [Fact]
    public async Task Login_ByAmbiguousUnverifiedPhone_FailsClosedWithUnauthorized_AndPrefersVerifiedWhenSingle()
    {
        await WithIsolatedSchemaAsync("test_ambiguous_phone", async context =>
        {
            var hasher = new PasswordHasherService();
            var user1 = new User
            {
                Id = Guid.NewGuid(),
                Email = "dup1@example.com",
                Username = "dup1",
                FullName = "Dup One",
                PhoneNumber = "0988112233",
                PhoneVerifiedAtUtc = null,
                PasswordHash = hasher.Hash("GuestPass@123"),
                GlobalRole = GlobalUserRole.Customer,
                IsActive = true
            };
            var user2 = new User
            {
                Id = Guid.NewGuid(),
                Email = "dup2@example.com",
                Username = "dup2",
                FullName = "Dup Two",
                PhoneNumber = "+84988112233",
                PhoneVerifiedAtUtc = null,
                PasswordHash = hasher.Hash("GuestPass@123"),
                GlobalRole = GlobalUserRole.Customer,
                IsActive = true
            };
            context.Users.AddRange(user1, user2);
            await context.SaveChangesAsync();

            var handler = new LoginCommandHandler(context, hasher, CreateJwtService());

            // Both unverified -> MUST fail-closed (401 UnauthorizedAccessException)
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                handler.Handle(new LoginCommand(Identifier: "0988112233", Password: "GuestPass@123"), CancellationToken.None));

            // Mark user2 as phone-verified -> now login unambiguously resolves user2!
            user2.PhoneVerifiedAtUtc = DateTime.UtcNow;
            await context.SaveChangesAsync();

            var response = await handler.Handle(
                new LoginCommand(Identifier: "0988112233", Password: "GuestPass@123"),
                CancellationToken.None);
            Assert.Equal(user2.Id, response.User.Id);
        });
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 3. STREAMLINED PHONE OTP LOGIN (LOCAL 09... MATCH & ISNEWUSER)
    // ──────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task VerifyPhoneFirebase_MatchesExistingLocal09User_AndDistinguishesNewUserFlag()
    {
        await WithIsolatedSchemaAsync("test_phone_local_match", async context =>
        {
            var hasher = new PasswordHasherService();
            var existingLocalUser = new User
            {
                Id = Guid.NewGuid(),
                Email = "local.phone@example.com",
                Username = "local.phone@example.com",
                FullName = "Existing Local Phone Guest",
                PhoneNumber = "0905123456", // stored as local 09...
                PhoneVerifiedAtUtc = null,
                PasswordHash = hasher.Hash("GuestPass@123"),
                GlobalRole = GlobalUserRole.Customer,
                IsActive = true
            };
            context.Users.Add(existingLocalUser);
            await context.SaveChangesAsync();

            var firebase = new StubFirebaseAuthService(token => token switch
            {
                "tok-existing" => new FirebasePhoneVerificationResult(true, "+84905123456", "uid-existing"),
                "tok-brandnew" => new FirebasePhoneVerificationResult(true, "+84905999888", "uid-brandnew"),
                _ => new FirebasePhoneVerificationResult(false, null, null, "Invalid token")
            });

            var handler = new VerifyPhoneFirebaseCommandHandler(
                context,
                firebase,
                CreateUserContext(),
                hasher,
                CreateJwtService(),
                NullLogger<VerifyPhoneFirebaseCommandHandler>.Instance);

            // 1. Existing local 09... user matched without creating duplicate; IsNewUser == false; RememberMe == false (1d)
            var existingResp = await handler.Handle(
                new VerifyPhoneFirebaseCommand("tok-existing", FullName: null, RememberMe: false),
                CancellationToken.None);

            Assert.False(existingResp.IsNewUser);
            Assert.Equal(existingLocalUser.Id, existingResp.User.Id);
            Assert.Equal("+84905123456", existingResp.User.PhoneNumber);
            Assert.True(existingResp.User.IsPhoneVerified);
            Assert.Equal(1, await context.Users.CountAsync());

            var existingRt = await context.RefreshTokens.FirstAsync(r => r.UserId == existingLocalUser.Id);
            Assert.InRange((existingRt.ExpiresAtUtc - DateTime.UtcNow).TotalDays, 0.9, 1.1);

            // 2. Brand-new phone auto-provisioned; IsNewUser == true; RememberMe == true (30d)
            var newResp = await handler.Handle(
                new VerifyPhoneFirebaseCommand("tok-brandnew", FullName: null, RememberMe: true),
                CancellationToken.None);

            Assert.True(newResp.IsNewUser);
            Assert.Equal("Khách 9888", newResp.User.FullName);
            Assert.Equal("+84905999888", newResp.User.PhoneNumber);

            var newRt = await context.RefreshTokens.FirstAsync(r => r.UserId == newResp.User.Id);
            Assert.InRange((newRt.ExpiresAtUtc - DateTime.UtcNow).TotalDays, 29.9, 30.1);
        });
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 4. PHONE SMS OTP PASSWORD RESET (RESET + REVOKE + 503 + 400 + VALIDATOR)
    // ──────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task ResetPasswordByPhone_ValidToken_ResetsPasswordClearsLockoutAndRevokesRefreshTokens()
    {
        await WithIsolatedSchemaAsync("test_reset_pwd_phone", async context =>
        {
            var hasher = new PasswordHasherService();
            var user = new User
            {
                Id = Guid.NewGuid(),
                Email = "reset.phone@example.com",
                Username = "reset.phone@example.com",
                FullName = "Reset Phone Guest",
                PhoneNumber = "0933445566", // local VN format
                PhoneVerifiedAtUtc = null,
                PasswordHash = hasher.Hash("OldPass@123"),
                FailedLoginCount = 5,
                LockoutEndUtc = DateTime.UtcNow.AddMinutes(12),
                GlobalRole = GlobalUserRole.Customer,
                IsActive = true
            };
            context.Users.Add(user);
            context.RefreshTokens.AddRange(
                new RefreshToken
                {
                    Id = Guid.NewGuid(),
                    UserId = user.Id,
                    Token = "active-hash-1",
                    ExpiresAtUtc = DateTime.UtcNow.AddDays(30)
                },
                new RefreshToken
                {
                    Id = Guid.NewGuid(),
                    UserId = user.Id,
                    Token = "active-hash-2",
                    ExpiresAtUtc = DateTime.UtcNow.AddDays(30)
                });
            await context.SaveChangesAsync();

            var firebase = new StubFirebaseAuthService(_ =>
                new FirebasePhoneVerificationResult(true, "+84933445566", "uid-reset"));

            var handler = new ResetPasswordByPhoneCommandHandler(
                context,
                firebase,
                hasher,
                NullLogger<ResetPasswordByPhoneCommandHandler>.Instance);

            var response = await handler.Handle(
                new ResetPasswordByPhoneCommand("valid-firebase-token", "NewStrong@2026!"),
                CancellationToken.None);

            Assert.True(response.Success);

            var updatedUser = await context.Users.FirstAsync(u => u.Id == user.Id);
            Assert.True(hasher.Verify("NewStrong@2026!", updatedUser.PasswordHash));
            Assert.False(hasher.Verify("OldPass@123", updatedUser.PasswordHash));
            Assert.Equal("+84933445566", updatedUser.PhoneNumber);
            Assert.NotNull(updatedUser.PhoneVerifiedAtUtc);
            Assert.Equal(0, updatedUser.FailedLoginCount);
            Assert.Null(updatedUser.LockoutEndUtc);

            var tokens = await context.RefreshTokens.Where(rt => rt.UserId == user.Id).ToListAsync();
            Assert.Equal(2, tokens.Count);
            Assert.All(tokens, t => Assert.NotNull(t.RevokedAtUtc));
        });
    }

    [Fact]
    public async Task ResetPasswordByPhone_FailurePaths_ThrowsExpectedHttpMappedExceptions()
    {
        await WithIsolatedSchemaAsync("test_reset_pwd_errs", async context =>
        {
            var hasher = new PasswordHasherService();

            // 1. Firebase unavailable -> ServiceUnavailableException (HTTP 503)
            var unavailableHandler = new ResetPasswordByPhoneCommandHandler(
                context,
                new StubFirebaseAuthService(_ => new FirebasePhoneVerificationResult(
                    false, null, null, "Firebase down", IsServiceUnavailable: true)),
                hasher);

            var ex503 = await Assert.ThrowsAsync<ServiceUnavailableException>(() =>
                unavailableHandler.Handle(new ResetPasswordByPhoneCommand("tok", "Strong@2026!"), CancellationToken.None));
            Assert.Equal("ERR_FIREBASE_UNAVAILABLE", ex503.ErrorCode);

            // 2. Invalid token -> BadRequestException (HTTP 400)
            var invalidHandler = new ResetPasswordByPhoneCommandHandler(
                context,
                new StubFirebaseAuthService(_ => new FirebasePhoneVerificationResult(false, null, null, "Bad token")),
                hasher);

            var ex400 = await Assert.ThrowsAsync<BadRequestException>(() =>
                invalidHandler.Handle(new ResetPasswordByPhoneCommand("bad-tok", "Strong@2026!"), CancellationToken.None));
            Assert.Equal("ERR_INVALID_FIREBASE_TOKEN", ex400.ErrorCode);

            // 3. Unknown phone -> BadRequestException (ERR_PHONE_ACCOUNT_NOT_FOUND)
            var unknownPhoneHandler = new ResetPasswordByPhoneCommandHandler(
                context,
                new StubFirebaseAuthService(_ => new FirebasePhoneVerificationResult(true, "+84900000111", "uid-none")),
                hasher);

            var exNotFound = await Assert.ThrowsAsync<BadRequestException>(() =>
                unknownPhoneHandler.Handle(new ResetPasswordByPhoneCommand("valid-tok", "Strong@2026!"), CancellationToken.None));
            Assert.Equal("ERR_PHONE_ACCOUNT_NOT_FOUND", exNotFound.ErrorCode);
        });
    }

    [Fact]
    public void ResetPasswordByPhoneCommandValidator_RejectsWeakPasswordsAndEmptyToken()
    {
        var validator = new ResetPasswordByPhoneCommandValidator();

        Assert.False(validator.Validate(new ResetPasswordByPhoneCommand("", "Strong@123")).IsValid);
        Assert.False(validator.Validate(new ResetPasswordByPhoneCommand("tok", "weakpass")).IsValid);
        Assert.False(validator.Validate(new ResetPasswordByPhoneCommand("tok", "Weakpass1")).IsValid);
        Assert.False(validator.Validate(new ResetPasswordByPhoneCommand("tok", "Sh0rt!")).IsValid);
        Assert.True(validator.Validate(new ResetPasswordByPhoneCommand("tok", "Strong@123")).IsValid);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 5. DISPLAY NAME PATCH (AUTHENTICATED USER ONLY + VALIDATION)
    // ──────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task UpdateDisplayName_AuthenticatedUser_UpdatesOnlyOwnFullName()
    {
        await WithIsolatedSchemaAsync("test_update_name", async context =>
        {
            var hasher = new PasswordHasherService();
            var userA = new User
            {
                Id = Guid.NewGuid(),
                Email = "user.a@example.com",
                Username = "user.a",
                FullName = "Khách 1234",
                PasswordHash = hasher.Hash("Pass@1234"),
                IsActive = true
            };
            var userB = new User
            {
                Id = Guid.NewGuid(),
                Email = "user.b@example.com",
                Username = "user.b",
                FullName = "Untouched User",
                PasswordHash = hasher.Hash("Pass@1234"),
                IsActive = true
            };
            context.Users.AddRange(userA, userB);
            await context.SaveChangesAsync();

            var handler = new UpdateDisplayNameCommandHandler(context, CreateUserContext(userA.Id, userA.Email));
            var result = await handler.Handle(new UpdateDisplayNameCommand("  Nguyễn Minh Khôi  "), CancellationToken.None);

            Assert.True(result.Success);
            Assert.Equal("Nguyễn Minh Khôi", result.Data?.FullName);

            var reloadedA = await context.Users.FirstAsync(u => u.Id == userA.Id);
            var reloadedB = await context.Users.FirstAsync(u => u.Id == userB.Id);
            Assert.Equal("Nguyễn Minh Khôi", reloadedA.FullName);
            Assert.Equal("Untouched User", reloadedB.FullName);
        });
    }

    [Fact]
    public void UpdateDisplayNameCommandValidator_Enforces2To100TrimmedCharacters()
    {
        var validator = new UpdateDisplayNameCommandValidator();

        Assert.False(validator.Validate(new UpdateDisplayNameCommand("")).IsValid);
        Assert.False(validator.Validate(new UpdateDisplayNameCommand("   ")).IsValid);
        Assert.False(validator.Validate(new UpdateDisplayNameCommand(" A ")).IsValid);
        Assert.False(validator.Validate(new UpdateDisplayNameCommand(new string('x', 101))).IsValid);
        Assert.True(validator.Validate(new UpdateDisplayNameCommand("An")).IsValid);
        Assert.True(validator.Validate(new UpdateDisplayNameCommand(new string('x', 100))).IsValid);
    }
}
