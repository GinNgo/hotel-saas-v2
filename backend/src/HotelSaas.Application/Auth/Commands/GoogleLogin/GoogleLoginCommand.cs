using HotelSaas.Application.Auth.DTOs;
using MediatR;

namespace HotelSaas.Application.Auth.Commands.GoogleLogin;

/// <summary>
/// Authenticates or auto-provisions a user via Google OAuth Identity Services.
/// Enforces Soft-Gating with automatic EmailVerifiedAtUtc assignment for B2C guests,
/// and links to existing accounts by email when applicable.
/// </summary>
/// <param name="IdToken">Cryptographically signed Google ID Token or sandbox test token.</param>
/// <param name="RememberMe">When true, issues a 30-day persistent refresh token; otherwise 1-day session refresh token.</param>
/// <param name="ManagementOnly">Require existing management access and never provision a customer on this login.</param>
public sealed record GoogleLoginCommand(
    string IdToken,
    bool RememberMe = true,
    bool ManagementOnly = false
) : IRequest<LoginResponse>;
