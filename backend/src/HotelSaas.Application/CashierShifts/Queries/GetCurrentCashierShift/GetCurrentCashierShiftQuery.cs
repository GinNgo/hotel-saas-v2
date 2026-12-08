using HotelSaas.Application.CashierShifts.DTOs;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.CashierShifts.Queries.GetCurrentCashierShift;

public sealed record GetCurrentCashierShiftQuery : IRequest<CurrentCashierShiftResponse>;

public sealed class GetCurrentCashierShiftQueryHandler : IRequestHandler<GetCurrentCashierShiftQuery, CurrentCashierShiftResponse>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentPropertyService _currentPropertyService;
    private readonly ICurrentUserContext _userContext;

    public GetCurrentCashierShiftQueryHandler(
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

    public async Task<CurrentCashierShiftResponse> Handle(GetCurrentCashierShiftQuery request, CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId ?? _userContext.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tổ chức lưu trú (Tenant).");
        }

        var propertyId = _currentPropertyService.PropertyId ?? _userContext.PropertyId;
        if (!propertyId.HasValue || propertyId.Value == Guid.Empty)
        {
            throw new BadRequestException("ERR_PROPERTY_REQUIRED", "Vui lòng chọn chi nhánh để xem ca thu ngân.");
        }

        var userId = _userContext.UserId;
        var shift = await _context.CashierShifts
            .AsNoTracking()
            .Include(s => s.Property)
            .Where(s => s.TenantId == tenantId.Value &&
                        s.PropertyId == propertyId.Value &&
                        s.CashierUserId == userId &&
                        s.Status == CashierShiftStatus.Open)
            .OrderByDescending(s => s.OpenedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

        if (shift is null)
        {
            return new CurrentCashierShiftResponse(false, null);
        }

        var utcNow = DateTime.UtcNow;
        var effectiveNowUtc = utcNow < shift.OpenedAtUtc ? shift.OpenedAtUtc : utcNow;

        var paymentSamples = await _context.Payments
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId.Value &&
                        p.PropertyId == propertyId.Value &&
                        p.PaidAtUtc.HasValue &&
                        p.PaidAtUtc.Value >= shift.OpenedAtUtc &&
                        p.PaidAtUtc.Value <= effectiveNowUtc)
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

        var liveRecon = CashierShiftReconciliationCalculator.Reconcile(
            new CashierShiftReconciliationInput(
                TenantId: tenantId.Value,
                PropertyId: propertyId.Value,
                OpenedAtUtc: shift.OpenedAtUtc,
                ClosedAtUtc: effectiveNowUtc,
                OpeningFloatVnd: shift.OpeningFloatVnd,
                ActualCountedCashVnd: shift.OpeningFloatVnd,
                Transactions: paymentSamples,
                CashierUserId: shift.CashierUserId,
                AttributionScope: CashierShiftAttributionScope.PropertyWindow));

        var dto = CashierShiftDto.FromEntity(shift, shift.Property?.Name, liveRecon.CashRefundPayoutVnd, liveRecon);
        return new CurrentCashierShiftResponse(true, dto);
    }
}
