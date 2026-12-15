using FluentValidation;

namespace HotelSaas.Application.Auth.Commands.ResetPasswordByPhone;

/// <summary>
/// Validates <see cref="ResetPasswordByPhoneCommand"/> using the platform's strong password complexity rules.
/// </summary>
public sealed class ResetPasswordByPhoneCommandValidator : AbstractValidator<ResetPasswordByPhoneCommand>
{
    /// <summary>
    /// Initializes validation rules for SMS OTP password reset.
    /// </summary>
    public ResetPasswordByPhoneCommandValidator()
    {
        RuleFor(x => x.FirebaseIdToken)
            .NotEmpty().WithMessage("Mã xác thực số điện thoại Firebase không được để trống.");

        RuleFor(x => x.NewPassword)
            .NotEmpty().WithMessage("Mật khẩu mới không được để trống.")
            .MinimumLength(8).WithMessage("Mật khẩu cần ít nhất 8 ký tự.")
            .MaximumLength(100).WithMessage("Mật khẩu không được vượt quá 100 ký tự.")
            .Matches("[A-Z]").WithMessage("Mật khẩu cần ít nhất 1 chữ hoa.")
            .Matches("[a-z]").WithMessage("Mật khẩu cần ít nhất 1 chữ thường.")
            .Matches("[0-9]").WithMessage("Mật khẩu cần ít nhất 1 chữ số.")
            .Matches("[^a-zA-Z0-9]").WithMessage("Mật khẩu cần ít nhất 1 ký tự đặc biệt.");
    }
}
