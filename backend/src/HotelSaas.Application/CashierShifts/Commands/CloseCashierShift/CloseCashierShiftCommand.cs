using HotelSaas.Application.CashierShifts.DTOs;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.CashierShifts.Commands.CloseCashierShift;

public sealed record CloseCashierShiftCommand : IRequest<CashierShiftDto>
{
    public Guid ShiftId { get; init; }
    public decimal ActualCountedCashVnd { get; init; }
    public string? HandoverNotes { get; init; }
}

public sealed class CloseCashierShiftCommandHandler : IRequestHandler<CloseCashierShiftCommand, CashierShiftDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentPropertyService _currentPropertyService;
    private readonly ICurrentUserContext _userContext;
    private readonly IAuditLogService? _auditLogService;

    public CloseCashierShiftCommandHandler(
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

    public async Task<CashierShiftDto> Handle(CloseCashierShiftCommand request, CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId ?? _userContext.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tổ chức lưu trú (Tenant).");
        }

        var propertyId = _currentPropertyService.PropertyId ?? _userContext.PropertyId;
        if (!propertyId.HasValue || propertyId.Value == Guid.Empty)
        {
            throw new BadRequestException("ERR_PROPERTY_REQUIRED", "Vui lòng chọn chi nhánh trước khi đóng ca thu ngân.");
        }

        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tài khoản thu ngân.");
        }

        var shift = await _context.CashierShifts
            .Include(s => s.Property)
            .FirstOrDefaultAsync(
                s => s.Id == request.ShiftId &&
                     s.TenantId == tenantId.Value &&
                     s.PropertyId == propertyId.Value,
                cancellationToken);

        if (shift is null)
        {
            throw new NotFoundException("Không tìm thấy ca thu ngân trong phạm vi truy cập.");
        }

        var isOwnerOrManager = _userContext.IsTenantWide ||
                               _userContext.StaffRole is StaffRole.Owner or StaffRole.Manager;
        if (shift.CashierUserId != userId && !isOwnerOrManager)
        {
            throw new ForbiddenException("Bạn chỉ có quyền đóng ca thu ngân do chính mình mở.");
        }

        if (shift.Status == CashierShiftStatus.Closed)
        {
            throw new ConflictException(
                "ERR_CASHIER_SHIFT_ALREADY_CLOSED",
                "Ca thu ngân này đã được đóng trước đó.");
        }

        var utcNow = DateTime.UtcNow;
        var effectiveClosedAtUtc = utcNow < shift.OpenedAtUtc ? shift.OpenedAtUtc : utcNow;

        var paymentSamples = await _context.Payments
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId.Value &&
                        p.PropertyId == propertyId.Value &&
                        p.PaidAtUtc.HasValue &&
                        p.PaidAtUtc.Value >= shift.OpenedAtUtc &&
                        p.PaidAtUtc.Value <= effectiveClosedAtUtc)
            .Select(p => new CashierShiftTransactionSample(
                p.Id,
                p.TenantId,
                p.PropertyId,
                p.Amount,
                p.Method,
                p.Status,
                p.TransactionRef,
                p.PaidAtUtc,
                null))
            .ToListAsync(cancellationToken);

        var reconciliation = CashierShiftReconciliationCalculator.Reconcile(
            new CashierShiftReconciliationInput(
                TenantId: tenantId.Value,
                PropertyId: propertyId.Value,
                OpenedAtUtc: shift.OpenedAtUtc,
                ClosedAtUtc: effectiveClosedAtUtc,
                OpeningFloatVnd: shift.OpeningFloatVnd,
                ActualCountedCashVnd: request.ActualCountedCashVnd,
                Transactions: paymentSamples,
                CashierUserId: shift.CashierUserId,
                AttributionScope: CashierShiftAttributionScope.PropertyWindow));

        var oldValues = new
        {
            Status = shift.Status.ToString(),
            shift.ExpectedCashVnd,
            shift.ActualCountedCashVnd,
            shift.VarianceVnd
        };

        shift.ClosedAtUtc = effectiveClosedAtUtc;
        shift.CashRevenueVnd = reconciliation.CashRevenueVnd;
        shift.TransferRevenueVnd = reconciliation.TransferRevenueVnd + reconciliation.CardRevenueVnd;
        shift.RefundPayoutVnd = reconciliation.RefundPayoutVnd;
        shift.ExpectedCashVnd = reconciliation.ExpectedCashVnd;
        shift.ActualCountedCashVnd = reconciliation.ActualCountedCashVnd;
        shift.VarianceVnd = reconciliation.VarianceVnd;
        shift.Status = CashierShiftStatus.Closed;
        if (!string.IsNullOrWhiteSpace(request.HandoverNotes))
        {
            shift.HandoverNotes = request.HandoverNotes.Trim();
        }
        shift.UpdatedAtUtc = effectiveClosedAtUtc;

        await _context.SaveChangesAsync(cancellationToken);

        if (_auditLogService is not null)
        {
            await _auditLogService.RecordActionAsync(
                "CloseCashierShift",
                nameof(CashierShift),
                shift.Id,
                oldValues: oldValues,
                newValues: new
                {
                    Status = shift.Status.ToString(),
                    shift.ShiftCode,
                    shift.ClosedAtUtc,
                    shift.CashRevenueVnd,
                    shift.TransferRevenueVnd,
                    shift.RefundPayoutVnd,
                    shift.ExpectedCashVnd,
                    shift.ActualCountedCashVnd,
                    shift.VarianceVnd,
                    shift.HandoverNotes
                },
                propertyId: propertyId.Value,
                cancellationToken: cancellationToken);
        }

        return CashierShiftDto.FromEntity(shift, shift.Property?.Name, reconciliation.CashRefundPayoutVnd);
    }
}
