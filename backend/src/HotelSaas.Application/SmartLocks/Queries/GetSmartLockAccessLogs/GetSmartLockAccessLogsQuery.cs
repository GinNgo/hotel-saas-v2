using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.SmartLocks.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.SmartLocks.Queries.GetSmartLockAccessLogs;

public sealed record GetSmartLockAccessLogsQuery(Guid? RoomId = null, int Limit = 50) : IRequest<IReadOnlyList<SmartLockAccessLogDto>>;

public sealed class GetSmartLockAccessLogsQueryHandler : IRequestHandler<GetSmartLockAccessLogsQuery, IReadOnlyList<SmartLockAccessLogDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentPropertyService _currentPropertyService;
    private readonly ICurrentUserContext _userContext;

    public GetSmartLockAccessLogsQueryHandler(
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

    public async Task<IReadOnlyList<SmartLockAccessLogDto>> Handle(GetSmartLockAccessLogsQuery request, CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId ?? _userContext.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tổ chức lưu trú (Tenant).");
        }

        var propertyId = _currentPropertyService.PropertyId ?? _userContext.PropertyId;
        if (!propertyId.HasValue || propertyId.Value == Guid.Empty)
        {
            throw new BadRequestException("ERR_PROPERTY_REQUIRED", "Vui lòng chọn chi nhánh để xem nhật ký SmartLock.");
        }

        var limit = Math.Clamp(request.Limit, 1, 200);

        var query = _context.SmartLockAccessLogs
            .AsNoTracking()
            .Where(l => l.TenantId == tenantId.Value && l.PropertyId == propertyId.Value);

        if (request.RoomId.HasValue && request.RoomId.Value != Guid.Empty)
        {
            query = query.Where(l => l.RoomId == request.RoomId.Value);
        }

        var logs = await query
            .OrderByDescending(l => l.CreatedAtUtc)
            .Take(limit)
            .ToListAsync(cancellationToken);

        return logs
            .Select(SmartLockAccessLogDto.FromEntity)
            .ToList();
    }
}
