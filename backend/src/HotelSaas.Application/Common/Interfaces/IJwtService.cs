using System.Security.Claims;

namespace HotelSaas.Application.Common.Interfaces;

/// <summary>
/// Service for generating and validating JWT access tokens and refresh tokens.
/// </summary>
public interface IJwtService
{
    /// <summary>Signed absolute session deadline (Unix seconds), carried across property changes.</summary>
    const string SessionExpiryClaim = "session_exp";

    /// <summary>
    /// Generates a signed JWT access token and a cryptographic refresh token.
    /// </summary>
    (string accessToken, string refreshToken, DateTime expiresAtUtc) GenerateTokens(
        Guid userId,
        string email,
        string fullName,
        string globalRole,
        Guid? tenantId,
        IReadOnlyList<string>? permissions,
        Guid? propertyId = null,
        string? scope = null,
        string? staffRole = null,
        DateTime? sessionExpiresAtUtc = null);

    /// <summary>
    /// Generates a new cryptographic refresh token.
    /// </summary>
    string GenerateRefreshToken();

    /// <summary>
    /// Returns the configured refresh token expiration in days.
    /// </summary>
    int GetRefreshTokenExpirationDays();

    /// <summary>
    /// Validates an expired JWT access token and returns its claims principal.
    /// </summary>
    ClaimsPrincipal GetPrincipalFromExpiredToken(string token);

    /// <summary>
    /// Generates a signed verification token for email confirmation.
    /// </summary>
    string GenerateEmailVerificationToken(Guid userId, string email, TimeSpan validity);

    /// <summary>
    /// Validates an email verification token and extracts the userId and email.
    /// </summary>
    (bool isValid, Guid userId, string email) ValidateEmailVerificationToken(string token);

    /// <summary>
    /// Generates a short-lived signed password reset token bound to a password-hash fingerprint.
    /// </summary>
    string GeneratePasswordResetToken(Guid userId, string email, string passwordHashFingerprint, TimeSpan validity)
        => GenerateEmailVerificationToken(userId, email, validity);

    /// <summary>
    /// Validates a password reset token and extracts the userId, email, and bound password-hash fingerprint.
    /// </summary>
    (bool isValid, Guid userId, string email, string passwordHashFingerprint) ValidatePasswordResetToken(string token)
        => (false, Guid.Empty, string.Empty, string.Empty);
}
