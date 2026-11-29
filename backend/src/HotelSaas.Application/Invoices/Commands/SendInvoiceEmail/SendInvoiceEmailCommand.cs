using MediatR;

namespace HotelSaas.Application.Invoices.Commands.SendInvoiceEmail;

/// <summary>
/// Result returned after attempting to deliver an invoice summary email (with optional PDF attachment).
/// </summary>
/// <param name="Sent">True when SMTP accepted the message; false when email transport is disabled or unconfigured.</param>
/// <param name="RecipientEmail">Resolved target email address.</param>
/// <param name="InvoiceNumber">Formal or folio invoice identifier displayed in the subject.</param>
/// <param name="HasPdfAttachment">True when a rendered PDF document was attached.</param>
/// <param name="Message">Human-readable Vietnamese delivery outcome message.</param>
public sealed record SendInvoiceEmailResultDto(
    bool Sent,
    string RecipientEmail,
    string InvoiceNumber,
    bool HasPdfAttachment,
    string Message);

/// <summary>
/// Sends or resends an invoice summary email (attaching the rendered PDF when available)
/// for either a formal invoice (<see cref="InvoiceId"/>) or a reservation folio (<see cref="ReservationId"/>).
/// </summary>
public sealed record SendInvoiceEmailCommand(
    Guid? InvoiceId = null,
    Guid? ReservationId = null,
    string? RecipientEmail = null,
    Guid? PropertyId = null) : IRequest<SendInvoiceEmailResultDto>;
