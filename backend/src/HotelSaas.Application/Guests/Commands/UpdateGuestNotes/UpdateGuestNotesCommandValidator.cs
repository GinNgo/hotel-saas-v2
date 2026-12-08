using FluentValidation;

namespace HotelSaas.Application.Guests.Commands.UpdateGuestNotes;

/// <summary>
/// Validates <see cref="UpdateGuestNotesCommand"/> before handler execution.
/// </summary>
public sealed class UpdateGuestNotesCommandValidator : AbstractValidator<UpdateGuestNotesCommand>
{
    /// <summary>
    /// Initializes validation rules for guest CRM profile &amp; notes updates.
    /// </summary>
    public UpdateGuestNotesCommandValidator()
    {
        RuleFor(x => x.PhoneNumber)
            .MaximumLength(GuestProfileValidationRules.MaxPhoneLength)
            .WithMessage($"Số điện thoại không được vượt quá {GuestProfileValidationRules.MaxPhoneLength} ký tự.");

        RuleFor(x => x.GuestKey).MaximumLength(512);
        RuleFor(x => x)
            .Must(x => !string.IsNullOrWhiteSpace(x.GuestKey) || !string.IsNullOrWhiteSpace(x.PhoneNumber))
            .WithMessage("Cần mã hồ sơ hoặc số điện thoại khách hàng.");

        RuleFor(x => x.FullName)
            .Must(GuestProfileValidationRules.IsValidFullName)
            .WithMessage($"Họ và tên khách hàng không được vượt quá {GuestProfileValidationRules.MaxFullNameLength} ký tự.")
            .When(x => x.FullName is not null);

        RuleFor(x => x.Email)
            .Must(GuestProfileValidationRules.IsValidEmail)
            .WithMessage("Địa chỉ email không đúng định dạng.")
            .When(x => !string.IsNullOrWhiteSpace(x.Email));

        RuleFor(x => x)
            .Must(x => GuestProfileValidationRules.IsValidIdDocument(x.IdType, x.IdNumber))
            .WithMessage("Thông tin giấy tờ tùy thân (CCCD/Passport) không hợp lệ.")
            .When(x => !string.IsNullOrWhiteSpace(x.IdType) || !string.IsNullOrWhiteSpace(x.IdNumber));

        RuleFor(x => x.Nationality)
            .MaximumLength(GuestProfileValidationRules.MaxNationalityLength)
            .WithMessage($"Quốc tịch không được vượt quá {GuestProfileValidationRules.MaxNationalityLength} ký tự.")
            .When(x => !string.IsNullOrWhiteSpace(x.Nationality));

        RuleFor(x => x.DateOfBirth)
            .Must(dob => GuestProfileValidationRules.IsValidDateOfBirth(dob, DateOnly.FromDateTime(DateTime.UtcNow)))
            .WithMessage("Ngày sinh không hợp lệ hoặc nằm trong tương lai.")
            .When(x => x.DateOfBirth.HasValue);

        RuleFor(x => x.Notes)
            .MaximumLength(GuestProfileValidationRules.MaxNotesLength)
            .WithMessage($"Ghi chú khách hàng không được vượt quá {GuestProfileValidationRules.MaxNotesLength} ký tự.")
            .When(x => !string.IsNullOrEmpty(x.Notes));
    }
}
