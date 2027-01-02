using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using FluentValidation;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Application.Subscriptions.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Subscriptions.Commands.InitiateSubscriptionUpgrade;

public sealed record InitiateSubscriptionUpgradeCommand(
    int TargetTier,
    BillingCycle BillingCycle = BillingCycle.Monthly,
    string? ClientIp = null,
    string? ReturnUrl = null,
    decimal? ExpectedAmount = null,
    string? PlanCode = null
) : IRequest<SubscriptionUpgradeInitiationDto>;

public sealed class InitiateSubscriptionUpgradeCommandValidator
    : AbstractValidator<InitiateSubscriptionUpgradeCommand>
{
    public InitiateSubscriptionUpgradeCommandValidator()
    {
        RuleFor(x => x.TargetTier)
            .Must(v => Enum.IsDefined(typeof(SubscriptionTier), v))
            .WithMessage("Gói cước nâng cấp không hợp lệ.");

        RuleFor(x => x.BillingCycle)
            .IsInEnum().WithMessage("Chu kỳ thanh toán không hợp lệ.");

        RuleFor(x => x.PlanCode).MaximumLength(100);
        RuleFor(x => x.ExpectedAmount).GreaterThan(0m);

        RuleFor(x => x.ReturnUrl)
            .MaximumLength(500).WithMessage("URL quay lại không được vượt quá 500 ký tự.")
            .Must(url => string.IsNullOrWhiteSpace(url) ||
                         Uri.TryCreate(url, UriKind.Absolute, out var uri) &&
                         (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
            .WithMessage("URL quay lại VNPay phải là địa chỉ HTTP/HTTPS hợp lệ.");
    }
}

public sealed class InitiateSubscriptionUpgradeCommandHandler
    : IRequestHandler<InitiateSubscriptionUpgradeCommand, SubscriptionUpgradeInitiationDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _tenantService;
    private readonly ICurrentUserContext _currentUser;
    private readonly IVnpayPaymentService? _vnpayPaymentService;

    public InitiateSubscriptionUpgradeCommandHandler(
        IApplicationDbContext context,
        ICurrentTenantService tenantService,
        ICurrentUserContext currentUser,
        IVnpayPaymentService? vnpayPaymentService = null)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _tenantService = tenantService ?? throw new ArgumentNullException(nameof(tenantService));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
        _vnpayPaymentService = vnpayPaymentService;
    }

    public async Task<SubscriptionUpgradeInitiationDto> Handle(
        InitiateSubscriptionUpgradeCommand request,
        CancellationToken cancellationToken)
    {
        var tenantId = _tenantService.TenantId ?? _currentUser.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new ForbiddenException("ERR_TENANT_REQUIRED", "Yêu cầu ngữ cảnh doanh nghiệp hợp lệ.");
        }

        await using var tx = await SubscriptionCatalogHelper.BeginMutationAsync(_context, tenantId.Value, cancellationToken);
        var targetTier = (SubscriptionTier)request.TargetTier;
        var catalog = await SubscriptionCatalogHelper.LoadCatalogAsync(_context, activeOnly: true, cancellationToken);
        var targetPlan = catalog.FirstOrDefault(p => p.Tier == request.TargetTier &&
            (request.PlanCode == null || string.Equals(p.PlanCode, request.PlanCode.Trim(), StringComparison.OrdinalIgnoreCase)))
            ?? throw new BadRequestException("ERR_PLAN_UNAVAILABLE", "Gói dịch vụ không còn được bán. Vui lòng tải lại bảng giá.");
        var quote = targetPlan.Prices.SingleOrDefault(p => p.BillingCycle == (int)request.BillingCycle);
        if (quote == null || quote.Amount <= 0m)
        {
            throw new BadRequestException("ERR_PRICE_UNAVAILABLE", "Chưa có giá hợp lệ cho kỳ thanh toán đã chọn.");
        }
        var amount = quote.Amount;
        if (request.ExpectedAmount.HasValue && request.ExpectedAmount != amount)
        {
            throw new ConflictException("ERR_SUBSCRIPTION_PRICE_CHANGED", "Giá gói đã thay đổi. Vui lòng tải lại và xác nhận giá mới.");
        }

        var now = DateTime.UtcNow;
        var subscription = await _context.Subscriptions
            .IgnoreQueryFilters()
            .Where(s => s.TenantId == tenantId.Value)
            .OrderByDescending(s => s.CreatedAtUtc).ThenByDescending(s => s.Id)
            .FirstOrDefaultAsync(cancellationToken);

        if (subscription != null)
        {
            await SubscriptionCatalogHelper.EnsurePlanChangeAsync(_context, subscription, targetPlan, now, cancellationToken);
        }
        else
        {
            var legacyTier = await SubscriptionCatalogHelper.LegacyTierAsync(_context, tenantId.Value, cancellationToken);
            var basePlan = SubscriptionCatalogHelper.ResolvePlanForTier(catalog, SubscriptionTier.Basic);
            subscription = new Subscription
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId.Value,
                Tier = legacyTier ?? SubscriptionTier.Basic,
                BillingCycle = BillingCycle.Monthly,
                Status = legacyTier.HasValue ? SubscriptionStatus.Active : SubscriptionStatus.Trial,
                PricePerCycle = legacyTier.HasValue ? 0m : basePlan.MonthlyPrice,
                Currency = "VND",
                CurrentPeriodStartUtc = now,
                CurrentPeriodEndUtc = legacyTier.HasValue ? DateTime.MaxValue : now,
                AutoRenew = !legacyTier.HasValue,
                CreatedAtUtc = now,
                UpdatedAtUtc = now
            };
            await SubscriptionCatalogHelper.EnsurePlanChangeAsync(_context, subscription, targetPlan, now, cancellationToken);
            _context.Subscriptions.Add(subscription);
        }

        // Double-clicks and network retries for the same quote must reuse the same invoice.
        var prefix = $"SUB_{(int)targetTier}_{(int)request.BillingCycle}_";
        var cutoff = now.AddMinutes(-15);
        var pendingPayment = await _context.SubscriptionPayments.IgnoreQueryFilters()
            .Where(p => p.TenantId == tenantId.Value && p.SubscriptionId == subscription.Id &&
                p.Status == PaymentStatus.Pending && p.Amount == amount && p.CreatedAtUtc >= cutoff &&
                p.TransactionRef != null && p.TransactionRef.StartsWith(prefix) && p.InvoiceNumber != null)
            .OrderByDescending(p => p.CreatedAtUtc).FirstOrDefaultAsync(cancellationToken);
        if (pendingPayment == null)
        {
            var shortSuffix = Guid.NewGuid().ToString("N")[..10].ToUpperInvariant();
            pendingPayment = new SubscriptionPayment
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId.Value,
                SubscriptionId = subscription.Id,
                Amount = amount,
                Method = PaymentMethod.VNPay,
                Status = PaymentStatus.Pending,
                TransactionRef = prefix + shortSuffix,
                InvoiceNumber = $"INV-SUB-{now:yyyyMMdd}-{(int)targetTier}-{(int)request.BillingCycle}-{shortSuffix[..6]}",
                CreatedAtUtc = now,
                UpdatedAtUtc = now
            };
            _context.SubscriptionPayments.Add(pendingPayment);
            await _context.SaveChangesAsync(cancellationToken);
        }
        if (tx != null) await tx.CommitAsync(cancellationToken);

        var transactionRef = pendingPayment.TransactionRef!;
        var invoiceNumber = pendingPayment.InvoiceNumber!;
        string? paymentUrl = null;
        if (_vnpayPaymentService != null)
        {
            try
            {
                var clientIp = string.IsNullOrWhiteSpace(request.ClientIp)
                    ? (_currentUser.IpAddress ?? "127.0.0.1")
                    : request.ClientIp;
                var orderInfo = $"Nang cap goi {targetPlan.Name} ({request.BillingCycle}) - {invoiceNumber}";
                var urlResult = _vnpayPaymentService.CreatePaymentUrl(
                    subscription.Id,
                    transactionRef,
                    amount,
                    orderInfo,
                    clientIp,
                    request.ReturnUrl);
                paymentUrl = urlResult.PaymentUrl;
            }
            catch (InvalidOperationException)
            {
                // VNPay gateway credentials may be unset in offline/test environments; pending payment remains created for verification.
                paymentUrl = null;
            }
        }

        return new SubscriptionUpgradeInitiationDto(
            PaymentId: pendingPayment.Id,
            SubscriptionId: subscription.Id,
            TenantId: tenantId.Value,
            TargetTier: (int)targetTier,
            TargetTierName: targetPlan.Name,
            BillingCycle: request.BillingCycle.ToString(),
            Amount: amount,
            Currency: subscription.Currency,
            PaymentStatus: pendingPayment.Status.ToString(),
            TransactionRef: transactionRef,
            InvoiceNumber: invoiceNumber,
            PaymentUrl: paymentUrl,
            IsImmediateActivation: false,
            Message: $"Đã tạo hóa đơn {quote.Months} tháng. Gói dịch vụ sẽ được cập nhật sau khi xác nhận thanh toán."
        );
    }
}
