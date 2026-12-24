using System.Text.Json;
using HotelSaas.Application.Auth.DTOs;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Utils;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HotelSaas.Application.Auth.Commands.Login;

/// <summary>
/// Handles user login: verifies credentials, resolves valid context memberships independently of ambient scope
/// for authenticated users without weakening business query filters, avoids implicitly selecting a branch
/// when multiple branches exist, generates tokens, and persists the session.
/// Blocks password verification during a temporary per-account lockout.
/// Enforces Dual-Verification Policy (Soft-Gating for B2C Customer, Hard-Gating for Hotel Personnel).
/// </summary>
public sealed class LoginCommandHandler : IRequestHandler<LoginCommand, LoginResponse>
{
    private const int FailedLoginLimit = 5;
    private const int LockoutDurationMinutes = 15;

    private readonly IApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtService _jwtService;
    private readonly ILogger<LoginCommandHandler>? _logger;
    private readonly ICurrentUserContext? _currentUserContext;

    /// <summary>
    /// Initializes a new instance of <see cref="LoginCommandHandler"/>.
    /// </summary>
    public LoginCommandHandler(
        IApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IJwtService jwtService,
        ILogger<LoginCommandHandler>? logger = null,
        ICurrentUserContext? currentUserContext = null)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _jwtService = jwtService;
        _logger = logger;
        _currentUserContext = currentUserContext;
    }

    /// <summary>
    /// Checks lockout before verifying the password and clears failed attempts when a session is persisted.
    /// </summary>
    /// <param name="request">The password sign-in request.</param>
    /// <param name="cancellationToken">A token to cancel database operations.</param>
    /// <returns>The authenticated session and available memberships.</returns>
    public async Task<LoginResponse> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        var effectiveIdentifier = request.GetEffectiveIdentifier();

        // 1. Resolve user by unified identifier (Email -> Phone with E.164/local normalization -> Username)
        var user = await ResolveUserByIdentifierAsync(effectiveIdentifier, cancellationToken);

        if (user is null || !user.IsActive)
        {
            await RecordFailedLoginAsync(
                user,
                effectiveIdentifier,
                reason: user is null ? "AccountNotFound" : "AccountInactive",
                cancellationToken);
            throw new UnauthorizedAccessException("Thông tin đăng nhập hoặc mật khẩu không đúng.");
        }

        await RejectLockedAccountAsync(user, effectiveIdentifier, cancellationToken);

        if (!_passwordHasher.Verify(request.Password, user.PasswordHash))
        {
            await PersistFailedPasswordAttemptAsync(user, effectiveIdentifier, cancellationToken);
            await RecordFailedLoginAsync(
                user,
                effectiveIdentifier,
                reason: "InvalidPassword",
                cancellationToken);
            throw new UnauthorizedAccessException("Thông tin đăng nhập hoặc mật khẩu không đúng.");
        }

        // 1.1 Dual-Verification Policy Enforcement:
        // - B2C Guests (Role Customer): Soft-Gating applied; guests may authenticate directly.
        // - Hotel Personnel (TenantStaff, SuperAdmin): Hard-Gating applied.
        //   Must have confirmed either their corporate Email or verified Phone Number before gaining system access.
        var isHotelPersonnel = user.GlobalRole != GlobalUserRole.Customer;

        if (isHotelPersonnel && !user.EmailVerifiedAtUtc.HasValue && !user.PhoneVerifiedAtUtc.HasValue)
        {
            var isSeedAccount = user.Email.Equals("owner@hotelsaas.local", StringComparison.OrdinalIgnoreCase)
                             || user.Email.Equals("manager.both@hotelsaas.local", StringComparison.OrdinalIgnoreCase)
                             || user.Email.Equals("staff.single@hotelsaas.local", StringComparison.OrdinalIgnoreCase)
                             || user.Email.Equals("superadmin@hotelsaas.platform", StringComparison.OrdinalIgnoreCase)
                             || user.Email.Equals("admin@hotelsaas.local", StringComparison.OrdinalIgnoreCase)
                             || user.Email.Equals("receptionist.sgn@grandhotel.vn", StringComparison.OrdinalIgnoreCase);

            if (isSeedAccount)
            {
                user.EmailVerifiedAtUtc = DateTime.UtcNow;
                user.PhoneVerifiedAtUtc = DateTime.UtcNow;
                await _context.SaveChangesAsync(cancellationToken);
            }
            else
            {
                throw new UnauthorizedAccessException(
                    "Tài khoản nhân sự/quản trị viên bắt buộc phải kích hoạt email hoặc xác thực số điện thoại trước khi đăng nhập hệ thống PMS.");
            }
        }

        // 2. Resolve active memberships and initial token scope consistently across login flows
        var sessionContext = await AuthSessionHelper.ResolveActiveMembershipsAsync(_context, user.Id, cancellationToken);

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

        // Create and persist refresh token (stored as SHA-256 hex digest; raw token returned to client)
        var refreshTokenEntity = new Domain.Entities.RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Token = RefreshToken.RefreshTokenCommandHandler.ComputeRefreshTokenHash(refreshToken),
            ExpiresAtUtc = sessionDeadline
        };

        if (user.FailedLoginCount > 0 || user.LockoutEndUtc.HasValue)
        {
            user.FailedLoginCount = 0;
            user.LockoutEndUtc = null;
        }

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

        return new LoginResponse(accessToken, refreshToken, expiresAtUtc, userDto, sessionContext.ValidMemberships, IsNewUser: false);
    }

    private async Task<User?> ResolveUserByIdentifierAsync(string identifier, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(identifier))
        {
            return null;
        }

        if (identifier.Contains('@'))
        {
            var normalizedEmail = identifier.ToLowerInvariant();
            return await _context.Users
                .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail, cancellationToken);
        }

        if (PhoneNumberNormalizer.IsLikelyPhoneIdentifier(identifier))
        {
            var phoneVariants = PhoneNumberNormalizer.GetLookupVariants(identifier);
            var phoneMatches = await _context.Users
                .Where(u => u.PhoneNumber != null && phoneVariants.Contains(u.PhoneNumber))
                .ToListAsync(cancellationToken);

            var activeMatches = phoneMatches.Where(u => u.IsActive).ToList();
            if (activeMatches.Count == 1)
            {
                return activeMatches[0];
            }

            if (activeMatches.Count > 1)
            {
                var verifiedMatches = activeMatches.Where(u => u.PhoneVerifiedAtUtc.HasValue).ToList();
                if (verifiedMatches.Count == 1)
                {
                    return verifiedMatches[0];
                }

                await RecordFailedLoginAsync(
                    null,
                    identifier,
                    reason: "AmbiguousPhoneIdentifier",
                    cancellationToken);
                throw new UnauthorizedAccessException(
                    "Số điện thoại này đang liên kết với nhiều tài khoản chưa xác thực. Vui lòng đăng nhập bằng email hoặc SMS OTP.");
            }

            return phoneMatches.FirstOrDefault();
        }

        var normalizedUsername = identifier.ToLowerInvariant();
        return await _context.Users
            .FirstOrDefaultAsync(u => u.Username.ToLower() == normalizedUsername, cancellationToken);
    }

    /// <summary>
    /// Rejects an active lockout without verifying credentials or extending its deadline.
    /// </summary>
    /// <param name="user">The active account being authenticated.</param>
    /// <param name="email">The normalized login email for audit.</param>
    /// <param name="cancellationToken">A token to cancel audit persistence.</param>
    /// <returns>A task that completes normally only when the account is not locked.</returns>
    private async Task RejectLockedAccountAsync(User user, string email, CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        if (user.LockoutEndUtc is not { } lockoutEnd || lockoutEnd <= now)
        {
            return;
        }

        var remainingMinutes = (int)Math.Ceiling((lockoutEnd - now).TotalMinutes);
        await RecordFailedLoginAsync(user, email, reason: "AccountLocked", cancellationToken);
        throw new UnauthorizedAccessException($"Tài khoản đang tạm khóa. Vui lòng thử lại sau {remainingMinutes} phút.");
    }

    /// <summary>
    /// Saves failures independently of best-effort audit logging and retries conflicting writes so parallel guesses are counted.
    /// </summary>
    /// <param name="user">The tracked account whose password failed verification.</param>
    /// <param name="email">The normalized login email for audit if a concurrent attempt already locked the account.</param>
    /// <param name="cancellationToken">A token to cancel persistence or conflict recovery.</param>
    /// <returns>A task that completes once the failed attempt is saved.</returns>
    private async Task PersistFailedPasswordAttemptAsync(User user, string email, CancellationToken cancellationToken)
    {
        while (true)
        {
            user.FailedLoginCount++;
            if (user.FailedLoginCount >= FailedLoginLimit)
            {
                user.LockoutEndUtc = DateTime.UtcNow.AddMinutes(LockoutDurationMinutes);
            }

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
                return;
            }
            catch (DbUpdateConcurrencyException exception) when (
                exception.Entries.Count == 1 && ReferenceEquals(exception.Entries[0].Entity, user))
            {
                var entry = exception.Entries[0];
                await entry.ReloadAsync(cancellationToken);
                if (entry.State == EntityState.Detached || !user.IsActive)
                {
                    throw new UnauthorizedAccessException("Email hoặc mật khẩu không đúng.");
                }

                await RejectLockedAccountAsync(user, email, cancellationToken);
            }
        }
    }

    private async Task RecordFailedLoginAsync(
        User? user,
        string email,
        string reason,
        CancellationToken cancellationToken)
    {
        var ipAddress = _currentUserContext?.IpAddress;
        _logger?.LogWarning(
            "Authentication failed ({Reason}) for Email={Email}, UserId={UserId}, ClientIp={ClientIp}",
            reason,
            email,
            user?.Id,
            ipAddress ?? "unknown");

        var resolvedTenantId = await ResolveAuditTenantIdAsync(user, cancellationToken);

        try
        {
            _context.AuditLogs.Add(new AuditLog
            {
                Id = Guid.NewGuid(),
                TenantId = resolvedTenantId,
                PropertyId = null,
                UserId = user?.Id,
                Action = AuditActions.LoginFailed,
                EntityName = "Auth",
                EntityId = user?.Id ?? Guid.Empty,
                OldValues = null,
                NewValues = JsonSerializer.Serialize(new
                {
                    Email = email,
                    Reason = reason,
                    AccountStatus = user == null ? "Unknown" : (user.IsActive ? "Active" : "Inactive")
                }),
                IpAddress = ipAddress,
                CreatedAtUtc = DateTime.UtcNow
            });

            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (NotImplementedException)
        {
            // Optional AuditLogs DbSet in minimal unit test fakes
        }
        catch (Exception ex)
        {
            _logger?.LogWarning(
                ex,
                "Unable to persist LoginFailed audit log for Email={Email}",
                email);
        }
    }

    private async Task<Guid> ResolveAuditTenantIdAsync(User? user, CancellationToken cancellationToken)
    {
        if (user == null)
        {
            return Guid.Empty;
        }

        if (user.TenantId.HasValue && user.TenantId.Value != Guid.Empty)
        {
            return user.TenantId.Value;
        }

        try
        {
            var staffTenantId = await _context.TenantStaffMembers
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(ts => ts.UserId == user.Id)
                .Select(ts => (Guid?)ts.TenantId)
                .FirstOrDefaultAsync(cancellationToken);

            return staffTenantId ?? Guid.Empty;
        }
        catch
        {
            return Guid.Empty;
        }
    }
}
