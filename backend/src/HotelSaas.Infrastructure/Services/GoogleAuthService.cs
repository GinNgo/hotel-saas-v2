using System;
using System.Threading;
using System.Threading.Tasks;
using FirebaseAdmin;
using FirebaseAdmin.Auth;
using Google.Apis.Auth;
using HotelSaas.Application.Common.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace HotelSaas.Infrastructure.Services;

/// <summary>
/// Production-grade implementation of <see cref="IGoogleAuthService"/> supporting Google Identity Services (GSI)
/// and Firebase Google Provider tokens with sandbox/mock mode for test automation.
/// </summary>
public sealed class GoogleAuthService : IGoogleAuthService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<GoogleAuthService> _logger;
    private readonly IHostEnvironment? _environment;
    private readonly IFirebaseAuthService? _firebaseAuthService;

    public GoogleAuthService(
        IConfiguration configuration,
        ILogger<GoogleAuthService> logger,
        IHostEnvironment? environment = null,
        IFirebaseAuthService? firebaseAuthService = null)
    {
        _configuration = configuration ?? throw new ArgumentNullException(nameof(configuration));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        _environment = environment;
        _firebaseAuthService = firebaseAuthService;
    }

    public async Task<GoogleTokenVerificationResult> VerifyGoogleTokenAsync(string idToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(idToken))
        {
            return new GoogleTokenVerificationResult(false, null, null, null, null, "Mã xác thực Google (IdToken) không được để trống.");
        }

#if DEBUG
        // ── 1. Dev / Mock Sandbox Token (For offline unit tests, load tests, or automated verification in Development only) ──
        var isNonProd = _environment == null ||
                        _environment.IsDevelopment() ||
                        _environment.IsEnvironment("Testing") ||
                        string.Equals(Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT"), "Development", StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT"), "Testing", StringComparison.OrdinalIgnoreCase);

        if (isNonProd &&
            (idToken.StartsWith("dev-mock-google-token:", StringComparison.OrdinalIgnoreCase) ||
             idToken.Equals("dev-mock-google-token", StringComparison.OrdinalIgnoreCase)))
        {
            string email = "alex.luxury@gmail.com";
            string fullName = "Alex Luxury Guest";

            if (idToken.Contains(':'))
            {
                var parts = idToken.Split(':', 3);
                if (parts.Length >= 2 && !string.IsNullOrWhiteSpace(parts[1]))
                {
                    email = parts[1].Trim().ToLowerInvariant();
                }
                if (parts.Length >= 3 && !string.IsNullOrWhiteSpace(parts[2]))
                {
                    fullName = parts[2].Trim();
                }
                else
                {
                    fullName = email.Split('@')[0];
                }
            }

            var mockSub = $"google-mock-{Math.Abs(email.GetHashCode())}";
            const string? mockAvatar = null;

            _logger.LogInformation("Sandbox Google OAuth accepted for mock user: {Email}", email);
            return new GoogleTokenVerificationResult(true, mockSub, email, fullName, mockAvatar);
        }
#endif

        // ── 2. Standard Google Identity Services (GSI) / OAuth2 Token Verification ──
        try
        {
            var googleClientId = _configuration["Authentication:Google:ClientId"]
                ?? _configuration["Google:ClientId"]
                ?? Environment.GetEnvironmentVariable("GOOGLE_CLIENT_ID");

            // An email match can link a staff account. Require a verified address and the configured audience.
            var payload = string.IsNullOrWhiteSpace(googleClientId)
                ? null
                : await GoogleJsonWebSignature.ValidateAsync(idToken,
                    new GoogleJsonWebSignature.ValidationSettings { Audience = new[] { googleClientId.Trim() } });
            if (payload is { EmailVerified: true } && !string.IsNullOrWhiteSpace(payload.Subject) && !string.IsNullOrWhiteSpace(payload.Email))
            {
                _logger.LogInformation("Successfully verified Google ID Token for user: {Email} (Sub: {Sub})", payload.Email, payload.Subject);
                return new GoogleTokenVerificationResult(
                    true,
                    payload.Subject,
                    payload.Email,
                    payload.Name,
                    payload.Picture);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "GoogleJsonWebSignature validation failed: {Message}. Attempting Firebase Auth fallback.", ex.Message);
        }

        // ── 3. Graceful Fallback: Firebase ID Token with Google Provider ──
        try
        {
            // Ensure FirebaseAuthService DI instance has initialized FirebaseApp on cold boot when available
            _ = _firebaseAuthService;
            var projectId = _configuration["Firebase:ProjectId"]
                ?? Environment.GetEnvironmentVariable("FIREBASE_PROJECT_ID")
                ?? FirebaseAuthService.DefaultProjectId;
            var firebaseApp = FirebaseApp.DefaultInstance
                ?? FirebaseApp.GetInstance($"hotelsaas-firebase-{projectId.Trim()}");

            if (firebaseApp != null)
            {
                var auth = FirebaseAuth.GetAuth(firebaseApp);
                var decodedToken = await auth.VerifyIdTokenAsync(idToken, cancellationToken);
                if (decodedToken != null &&
                    decodedToken.Claims.TryGetValue("email_verified", out var verified) && verified is true &&
                    decodedToken.Claims.TryGetValue("firebase", out var providerData) &&
                    IsGoogleProvider(providerData))
                {
                    var email = decodedToken.Claims.TryGetValue("email", out var eObj) ? eObj?.ToString() : null;
                    var name = decodedToken.Claims.TryGetValue("name", out var nObj) ? nObj?.ToString() : null;
                    var picture = decodedToken.Claims.TryGetValue("picture", out var pObj) ? pObj?.ToString() : null;

                    if (!string.IsNullOrWhiteSpace(email))
                    {
                        _logger.LogInformation("Successfully verified Firebase Google ID Token for: {Email}", email);
                        return new GoogleTokenVerificationResult(true, decodedToken.Uid, email, name, picture);
                    }
                }
            }
        }
        catch (Exception fEx)
        {
            _logger.LogWarning(fEx, "Firebase token verification fallback failed: {Message}", fEx.Message);
        }

        return new GoogleTokenVerificationResult(false, null, null, null, null, "Mã xác thực Google không hợp lệ hoặc đã hết hạn.");
    }

    // Firebase Admin can expose nested claims as a JSON object or a dictionary.
    private static bool IsGoogleProvider(object? firebase) => firebase switch
    {
        Newtonsoft.Json.Linq.JObject json => (string?)json["sign_in_provider"] == "google.com",
        IReadOnlyDictionary<string, object> claims =>
            claims.TryGetValue("sign_in_provider", out var value) && value is "google.com",
        _ => false
    };
}
