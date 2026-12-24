using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using HotelSaas.Application.Common.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace HotelSaas.Infrastructure.Services;

/// <summary>
/// JWT token generation and validation service.
/// Produces signed access tokens with role/permission claims, cryptographic refresh tokens,
/// and secure signed email verification tokens.
/// </summary>
public sealed class JwtService : IJwtService
{
    private readonly IConfiguration _configuration;

    /// <summary>
    /// Initializes a new instance of <see cref="JwtService"/>.
    /// </summary>
    /// <param name="configuration">Application configuration containing JwtSettings section.</param>
    public JwtService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    /// <inheritdoc />
    public (string accessToken, string refreshToken, DateTime expiresAtUtc) GenerateTokens(
        Guid userId,
        string email,
        string fullName,
        string globalRole,
        Guid? tenantId,
        IReadOnlyList<string>? permissions,
        Guid? propertyId = null,
        string? scope = null,
        string? staffRole = null,
        DateTime? sessionExpiresAtUtc = null)
    {
        var jwtSettings = _configuration.GetSection("JwtSettings");
        var secretKey = JwtKeyValidator.ValidateSecretKey(jwtSettings["SecretKey"]);
        var issuer = jwtSettings["Issuer"] ?? "HotelSaas";
        var audience = jwtSettings["Audience"] ?? "HotelSaasClient";
        var accessTokenExpirationMinutes = int.Parse(
            jwtSettings["AccessTokenExpirationMinutes"] ?? "60");

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var expiresAtUtc = DateTime.UtcNow.AddMinutes(accessTokenExpirationMinutes);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId.ToString()),
            new(JwtRegisteredClaimNames.Email, email),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new("fullName", fullName),
            new("globalRole", globalRole),
            new(ClaimTypes.Role, globalRole)
        };

        if (sessionExpiresAtUtc is { } deadline)
        {
            // An access token minted near the end of a session must not outlive that session.
            if (deadline < expiresAtUtc)
            {
                expiresAtUtc = deadline;
            }

            claims.Add(new Claim(IJwtService.SessionExpiryClaim,
                new DateTimeOffset(deadline).ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture),
                ClaimValueTypes.Integer64));
        }

        if (tenantId.HasValue)
        {
            claims.Add(new Claim("tenantId", tenantId.Value.ToString()));
            claims.Add(new Claim("tid", tenantId.Value.ToString()));
        }

        if (propertyId.HasValue)
        {
            claims.Add(new Claim("propertyId", propertyId.Value.ToString()));
            claims.Add(new Claim("pid", propertyId.Value.ToString()));
        }

        if (!string.IsNullOrEmpty(scope))
        {
            claims.Add(new Claim("scope", scope));
        }

        if (!string.IsNullOrEmpty(staffRole))
        {
            claims.Add(new Claim("staffRole", staffRole));
        }

        if (permissions is { Count: > 0 })
        {
            claims.Add(new Claim("permissions",
                System.Text.Json.JsonSerializer.Serialize(permissions)));
        }

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAtUtc,
            signingCredentials: credentials);

        var accessToken = new JwtSecurityTokenHandler().WriteToken(token);
        var refreshToken = GenerateRefreshToken();

        return (accessToken, refreshToken, expiresAtUtc);
    }

    /// <inheritdoc />
    public string GenerateRefreshToken()
    {
        var randomBytes = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomBytes);
        return Convert.ToBase64String(randomBytes);
    }

    /// <inheritdoc />
    public int GetRefreshTokenExpirationDays()
    {
        var jwtSettings = _configuration.GetSection("JwtSettings");
        return int.Parse(jwtSettings["RefreshTokenExpirationDays"] ?? "7");
    }

    /// <inheritdoc />
    public ClaimsPrincipal GetPrincipalFromExpiredToken(string token)
    {
        var jwtSettings = _configuration.GetSection("JwtSettings");
        var secretKey = JwtKeyValidator.ValidateSecretKey(jwtSettings["SecretKey"]);

        var tokenValidationParameters = new TokenValidationParameters
        {
            ValidateAudience = true,
            ValidateIssuer = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings["Issuer"] ?? "HotelSaas",
            ValidAudience = jwtSettings["Audience"] ?? "HotelSaasClient",
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey)),
            ValidateLifetime = false // Allow expired tokens for refresh flow
        };

        var tokenHandler = new JwtSecurityTokenHandler();
        tokenHandler.InboundClaimTypeMap.Clear();
        var principal = tokenHandler.ValidateToken(token, tokenValidationParameters, out var securityToken);

        if (securityToken is not JwtSecurityToken jwtSecurityToken ||
            !jwtSecurityToken.Header.Alg.Equals(
                SecurityAlgorithms.HmacSha256, StringComparison.InvariantCultureIgnoreCase))
        {
            throw new SecurityTokenException("Invalid token algorithm.");
        }

        return principal;
    }

    /// <inheritdoc />
    public string GenerateEmailVerificationToken(Guid userId, string email, TimeSpan validity)
    {
        var jwtSettings = _configuration.GetSection("JwtSettings");
        var secretKey = JwtKeyValidator.ValidateSecretKey(jwtSettings["SecretKey"]);
        var issuer = jwtSettings["Issuer"] ?? "HotelSaas";
        var audience = jwtSettings["Audience"] ?? "HotelSaasClient";

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId.ToString()),
            new(JwtRegisteredClaimNames.Email, email),
            new("purpose", "email_verification"),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.Add(validity),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    /// <inheritdoc />
    public (bool isValid, Guid userId, string email) ValidateEmailVerificationToken(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return (false, Guid.Empty, string.Empty);
        }

        try
        {
            var jwtSettings = _configuration.GetSection("JwtSettings");
            var secretKey = JwtKeyValidator.ValidateSecretKey(jwtSettings["SecretKey"]);
            var issuer = jwtSettings["Issuer"] ?? "HotelSaas";
            var audience = jwtSettings["Audience"] ?? "HotelSaasClient";

            var tokenValidationParameters = new TokenValidationParameters
            {
                ValidateAudience = true,
                ValidateIssuer = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = issuer,
                ValidAudience = audience,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey)),
                ValidateLifetime = true,
                ClockSkew = TimeSpan.FromMinutes(2)
            };

            var tokenHandler = new JwtSecurityTokenHandler();
            tokenHandler.InboundClaimTypeMap.Clear();
            var principal = tokenHandler.ValidateToken(token, tokenValidationParameters, out var securityToken);

            if (securityToken is not JwtSecurityToken jwtSecurityToken ||
                !jwtSecurityToken.Header.Alg.Equals(SecurityAlgorithms.HmacSha256, StringComparison.InvariantCultureIgnoreCase))
            {
                return (false, Guid.Empty, string.Empty);
            }

            var purpose = principal.FindFirst("purpose")?.Value;
            if (purpose != "email_verification")
            {
                return (false, Guid.Empty, string.Empty);
            }

            var sub = principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            var email = principal.FindFirst(JwtRegisteredClaimNames.Email)?.Value;

            if (Guid.TryParse(sub, out var userId) && !string.IsNullOrWhiteSpace(email))
            {
                return (true, userId, email);
            }

            return (false, Guid.Empty, string.Empty);
        }
        catch
        {
            return (false, Guid.Empty, string.Empty);
        }
    }

    /// <inheritdoc />
    public string GeneratePasswordResetToken(
        Guid userId,
        string email,
        string passwordHashFingerprint,
        TimeSpan validity)
    {
        var jwtSettings = _configuration.GetSection("JwtSettings");
        var secretKey = JwtKeyValidator.ValidateSecretKey(jwtSettings["SecretKey"]);
        var issuer = jwtSettings["Issuer"] ?? "HotelSaas";
        var audience = jwtSettings["Audience"] ?? "HotelSaasClient";

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId.ToString()),
            new(JwtRegisteredClaimNames.Email, email),
            new("purpose", "pwd-reset"),
            new("phf", passwordHashFingerprint ?? string.Empty),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.Add(validity),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    /// <inheritdoc />
    public (bool isValid, Guid userId, string email, string passwordHashFingerprint) ValidatePasswordResetToken(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return (false, Guid.Empty, string.Empty, string.Empty);
        }

        try
        {
            var jwtSettings = _configuration.GetSection("JwtSettings");
            var secretKey = JwtKeyValidator.ValidateSecretKey(jwtSettings["SecretKey"]);
            var issuer = jwtSettings["Issuer"] ?? "HotelSaas";
            var audience = jwtSettings["Audience"] ?? "HotelSaasClient";

            var tokenValidationParameters = new TokenValidationParameters
            {
                ValidateAudience = true,
                ValidateIssuer = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = issuer,
                ValidAudience = audience,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey)),
                ValidateLifetime = true,
                ClockSkew = TimeSpan.FromMinutes(1)
            };

            var tokenHandler = new JwtSecurityTokenHandler();
            tokenHandler.InboundClaimTypeMap.Clear();
            var principal = tokenHandler.ValidateToken(token, tokenValidationParameters, out var securityToken);

            if (securityToken is not JwtSecurityToken jwtSecurityToken ||
                !jwtSecurityToken.Header.Alg.Equals(SecurityAlgorithms.HmacSha256, StringComparison.InvariantCultureIgnoreCase))
            {
                return (false, Guid.Empty, string.Empty, string.Empty);
            }

            if (principal.FindFirst("purpose")?.Value != "pwd-reset")
            {
                return (false, Guid.Empty, string.Empty, string.Empty);
            }

            var sub = principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            var email = principal.FindFirst(JwtRegisteredClaimNames.Email)?.Value;
            var phf = principal.FindFirst("phf")?.Value ?? string.Empty;

            if (Guid.TryParse(sub, out var userId) && !string.IsNullOrWhiteSpace(email))
            {
                return (true, userId, email, phf);
            }

            return (false, Guid.Empty, string.Empty, string.Empty);
        }
        catch
        {
            return (false, Guid.Empty, string.Empty, string.Empty);
        }
    }
}
