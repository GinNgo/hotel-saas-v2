using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.SmartLocks.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.SmartLocks.Commands.UpsertSmartLockDevice;

public sealed record UpsertSmartLockDeviceCommand : IRequest<SmartLockDeviceDto>
{
    public Guid RoomId { get; init; }
    public string DeviceCode { get; init; } = string.Empty;
    public string? DeviceName { get; init; }
    public string Provider { get; init; } = nameof(SmartLockProvider.MockVirtual);
    public int BatteryPercent { get; init; } = 100;
    public bool IsOnline { get; init; } = true;
    public string? FirmwareVersion { get; init; }
}

public sealed class UpsertSmartLockDeviceCommandHandler : IRequestHandler<UpsertSmartLockDeviceCommand, SmartLockDeviceDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentPropertyService _currentPropertyService;
    private readonly ICurrentUserContext _userContext;

    public UpsertSmartLockDeviceCommandHandler(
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

    public async Task<SmartLockDeviceDto> Handle(UpsertSmartLockDeviceCommand request, CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId ?? _userContext.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tổ chức lưu trú (Tenant).");
        }

        var propertyId = _currentPropertyService.PropertyId ?? _userContext.PropertyId;
        if (!propertyId.HasValue || propertyId.Value == Guid.Empty)
        {
            throw new BadRequestException("ERR_PROPERTY_REQUIRED", "Vui lòng chọn chi nhánh trước khi cấu hình thiết bị SmartLock.");
        }

        var room = await _context.Rooms
            .AsNoTracking()
            .FirstOrDefaultAsync(
                r => r.Id == request.RoomId &&
                     r.TenantId == tenantId.Value &&
                     r.PropertyId == propertyId.Value,
                cancellationToken);

        if (room is null)
        {
            throw new NotFoundException("Không tìm thấy phòng trong chi nhánh hiện tại.");
        }

        if (!Enum.TryParse<SmartLockProvider>(request.Provider?.Trim(), ignoreCase: true, out var providerEnum))
        {
            throw new BadRequestException("ERR_INVALID_SMART_LOCK_PROVIDER", $"Nhà cung cấp khóa '{request.Provider}' không được hỗ trợ.");
        }

        var trimmedCode = request.DeviceCode.Trim();
        var duplicateCode = await _context.SmartLockDevices
            .AsNoTracking()
            .AnyAsync(
                d => d.TenantId == tenantId.Value &&
                     d.PropertyId == propertyId.Value &&
                     d.DeviceCode == trimmedCode &&
                     d.RoomId != request.RoomId,
                cancellationToken);

        if (duplicateCode)
        {
            throw new ConflictException(
                "ERR_SMART_LOCK_DEVICE_CODE_DUPLICATE",
                $"Mã thiết bị '{trimmedCode}' đã được gán cho một phòng khác trong chi nhánh.");
        }

        var utcNow = DateTime.UtcNow;
        var resolvedName = string.IsNullOrWhiteSpace(request.DeviceName)
            ? $"SmartLock Phòng {room.RoomNumber}"
            : request.DeviceName.Trim();

        var existing = await _context.SmartLockDevices
            .FirstOrDefaultAsync(
                d => d.TenantId == tenantId.Value &&
                     d.PropertyId == propertyId.Value &&
                     d.RoomId == request.RoomId,
                cancellationToken);

        if (existing is null)
        {
            existing = new SmartLockDevice
            {
                TenantId = tenantId.Value,
                PropertyId = propertyId.Value,
                RoomId = request.RoomId,
                DeviceCode = trimmedCode,
                DeviceName = resolvedName,
                Provider = providerEnum,
                BatteryPercent = request.BatteryPercent,
                IsOnline = request.IsOnline,
                FirmwareVersion = string.IsNullOrWhiteSpace(request.FirmwareVersion) ? null : request.FirmwareVersion.Trim(),
                LastHeartbeatUtc = utcNow,
                CreatedAtUtc = utcNow,
                UpdatedAtUtc = utcNow
            };
            _context.SmartLockDevices.Add(existing);
        }
        else
        {
            existing.DeviceCode = trimmedCode;
            existing.DeviceName = resolvedName;
            existing.Provider = providerEnum;
            existing.BatteryPercent = request.BatteryPercent;
            existing.IsOnline = request.IsOnline;
            if (request.FirmwareVersion is not null)
            {
                existing.FirmwareVersion = string.IsNullOrWhiteSpace(request.FirmwareVersion) ? null : request.FirmwareVersion.Trim();
            }
            existing.LastHeartbeatUtc = utcNow;
            existing.UpdatedAtUtc = utcNow;
        }

        await _context.SaveChangesAsync(cancellationToken);

        return SmartLockDeviceDto.FromEntity(existing, room.RoomNumber);
    }
}
