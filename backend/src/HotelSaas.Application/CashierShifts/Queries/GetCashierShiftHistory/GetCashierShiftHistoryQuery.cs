using System.Text.RegularExpressions;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.CashierShifts.DTOs;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.CashierShifts.Queries.GetCashierShiftHistory;

public sealed record GetCashierShiftHistoryQuery : IRequest<CashierShiftHistoryResponse>
{
    public int PageNumber { get; init; } = 1;
    public int PageSize { get; init; } = ListQuery.DefaultSize;
    public string? Search { get; init; }
    public string? SortBy { get; init; }
    public string? SortDirection { get; init; }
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
        var pageSize = ListQuery.Size(request.PageSize);

        var query = _context.CashierShifts
            .AsNoTracking()
            .Include(s => s.Property)
            .Where(s => s.TenantId == tenantId.Value && s.PropertyId == propertyId.Value);

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLowerInvariant();
            var namePattern = ListQuery.NamePattern(term);
            query = query.Where(s => s.ShiftCode.ToLower().Contains(term) || (s.CashierName.ToLower().Contains(term) || (namePattern != null && Regex.IsMatch(s.CashierName.ToLower(), namePattern))));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var ordered = request.SortBy?.Trim().ToLowerInvariant() switch
        {
            "cashiername" => query.OrderField(s => s.CashierName, request.SortDirection),
            "shiftcode" => query.OrderField(s => s.ShiftCode, request.SortDirection),
            "openedatutc" => query.OrderField(s => s.OpenedAtUtc, request.SortDirection),
            "variancevnd" => query.OrderField(s => s.VarianceVnd, request.SortDirection),
            _ => query.OrderByDescending(s => s.OpenedAtUtc).ThenByDescending(s => s.CreatedAtUtc)
        };

        var entities = await ordered
            .ThenBy(s => s.Id)
            .Skip(ListQuery.Offset(pageNumber, pageSize))
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var items = entities
            .Select(s => CashierShiftDto.FromEntity(s, s.Property?.Name))
            .ToList();

        return new CashierShiftHistoryResponse(items, totalCount, pageNumber, pageSize);
    }
}
