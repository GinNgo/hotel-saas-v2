using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Common.Utils;
using HotelSaas.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HotelSaas.Application.Auth.Commands.ResetPasswordByPhone;

/// <summary>
/// Verifies a Firebase Phone OTP ID token, locates the active user across E.164 and local Vietnam phone formats,
/// updates their password, clears account lockout state, and revokes all active refresh tokens.
/// </summary>
public sealed class ResetPasswordByPhoneCommandHandler
    : IRequestHandler<ResetPasswordByPhoneCommand, ApiResponse<object?>>
{
    private readonly IApplicationDbContext _context;
    private readonly IFirebaseAuthService _firebaseAuthService;
    private readonly IPasswordHasher _passwordHasher;
    private readonly ILogger<ResetPasswordByPhoneCommandHandler>? _logger;

    /// <summary>
    /// Initializes a new instance of <see cref="ResetPasswordByPhoneCommandHandler"/>.
    /// </summary>
    public ResetPasswordByPhoneCommandHandler(
        IApplicationDbContext context,
        IFirebaseAuthService firebaseAuthService,
        IPasswordHasher passwordHasher,
        ILogger<ResetPasswordByPhoneCommandHandler>? logger = null)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _firebaseAuthService = firebaseAuthService ?? throw new ArgumentNullException(nameof(firebaseAuthService));
        _passwordHasher = passwordHasher ?? throw new ArgumentNullException(nameof(passwordHasher));
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task<ApiResponse<object?>> Handle(
        ResetPasswordByPhoneCommand request,
        CancellationToken cancellationToken)
    {
        var verification = await _firebaseAuthService.VerifyIdTokenAsync(request.FirebaseIdToken, cancellationToken);
        if (verification.IsServiceUnavailable)
        {
            _logger?.LogError("Firebase unavailable during phone password reset: {Error}", verification.ErrorMessage);
            throw new ServiceUnavailableException(
                "ERR_FIREBASE_UNAVAILABLE",
                verification.ErrorMessage ?? "Dịch vụ xác thực Firebase tạm thời không khả dụng. Vui lòng thử lại sau.");
        }

        if (!verification.IsValid || string.IsNullOrWhiteSpace(verification.PhoneNumber))
        {
            _logger?.LogWarning("Invalid Firebase token during phone password reset: {Error}", verification.ErrorMessage);
            throw new BadRequestException(
                "ERR_INVALID_FIREBASE_TOKEN",
                verification.ErrorMessage ?? "Mã xác thực số điện thoại Firebase không hợp lệ hoặc đã hết hạn.");
        }

        var verifiedPhone = PhoneNumberNormalizer.Normalize(verification.PhoneNumber);
        var phoneVariants = PhoneNumberNormalizer.GetLookupVariants(verifiedPhone);

        var activeMatches = await _context.Users
            .IgnoreQueryFilters()
            .Where(u => u.IsActive && u.PhoneNumber != null && phoneVariants.Contains(u.PhoneNumber))
            .ToListAsync(cancellationToken);

        if (activeMatches.Count == 0)
        {
            throw new BadRequestException(
                "ERR_PHONE_ACCOUNT_NOT_FOUND",
                "Không tìm thấy tài khoản hoạt động nào liên kết với số điện thoại này.");
        }

        User user;
        if (activeMatches.Count == 1)
        {
            user = activeMatches[0];
        }
        else
        {
            var verifiedMatches = activeMatches.Where(u => u.PhoneVerifiedAtUtc.HasValue).ToList();
            if (verifiedMatches.Count == 1)
            {
                user = verifiedMatches[0];
            }
            else
            {
                throw new BadRequestException(
                    "ERR_AMBIGUOUS_PHONE_ACCOUNT",
                    "Số điện thoại này đang liên kết với nhiều tài khoản chưa xác thực. Vui lòng đặt lại mật khẩu qua email hoặc liên hệ bộ phận hỗ trợ.");
            }
        }

        var now = DateTime.UtcNow;
        user.PasswordHash = _passwordHasher.Hash(request.NewPassword);
        user.PhoneNumber = verifiedPhone;
        user.PhoneVerifiedAtUtc ??= now;
        user.FailedLoginCount = 0;
        user.LockoutEndUtc = null;
        user.UpdatedAtUtc = now;

        var activeTokens = await _context.RefreshTokens
            .Where(rt => rt.UserId == user.Id && rt.RevokedAtUtc == null)
            .ToListAsync(cancellationToken);

        foreach (var rt in activeTokens)
        {
            rt.RevokedAtUtc = now;
        }

        await _context.SaveChangesAsync(cancellationToken);

        _logger?.LogInformation("Password reset via Firebase Phone OTP succeeded for user {UserId}", user.Id);
        return ApiResponse.Ok("Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.");
    }
}
