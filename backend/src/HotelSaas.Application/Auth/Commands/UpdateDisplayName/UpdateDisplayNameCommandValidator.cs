using FluentValidation;

namespace HotelSaas.Application.Auth.Commands.UpdateDisplayName;

/// <summary>
/// Validates <see cref="UpdateDisplayNameCommand"/> ensuring display name is 2 to 100 trimmed characters.
/// </summary>
public sealed class UpdateDisplayNameCommandValidator : AbstractValidator<UpdateDisplayNameCommand>
{
    /// <summary>
    /// Initializes validation rules for display name updates.
    /// </summary>
    public UpdateDisplayNameCommandValidator()
    {
        RuleFor(x => x.FullName)
            .Cascade(CascadeMode.Stop)
            .Must(name => !string.IsNullOrWhiteSpace(name))
            .WithMessage("Họ và tên hiển thị không được để trống.")
            .Must(name => name.Trim().Length >= 2)
            .WithMessage("Họ và tên hiển thị cần ít nhất 2 ký tự.")
            .Must(name => name.Trim().Length <= 100)
            .WithMessage("Họ và tên hiển thị không được vượt quá 100 ký tự.");
    }
}
