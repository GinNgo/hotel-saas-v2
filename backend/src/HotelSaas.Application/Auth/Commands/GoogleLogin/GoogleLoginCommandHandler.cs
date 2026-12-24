using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Auth.DTOs;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HotelSaas.Application.Auth.Commands.GoogleLogin;

/// <summary>
/// Handles Google OAuth Social Sign-In:
/// 1. Cryptographically validates Google ID Token with Google Identity Services.
/// 2. Implements Soft-Gating for B2C Guests (auto-assigns EmailVerifiedAtUtc = now).
/// 3. Idempotently links Google identity to existing accounts or provisions new Customer users.
/// 4. Generates standard platform JWT and Refresh Tokens.
/// </summary>
public sealed class GoogleLoginCommandHandler : IRequestHandler<GoogleLoginCommand, LoginResponse>
{
    private readonly IApplicationDbContext _context;
    private readonly IGoogleAuthService _googleAuthService;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtService _jwtService;
    private readonly ILogger<GoogleLoginCommandHandler> _logger;

    public GoogleLoginCommandHandler(
        IApplicationDbContext context,
        IGoogleAuthService googleAuthService,
        IPasswordHasher passwordHasher,
        IJwtService jwtService,
        ILogger<GoogleLoginCommandHandler> logger)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _googleAuthService = googleAuthService ?? throw new ArgumentNullException(nameof(googleAuthService));
        _passwordHasher = passwordHasher ?? throw new ArgumentNullException(nameof(passwordHasher));
        _jwtService = jwtService ?? throw new ArgumentNullException(nameof(jwtService));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public async Task<LoginResponse> Handle(GoogleLoginCommand request, CancellationToken cancellationToken)
    {
        // 1. Verify Google ID Token
        var verification = await _googleAuthService.VerifyGoogleTokenAsync(request.IdToken, cancellationToken);
        if (!verification.IsValid || string.IsNullOrWhiteSpace(verification.Subject) || string.IsNullOrWhiteSpace(verification.Email))
        {
            _logger.LogWarning("Google login rejected: {Error}", verification.ErrorMessage);
            throw new UnauthorizedAccessException(verification.ErrorMessage ?? "Mã xác thực Google không hợp lệ hoặc đã hết hạn.");
        }

        var provider = "Google";
        var subject = verification.Subject.Trim();
        var email = verification.Email.Trim().ToLowerInvariant();
        var displayName = !string.IsNullOrWhiteSpace(verification.FullName) ? verification.FullName.Trim() : email.Split('@')[0];
        var now = DateTime.UtcNow;
        var isNewUser = false;

        // 2. Check existing social link by (Provider, ProviderSubject)
        var socialLink = await _context.SocialIdentities
            .Include(si => si.User)
            .FirstOrDefaultAsync(si => si.Provider == provider && si.ProviderSubject == subject, cancellationToken);

        var account = socialLink?.User ?? (socialLink != null
            ? await _context.Users.FirstAsync(u => u.Id == socialLink.UserId, cancellationToken)
            : await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == email, cancellationToken));

        if (account is { IsActive: false })
        {
            throw new UnauthorizedAccessException("Tài khoản đã bị tạm khóa. Vui lòng liên hệ bộ phận hỗ trợ.");
        }

        // Validate access before creating an account, updating a social link or issuing tokens.
        var sessionContext = account == null ? null :
            await AuthSessionHelper.ResolveActiveMembershipsAsync(_context, account.Id, cancellationToken);
        if (request.ManagementOnly && account?.GlobalRole != GlobalUserRole.SuperAdmin &&
            (account?.GlobalRole != GlobalUserRole.TenantStaff || sessionContext?.ValidMemberships.Count is not > 0))
        {
            throw new ForbiddenException("ERR_GOOGLE_MANAGEMENT_ACCESS",
                "Tài khoản Google này chưa có quyền quản lý. Hãy dùng email được cấp quyền hoặc đăng ký cơ sở mới.");
        }

        User user;

        if (socialLink != null)
        {
            user = account!;

            // Google OAuth email is verified by Google
            user.EmailVerifiedAtUtc ??= now;
            user.UpdatedAtUtc = now;
            socialLink.LastLoginAtUtc = now;
            socialLink.ProviderEmail = email;
            if (!string.IsNullOrWhiteSpace(verification.AvatarUrl))
            {
                socialLink.AvatarUrl = verification.AvatarUrl;
            }
            socialLink.UpdatedAtUtc = now;

            if (!string.IsNullOrWhiteSpace(verification.AvatarUrl) && string.IsNullOrWhiteSpace(user.AvatarUrl))
            {
                user.AvatarUrl = verification.AvatarUrl;
            }
        }
        else
        {
            if (account != null)
            {
                user = account;

                user.EmailVerifiedAtUtc ??= now;
                user.UpdatedAtUtc = now;

                if (!string.IsNullOrWhiteSpace(verification.AvatarUrl) && string.IsNullOrWhiteSpace(user.AvatarUrl))
                {
                    user.AvatarUrl = verification.AvatarUrl;
                }
            }
            else
            {
                // Auto-provision brand new Customer user with collision-safe Username and pre-verified email
                isNewUser = true;
                var uniqueUsername = await AuthSessionHelper.ResolveUniqueUsernameAsync(_context, email, cancellationToken);

                user = new User
                {
                    Id = Guid.NewGuid(),
                    Email = email,
                    Username = uniqueUsername,
                    FullName = displayName,
                    AvatarUrl = verification.AvatarUrl,
                    PasswordHash = _passwordHasher.Hash(Guid.NewGuid().ToString("N")),
                    GlobalRole = GlobalUserRole.Customer,
                    IsActive = true,
                    EmailVerifiedAtUtc = now,
                    CreatedAtUtc = now,
                    UpdatedAtUtc = now
                };

                _context.Users.Add(user);
                await _context.SaveChangesAsync(cancellationToken);
            }

            // Upsert SocialIdentity by (UserId, Provider) to avoid UX_SocialIdentities_User_Provider (23505)
            // when a user already has a legacy Google subject linked to their account.
            var existingProviderLink = await _context.SocialIdentities
                .FirstOrDefaultAsync(si => si.UserId == user.Id && si.Provider == provider, cancellationToken);

            if (existingProviderLink != null)
            {
                existingProviderLink.ProviderSubject = subject;
                existingProviderLink.ProviderEmail = email;
                existingProviderLink.AvatarUrl = verification.AvatarUrl;
                existingProviderLink.LastLoginAtUtc = now;
                existingProviderLink.UpdatedAtUtc = now;
            }
            else
            {
                var newSocialIdentity = new SocialIdentity
                {
                    Id = Guid.NewGuid(),
                    UserId = user.Id,
                    Provider = provider,
                    ProviderSubject = subject,
                    ProviderEmail = email,
                    AvatarUrl = verification.AvatarUrl,
                    LastLoginAtUtc = now,
                    CreatedAtUtc = now,
                    UpdatedAtUtc = now
                };

                _context.SocialIdentities.Add(newSocialIdentity);
            }
        }

        // 4. Resolve context memberships consistently with LoginCommandHandler (including multi-branch TenantWide)
        sessionContext ??= await AuthSessionHelper.ResolveActiveMembershipsAsync(_context, user.Id, cancellationToken);

        var sessionDeadline = AuthSessionHelper.GetSessionDeadline(request.RememberMe);
        var (accessToken, refreshToken, expiresAtUtc) = _jwtService.GenerateTokens(
            user.Id,
            user.Email,
            user.FullName,
            user.GlobalRole.ToString(),
            sessionContext.TenantId,
            sessionContext.PermissionClaims,
            sessionContext.PropertyId,
            sessionContext.Scope,
            sessionContext.StaffRole,
            sessionDeadline);

        // Persist refresh token as SHA-256 hex digest; raw token is returned to client
        var refreshTokenEntity = new Domain.Entities.RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Token = RefreshToken.RefreshTokenCommandHandler.ComputeRefreshTokenHash(refreshToken),
            ExpiresAtUtc = sessionDeadline
        };

        _context.RefreshTokens.Add(refreshTokenEntity);
        await _context.SaveChangesAsync(cancellationToken);

        var userDto = new UserDto(
            user.Id,
            user.Email,
            user.FullName,
            user.GlobalRole.ToString(),
            sessionContext.TenantId,
            user.PhoneNumber,
            user.PhoneVerifiedAtUtc.HasValue,
            user.EmailVerifiedAtUtc.HasValue);

        _logger.LogInformation("Google OAuth login succeeded for user {UserId} ({Email})", user.Id, user.Email);
        return new LoginResponse(accessToken, refreshToken, expiresAtUtc, userDto, sessionContext.ValidMemberships, isNewUser);
    }
}
