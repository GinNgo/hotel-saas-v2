using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Contracts.Common;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Contracts.Queries.GetAdminContracts;

public sealed record AdminContractPreviewDto(
    Guid Id, string ContractNumber, string TenantName, string PlanName,
    string RepresentativeName, decimal ContractValue, string Status);

public sealed record GetAdminContractPreviewQuery(
    string? SortBy = null, string? SortDirection = null
) : IRequest<List<AdminContractPreviewDto>>;

public sealed class GetAdminContractPreviewQueryHandler(
    IApplicationDbContext context, ICurrentUserContext currentUser)
    : IRequestHandler<GetAdminContractPreviewQuery, List<AdminContractPreviewDto>>
{
    public async Task<List<AdminContractPreviewDto>> Handle(
        GetAdminContractPreviewQuery request, CancellationToken cancellationToken)
    {
        AdminContractHelper.EnsureSuperAdmin(currentUser);

        var rows = context.TenantContracts.IgnoreQueryFilters().AsNoTracking();
        if (currentUser.TenantId is Guid scopedTenant)
        {
            rows = rows.Where(c => c.TenantId == scopedTenant);
        }
        var ordered = request.SortBy switch
        {
            "contractNumber" => rows.OrderField(c => c.ContractNumber, request.SortDirection),
            "tenantName" => rows.OrderField(c => c.Tenant == null ? "Đối tác chưa đặt tên" : c.Tenant.Name, request.SortDirection),
            "status" => rows.OrderField(c => c.Status, request.SortDirection),
            "contractValue" => rows.OrderField(c => c.ContractValue, request.SortDirection ?? "desc"),
            _ => rows.OrderByDescending(c => c.ContractValue)
        };

        return await ordered.ThenByDescending(c => c.CreatedAtUtc).ThenBy(c => c.Id)
            .Take(6)
            .Select(c => new AdminContractPreviewDto(
                c.Id, c.ContractNumber, c.Tenant == null ? "Đối tác chưa đặt tên" : c.Tenant.Name,
                c.PlanName, c.RepresentativeName, c.ContractValue, c.Status.ToString()))
            .ToListAsync(cancellationToken);
    }
}
