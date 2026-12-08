using HotelSaas.Application.CashierShifts.DTOs;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.CashierShifts.Commands.OpenCashierShift;

public sealed record OpenCashierShiftCommand : IRequest<CashierShiftDto>
{
    public decimal OpeningFloatVnd { get; init; }
    public string? HandoverNotes { get; init; }
}

public sealed class OpenCashierShiftCommandHandler : IRequestHandler<OpenCashierShiftCommand, CashierShiftDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentPropertyService _currentPropertyService;
    private readonly ICurrentUserContext _userContext;
    private readonly IAuditLogService? _auditLogService;

    public OpenCashierShiftCommandHandler(
        IApplicationDbContext context,
        ICurrentTenantService currentTenantService,
        ICurrentPropertyService currentPropertyService,
        ICurrentUserContext userContext,
        IAuditLogService? auditLogService = null)
    {
        _context = context;
        _currentTenantService = currentTenantService;
        _currentPropertyService = currentPropertyService;
        _userContext = userContext;
        _auditLogService = auditLogService;
    }

    public async Task<CashierShiftDto> Handle(OpenCashierShiftCommand request, CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId ?? _userContext.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tổ chức lưu trú (Tenant).");
        }

        var propertyId = _currentPropertyService.PropertyId ?? _userContext.PropertyId;
        if (!propertyId.HasValue || propertyId.Value == Guid.Empty)
        {
            throw new BadRequestException("ERR_PROPERTY_REQUIRED", "Vui lòng chọn chi nhánh trước khi mở ca thu ngân.");
        }

        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tài khoản thu ngân.");
        }

        var hasOpenShift = await _context.CashierShifts
            .AsNoTracking()
            .AnyAsync(
                s => s.TenantId == tenantId.Value &&
                     s.PropertyId == propertyId.Value &&
                     s.CashierUserId == userId &&
                     s.Status == CashierShiftStatus.Open,
                cancellationToken);

        if (hasOpenShift)
        {
            throw new ConflictException(
                "ERR_CASHIER_SHIFT_ALREADY_OPEN",
                "Thu ngân đang có một ca làm việc chưa đóng tại chi nhánh này.");
        }

        var property = await _context.Properties
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == propertyId.Value && p.TenantId == tenantId.Value, cancellationToken);

        if (property is null)
        {
            throw new NotFoundException("Không tìm thấy chi nhánh trong phạm vi truy cập.");
        }

        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);

        var cashierName = !string.IsNullOrWhiteSpace(user?.FullName)
            ? user.FullName.Trim()
            : (!string.IsNullOrWhiteSpace(_userContext.Email) ? _userContext.Email.Trim() : "Thu ngân");

        var utcNow = DateTime.UtcNow;
        var dayStartUtc = utcNow.Date;
        var dayEndUtc = dayStartUtc.AddDays(1);
        var todayCount = await _context.CashierShifts
            .AsNoTracking()
            .CountAsync(
                s => s.TenantId == tenantId.Value &&
                     s.PropertyId == propertyId.Value &&
                     s.OpenedAtUtc >= dayStartUtc &&
                     s.OpenedAtUtc < dayEndUtc,
                cancellationToken);

        var shiftCode = $"SH-{utcNow:yyyyMMdd}-{todayCount + 1:D2}";
        var codeExists = await _context.CashierShifts
            .AsNoTracking()
            .AnyAsync(s => s.TenantId == tenantId.Value && s.PropertyId == propertyId.Value && s.ShiftCode == shiftCode, cancellationToken);
        if (codeExists)
        {
            shiftCode = $"SH-{utcNow:yyyyMMdd}-{utcNow:HHmmss}";
        }

        var trimmedNotes = string.IsNullOrWhiteSpace(request.HandoverNotes) ? null : request.HandoverNotes.Trim();

        var shift = new CashierShift
        {
            TenantId = tenantId.Value,
            PropertyId = propertyId.Value,
            CashierUserId = userId,
            CashierName = cashierName,
            ShiftCode = shiftCode,
            OpenedAtUtc = utcNow,
            OpeningFloatVnd = request.OpeningFloatVnd,
            ExpectedCashVnd = request.OpeningFloatVnd,
            CashRevenueVnd = 0m,
            TransferRevenueVnd = 0m,
            RefundPayoutVnd = 0m,
            Status = CashierShiftStatus.Open,
            HandoverNotes = trimmedNotes,
            CreatedAtUtc = utcNow,
            UpdatedAtUtc = utcNow
        };

        _context.CashierShifts.Add(shift);
        await _context.SaveChangesAsync(cancellationToken);

        if (_auditLogService is not null)
        {
            await _auditLogService.RecordActionAsync(
                "OpenCashierShift",
                nameof(CashierShift),
                shift.Id,
                oldValues: null,
                newValues: new
                {
                    shift.ShiftCode,
                    shift.CashierUserId,
                    shift.CashierName,
                    shift.OpeningFloatVnd,
                    shift.OpenedAtUtc,
                    shift.HandoverNotes
                },
                propertyId: propertyId.Value,
                cancellationToken: cancellationToken);
        }

        return CashierShiftDto.FromEntity(shift, property.Name, 0m);
    }
}
