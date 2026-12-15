using HotelSaas.Application.Auth.DTOs;
using MediatR;

namespace HotelSaas.Application.Auth.Commands.Login;

/// <summary>
/// Command to authenticate a user with a unified identifier (email, phone number, or username) and password.
/// Keeps <see cref="Email"/> for backward compatibility with existing callers and tests.
/// </summary>
/// <param name="Email">Legacy email address field (used when <paramref name="Identifier"/> is not provided).</param>
/// <param name="Password">The user's plain-text password.</param>
/// <param name="Identifier">Optional unified login identifier: email, phone number (0... / +84...), or username.</param>
/// <param name="RememberMe">When true, issues a 30-day persistent refresh token; otherwise 1-day session refresh token.</param>
public sealed record LoginCommand(
    string Email = "",
    string Password = "",
    string? Identifier = null,
    bool RememberMe = true)
    : IRequest<LoginResponse>
{
    /// <summary>
    /// Resolves the effective login identifier, preferring <see cref="Identifier"/> over <see cref="Email"/>.
    /// </summary>
    public string GetEffectiveIdentifier() =>
        !string.IsNullOrWhiteSpace(Identifier)
            ? Identifier.Trim()
            : (Email?.Trim() ?? string.Empty);
}
