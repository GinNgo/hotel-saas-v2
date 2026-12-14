using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Auth.Commands.VerifyPhoneFirebase;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Public.Commands.CreateGuestHold;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Services;
using HotelSaas.WebApi.Middleware;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.IdentityModel.Tokens;

namespace HotelSaas.Application.Tests.Infrastructure;

/// <summary>
/// Comprehensive unit tests for <see cref="FirebaseAuthService"/> covering:
/// 1. Strict rejection of dev-mock-token in Staging, Production, and null environments.
/// 2. Safe initialization without service account credentials (no ArgumentNullException) and Error-level diagnostics for bad paths.
/// 3. Cryptographic RS256 JWT verification against Google's official Firebase JWKS endpoint (claims, signature, alg, kid, rotation, caching).
/// 4. Accurate HTTP 503 vs HTTP 400 error separation across FirebaseAuthService, command handlers, and ExceptionHandlingMiddleware.
/// </summary>
public sealed class FirebaseAuthServiceTests
{
    private const string TestProjectId = "hotel-saas-platform-8f7c7";
    private const string TestKid = "test-firebase-kid-1";
    private const string RotatedKid = "test-firebase-kid-2";
    private const string TestUid = "firebase-uid-9786";
    private static readonly DateTimeOffset FixedNow = new(2026, 12, 14, 12, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData("Staging")]
    [InlineData("Production")]
    [InlineData(null)]
    public async Task VerifyIdTokenAsync_DevMockToken_RejectedInStagingProductionAndNullEnvironment(string? environmentName)
    {
        var config = CreateConfig();
        var env = environmentName == null ? null : new StubHostEnvironment(environmentName);
        var jwksCalled = false;
        using var handler = new StubHttpMessageHandler((_, _) =>
        {
            jwksCalled = true;
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.InternalServerError));
        });
        using var service = new FirebaseAuthService(config, NullLogger<FirebaseAuthService>.Instance, env, handler, new FakeTimeProvider(FixedNow));

        var result = await service.VerifyIdTokenAsync("dev-mock-token:+84901234567", CancellationToken.None);

        Assert.False(result.IsValid);
        Assert.False(result.IsServiceUnavailable);
        Assert.Null(result.PhoneNumber);
        Assert.Null(result.Uid);
        Assert.False(jwksCalled);
    }

    [Fact]
    public async Task Constructor_WithoutCredentials_DoesNotThrow_AndFallsBackToRs256JwksVerification()
    {
        using var rsa = RSA.Create(2048);
        var jwksJson = BuildJwksJson((TestKid, rsa));
        var token = CreateSignedRs256Token(
            rsa,
            TestKid,
            FixedNow,
            issuer: $"https://securetoken.google.com/{TestProjectId}",
            audience: TestProjectId,
            sub: TestUid,
            phoneNumber: "0901234567");

        using var handler = new StubHttpMessageHandler((request, _) =>
        {
            Assert.Equal(HttpMethod.Get, request.Method);
            Assert.Equal(FirebaseAuthService.GoogleSecureTokenJwksEndpoint, request.RequestUri?.AbsoluteUri);
            return Task.FromResult(CreateJwksResponse(jwksJson, maxAgeSeconds: 3600));
        });

        var exception = Record.Exception(() =>
        {
            using var initCheck = new FirebaseAuthService(
                CreateConfig(),
                NullLogger<FirebaseAuthService>.Instance,
                new StubHostEnvironment("Staging"),
                handler,
                new FakeTimeProvider(FixedNow));
        });
        Assert.Null(exception);

        using var service = new FirebaseAuthService(
            CreateConfig(),
            NullLogger<FirebaseAuthService>.Instance,
            new StubHostEnvironment("Staging"),
            handler,
            new FakeTimeProvider(FixedNow));

        var result = await service.VerifyIdTokenAsync(token, CancellationToken.None);

        Assert.True(result.IsValid);
        Assert.False(result.IsServiceUnavailable);
        Assert.Equal("+84901234567", result.PhoneNumber);
        Assert.Equal(TestUid, result.Uid);
    }

    [Fact]
    public async Task Constructor_WithMalformedCredentialFileInStaging_LogsErrorWithoutSecretContents_AndFallsBackToJwks()
    {
        var tempFile = Path.Combine(Path.GetTempPath(), $"firebase-malformed-{Guid.NewGuid():N}.json");
        const string syntheticSecretSentinel = "SYNTHETIC_PRIVATE_KEY_DO_NOT_LOG_12345";
        await File.WriteAllTextAsync(tempFile, $"{{\"type\":\"service_account\",\"private_key\":\"{syntheticSecretSentinel}\",\"broken\":");

        try
        {
            using var rsa = RSA.Create(2048);
            var jwksJson = BuildJwksJson((TestKid, rsa));
            var token = CreateSignedRs256Token(
                rsa,
                TestKid,
                FixedNow,
                issuer: $"https://securetoken.google.com/{TestProjectId}",
                audience: TestProjectId,
                sub: TestUid,
                phoneNumber: "+84901234567");

            var logger = new CapturingLogger<FirebaseAuthService>();
            var config = CreateConfig(new Dictionary<string, string?>
            {
                ["Firebase:ProjectId"] = TestProjectId,
                ["Firebase:CredentialsPath"] = tempFile
            });
            using var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(CreateJwksResponse(jwksJson)));
            using var service = new FirebaseAuthService(config, logger, new StubHostEnvironment("Staging"), handler, new FakeTimeProvider(FixedNow));

            var result = await service.VerifyIdTokenAsync(token, CancellationToken.None);

            Assert.True(result.IsValid);
            Assert.Equal("+84901234567", result.PhoneNumber);

            var errorLogs = logger.Entries.Where(e => e.Level == LogLevel.Error).ToList();
            Assert.NotEmpty(errorLogs);
            Assert.Contains(errorLogs, e => e.Message.Contains(tempFile, StringComparison.Ordinal));
            Assert.DoesNotContain(logger.Entries, e => e.Message.Contains(syntheticSecretSentinel, StringComparison.Ordinal));
        }
        finally
        {
            if (File.Exists(tempFile))
            {
                File.Delete(tempFile);
            }
        }
    }

    [Fact]
    public async Task VerifyIdTokenAsync_ExpiredRs256Token_ReturnsInvalidClientTokenNot503()
    {
        using var rsa = RSA.Create(2048);
        var jwksJson = BuildJwksJson((TestKid, rsa));
        var token = CreateSignedRs256Token(
            rsa,
            TestKid,
            FixedNow,
            issuer: $"https://securetoken.google.com/{TestProjectId}",
            audience: TestProjectId,
            sub: TestUid,
            phoneNumber: "+84901234567",
            expiresAtUtc: FixedNow.AddMinutes(-10));

        using var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(CreateJwksResponse(jwksJson)));
        using var service = new FirebaseAuthService(CreateConfig(), NullLogger<FirebaseAuthService>.Instance, new StubHostEnvironment("Staging"), handler, new FakeTimeProvider(FixedNow));

        var result = await service.VerifyIdTokenAsync(token, CancellationToken.None);

        Assert.False(result.IsValid);
        Assert.False(result.IsServiceUnavailable);
        Assert.Null(result.PhoneNumber);
    }

    [Fact]
    public async Task VerifyIdTokenAsync_WrongAudience_ReturnsInvalidClientTokenNot503()
    {
        using var rsa = RSA.Create(2048);
        var jwksJson = BuildJwksJson((TestKid, rsa));
        var token = CreateSignedRs256Token(
            rsa,
            TestKid,
            FixedNow,
            issuer: $"https://securetoken.google.com/{TestProjectId}",
            audience: "wrong-firebase-project",
            sub: TestUid,
            phoneNumber: "+84901234567");

        using var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(CreateJwksResponse(jwksJson)));
        using var service = new FirebaseAuthService(CreateConfig(), NullLogger<FirebaseAuthService>.Instance, new StubHostEnvironment("Staging"), handler, new FakeTimeProvider(FixedNow));

        var result = await service.VerifyIdTokenAsync(token, CancellationToken.None);

        Assert.False(result.IsValid);
        Assert.False(result.IsServiceUnavailable);
    }

    [Fact]
    public async Task VerifyIdTokenAsync_WrongIssuer_ReturnsInvalidClientTokenNot503()
    {
        using var rsa = RSA.Create(2048);
        var jwksJson = BuildJwksJson((TestKid, rsa));
        var token = CreateSignedRs256Token(
            rsa,
            TestKid,
            FixedNow,
            issuer: "https://securetoken.google.com/other-project",
            audience: TestProjectId,
            sub: TestUid,
            phoneNumber: "+84901234567");

        using var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(CreateJwksResponse(jwksJson)));
        using var service = new FirebaseAuthService(CreateConfig(), NullLogger<FirebaseAuthService>.Instance, new StubHostEnvironment("Staging"), handler, new FakeTimeProvider(FixedNow));

        var result = await service.VerifyIdTokenAsync(token, CancellationToken.None);

        Assert.False(result.IsValid);
        Assert.False(result.IsServiceUnavailable);
    }

    [Fact]
    public async Task VerifyIdTokenAsync_MissingPhoneNumberClaim_ReturnsInvalidClientTokenNot503()
    {
        using var rsa = RSA.Create(2048);
        var jwksJson = BuildJwksJson((TestKid, rsa));
        var token = CreateSignedRs256Token(
            rsa,
            TestKid,
            FixedNow,
            issuer: $"https://securetoken.google.com/{TestProjectId}",
            audience: TestProjectId,
            sub: TestUid,
            phoneNumber: null);

        using var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(CreateJwksResponse(jwksJson)));
        using var service = new FirebaseAuthService(CreateConfig(), NullLogger<FirebaseAuthService>.Instance, new StubHostEnvironment("Staging"), handler, new FakeTimeProvider(FixedNow));

        var result = await service.VerifyIdTokenAsync(token, CancellationToken.None);

        Assert.False(result.IsValid);
        Assert.False(result.IsServiceUnavailable);
        Assert.Null(result.PhoneNumber);
        Assert.Equal(TestUid, result.Uid);
    }

    [Fact]
    public async Task VerifyIdTokenAsync_FutureIatOrAuthTime_ReturnsInvalidClientTokenNot503()
    {
        using var rsa = RSA.Create(2048);
        var jwksJson = BuildJwksJson((TestKid, rsa));

        var futureIatToken = CreateSignedRs256Token(
            rsa,
            TestKid,
            FixedNow,
            issuer: $"https://securetoken.google.com/{TestProjectId}",
            audience: TestProjectId,
            sub: TestUid,
            phoneNumber: "+84901234567",
            issuedAtUtc: FixedNow.AddMinutes(10));

        var futureAuthTimeToken = CreateSignedRs256Token(
            rsa,
            TestKid,
            FixedNow,
            issuer: $"https://securetoken.google.com/{TestProjectId}",
            audience: TestProjectId,
            sub: TestUid,
            phoneNumber: "+84901234567",
            authTimeUtc: FixedNow.AddMinutes(10));

        using var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(CreateJwksResponse(jwksJson)));
        using var service = new FirebaseAuthService(CreateConfig(), NullLogger<FirebaseAuthService>.Instance, new StubHostEnvironment("Staging"), handler, new FakeTimeProvider(FixedNow));

        var iatResult = await service.VerifyIdTokenAsync(futureIatToken, CancellationToken.None);
        var authTimeResult = await service.VerifyIdTokenAsync(futureAuthTimeToken, CancellationToken.None);

        Assert.False(iatResult.IsValid);
        Assert.False(iatResult.IsServiceUnavailable);
        Assert.False(authTimeResult.IsValid);
        Assert.False(authTimeResult.IsServiceUnavailable);
    }

    [Fact]
    public async Task VerifyIdTokenAsync_Hs256AndNoneAlgTokens_AreRejectedBeforeFetchingJwks()
    {
        var jwksFetchCount = 0;
        using var handler = new StubHttpMessageHandler((_, _) =>
        {
            jwksFetchCount++;
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.InternalServerError));
        });
        using var service = new FirebaseAuthService(CreateConfig(), NullLogger<FirebaseAuthService>.Instance, new StubHostEnvironment("Staging"), handler, new FakeTimeProvider(FixedNow));

        var symmetricKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("SuperSecretSyntheticHmacKeyForTesting123456!"));
        var hs256Creds = new SigningCredentials(symmetricKey, SecurityAlgorithms.HmacSha256);
        var hs256Header = new JwtHeader(hs256Creds) { ["kid"] = TestKid };
        var payload = BuildStandardPayload(FixedNow, $"https://securetoken.google.com/{TestProjectId}", TestProjectId, TestUid, "+84901234567");
        var hs256Token = new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(hs256Header, payload));

        var noneHeaderJson = JsonSerializer.Serialize(new { alg = "none", typ = "JWT", kid = TestKid });
        var nonePayloadJson = payload.SerializeToJson();
        var noneToken = $"{Base64UrlEncoder.Encode(noneHeaderJson)}.{Base64UrlEncoder.Encode(nonePayloadJson)}.";

        var hs256Result = await service.VerifyIdTokenAsync(hs256Token, CancellationToken.None);
        var noneResult = await service.VerifyIdTokenAsync(noneToken, CancellationToken.None);

        Assert.False(hs256Result.IsValid);
        Assert.False(hs256Result.IsServiceUnavailable);
        Assert.False(noneResult.IsValid);
        Assert.False(noneResult.IsServiceUnavailable);
        Assert.Equal(0, jwksFetchCount);
    }

    [Fact]
    public async Task VerifyIdTokenAsync_WrongRsaSignature_ReturnsInvalidClientTokenNot503()
    {
        using var trustedRsa = RSA.Create(2048);
        using var attackerRsa = RSA.Create(2048);
        var jwksJson = BuildJwksJson((TestKid, trustedRsa));

        var forgedToken = CreateSignedRs256Token(
            attackerRsa,
            TestKid,
            FixedNow,
            issuer: $"https://securetoken.google.com/{TestProjectId}",
            audience: TestProjectId,
            sub: TestUid,
            phoneNumber: "+84901234567");

        using var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(CreateJwksResponse(jwksJson)));
        using var service = new FirebaseAuthService(CreateConfig(), NullLogger<FirebaseAuthService>.Instance, new StubHostEnvironment("Staging"), handler, new FakeTimeProvider(FixedNow));

        var result = await service.VerifyIdTokenAsync(forgedToken, CancellationToken.None);

        Assert.False(result.IsValid);
        Assert.False(result.IsServiceUnavailable);
    }

    [Fact]
    public async Task VerifyIdTokenAsync_JwksFetchFailure_ReturnsServiceUnavailableTrue()
    {
        using var rsa = RSA.Create(2048);
        var token = CreateSignedRs256Token(
            rsa,
            TestKid,
            FixedNow,
            issuer: $"https://securetoken.google.com/{TestProjectId}",
            audience: TestProjectId,
            sub: TestUid,
            phoneNumber: "+84901234567");

        using var handler = new StubHttpMessageHandler((_, _) =>
            Task.FromResult(new HttpResponseMessage(HttpStatusCode.ServiceUnavailable)));
        using var service = new FirebaseAuthService(CreateConfig(), NullLogger<FirebaseAuthService>.Instance, new StubHostEnvironment("Staging"), handler, new FakeTimeProvider(FixedNow));

        var result = await service.VerifyIdTokenAsync(token, CancellationToken.None);

        Assert.False(result.IsValid);
        Assert.True(result.IsServiceUnavailable);
        Assert.Null(result.PhoneNumber);
    }

    [Fact]
    public async Task VerifyIdTokenAsync_JwksCachingRotationAndUnknownKidRateLimit_WorksDeterministically()
    {
        using var rsa1 = RSA.Create(2048);
        using var rsa2 = RSA.Create(2048);
        var clock = new FakeTimeProvider(FixedNow);
        var fetchCount = 0;
        var currentJwks = BuildJwksJson((TestKid, rsa1));

        using var handler = new StubHttpMessageHandler((_, _) =>
        {
            fetchCount++;
            return Task.FromResult(CreateJwksResponse(currentJwks, maxAgeSeconds: 600));
        });
        using var service = new FirebaseAuthService(CreateConfig(), NullLogger<FirebaseAuthService>.Instance, new StubHostEnvironment("Staging"), handler, clock);

        var token1 = CreateSignedRs256Token(rsa1, TestKid, FixedNow, $"https://securetoken.google.com/{TestProjectId}", TestProjectId, TestUid, "+84901234567");
        var res1 = await service.VerifyIdTokenAsync(token1, CancellationToken.None);
        var res1Cached = await service.VerifyIdTokenAsync(token1, CancellationToken.None);

        Assert.True(res1.IsValid);
        Assert.True(res1Cached.IsValid);
        Assert.Equal(1, fetchCount);

        // Unknown kid triggers one refresh, then rate-limits subsequent unknown kid requests during cooldown
        var unknownKidToken = CreateSignedRs256Token(rsa2, "unknown-kid", FixedNow, $"https://securetoken.google.com/{TestProjectId}", TestProjectId, TestUid, "+84901234567");
        var unknownRes1 = await service.VerifyIdTokenAsync(unknownKidToken, CancellationToken.None);
        var unknownRes2 = await service.VerifyIdTokenAsync(unknownKidToken, CancellationToken.None);

        Assert.False(unknownRes1.IsValid);
        Assert.False(unknownRes1.IsServiceUnavailable);
        Assert.False(unknownRes2.IsValid);
        Assert.False(unknownRes2.IsServiceUnavailable);
        Assert.Equal(2, fetchCount);

        // Advance past unknown-kid refresh cooldown (30s) and simulate Google key rotation
        clock.Advance(TimeSpan.FromSeconds(35));
        currentJwks = BuildJwksJson((TestKid, rsa1), (RotatedKid, rsa2));

        var rotatedToken = CreateSignedRs256Token(rsa2, RotatedKid, clock.GetUtcNow(), $"https://securetoken.google.com/{TestProjectId}", TestProjectId, TestUid, "+84901234567");
        var rotatedRes = await service.VerifyIdTokenAsync(rotatedToken, CancellationToken.None);

        Assert.True(rotatedRes.IsValid);
        Assert.Equal("+84901234567", rotatedRes.PhoneNumber);
        Assert.Equal(3, fetchCount);
    }

    [Fact]
    public void DependencyInjection_ResolvesFirebaseAuthServiceSingleton_EvenWhenHttpClientIsRegistered()
    {
        var services = new ServiceCollection();
        services.AddSingleton<IConfiguration>(CreateConfig());
        services.AddSingleton<ILogger<FirebaseAuthService>>(NullLogger<FirebaseAuthService>.Instance);
        services.AddSingleton<IHostEnvironment>(new StubHostEnvironment("Staging"));
        services.AddHttpClient();
        services.AddSingleton<IFirebaseAuthService, FirebaseAuthService>();

        using var provider = services.BuildServiceProvider(new ServiceProviderOptions { ValidateOnBuild = true, ValidateScopes = true });
        var resolved = provider.GetRequiredService<IFirebaseAuthService>();

        Assert.IsType<FirebaseAuthService>(resolved);
    }

    [Fact]
    public async Task CommandHandlers_WhenFirebaseServiceUnavailable_ThrowServiceUnavailableException_MappedToHttp503()
    {
        var unavailableAuth = new StubFixedFirebaseAuthService(
            new FirebasePhoneVerificationResult(
                false,
                null,
                null,
                "Dịch vụ xác thực Firebase tạm thời không khả dụng.",
                IsServiceUnavailable: true));

        var options = new DbContextOptionsBuilder<ApplicationDbContext>().Options;
        var tenantSvc = new DummyTenantService();
        var propSvc = new DummyPropertyService();
        await using var dbContext = new ApplicationDbContext(options, tenantSvc, propSvc);

        var verifyHandler = new VerifyPhoneFirebaseCommandHandler(
            dbContext,
            unavailableAuth,
            new CurrentUserContext(tenantSvc, propSvc),
            new PasswordHasherService(),
            CreateJwtService(),
            NullLogger<VerifyPhoneFirebaseCommandHandler>.Instance);

        var verifyEx = await Assert.ThrowsAsync<ServiceUnavailableException>(() =>
            verifyHandler.Handle(new VerifyPhoneFirebaseCommand("fake.jwt.token"), CancellationToken.None));
        Assert.Equal("ERR_FIREBASE_UNAVAILABLE", verifyEx.ErrorCode);

        var holdHandler = new CreateGuestHoldCommandHandler(
            dbContext,
            new PricingCalculator(dbContext),
            tenantSvc,
            propSvc,
            unavailableAuth);

        var holdEx = await Assert.ThrowsAsync<ServiceUnavailableException>(() =>
            holdHandler.Handle(
                new CreateGuestHoldCommand(
                    PropertySlug: "anantara-hoi-an",
                    RoomTypeId: Guid.NewGuid(),
                    RentalType: RentalType.Daily,
                    StartAtUtc: FixedNow.UtcDateTime.AddDays(1),
                    EndAtUtc: FixedNow.UtcDateTime.AddDays(2),
                    GuestName: "Test Guest",
                    GuestEmail: "guest@example.com",
                    GuestPhone: "0901234567",
                    NumberOfGuests: 2,
                    FirebaseIdToken: "fake.jwt.token"),
                CancellationToken.None));
        Assert.Equal("ERR_FIREBASE_UNAVAILABLE", holdEx.ErrorCode);

        // Verify ExceptionHandlingMiddleware maps ServiceUnavailableException to HTTP 503
        var middleware = new ExceptionHandlingMiddleware(
            next: _ => throw holdEx,
            logger: NullLogger<ExceptionHandlingMiddleware>.Instance);
        var httpContext = new DefaultHttpContext();
        using var bodyStream = new MemoryStream();
        httpContext.Response.Body = bodyStream;

        await middleware.InvokeAsync(httpContext);

        Assert.Equal(StatusCodes.Status503ServiceUnavailable, httpContext.Response.StatusCode);
        bodyStream.Seek(0, SeekOrigin.Begin);
        using var doc = await JsonDocument.ParseAsync(bodyStream);
        Assert.False(doc.RootElement.GetProperty("success").GetBoolean());
        Assert.Equal("ERR_FIREBASE_UNAVAILABLE", doc.RootElement.GetProperty("errorCode").GetString());
    }

    private static IConfiguration CreateConfig(Dictionary<string, string?>? values = null)
    {
        return new ConfigurationBuilder()
            .AddInMemoryCollection(values ?? new Dictionary<string, string?>
            {
                ["Firebase:ProjectId"] = TestProjectId
            })
            .Build();
    }

    private static IJwtService CreateJwtService()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["JwtSettings:SecretKey"] = "SuperSecretKeyForFirebaseUnitTesting1234567890!",
                ["JwtSettings:Issuer"] = "HotelSaas",
                ["JwtSettings:Audience"] = "HotelSaasClient",
                ["JwtSettings:AccessTokenExpirationMinutes"] = "60",
                ["JwtSettings:RefreshTokenExpirationDays"] = "7"
            })
            .Build();
        return new JwtService(config);
    }

    private static string BuildJwksJson(params (string Kid, RSA Rsa)[] keys)
    {
        var jwkObjects = keys.Select(entry =>
        {
            var parameters = entry.Rsa.ExportParameters(includePrivateParameters: false);
            return new
            {
                kty = "RSA",
                alg = "RS256",
                use = "sig",
                kid = entry.Kid,
                n = Base64UrlEncoder.Encode(parameters.Modulus!),
                e = Base64UrlEncoder.Encode(parameters.Exponent!)
            };
        }).ToArray();

        return JsonSerializer.Serialize(new { keys = jwkObjects });
    }

    private static HttpResponseMessage CreateJwksResponse(string jwksJson, int maxAgeSeconds = 3600)
    {
        var response = new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(jwksJson, Encoding.UTF8, "application/json")
        };
        response.Headers.CacheControl = new CacheControlHeaderValue
        {
            Public = true,
            MaxAge = TimeSpan.FromSeconds(maxAgeSeconds)
        };
        return response;
    }

    private static JwtPayload BuildStandardPayload(
        DateTimeOffset now,
        string issuer,
        string audience,
        string sub,
        string? phoneNumber,
        DateTimeOffset? issuedAtUtc = null,
        DateTimeOffset? authTimeUtc = null,
        DateTimeOffset? expiresAtUtc = null)
    {
        var iat = (issuedAtUtc ?? now.AddMinutes(-1)).ToUnixTimeSeconds();
        var authTime = (authTimeUtc ?? now.AddMinutes(-1)).ToUnixTimeSeconds();
        var exp = (expiresAtUtc ?? now.AddHours(1)).ToUnixTimeSeconds();

        var payload = new JwtPayload
        {
            [JwtRegisteredClaimNames.Iss] = issuer,
            [JwtRegisteredClaimNames.Aud] = audience,
            [JwtRegisteredClaimNames.Sub] = sub,
            ["user_id"] = sub,
            [JwtRegisteredClaimNames.Iat] = iat,
            ["auth_time"] = authTime,
            [JwtRegisteredClaimNames.Exp] = exp
        };

        if (phoneNumber != null)
        {
            payload["phone_number"] = phoneNumber;
        }

        return payload;
    }

    private static string CreateSignedRs256Token(
        RSA rsa,
        string kid,
        DateTimeOffset now,
        string issuer,
        string audience,
        string sub,
        string? phoneNumber,
        DateTimeOffset? issuedAtUtc = null,
        DateTimeOffset? authTimeUtc = null,
        DateTimeOffset? expiresAtUtc = null)
    {
        var securityKey = new RsaSecurityKey(rsa) { KeyId = kid };
        var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.RsaSha256)
        {
            CryptoProviderFactory = new CryptoProviderFactory { CacheSignatureProviders = false }
        };

        var header = new JwtHeader(credentials);
        var payload = BuildStandardPayload(now, issuer, audience, sub, phoneNumber, issuedAtUtc, authTimeUtc, expiresAtUtc);
        return new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(header, payload));
    }

    private sealed class StubHttpMessageHandler(
        Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> handler) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            => handler(request, cancellationToken);
    }

    private sealed class StubHostEnvironment(string environmentName) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;
        public string ApplicationName { get; set; } = "HotelSaas.Tests";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private sealed class FakeTimeProvider(DateTimeOffset initialUtc) : TimeProvider
    {
        private DateTimeOffset _utcNow = initialUtc;
        public override DateTimeOffset GetUtcNow() => _utcNow;
        public void Advance(TimeSpan delta) => _utcNow = _utcNow.Add(delta);
    }

    private sealed class CapturingLogger<T> : ILogger<T>
    {
        public List<(LogLevel Level, string Message)> Entries { get; } = [];

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(
            LogLevel logLevel,
            EventId eventId,
            TState state,
            Exception? exception,
            Func<TState, Exception?, string> formatter)
        {
            Entries.Add((logLevel, formatter(state, exception)));
        }
    }

    private sealed class StubFixedFirebaseAuthService(FirebasePhoneVerificationResult result) : IFirebaseAuthService
    {
        public Task<FirebasePhoneVerificationResult> VerifyIdTokenAsync(string idToken, CancellationToken cancellationToken = default)
            => Task.FromResult(result);
    }

    private sealed class DummyTenantService : ICurrentTenantService
    {
        public Guid? TenantId { get; set; }
    }

    private sealed class DummyPropertyService : ICurrentPropertyService
    {
        public Guid? PropertyId { get; set; }
        public bool IsTenantWide { get; set; } = true;
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; set; } = Array.Empty<Guid>();
        public Guid? HeaderPropertyId { get; set; }
        public Guid? TokenPropertyId { get; set; }
    }
}
