using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Options;
using HotelSaas.Application.Print.DTOs;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace HotelSaas.Application.Print.Queries.GetPrintableContract;

/// <summary>
/// Builds printable SaaS contracts for authorized users using the configured platform legal identity.
/// </summary>
public sealed class GetPrintableContractQueryHandler : IRequestHandler<GetPrintableContractQuery, PrintableContractDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _currentUser;
    private readonly PlatformLegalOptions _platformLegal;

    /// <summary>
    /// Creates a contract handler that can preserve the existing template when no options are provided.
    /// </summary>
    /// <param name="context">The database context used to read the contract and tenant data.</param>
    /// <param name="currentUser">The verified user context used to authorize access.</param>
    /// <param name="legalOptions">Optional overrides for the platform party's legal details.</param>
    public GetPrintableContractQueryHandler(
        IApplicationDbContext context,
        ICurrentUserContext currentUser,
        IOptions<PlatformLegalOptions>? legalOptions = null)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
        _platformLegal = legalOptions?.Value ?? new PlatformLegalOptions();
    }

    /// <summary>
    /// Authorizes access to the requested contract and maps its platform party from configuration.
    /// </summary>
    /// <param name="request">The query identifying the contract to print.</param>
    /// <param name="cancellationToken">A token to cancel database reads.</param>
    /// <returns>The printable contract with platform and tenant details.</returns>
    public async Task<PrintableContractDto> Handle(GetPrintableContractQuery request, CancellationToken cancellationToken)
    {
        var contract = await _context.TenantContracts
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Include(c => c.Tenant)
            .FirstOrDefaultAsync(c => c.Id == request.ContractId, cancellationToken);

        if (contract == null)
        {
            throw new NotFoundException("Không tìm thấy hợp đồng.");
        }

        if (_currentUser.GlobalRole != GlobalUserRole.SuperAdmin)
        {
            if (!_currentUser.TenantId.HasValue || _currentUser.TenantId.Value != contract.TenantId)
            {
                throw new ForbiddenException("ERR_FORBIDDEN", "Bạn không có quyền truy cập hợp đồng của doanh nghiệp khác.");
            }

            var hasContractAccess = _currentUser.StaffRole == StaffRole.Owner;
            if (!hasContractAccess && _currentUser.RoleId.HasValue && _currentUser.RoleId.Value != Guid.Empty)
            {
                try
                {
                    hasContractAccess = await _context.RolePermissions
                        .AsNoTracking()
                        .AnyAsync(
                            rp => rp.RoleId == _currentUser.RoleId.Value &&
                                  rp.Function != null &&
                                  rp.Function.Code == "SUBSCRIPTIONS" &&
                                  (rp.ActionMask & 1) == 1,
                            cancellationToken);
                }
                catch (NotImplementedException)
                {
                    hasContractAccess = false;
                }
            }

            if (!hasContractAccess)
            {
                throw new ForbiddenException("ERR_FORBIDDEN", "Chỉ Chủ cơ sở hoặc nhân sự được cấp quyền Gói cước mới được xem hợp đồng SaaS.");
            }
        }

        var propertiesCount = await _context.Properties
            .IgnoreQueryFilters()
            .AsNoTracking()
            .CountAsync(p => p.TenantId == contract.TenantId, cancellationToken);

        var roomsCount = await _context.Rooms
            .IgnoreQueryFilters()
            .AsNoTracking()
            .CountAsync(r => r.TenantId == contract.TenantId, cancellationToken);

        var isSigned = contract.SignedAtUtc.HasValue && !string.IsNullOrWhiteSpace(contract.DigitalSignatureHash);

        return new PrintableContractDto
        {
            ContractId = contract.Id,
            ContractNumber = contract.ContractNumber,
            CreatedAtUtc = contract.CreatedAtUtc,
            SignedDate = contract.SignedAtUtc ?? contract.CreatedAtUtc,
            SignedAtUtc = contract.SignedAtUtc,
            Status = contract.Status.ToString(),
            IsSigned = isSigned,
            StartDate = contract.StartDate,
            EndDate = contract.EndDate,
            PlatformCompanyName = _platformLegal.CompanyName,
            PlatformAddress = _platformLegal.Address,
            PlatformTaxCode = _platformLegal.TaxCode,
            PlatformHotline = _platformLegal.Hotline,
            PlatformRepresentative = _platformLegal.Representative,
            TenantCompanyName = contract.Tenant?.Name ?? "Doanh Nghiệp Đối Tác",
            TenantCode = contract.Tenant?.Code ?? "TENANT",
            TenantRepresentative = contract.RepresentativeName,
            TenantEmail = contract.RepresentativeEmail,
            TenantPhone = contract.RepresentativePhone,
            TenantAddress = !string.IsNullOrWhiteSpace(contract.Tenant?.Address)
                ? contract.Tenant!.Address
                : "Địa chỉ trụ sở chính theo Giấy chứng nhận đăng ký doanh nghiệp",
            PlanCode = contract.PlanCode,
            PlanName = contract.PlanName,
            ContractType = contract.ContractType,
            BillingCycle = contract.BillingCycle.ToString(),
            ContractValue = contract.ContractValue,
            MaxPropertiesAllowed = propertiesCount > 0 ? propertiesCount : 3,
            MaxRoomsAllowed = roomsCount > 0 ? roomsCount : 50,
            DigitalSignatureHash = isSigned ? contract.DigitalSignatureHash! : string.Empty,
            TermsAndConditions = contract.TermsAndConditions ?? "Toàn bộ điều khoản cam kết mức độ dịch vụ (SLA 99.9%) và chính sách bảo mật dữ liệu khách sạn."
        };
    }
}
