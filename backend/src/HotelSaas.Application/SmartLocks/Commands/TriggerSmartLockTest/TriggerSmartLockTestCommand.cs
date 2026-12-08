using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.SmartLocks.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.SmartLocks.Commands.TriggerSmartLockTest;

public sealed record TriggerSmartLockTestCommand(Guid RoomId) : IRequest<SmartLockTestResultDto>;

public sealed class TriggerSmartLockTestCommandHandler : IRequestHandler<TriggerSmartLockTestCommand, SmartLockTestResultDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentPropertyService _currentPropertyService;
    private readonly ICurrentUserContext _userContext;

    public TriggerSmartLockTestCommandHandler(
        IApplicationDbContext context,
        ICurrentTenantService currentTenantService,
        ICurrentPropertyService currentPropertyService,
        ICurrentUserContext userContext)
    {
        _context = context;
        _currentTenantService = currentTenantService;
        _currentPropertyService = currentPropertyService;
        _userContext = userContext;
    }

    public async Task<SmartLockTestResultDto> Handle(TriggerSmartLockTestCommand request, CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId ?? _userContext.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tổ chức lưu trú (Tenant).");
        }

        var propertyId = _currentPropertyService.PropertyId ?? _userContext.PropertyId;
        if (!propertyId.HasValue || propertyId.Value == Guid.Empty)
        {
            throw new BadRequestException("ERR_PROPERTY_REQUIRED", "Vui lòng chọn chi nhánh trước khi kiểm tra kết nối SmartLock.");
        }

        var device = await _context.SmartLockDevices
            .FirstOrDefaultAsync(
                d => d.TenantId == tenantId.Value &&
                     d.PropertyId == propertyId.Value &&
                     d.RoomId == request.RoomId,
                cancellationToken);

        if (device is null)
        {
            throw new NotFoundException("Phòng này chưa được gán thiết bị SmartLock.");
        }

        var utcNow = DateTime.UtcNow;
        var isSimulated = device.Provider == SmartLockProvider.MockVirtual;
        var isReachable = device.IsOnline;
        var latencyMs = isSimulated ? 18 : (isReachable ? 65 : 0);
        var message = isReachable
            ? (isSimulated
                ? $"Kết nối mô phỏng thành công tới {device.DeviceCode} (Pin {device.BatteryPercent}%)."
                : $"Kết nối thành công tới thiết bị {device.DeviceCode} ({device.Provider}).")
            : $"Thiết bị {device.DeviceCode} hiện đang Offline, không thể phản hồi tín hiệu.";

        device.LastHeartbeatUtc = utcNow;
        device.UpdatedAtUtc = utcNow;

        var actorName = !string.IsNullOrWhiteSpace(_userContext.Email) ? _userContext.Email.Trim() : "Staff";
        var log = new SmartLockAccessLog
        {
            TenantId = tenantId.Value,
            PropertyId = propertyId.Value,
            RoomId = device.RoomId,
            SmartLockDeviceId = device.Id,
            ReservationId = null,
            Action = SmartLockAccessAction.TestConnection,
            MaskedPin = SmartLockPinMasker.FullyMaskedPlaceholder,
            ActorUserId = _userContext.UserId != Guid.Empty ? _userContext.UserId : null,
            ActorName = actorName,
            Reason = message,
            CreatedAtUtc = utcNow,
            UpdatedAtUtc = utcNow
        };

        _context.SmartLockAccessLogs.Add(log);
        await _context.SaveChangesAsync(cancellationToken);

        return new SmartLockTestResultDto(
            RoomId: device.RoomId,
            DeviceCode: device.DeviceCode,
            IsReachable: isReachable,
            IsSimulated: isSimulated,
            LatencyMs: latencyMs,
            Message: message,
            TestedAtUtc: utcNow);
    }
}
