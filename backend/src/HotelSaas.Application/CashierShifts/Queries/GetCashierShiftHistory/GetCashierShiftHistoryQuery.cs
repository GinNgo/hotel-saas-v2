using HotelSaas.Application.CashierShifts.DTOs;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.CashierShifts.Queries.GetCashierShiftHistory;

public sealed record GetCashierShiftHistoryQuery : IRequest<CashierShiftHistoryResponse>
{
    public int PageNumber { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}

public sealed class GetCashierShiftHistoryQueryHandler : IRequestHandler<GetCashierShiftHistoryQuery, CashierShiftHistoryResponse>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentPropertyService _currentPropertyService;
    private readonly ICurrentUserContext _userContext;

    public GetCashierShiftHistoryQueryHandler(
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

    public async Task<CashierShiftHistoryResponse> Handle(GetCashierShiftHistoryQuery request, CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId ?? _userContext.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tổ chức lưu trú (Tenant).");
        }

        var propertyId = _currentPropertyService.PropertyId ?? _userContext.PropertyId;
        if (!propertyId.HasValue || propertyId.Value == Guid.Empty)
        {
            throw new BadRequestException("ERR_PROPERTY_REQUIRED", "Vui lòng chọn chi nhánh để xem lịch sử ca thu ngân.");
        }

        var pageNumber = Math.Max(1, request.PageNumber);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var query = _context.CashierShifts
            .AsNoTracking()
            .Include(s => s.Property)
            .Where(s => s.TenantId == tenantId.Value && s.PropertyId == propertyId.Value);

        var totalCount = await query.CountAsync(cancellationToken);

        var entities = await query
            .OrderByDescending(s => s.OpenedAtUtc)
            .ThenByDescending(s => s.CreatedAtUtc)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var items = entities
            .Select(s => CashierShiftDto.FromEntity(s, s.Property?.Name))
            .ToList();

        return new CashierShiftHistoryResponse(items, totalCount, pageNumber, pageSize);
    }
}
