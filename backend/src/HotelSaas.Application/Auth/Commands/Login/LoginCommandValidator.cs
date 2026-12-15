using FluentValidation;

namespace HotelSaas.Application.Auth.Commands.Login;

/// <summary>
/// Validates the <see cref="LoginCommand"/> before handler execution.
/// </summary>
public sealed class LoginCommandValidator : AbstractValidator<LoginCommand>
{
    /// <summary>
    /// Initializes validation rules for login.
    /// </summary>
    public LoginCommandValidator()
    {
        RuleFor(x => x)
            .Must(x => !string.IsNullOrWhiteSpace(x.GetEffectiveIdentifier()))
            .WithName("Identifier")
            .WithMessage("Vui lòng nhập email, số điện thoại hoặc tên đăng nhập.");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Mật khẩu không được để trống.");
    }
}
