using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Platform;
using HotelSaas.Application.Contracts.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Contracts.Common;

internal static class AdminContractHelper
{
    internal static void EnsureSuperAdmin(ICurrentUserContext currentUser)
    {
        if (!currentUser.IsVerifiedSuperAdmin())
        {
            throw new ForbiddenException("ERR_FORBIDDEN", "Chỉ Quản trị viên Nền tảng (SuperAdmin) mới có quyền quản lý hợp đồng đối tác.");
        }
    }

    internal static AdminContractSummaryDto ToSummaryDto(TenantContract contract) => new()
    {
        Id = contract.Id,
        TenantId = contract.TenantId,
        TenantCode = contract.Tenant?.Code ?? string.Empty,
        TenantName = contract.Tenant?.Name ?? "Đối tác chưa đặt tên",
        ContractNumber = contract.ContractNumber,
        PlanCode = contract.PlanCode,
        PlanName = contract.PlanName,
        ContractType = contract.ContractType,
        RepresentativeName = contract.RepresentativeName,
        RepresentativeEmail = contract.RepresentativeEmail,
        RepresentativePhone = contract.RepresentativePhone,
        StartDate = contract.StartDate,
        EndDate = contract.EndDate,
        BillingCycle = contract.BillingCycle.ToString(),
        ContractValue = contract.ContractValue,
        Status = contract.Status.ToString(),
        SignedAtUtc = contract.SignedAtUtc,
        HasDigitalSignature = !string.IsNullOrEmpty(contract.DigitalSignatureHash),
        DigitalSignatureHash = contract.DigitalSignatureHash,
        Notes = contract.Notes,
        CreatedAtUtc = contract.CreatedAtUtc
    };

    internal static AdminContractDetailDto ToDetailDto(
        TenantContract contract,
        string? tenantName,
        string? tenantCode,
        int activePropertiesCount = 0,
        int activeRoomsCount = 0) => new()
    {
        Id = contract.Id,
        TenantId = contract.TenantId,
        TenantName = tenantName ?? "Đối tác",
        TenantCode = tenantCode ?? string.Empty,
        ContractNumber = contract.ContractNumber,
        PlanCode = contract.PlanCode,
        PlanName = contract.PlanName,
        ContractType = contract.ContractType,
        RepresentativeName = contract.RepresentativeName,
        RepresentativeEmail = contract.RepresentativeEmail,
        RepresentativePhone = contract.RepresentativePhone,
        StartDate = contract.StartDate,
        EndDate = contract.EndDate,
        BillingCycle = contract.BillingCycle.ToString(),
        ContractValue = contract.ContractValue,
        Status = contract.Status.ToString(),
        SignedAtUtc = contract.SignedAtUtc,
        DigitalSignatureHash = contract.DigitalSignatureHash,
        TermsAndConditions = contract.TermsAndConditions,
        Notes = contract.Notes,
        ActivePropertiesCount = activePropertiesCount,
        ActiveRoomsCount = activeRoomsCount,
        CreatedAtUtc = contract.CreatedAtUtc
    };

    internal static bool TryParseBillingCycle(string? rawCycle, out BillingCycle cycle)
    {
        var value = rawCycle?.Trim();
        if (string.IsNullOrEmpty(value))
        {
            cycle = BillingCycle.Monthly;
            return true;
        }

        if (value.Equals("Yearly", StringComparison.OrdinalIgnoreCase))
        {
            cycle = BillingCycle.Annual;
            return true;
        }

        return Enum.TryParse(value, true, out cycle) && Enum.IsDefined(cycle) && !value.Contains(',');
    }

    internal static BillingCycle ParseBillingCycle(string? rawCycle) =>
        TryParseBillingCycle(rawCycle, out var cycle)
            ? cycle
            : throw new BadRequestException("ERR_BILLING_CYCLE", "Chu kỳ thanh toán không hợp lệ.");

    internal static async Task<SubscriptionPlan> RequireActivePlanAsync(
        IApplicationDbContext context, string code, CancellationToken cancellationToken)
    {
        var normalized = code.Trim().ToUpperInvariant();
        return await context.SubscriptionPlans.AsNoTracking()
            .FirstOrDefaultAsync(plan => plan.Code == normalized && plan.IsActive, cancellationToken)
            ?? throw new BadRequestException("ERR_CONTRACT_PLAN", "Gói dịch vụ không tồn tại hoặc đã ngừng cung cấp.");
    }
}
