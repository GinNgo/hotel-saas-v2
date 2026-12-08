using FluentValidation;

namespace HotelSaas.Application.CashierShifts.Commands.CloseCashierShift;

public sealed class CloseCashierShiftCommandValidator : AbstractValidator<CloseCashierShiftCommand>
{
    public CloseCashierShiftCommandValidator()
    {
        RuleFor(x => x.ShiftId)
            .NotEmpty()
            .WithMessage("Mã ca thu ngân là bắt buộc.");

        RuleFor(x => x.ActualCountedCashVnd)
            .Must(CashierShiftValidationRules.IsValidActualCountedCash)
            .WithMessage("Tiền mặt kiểm đếm thực tế phải là số nguyên không âm trong giới hạn cho phép (VND).");

        RuleFor(x => x.HandoverNotes)
            .Must(CashierShiftValidationRules.IsValidHandoverNotes)
            .WithMessage($"Ghi chú bàn giao không được vượt quá {CashierShiftValidationRules.MaxHandoverNotesLength} ký tự.");
    }
}
