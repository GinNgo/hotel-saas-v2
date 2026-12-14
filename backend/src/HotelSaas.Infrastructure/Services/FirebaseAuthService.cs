using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using FirebaseAdmin;
using FirebaseAdmin.Auth;
using Google.Apis.Auth.OAuth2;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Utils;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;

namespace HotelSaas.Infrastructure.Services;

/// <summary>
/// Production-grade implementation of <see cref="IFirebaseAuthService"/> backed by Google Identity Platform.
/// Priority 1 uses the Firebase Admin SDK when service account credentials are configured and readable.
/// Priority 2 falls back to strict cryptographic RS256 JWT verification against Google's official Firebase public JWKS
/// endpoint so stateless ID token verification remains resilient without requiring a service account private key.
/// </summary>
public sealed class FirebaseAuthService : IFirebaseAuthService, IDisposable
{
    public const string DefaultProjectId = "hotel-saas-platform-8f7c7";
    public const string GoogleSecureTokenJwksEndpoint = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

    private static readonly TimeSpan DefaultJwksCacheDuration = TimeSpan.FromMinutes(30);
    private static readonly TimeSpan MinJwksCacheDuration = TimeSpan.FromSeconds(5);
    private static readonly TimeSpan MaxJwksCacheDuration = TimeSpan.FromHours(24);
    private static readonly TimeSpan UnknownKidRefreshCooldown = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan AdminSdkRetryCooldown = TimeSpan.FromSeconds(60);
    private static readonly TimeSpan TokenClockSkew = TimeSpan.FromMinutes(5);
    private const int MaxFirebaseUidLength = 128;

    private static readonly HttpClient SharedJwksHttpClient = new(new SocketsHttpHandler
    {
        PooledConnectionLifetime = TimeSpan.FromMinutes(2),
        AllowAutoRedirect = false
    })
    {
        Timeout = TimeSpan.FromSeconds(10)
    };

    private static readonly object AdminSdkGlobalLock = new();

    private readonly IConfiguration _configuration;
    private readonly ILogger<FirebaseAuthService> _logger;
    private readonly IHostEnvironment? _environment;
    private readonly HttpClient _jwksHttpClient;
    private readonly bool _ownsJwksHttpClient;
    private readonly TimeProvider _timeProvider;
    private readonly bool _allowEnvironmentCredentialFallback;
    private readonly string _projectId;

    private readonly SemaphoreSlim _jwksLock = new(1, 1);
    private volatile JwksCacheSnapshot? _jwksCache;
    private DateTimeOffset _lastUnknownKidRefreshAtUtc = DateTimeOffset.MinValue;

    private readonly object _instanceAdminSdkLock = new();
    private volatile FirebaseApp? _firebaseApp;
    private DateTimeOffset _lastAdminSdkAttemptAtUtc = DateTimeOffset.MinValue;
    private bool _hasAttemptedAdminSdkInit;
    private bool _disposed;

    [ActivatorUtilitiesConstructor]
    public FirebaseAuthService(
        IConfiguration configuration,
        ILogger<FirebaseAuthService> logger,
        IHostEnvironment? environment = null)
        : this(
            configuration,
            logger,
            environment,
            jwksHttpMessageHandler: null,
            timeProvider: null,
            allowEnvironmentCredentialFallback: true)
    {
    }

    public FirebaseAuthService(
        IConfiguration configuration,
        ILogger<FirebaseAuthService> logger,
        IHostEnvironment? environment,
        HttpMessageHandler? jwksHttpMessageHandler,
        TimeProvider? timeProvider = null,
        bool allowEnvironmentCredentialFallback = false)
    {
        _configuration = configuration ?? throw new ArgumentNullException(nameof(configuration));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        _environment = environment;
        _timeProvider = timeProvider ?? TimeProvider.System;
        _allowEnvironmentCredentialFallback = allowEnvironmentCredentialFallback;

        if (jwksHttpMessageHandler != null)
        {
            _jwksHttpClient = new HttpClient(jwksHttpMessageHandler, disposeHandler: false)
            {
                Timeout = TimeSpan.FromSeconds(10)
            };
            _ownsJwksHttpClient = true;
        }
        else
        {
            _jwksHttpClient = SharedJwksHttpClient;
            _ownsJwksHttpClient = false;
        }

        _projectId = ResolveProjectId();
        TryEnsureAdminSdkInitialized(isStartupAttempt: true);
    }

    public void Dispose()
    {
        if (_disposed)
        {
            return;
        }

        _disposed = true;
        _jwksLock.Dispose();
        if (_ownsJwksHttpClient)
        {
            _jwksHttpClient.Dispose();
        }
    }

    public async Task<FirebasePhoneVerificationResult> VerifyIdTokenAsync(
        string idToken,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(idToken))
        {
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực (idToken) không được để trống.");
        }

#if DEBUG
        // ── 1. Dev / Mock Sandbox Token (For offline unit tests, load tests, or local verification in non-Prod) ──
        if (idToken.StartsWith("dev-mock-token:", StringComparison.OrdinalIgnoreCase))
        {
            var envName = _environment?.EnvironmentName ?? Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT");
            var isDisallowedEnvironment = _environment == null ||
                                          _environment.IsProduction() ||
                                          _environment.IsStaging() ||
                                          (!_environment.IsDevelopment() && !_environment.IsEnvironment("Testing")) ||
                                          string.Equals(envName, "Production", StringComparison.OrdinalIgnoreCase) ||
                                          string.Equals(envName, "Staging", StringComparison.OrdinalIgnoreCase);

            if (isDisallowedEnvironment)
            {
                _logger.LogWarning("Rejected sandbox dev-mock-token in {Environment} environment.", envName ?? "Production");
                return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực thử nghiệm (dev-mock-token) bị từ chối trên môi trường Production.");
            }

            var raw = idToken.Substring("dev-mock-token:".Length).Trim();
            var phone = !string.IsNullOrWhiteSpace(raw) ? PhoneNumberNormalizer.Normalize(raw) : "+84901234567";
            var mockUid = $"mock-uid-{Math.Abs(phone.GetHashCode())}";

            _logger.LogInformation("Sandbox Phone Verification accepted for mock phone: {Phone}", MaskPhone(phone));
            return new FirebasePhoneVerificationResult(true, phone, mockUid);
        }
#else
        if (idToken.StartsWith("dev-mock-token:", StringComparison.OrdinalIgnoreCase))
        {
            _logger.LogWarning("Rejected sandbox dev-mock-token in Release build.");
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực thử nghiệm (dev-mock-token) bị từ chối trên môi trường Production.");
        }
#endif

        // ── 2. Priority 1: Firebase Admin SDK (when service account credentials are configured & readable) ──
        var adminApp = TryEnsureAdminSdkInitialized(isStartupAttempt: false);
        if (adminApp != null)
        {
            return await VerifyIdTokenWithAdminSdkAsync(adminApp, idToken, cancellationToken);
        }

        // ── 3. Priority 2: Official Google Firebase Public JWKS RS256 Verification ──
        return await VerifyIdTokenWithPublicJwksAsync(idToken, cancellationToken);
    }

    private string ResolveProjectId()
    {
        var configured = _configuration["Firebase:ProjectId"];
        if (!string.IsNullOrWhiteSpace(configured))
        {
            return configured.Trim();
        }

        if (_allowEnvironmentCredentialFallback)
        {
            var envProjectId = Environment.GetEnvironmentVariable("FIREBASE_PROJECT_ID");
            if (!string.IsNullOrWhiteSpace(envProjectId))
            {
                return envProjectId.Trim();
            }
        }

        return DefaultProjectId;
    }

    private (string? ConfiguredPath, string? ResolvedPath, string? CredentialsJson) ResolveConfiguredCredentials()
    {
        var configuredPath = _configuration["Firebase:CredentialsPath"]
            ?? _configuration["FIREBASE_CONFIG_PATH"];

        if (string.IsNullOrWhiteSpace(configuredPath) && _allowEnvironmentCredentialFallback)
        {
            configuredPath = Environment.GetEnvironmentVariable("FIREBASE_CONFIG_PATH")
                ?? Environment.GetEnvironmentVariable("GOOGLE_APPLICATION_CREDENTIALS");
        }

        var resolvedPath = configuredPath;
        if (_allowEnvironmentCredentialFallback &&
            (string.IsNullOrWhiteSpace(resolvedPath) || !File.Exists(resolvedPath)))
        {
            var localSecret = Path.Combine(Directory.GetCurrentDirectory(), "secrets", "firebase-adminsdk.json");
            if (File.Exists(localSecret))
            {
                resolvedPath = localSecret;
            }
        }

        var credentialsJson = _configuration["Firebase:CredentialsJson"];
        if (string.IsNullOrWhiteSpace(credentialsJson) && _allowEnvironmentCredentialFallback)
        {
            credentialsJson = Environment.GetEnvironmentVariable("FIREBASE_CREDENTIALS_JSON");
        }

        return (
            string.IsNullOrWhiteSpace(configuredPath) ? null : configuredPath.Trim(),
            string.IsNullOrWhiteSpace(resolvedPath) ? null : resolvedPath.Trim(),
            string.IsNullOrWhiteSpace(credentialsJson) ? null : credentialsJson.Trim());
    }

    private bool IsStrictEnvironment()
    {
        if (_environment != null)
        {
            return _environment.IsProduction() ||
                   _environment.IsStaging() ||
                   (!_environment.IsDevelopment() && !_environment.IsEnvironment("Testing"));
        }

        var envName = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT");
        return string.IsNullOrWhiteSpace(envName) ||
               string.Equals(envName, "Production", StringComparison.OrdinalIgnoreCase) ||
               string.Equals(envName, "Staging", StringComparison.OrdinalIgnoreCase);
    }

    private FirebaseApp? TryEnsureAdminSdkInitialized(bool isStartupAttempt)
    {
        if (_firebaseApp != null)
        {
            return _firebaseApp;
        }

        lock (_instanceAdminSdkLock)
        {
            if (_firebaseApp != null)
            {
                return _firebaseApp;
            }

            var now = _timeProvider.GetUtcNow();
            if (!isStartupAttempt && _hasAttemptedAdminSdkInit && now - _lastAdminSdkAttemptAtUtc < AdminSdkRetryCooldown)
            {
                return null;
            }

            _hasAttemptedAdminSdkInit = true;
            _lastAdminSdkAttemptAtUtc = now;

            var (configuredPath, resolvedPath, credentialsJson) = ResolveConfiguredCredentials();

            if (!string.IsNullOrWhiteSpace(configuredPath) && !File.Exists(configuredPath))
            {
                LogCredentialInitFailure(
                    "Configured Firebase credentials file was not found at path {Path} for project {ProjectId}. Falling back to Google public JWKS RS256 verification.",
                    configuredPath,
                    _projectId);
            }

            var hasFileCredential = !string.IsNullOrWhiteSpace(resolvedPath) && File.Exists(resolvedPath);
            var hasJsonCredential = !string.IsNullOrWhiteSpace(credentialsJson);

            if (!hasFileCredential && !hasJsonCredential)
            {
                if (isStartupAttempt)
                {
                    _logger.LogInformation(
                        "Firebase Admin SDK credentials are not configured for project {ProjectId}. Using Google public JWKS RS256 verification.",
                        _projectId);
                }

                return null;
            }

            lock (AdminSdkGlobalLock)
            {
                var existingApp = TryGetMatchingExistingFirebaseApp();
                if (existingApp != null)
                {
                    _firebaseApp = existingApp;
                    return _firebaseApp;
                }

                GoogleCredential? credential = null;
                if (hasFileCredential)
                {
                    try
                    {
                        _logger.LogInformation("Initializing FirebaseApp from credentials path: {Path}", resolvedPath);
#pragma warning disable CS0618 // GoogleCredential.FromFile deprecation transition in Google.Apis.Auth
                        credential = GoogleCredential.FromFile(resolvedPath!);
#pragma warning restore CS0618
                    }
                    catch (Exception ex)
                    {
                        LogCredentialInitFailure(
                            "Failed to load Firebase credentials from path {Path} ({ExceptionType}) for project {ProjectId}. Falling back to Google public JWKS RS256 verification.",
                            resolvedPath!,
                            ex.GetType().Name,
                            _projectId);
                    }
                }

                if (credential == null && hasJsonCredential)
                {
                    try
                    {
                        _logger.LogInformation("Initializing FirebaseApp from inline credentials JSON for project {ProjectId}", _projectId);
#pragma warning disable CS0618 // GoogleCredential.FromJson deprecation transition in Google.Apis.Auth
                        credential = GoogleCredential.FromJson(credentialsJson!);
#pragma warning restore CS0618
                    }
                    catch (Exception ex)
                    {
                        LogCredentialInitFailure(
                            "Failed to load Firebase inline credentials JSON ({ExceptionType}) for project {ProjectId}. Falling back to Google public JWKS RS256 verification.",
                            ex.GetType().Name,
                            _projectId);
                    }
                }

                if (credential == null)
                {
                    return null;
                }

                try
                {
                    var options = new AppOptions
                    {
                        Credential = credential,
                        ProjectId = _projectId
                    };

                    if (FirebaseApp.DefaultInstance == null)
                    {
                        _firebaseApp = FirebaseApp.Create(options);
                    }
                    else
                    {
                        var appName = GetNamedAppName();
                        _firebaseApp = FirebaseApp.GetInstance(appName) ?? FirebaseApp.Create(options, appName);
                    }

                    _logger.LogInformation("FirebaseApp initialized successfully.");
                    return _firebaseApp;
                }
                catch (Exception ex)
                {
                    LogCredentialInitFailure(
                        "Failed to create FirebaseApp ({ExceptionType}) for project {ProjectId}. Falling back to Google public JWKS RS256 verification.",
                        ex.GetType().Name,
                        _projectId);
                    return null;
                }
            }
        }
    }

    private FirebaseApp? TryGetMatchingExistingFirebaseApp()
    {
        if (FirebaseApp.DefaultInstance != null &&
            string.Equals(FirebaseApp.DefaultInstance.Options?.ProjectId, _projectId, StringComparison.Ordinal))
        {
            return FirebaseApp.DefaultInstance;
        }

        var namedApp = FirebaseApp.GetInstance(GetNamedAppName());
        if (namedApp != null &&
            string.Equals(namedApp.Options?.ProjectId, _projectId, StringComparison.Ordinal))
        {
            return namedApp;
        }

        return null;
    }

    private string GetNamedAppName() => $"hotelsaas-firebase-{_projectId}";

    private void LogCredentialInitFailure(string messageTemplate, params object[] args)
    {
        if (IsStrictEnvironment())
        {
            _logger.LogError(messageTemplate, args);
        }
        else
        {
            _logger.LogWarning(messageTemplate, args);
        }
    }

    private async Task<FirebasePhoneVerificationResult> VerifyIdTokenWithAdminSdkAsync(
        FirebaseApp adminApp,
        string idToken,
        CancellationToken cancellationToken)
    {
        try
        {
            var auth = FirebaseAuth.GetAuth(adminApp);
            FirebaseToken decodedToken = await auth.VerifyIdTokenAsync(idToken, cancellationToken);

            if (decodedToken == null || string.IsNullOrWhiteSpace(decodedToken.Uid))
            {
                return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase không hợp lệ hoặc đã hết hạn.");
            }

            if (!decodedToken.Claims.TryGetValue("phone_number", out var phoneObj) ||
                phoneObj is not string phoneNumber ||
                string.IsNullOrWhiteSpace(phoneNumber))
            {
                _logger.LogWarning("Firebase token verified for UID {Uid} but missing phone_number claim.", decodedToken.Uid);
                return new FirebasePhoneVerificationResult(false, null, decodedToken.Uid, "Mã xác thực không chứa thông tin số điện thoại được chứng thực.");
            }

            var normalizedPhone = PhoneNumberNormalizer.Normalize(phoneNumber);
            _logger.LogInformation(
                "Successfully verified Firebase phone token for UID {Uid} via Admin SDK (Phone: {Phone})",
                decodedToken.Uid,
                MaskPhone(normalizedPhone));

            return new FirebasePhoneVerificationResult(true, normalizedPhone, decodedToken.Uid);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (FirebaseAuthException ex) when (IsAdminSdkUnavailableError(ex))
        {
            _logger.LogError(
                ex,
                "Firebase Admin SDK temporarily unavailable during token verification ({AuthErrorCode}/{ErrorCode}).",
                ex.AuthErrorCode,
                ex.ErrorCode);
            return new FirebasePhoneVerificationResult(
                false,
                null,
                null,
                "Dịch vụ xác thực Firebase tạm thời không khả dụng. Vui lòng thử lại sau.",
                IsServiceUnavailable: true);
        }
        catch (FirebaseAuthException ex)
        {
            _logger.LogWarning(ex, "FirebaseAuthException during token verification: {AuthErrorCode}", ex.AuthErrorCode);
            return new FirebasePhoneVerificationResult(false, null, null, $"Xác thực Firebase thất bại: {ex.Message}");
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "HTTP failure during Firebase Admin SDK token verification.");
            return new FirebasePhoneVerificationResult(
                false,
                null,
                null,
                "Dịch vụ xác thực Firebase tạm thời không khả dụng. Vui lòng thử lại sau.",
                IsServiceUnavailable: true);
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogError(ex, "Timeout during Firebase Admin SDK token verification.");
            return new FirebasePhoneVerificationResult(
                false,
                null,
                null,
                "Dịch vụ xác thực Firebase tạm thời không khả dụng. Vui lòng thử lại sau.",
                IsServiceUnavailable: true);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Malformed Firebase token rejected by Admin SDK.");
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase không hợp lệ hoặc đã hết hạn.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error during Firebase Admin SDK token verification ({ExceptionType}).", ex.GetType().Name);
            return new FirebasePhoneVerificationResult(
                false,
                null,
                null,
                "Dịch vụ xác thực Firebase tạm thời không khả dụng. Vui lòng thử lại sau.",
                IsServiceUnavailable: true);
        }
    }

    private static bool IsAdminSdkUnavailableError(FirebaseAuthException ex)
    {
        return ex.AuthErrorCode == AuthErrorCode.CertificateFetchFailed ||
               ex.ErrorCode == ErrorCode.Unavailable ||
               ex.ErrorCode == ErrorCode.DeadlineExceeded;
    }

    private async Task<FirebasePhoneVerificationResult> VerifyIdTokenWithPublicJwksAsync(
        string idToken,
        CancellationToken cancellationToken)
    {
        if (CountDots(idToken) != 2)
        {
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase không đúng định dạng JWT.");
        }

        var tokenHandler = new JwtSecurityTokenHandler { MapInboundClaims = false };
        if (!tokenHandler.CanReadToken(idToken))
        {
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase không đúng định dạng JWT.");
        }

        JwtSecurityToken unverifiedToken;
        try
        {
            unverifiedToken = tokenHandler.ReadJwtToken(idToken);
        }
        catch (Exception ex) when (ex is ArgumentException or SecurityTokenException)
        {
            _logger.LogWarning(ex, "Rejected unreadable Firebase JWT token.");
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase không hợp lệ hoặc đã hết hạn.");
        }

        if (string.IsNullOrWhiteSpace(unverifiedToken.RawSignature) ||
            !string.Equals(unverifiedToken.Header.Alg, SecurityAlgorithms.RsaSha256, StringComparison.Ordinal))
        {
            _logger.LogWarning("Rejected Firebase JWT with unsupported algorithm: {Algorithm}", unverifiedToken.Header.Alg ?? "(missing)");
            return new FirebasePhoneVerificationResult(false, null, null, "Thuật toán chữ ký của mã xác thực Firebase không hợp lệ.");
        }

        var kid = unverifiedToken.Header.Kid;
        if (string.IsNullOrWhiteSpace(kid))
        {
            _logger.LogWarning("Rejected Firebase JWT missing key identifier (kid) header.");
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase thiếu thông tin khóa ký (kid).");
        }

        IReadOnlyList<SecurityKey> matchingKeys;
        try
        {
            matchingKeys = await GetSigningKeysForKidAsync(kid, cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (JwksUnavailableException ex)
        {
            _logger.LogError(ex, "Google Firebase public JWKS endpoint is unavailable for project {ProjectId}.", _projectId);
            return new FirebasePhoneVerificationResult(
                false,
                null,
                null,
                "Dịch vụ xác thực Firebase tạm thời không khả dụng. Vui lòng thử lại sau.",
                IsServiceUnavailable: true);
        }

        if (matchingKeys.Count == 0)
        {
            _logger.LogWarning("Rejected Firebase JWT whose kid {Kid} does not match Google public signing keys.", kid);
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase không hợp lệ hoặc khóa ký không được công nhận.");
        }

        var expectedIssuer = $"https://securetoken.google.com/{_projectId}";
        var validationParameters = new TokenValidationParameters
        {
            RequireSignedTokens = true,
            RequireExpirationTime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKeys = matchingKeys,
            ValidAlgorithms = [SecurityAlgorithms.RsaSha256],
            ValidateIssuer = true,
            ValidIssuer = expectedIssuer,
            ValidateAudience = true,
            ValidAudience = _projectId,
            ValidateLifetime = true,
            ClockSkew = TokenClockSkew,
            LifetimeValidator = (notBefore, expires, _, parameters) =>
            {
                var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
                var skew = parameters.ClockSkew;

                if (!expires.HasValue || expires.Value <= utcNow - skew)
                {
                    return false;
                }

                if (notBefore.HasValue && notBefore.Value > utcNow + skew)
                {
                    return false;
                }

                return true;
            }
        };

        JwtSecurityToken validatedJwt;
        try
        {
            tokenHandler.ValidateToken(idToken, validationParameters, out var validatedToken);
            if (validatedToken is not JwtSecurityToken jwt ||
                !string.Equals(jwt.Header.Alg, SecurityAlgorithms.RsaSha256, StringComparison.Ordinal))
            {
                return new FirebasePhoneVerificationResult(false, null, null, "Thuật toán chữ ký của mã xác thực Firebase không hợp lệ.");
            }

            validatedJwt = jwt;
        }
        catch (SecurityTokenExpiredException ex)
        {
            _logger.LogWarning(ex, "Rejected expired Firebase JWT token.");
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase đã hết hạn. Vui lòng xác thực lại OTP.");
        }
        catch (SecurityTokenException ex)
        {
            _logger.LogWarning(ex, "Rejected invalid Firebase JWT token: {ExceptionType}", ex.GetType().Name);
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase không hợp lệ hoặc đã hết hạn.");
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Rejected malformed Firebase JWT token during cryptographic validation.");
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase không hợp lệ hoặc đã hết hạn.");
        }

        var maxAllowedTimestamp = _timeProvider.GetUtcNow().ToUnixTimeSeconds() + (long)TokenClockSkew.TotalSeconds;

        if (!TryGetUnixTimestampClaim(validatedJwt.Payload, JwtRegisteredClaimNames.Iat, out var iatSeconds) ||
            iatSeconds > maxAllowedTimestamp)
        {
            _logger.LogWarning("Rejected Firebase JWT with invalid or future iat claim.");
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase có thời điểm phát hành (iat) không hợp lệ.");
        }

        if (!TryGetUnixTimestampClaim(validatedJwt.Payload, "auth_time", out var authTimeSeconds) ||
            authTimeSeconds > maxAllowedTimestamp)
        {
            _logger.LogWarning("Rejected Firebase JWT with invalid or future auth_time claim.");
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase có thời điểm xác thực (auth_time) không hợp lệ.");
        }

        if (!TryGetStringClaim(validatedJwt.Payload, JwtRegisteredClaimNames.Sub, out var uid) ||
            string.IsNullOrWhiteSpace(uid) ||
            uid.Length > MaxFirebaseUidLength)
        {
            _logger.LogWarning("Rejected Firebase JWT with missing or invalid sub claim.");
            return new FirebasePhoneVerificationResult(false, null, null, "Mã xác thực Firebase không chứa định danh người dùng (sub) hợp lệ.");
        }

        if (!TryGetStringClaim(validatedJwt.Payload, "phone_number", out var phoneNumber) ||
            string.IsNullOrWhiteSpace(phoneNumber))
        {
            _logger.LogWarning("Firebase token verified for UID {Uid} via Google JWKS but missing phone_number claim.", uid);
            return new FirebasePhoneVerificationResult(false, null, uid, "Mã xác thực không chứa thông tin số điện thoại được chứng thực.");
        }

        var normalizedPhone = PhoneNumberNormalizer.Normalize(phoneNumber);
        _logger.LogInformation(
            "Successfully verified Firebase phone token for UID {Uid} via Google JWKS (Phone: {Phone})",
            uid,
            MaskPhone(normalizedPhone));

        return new FirebasePhoneVerificationResult(true, normalizedPhone, uid);
    }

    private async Task<IReadOnlyList<SecurityKey>> GetSigningKeysForKidAsync(
        string kid,
        CancellationToken cancellationToken)
    {
        var now = _timeProvider.GetUtcNow();
        var snapshot = _jwksCache;
        if (snapshot != null && now < snapshot.ExpiresAtUtc && snapshot.Keys.Count > 0)
        {
            var fastMatches = FilterKeysByKid(snapshot.Keys, kid);
            if (fastMatches.Count > 0)
            {
                return fastMatches;
            }
        }

        await _jwksLock.WaitAsync(cancellationToken);
        try
        {
            now = _timeProvider.GetUtcNow();
            snapshot = _jwksCache;
            var isCacheFresh = snapshot != null && now < snapshot.ExpiresAtUtc && snapshot.Keys.Count > 0;
            if (isCacheFresh)
            {
                var matches = FilterKeysByKid(snapshot!.Keys, kid);
                if (matches.Count > 0)
                {
                    return matches;
                }

                if (now - _lastUnknownKidRefreshAtUtc < UnknownKidRefreshCooldown)
                {
                    return Array.Empty<SecurityKey>();
                }

                _lastUnknownKidRefreshAtUtc = now;
            }

            snapshot = await RefreshJwksCacheLockedAsync(now, cancellationToken);
            return FilterKeysByKid(snapshot.Keys, kid);
        }
        finally
        {
            _jwksLock.Release();
        }
    }

    private async Task<JwksCacheSnapshot> RefreshJwksCacheLockedAsync(DateTimeOffset now, CancellationToken cancellationToken)
    {
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, GoogleSecureTokenJwksEndpoint);
            using var response = await _jwksHttpClient.SendAsync(request, HttpCompletionOption.ResponseContentRead, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                throw new JwksUnavailableException($"Google Firebase JWKS endpoint returned HTTP {(int)response.StatusCode}.");
            }

            var jwksJson = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(jwksJson))
            {
                throw new JwksUnavailableException("Google Firebase JWKS response body was empty.");
            }

            JsonWebKeySet keySet;
            try
            {
                keySet = new JsonWebKeySet(jwksJson);
            }
            catch (Exception ex)
            {
                throw new JwksUnavailableException("Failed to parse Google Firebase JWKS JSON payload.", ex);
            }

            var rsaSigningKeys = keySet.Keys
                .Where(k =>
                    string.Equals(k.Kty, JsonWebAlgorithmsKeyTypes.RSA, StringComparison.Ordinal) &&
                    (string.IsNullOrEmpty(k.Use) || string.Equals(k.Use, JsonWebKeyUseNames.Sig, StringComparison.Ordinal)) &&
                    (string.IsNullOrEmpty(k.Alg) || string.Equals(k.Alg, SecurityAlgorithms.RsaSha256, StringComparison.Ordinal)) &&
                    !string.IsNullOrWhiteSpace(k.Kid) &&
                    !string.IsNullOrWhiteSpace(k.N) &&
                    !string.IsNullOrWhiteSpace(k.E))
                .Cast<SecurityKey>()
                .ToArray();

            if (rsaSigningKeys.Length == 0)
            {
                throw new JwksUnavailableException("Google Firebase JWKS payload did not contain any usable RSA signing keys.");
            }

            var cacheDuration = ResolveJwksCacheDuration(response);
            var snapshot = new JwksCacheSnapshot(rsaSigningKeys, now.Add(cacheDuration));
            _jwksCache = snapshot;
            return snapshot;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (JwksUnavailableException)
        {
            throw;
        }
        catch (Exception ex)
        {
            throw new JwksUnavailableException("Failed to fetch Google Firebase public signing keys.", ex);
        }
    }

    private static TimeSpan ResolveJwksCacheDuration(HttpResponseMessage response)
    {
        var cacheControl = response.Headers.CacheControl;
        if (cacheControl is { NoCache: true } or { NoStore: true })
        {
            return MinJwksCacheDuration;
        }

        var duration = DefaultJwksCacheDuration;
        if (cacheControl?.MaxAge is { } maxAge && maxAge > TimeSpan.Zero)
        {
            duration = maxAge;
        }

        if (response.Headers.Age is { } age && age > TimeSpan.Zero)
        {
            duration = duration > age ? duration - age : MinJwksCacheDuration;
        }

        if (duration < MinJwksCacheDuration)
        {
            return MinJwksCacheDuration;
        }

        if (duration > MaxJwksCacheDuration)
        {
            return MaxJwksCacheDuration;
        }

        return duration;
    }

    private static IReadOnlyList<SecurityKey> FilterKeysByKid(IReadOnlyList<SecurityKey> keys, string kid)
    {
        var matches = new List<SecurityKey>(1);
        for (var i = 0; i < keys.Count; i++)
        {
            if (string.Equals(keys[i].KeyId, kid, StringComparison.Ordinal))
            {
                matches.Add(keys[i]);
            }
        }

        return matches;
    }

    private static int CountDots(string value)
    {
        var count = 0;
        for (var i = 0; i < value.Length; i++)
        {
            if (value[i] == '.')
            {
                count++;
            }
        }

        return count;
    }

    private static bool TryGetUnixTimestampClaim(JwtPayload payload, string claimName, out long unixSeconds)
    {
        unixSeconds = 0;
        if (!payload.TryGetValue(claimName, out var rawValue) || rawValue is null)
        {
            return false;
        }

        switch (rawValue)
        {
            case long l:
                unixSeconds = l;
                return l > 0;
            case int i:
                unixSeconds = i;
                return i > 0;
            case double d when !double.IsNaN(d) && !double.IsInfinity(d) && d > 0 && d <= long.MaxValue:
                unixSeconds = (long)Math.Floor(d);
                return unixSeconds > 0;
            case decimal dec when dec > 0 && dec <= long.MaxValue:
                unixSeconds = (long)Math.Floor(dec);
                return unixSeconds > 0;
            case JsonElement je when je.ValueKind == JsonValueKind.Number:
                if (je.TryGetInt64(out var jl))
                {
                    unixSeconds = jl;
                    return jl > 0;
                }

                if (je.TryGetDouble(out var jd) && !double.IsNaN(jd) && !double.IsInfinity(jd) && jd > 0 && jd <= long.MaxValue)
                {
                    unixSeconds = (long)Math.Floor(jd);
                    return unixSeconds > 0;
                }

                return false;
            default:
                return false;
        }
    }

    private static bool TryGetStringClaim(JwtPayload payload, string claimName, out string value)
    {
        value = string.Empty;
        if (!payload.TryGetValue(claimName, out var rawValue) || rawValue is null)
        {
            return false;
        }

        switch (rawValue)
        {
            case string s:
                value = s;
                return true;
            case JsonElement je when je.ValueKind == JsonValueKind.String:
                value = je.GetString() ?? string.Empty;
                return true;
            default:
                return false;
        }
    }

    private static string MaskPhone(string phone)
    {
        if (string.IsNullOrWhiteSpace(phone) || phone.Length <= 4)
        {
            return "****";
        }

        return $"***{phone[^4..]}";
    }

    private sealed record JwksCacheSnapshot(IReadOnlyList<SecurityKey> Keys, DateTimeOffset ExpiresAtUtc);

    private sealed class JwksUnavailableException : Exception
    {
        public JwksUnavailableException(string message, Exception? innerException = null)
            : base(message, innerException)
        {
        }
    }
}
