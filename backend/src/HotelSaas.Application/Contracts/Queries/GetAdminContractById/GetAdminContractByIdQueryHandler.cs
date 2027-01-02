using System;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Contracts.Common;
using HotelSaas.Application.Contracts.DTOs;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Contracts.Queries.GetAdminContractById;

public sealed class GetAdminContractByIdQueryHandler : IRequestHandler<GetAdminContractByIdQuery, AdminContractDetailDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _currentUser;

    public GetAdminContractByIdQueryHandler(IApplicationDbContext context, ICurrentUserContext currentUser)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
    }

    public async Task<AdminContractDetailDto> Handle(GetAdminContractByIdQuery request, CancellationToken cancellationToken)
    {
        AdminContractHelper.EnsureSuperAdmin(_currentUser);

        var scopedTenant = _currentUser.TenantId;
        var contract = await _context.TenantContracts
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Include(c => c.Tenant)
            .FirstOrDefaultAsync(c => c.Id == request.Id && (!scopedTenant.HasValue || c.TenantId == scopedTenant), cancellationToken);

        if (contract == null)
        {
            throw new NotFoundException("Không tìm thấy hợp đồng.");
        }

        var activePropertyIds = await _context.Properties
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(p => p.TenantId == contract.TenantId && p.Status == PropertyStatus.Active)
            .Select(p => p.Id)
            .ToListAsync(cancellationToken);

        var roomsCount = await _context.Rooms
            .IgnoreQueryFilters()
            .AsNoTracking()
            .CountAsync(r => r.TenantId == contract.TenantId && r.IsActive &&
                activePropertyIds.Contains(r.PropertyId), cancellationToken);

        return AdminContractHelper.ToDetailDto(
            contract,
            contract.Tenant?.Name ?? "Đối tác",
            contract.Tenant?.Code ?? string.Empty,
            activePropertyIds.Count,
            roomsCount);
    }
}
