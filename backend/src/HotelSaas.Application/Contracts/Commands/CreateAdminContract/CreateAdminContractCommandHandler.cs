using System;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Contracts.Common;
using HotelSaas.Application.Contracts.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Contracts.Commands.CreateAdminContract;

public sealed class CreateAdminContractCommandHandler : IRequestHandler<CreateAdminContractCommand, AdminContractDetailDto>
{
    private const string DefaultTermsAndConditions =
        "Bên A cung cấp bản quyền sử dụng Nền tảng Quản trị Khách sạn Hotel SaaS Platform v2 theo định mức cam kết. Bên B chịu trách nhiệm thanh toán đúng kỳ hạn và tuân thủ các quy định vận hành an toàn dữ liệu.";

    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _currentUser;

    public CreateAdminContractCommandHandler(IApplicationDbContext context, ICurrentUserContext currentUser)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
    }

    public async Task<AdminContractDetailDto> Handle(CreateAdminContractCommand request, CancellationToken cancellationToken)
    {
        AdminContractHelper.EnsureSuperAdmin(_currentUser);

        if (request.TenantId == Guid.Empty)
        {
            throw new BadRequestException("ERR_TENANT_REQUIRED", "Cần chọn Khách sạn / Doanh nghiệp đối tác.");
        }

        if (_currentUser.TenantId is Guid scopedTenant && scopedTenant != request.TenantId)
        {
            throw new ForbiddenException("ERR_CONTRACT_TENANT", "Đối tác không khớp với phạm vi truy cập.");
        }

        var tenant = await _context.Tenants
            .IgnoreQueryFilters()
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == request.TenantId, cancellationToken);

        if (tenant == null)
        {
            throw new BadRequestException("ERR_TENANT_NOT_FOUND", "Không tìm thấy Khách sạn / Doanh nghiệp đối tác.");
        }

        var contractNo = string.IsNullOrWhiteSpace(request.ContractNumber)
            ? $"HD-{DateTime.UtcNow:yyyyMM}-{Random.Shared.Next(1000, 9999)}"
            : request.ContractNumber.Trim().ToUpperInvariant();

        // Contract numbers are platform-wide, including contracts for other tenants.
        await using var transaction = await _context.BeginTransactionAsync(cancellationToken);
        await _context.LockIdempotencyKeyAsync(Guid.Empty, $"contract-number:{contractNo}", cancellationToken);
        if (await _context.TenantContracts.IgnoreQueryFilters()
            .AnyAsync(c => c.ContractNumber == contractNo, cancellationToken))
        {
            throw new ConflictException("ERR_CONTRACT_NUMBER_EXISTS", "Số hợp đồng đã tồn tại.");
        }

        var plan = await AdminContractHelper.RequireActivePlanAsync(_context, request.PlanCode, cancellationToken);
        var cycle = AdminContractHelper.ParseBillingCycle(request.BillingCycle);
        var type = string.IsNullOrWhiteSpace(request.ContractType) ? "Standard" : request.ContractType.Trim();
        if (string.IsNullOrWhiteSpace(request.ContractNumber))
        {
            // Retries of the same agreement otherwise get different generated numbers.
            await _context.LockIdempotencyKeyAsync(tenant.Id,
                $"contract:{plan.Code}:{request.StartDate:yyyyMMdd}:{request.EndDate:yyyyMMdd}", cancellationToken);
            if (await _context.TenantContracts.IgnoreQueryFilters().AnyAsync(c =>
                c.TenantId == tenant.Id && c.PlanCode == plan.Code && c.ContractType == type &&
                c.StartDate == request.StartDate && c.EndDate == request.EndDate &&
                c.BillingCycle == cycle && c.ContractValue == request.ContractValue &&
                c.Status != TenantContractStatus.Terminated && c.Status != TenantContractStatus.Expired, cancellationToken))
            {
                throw new ConflictException("ERR_CONTRACT_EXISTS", "Đối tác đã có hợp đồng cùng gói, kỳ hạn và giá trị.");
            }
        }

        var now = DateTime.UtcNow;
        var contract = new TenantContract
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            ContractNumber = contractNo,
            PlanCode = plan.Code,
            PlanName = plan.Name,
            ContractType = type,
            RepresentativeName = (request.RepresentativeName ?? string.Empty).Trim(),
            RepresentativeEmail = (request.RepresentativeEmail ?? string.Empty).Trim(),
            RepresentativePhone = request.RepresentativePhone?.Trim() ?? string.Empty,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            BillingCycle = cycle,
            ContractValue = request.ContractValue,
            Status = TenantContractStatus.Draft,
            TermsAndConditions = string.IsNullOrWhiteSpace(request.TermsAndConditions)
                ? DefaultTermsAndConditions
                : request.TermsAndConditions.Trim(),
            Notes = request.Notes?.Trim(),
            CreatedAtUtc = now
        };

        _context.TenantContracts.Add(contract);
        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return AdminContractHelper.ToDetailDto(contract, tenant.Name, tenant.Code);
    }
}
