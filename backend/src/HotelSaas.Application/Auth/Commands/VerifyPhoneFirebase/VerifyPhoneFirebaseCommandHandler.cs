using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Auth.DTOs;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Utils;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HotelSaas.Application.Auth.Commands.VerifyPhoneFirebase;

/// <summary>
/// Handles Phone OTP verification via Firebase ID Token.
/// Supports dual capability:
/// 1. Logged-in user linking/updating their verified phone number.
/// 2. Guest user phone-based login or frictionless auto-provisioning with Silver loyalty membership.
/// </summary>
public sealed class VerifyPhoneFirebaseCommandHandler : IRequestHandler<VerifyPhoneFirebaseCommand, LoginResponse>
{
    private readonly IApplicationDbContext _context;
    private readonly IFirebaseAuthService _firebaseAuthService;
    private readonly ICurrentUserContext _currentUserContext;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtService _jwtService;
    private readonly ILogger<VerifyPhoneFirebaseCommandHandler> _logger;

    public VerifyPhoneFirebaseCommandHandler(
        IApplicationDbContext context,
        IFirebaseAuthService firebaseAuthService,
        ICurrentUserContext currentUserContext,
        IPasswordHasher passwordHasher,
        IJwtService jwtService,
        ILogger<VerifyPhoneFirebaseCommandHandler> logger)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _firebaseAuthService = firebaseAuthService ?? throw new ArgumentNullException(nameof(firebaseAuthService));
        _currentUserContext = currentUserContext ?? throw new ArgumentNullException(nameof(currentUserContext));
        _passwordHasher = passwordHasher ?? throw new ArgumentNullException(nameof(passwordHasher));
        _jwtService = jwtService ?? throw new ArgumentNullException(nameof(jwtService));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public async Task<LoginResponse> Handle(VerifyPhoneFirebaseCommand request, CancellationToken cancellationToken)
    {
        // 1. Verify token cryptographic signature with Google Identity Platform
        var verification = await _firebaseAuthService.VerifyIdTokenAsync(request.FirebaseIdToken, cancellationToken);
        if (verification.IsServiceUnavailable)
        {
            _logger.LogError("Firebase phone verification service unavailable: {ErrorMessage}", verification.ErrorMessage);
            throw new ServiceUnavailableException("ERR_FIREBASE_UNAVAILABLE",
                verification.ErrorMessage ?? "Dịch vụ xác thực Firebase tạm thời không khả dụng. Vui lòng thử lại sau.");
        }
        if (!verification.IsValid || string.IsNullOrWhiteSpace(verification.PhoneNumber))
        {
            _logger.LogWarning("Firebase phone verification failed: {ErrorMessage}", verification.ErrorMessage);
            throw new BadRequestException("ERR_INVALID_FIREBASE_TOKEN", verification.ErrorMessage ?? "Mã xác thực số điện thoại Firebase không hợp lệ hoặc đã hết hạn.");
        }

        var verifiedPhone = PhoneNumberNormalizer.Normalize(verification.PhoneNumber);
        var phoneVariants = PhoneNumberNormalizer.GetLookupVariants(verifiedPhone);
        User user;
        var isNewUser = false;

        // ── SCENARIO A: Currently logged-in user linking/verifying their phone number ──
        if (_currentUserContext.IsAuthenticated && _currentUserContext.UserId != Guid.Empty)
        {
            var currentUserId = _currentUserContext.UserId;
            user = await _context.Users.FirstOrDefaultAsync(u => u.Id == currentUserId, cancellationToken)
                ?? throw new NotFoundException("Tài khoản người dùng hiện tại không tồn tại trong hệ thống.");

            // Check if phone number (in either E.164 or local VN format) is already taken by another account
            var duplicateUser = await _context.Users
                .FirstOrDefaultAsync(
                    u => u.PhoneNumber != null && phoneVariants.Contains(u.PhoneNumber) && u.Id != currentUserId,
                    cancellationToken);

            if (duplicateUser != null)
            {
                throw new ConflictException("ERR_PHONE_ALREADY_EXISTS", $"Số điện thoại {verifiedPhone} đã được liên kết với một tài khoản khác.");
            }

            user.PhoneNumber = verifiedPhone;
            user.PhoneVerifiedAtUtc = DateTime.UtcNow;
            user.UpdatedAtUtc = DateTime.UtcNow;

            await _context.SaveChangesAsync(cancellationToken);
            _logger.LogInformation("Successfully verified and linked phone {Phone} to existing user {UserId}", verifiedPhone, user.Id);
        }
        // ── SCENARIO B: Guest user phone login or auto-provision ──
        else
        {
            var phoneCandidates = await _context.Users
                .Where(u => u.PhoneNumber != null && phoneVariants.Contains(u.PhoneNumber))
                .ToListAsync(cancellationToken);

            var activeCandidates = phoneCandidates.Where(u => u.IsActive).ToList();
            User? existingUser;

            if (activeCandidates.Count == 1)
            {
                existingUser = activeCandidates[0];
            }
            else if (activeCandidates.Count > 1)
            {
                var verifiedCandidates = activeCandidates.Where(u => u.PhoneVerifiedAtUtc.HasValue).ToList();
                if (verifiedCandidates.Count == 1)
                {
                    existingUser = verifiedCandidates[0];
                }
                else
                {
                    throw new UnauthorizedAccessException(
                        "Số điện thoại này đang liên kết với nhiều tài khoản chưa xác thực. Vui lòng liên hệ bộ phận hỗ trợ.");
                }
            }
            else
            {
                existingUser = phoneCandidates.FirstOrDefault();
            }

            if (existingUser != null)
            {
                user = existingUser;
                if (!user.IsActive)
                {
                    throw new UnauthorizedAccessException("Tài khoản đã bị tạm khóa. Vui lòng liên hệ bộ phận hỗ trợ.");
                }

                user.PhoneNumber = verifiedPhone;
                user.PhoneVerifiedAtUtc = DateTime.UtcNow;
                user.UpdatedAtUtc = DateTime.UtcNow;
                _logger.LogInformation("Existing user {UserId} logged in via verified phone {Phone}", user.Id, verifiedPhone);
            }
            else
            {
                // Auto-provision new Customer account
                isNewUser = true;
                var shortPhone = verifiedPhone.Length >= 4 ? verifiedPhone[^4..] : verifiedPhone;
                var displayName = !string.IsNullOrWhiteSpace(request.FullName)
                    ? request.FullName.Trim()
                    : $"Khách {shortPhone}";

                var syntheticEmail = $"{verifiedPhone.Replace("+", "").Trim()}@phone.hotelsaas.local";
                var uniqueUsername = await AuthSessionHelper.ResolveUniqueUsernameAsync(_context, verifiedPhone, cancellationToken);

                user = new User
                {
                    Id = Guid.NewGuid(),
                    Username = uniqueUsername,
                    Email = syntheticEmail,
                    FullName = displayName,
                    PhoneNumber = verifiedPhone,
                    PhoneVerifiedAtUtc = DateTime.UtcNow,
                    PasswordHash = _passwordHasher.Hash(Guid.NewGuid().ToString("N")),
                    GlobalRole = GlobalUserRole.Customer,
                    IsActive = true,
                    CreatedAtUtc = DateTime.UtcNow,
                    UpdatedAtUtc = DateTime.UtcNow
                };

                _context.Users.Add(user);
                await _context.SaveChangesAsync(cancellationToken);

                // Auto-create guest loyalty membership with default tenant
                var defaultTenant = await _context.Tenants
                    .Include(t => t.Properties)
                    .FirstOrDefaultAsync(cancellationToken);

                if (defaultTenant != null)
                {
                    var enrolledPropId = defaultTenant.Properties.FirstOrDefault()?.Id ?? Guid.Empty;
                    var membership = new GuestLoyaltyMembership
                    {
                        Id = Guid.NewGuid(),
                        TenantId = defaultTenant.Id,
                        EnrolledPropertyId = enrolledPropId,
                        UserId = user.Id,
                        MemberCode = $"MEM-{DateTime.UtcNow:yyMM}-{Random.Shared.Next(1000, 9999)}",
                        Tier = LoyaltyTier.Silver,
                        PointsBalance = 50,
                        LifetimePoints = 50,
                        CompletedStaysCount = 0,
                        CreatedAtUtc = DateTime.UtcNow,
                        UpdatedAtUtc = DateTime.UtcNow
                    };
                    _context.GuestLoyaltyMemberships.Add(membership);
                    await _context.SaveChangesAsync(cancellationToken);
                }

                _logger.LogInformation("Auto-provisioned new Customer account {UserId} for phone {Phone}", user.Id, verifiedPhone);
            }
        }

        // 2. Resolve active tenant/property memberships consistently with LoginCommandHandler
        var sessionContext = await AuthSessionHelper.ResolveActiveMembershipsAsync(_context, user.Id, cancellationToken);

        // 3. Issue signed JWT Access and Refresh Tokens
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

        return new LoginResponse(accessToken, refreshToken, expiresAtUtc, userDto, sessionContext.ValidMemberships, isNewUser);
    }
}
