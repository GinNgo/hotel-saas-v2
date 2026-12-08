using FluentValidation;

namespace HotelSaas.Application.CashierShifts.Commands.OpenCashierShift;

public sealed class OpenCashierShiftCommandValidator : AbstractValidator<OpenCashierShiftCommand>
{
    public OpenCashierShiftCommandValidator()
    {
        RuleFor(x => x.OpeningFloatVnd)
            .Must(CashierShiftValidationRules.IsValidOpeningFloat)
            .WithMessage("Tiền quỹ đầu ca phải là số nguyên không âm trong giới hạn cho phép (VND).");

        RuleFor(x => x.HandoverNotes)
            .Must(CashierShiftValidationRules.IsValidHandoverNotes)
            .WithMessage($"Ghi chú bàn giao không được vượt quá {CashierShiftValidationRules.MaxHandoverNotesLength} ký tự.");
    }
}
