using FluentValidation;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.SmartLocks.Commands.UpsertSmartLockDevice;

public sealed class UpsertSmartLockDeviceCommandValidator : AbstractValidator<UpsertSmartLockDeviceCommand>
{
    public UpsertSmartLockDeviceCommandValidator()
    {
        RuleFor(x => x.RoomId)
            .NotEmpty()
            .WithMessage("Mã phòng là bắt buộc.");

        RuleFor(x => x.DeviceCode)
            .Must(SmartLockDeviceValidationRules.IsValidDeviceCode)
            .WithMessage("Mã thiết bị (DeviceCode) phải dài 3–64 ký tự gồm chữ, số, dấu '-' hoặc '_'.");

        RuleFor(x => x.Provider)
            .Must(p => !string.IsNullOrWhiteSpace(p) && Enum.TryParse<SmartLockProvider>(p.Trim(), true, out _))
            .WithMessage("Nhà cung cấp SmartLock không hợp lệ (hỗ trợ MockVirtual, TTLock, Yale, GenericWebhook).");

        RuleFor(x => x.BatteryPercent)
            .Must(SmartLockDeviceValidationRules.IsValidBatteryPercent)
            .WithMessage("Mức pin phải nằm trong khoảng 0 đến 100%.");
    }
}
