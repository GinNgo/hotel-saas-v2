using HotelSaas.Application.Invoices.DTOs;
using MediatR;

namespace HotelSaas.Application.Invoices.Commands.IssueOfficialInvoice;

/// <summary>
/// Issues an official <see cref="Domain.Entities.Invoice"/> record for an eligible scoped reservation.
/// </summary>
/// <param name="ReservationId">Target reservation identifier within caller's scope.</param>
/// <param name="PropertyId">Optional branch verification filter within caller's scope.</param>
/// <param name="BuyerCompanyName">Optional corporate buyer legal name for VAT billing.</param>
/// <param name="BuyerTaxCode">Optional corporate tax identification number.</param>
/// <param name="BuyerAddress">Optional corporate billing address.</param>
/// <param name="BuyerEmail">Optional recipient email for electronic invoice delivery.</param>
/// <param name="Notes">Optional remarks printed on the invoice.</param>
public sealed record IssueOfficialInvoiceCommand(
    Guid ReservationId,
    Guid? PropertyId = null,
    string? BuyerCompanyName = null,
    string? BuyerTaxCode = null,
    string? BuyerAddress = null,
    string? BuyerEmail = null,
    string? Notes = null) : IRequest<InvoiceDetailDto>;
