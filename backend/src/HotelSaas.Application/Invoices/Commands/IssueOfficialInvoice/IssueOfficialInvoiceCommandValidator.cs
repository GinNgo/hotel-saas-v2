using FluentValidation;

namespace HotelSaas.Application.Invoices.Commands.IssueOfficialInvoice;

/// <summary>
/// Validates inputs supplied when issuing an official reservation invoice.
/// </summary>
public sealed class IssueOfficialInvoiceCommandValidator : AbstractValidator<IssueOfficialInvoiceCommand>
{
    /// <summary>Initializes validation rules for official invoice issuance.</summary>
    public IssueOfficialInvoiceCommandValidator()
    {
        RuleFor(command => command.ReservationId)
            .NotEmpty()
            .WithMessage("Vui lòng chọn đơn đặt phòng hợp lệ để phát hành hóa đơn.");

        RuleFor(command => command.BuyerCompanyName)
            .MaximumLength(200)
            .When(command => !string.IsNullOrWhiteSpace(command.BuyerCompanyName));

        RuleFor(command => command.BuyerTaxCode)
            .MaximumLength(50)
            .When(command => !string.IsNullOrWhiteSpace(command.BuyerTaxCode));

        RuleFor(command => command.BuyerAddress)
            .MaximumLength(300)
            .When(command => !string.IsNullOrWhiteSpace(command.BuyerAddress));

        RuleFor(command => command.BuyerEmail)
            .EmailAddress()
            .MaximumLength(200)
            .When(command => !string.IsNullOrWhiteSpace(command.BuyerEmail))
            .WithMessage("Email nhận hóa đơn điện tử không hợp lệ.");

        RuleFor(command => command.Notes)
            .MaximumLength(500)
            .When(command => !string.IsNullOrWhiteSpace(command.Notes));
    }
}
