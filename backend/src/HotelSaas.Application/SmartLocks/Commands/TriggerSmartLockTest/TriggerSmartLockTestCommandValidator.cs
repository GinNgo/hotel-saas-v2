using FluentValidation;

namespace HotelSaas.Application.SmartLocks.Commands.TriggerSmartLockTest;

public sealed class TriggerSmartLockTestCommandValidator : AbstractValidator<TriggerSmartLockTestCommand>
{
    public TriggerSmartLockTestCommandValidator()
    {
        RuleFor(x => x.RoomId)
            .NotEmpty()
            .WithMessage("Mã phòng là bắt buộc.");
    }
}
