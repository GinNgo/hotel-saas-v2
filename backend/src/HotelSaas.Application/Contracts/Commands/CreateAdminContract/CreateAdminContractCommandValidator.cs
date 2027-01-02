using FluentValidation;
using HotelSaas.Application.Contracts.Common;

namespace HotelSaas.Application.Contracts.Commands.CreateAdminContract;

public sealed class CreateAdminContractCommandValidator : AbstractValidator<CreateAdminContractCommand>
{
    public CreateAdminContractCommandValidator()
    {
        RuleFor(x => x.ContractNumber)
            .MaximumLength(100)
            .When(x => x.ContractNumber != null);

        RuleFor(x => x.PlanCode)
            .NotEmpty()
            .MaximumLength(50);

        RuleFor(x => x.PlanName)
            .NotEmpty()
            .MaximumLength(200);

        RuleFor(x => x.ContractType)
            .MaximumLength(100)
            .When(x => x.ContractType != null);

        RuleFor(x => x.RepresentativeName)
            .NotEmpty()
            .MaximumLength(200);

        RuleFor(x => x.RepresentativeEmail)
            .NotEmpty().EmailAddress()
            .MaximumLength(256);

        RuleFor(x => x.RepresentativePhone)
            .MaximumLength(50)
            .When(x => x.RepresentativePhone != null);

        RuleFor(x => x.StartDate)
            .NotEmpty().WithMessage("Ngày bắt đầu hợp đồng là bắt buộc.");

        RuleFor(x => x.EndDate)
            .GreaterThan(x => x.StartDate).WithMessage("Ngày kết thúc phải sau ngày bắt đầu hợp đồng.");

        RuleFor(x => x.BillingCycle)
            .MaximumLength(50)
            .Must(value => AdminContractHelper.TryParseBillingCycle(value, out _))
            .WithMessage("Chu kỳ thanh toán không hợp lệ.");

        RuleFor(x => x.ContractValue)
            .GreaterThanOrEqualTo(0);

        RuleFor(x => x.TermsAndConditions)
            .MaximumLength(10000)
            .When(x => x.TermsAndConditions != null);

        RuleFor(x => x.Notes)
            .MaximumLength(4000)
            .When(x => x.Notes != null);
    }
}
