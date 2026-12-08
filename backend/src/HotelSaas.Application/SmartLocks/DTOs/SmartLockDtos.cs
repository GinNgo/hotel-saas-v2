using HotelSaas.Domain.Entities;

namespace HotelSaas.Application.SmartLocks.DTOs;

public sealed record SmartLockDeviceDto
{
    public Guid Id { get; init; }
    public Guid RoomId { get; init; }
    public string RoomNumber { get; init; } = string.Empty;
    public string DeviceCode { get; init; } = string.Empty;
    public string? DeviceName { get; init; }
    public string Provider { get; init; } = string.Empty;
    public int BatteryPercent { get; init; }
    public bool IsOnline { get; init; }
    public string? FirmwareVersion { get; init; }
    public DateTime? LastHeartbeatUtc { get; init; }
    public string ActivePinStatus { get; init; } = "None";

    public static SmartLockDeviceDto FromEntity(
        SmartLockDevice device,
        string? roomNumber = null,
        string? activePinStatus = null)
    {
        return new SmartLockDeviceDto
        {
            Id = device.Id,
            RoomId = device.RoomId,
            RoomNumber = roomNumber ?? device.Room?.RoomNumber ?? "—",
            DeviceCode = device.DeviceCode,
            DeviceName = device.DeviceName,
            Provider = device.Provider.ToString(),
            BatteryPercent = device.BatteryPercent,
            IsOnline = device.IsOnline,
            FirmwareVersion = device.FirmwareVersion,
            LastHeartbeatUtc = device.LastHeartbeatUtc,
            ActivePinStatus = activePinStatus ?? "None"
        };
    }
}

public sealed record SmartLockDeviceListResponse(
    IReadOnlyList<SmartLockDeviceDto> Items,
    int TotalCount);

public sealed record SmartLockAccessLogDto
{
    public Guid Id { get; init; }
    public Guid RoomId { get; init; }
    public Guid? ReservationId { get; init; }
    public string Action { get; init; } = string.Empty;
    public string MaskedPin { get; init; } = SmartLockPinMasker.FullyMaskedPlaceholder;
    public string ActorName { get; init; } = string.Empty;
    public string? Reason { get; init; }
    public DateTime CreatedAtUtc { get; init; }

    public static SmartLockAccessLogDto FromEntity(SmartLockAccessLog log)
    {
        var safeMaskedPin = SanitizeMaskedPin(log.MaskedPin);
        return new SmartLockAccessLogDto
        {
            Id = log.Id,
            RoomId = log.RoomId,
            ReservationId = log.ReservationId,
            Action = log.Action.ToString(),
            MaskedPin = safeMaskedPin,
            ActorName = log.ActorName,
            Reason = log.Reason,
            CreatedAtUtc = log.CreatedAtUtc
        };
    }

    private static string SanitizeMaskedPin(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return SmartLockPinMasker.FullyMaskedPlaceholder;
        }

        var trimmed = value.Trim();
        if (trimmed.All(char.IsDigit))
        {
            return SmartLockPinMasker.MaskPin(trimmed);
        }

        return trimmed;
    }
}

public sealed record SmartLockTestResultDto(
    Guid RoomId,
    string DeviceCode,
    bool IsReachable,
    bool IsSimulated,
    int LatencyMs,
    string Message,
    DateTime TestedAtUtc);
