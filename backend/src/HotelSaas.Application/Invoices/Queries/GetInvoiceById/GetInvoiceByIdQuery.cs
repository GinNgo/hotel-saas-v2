using HotelSaas.Application.Invoices.DTOs;
using MediatR;

namespace HotelSaas.Application.Invoices.Queries.GetInvoiceById;

/// <summary>
/// Requests full detail, line items, and linked payment transactions for a single invoice.
/// </summary>
/// <param name="InvoiceId">Unique identifier of the invoice.</param>
/// <param name="PropertyId">Optional branch verification filter within caller scope.</param>
public sealed record GetInvoiceByIdQuery(Guid InvoiceId, Guid? PropertyId = null) : IRequest<InvoiceDetailDto>;
