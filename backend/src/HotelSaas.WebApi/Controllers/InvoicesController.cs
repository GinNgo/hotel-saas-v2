using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Invoices.Commands.IssueOfficialInvoice;
using HotelSaas.Application.Invoices.Commands.SendInvoiceEmail;
using HotelSaas.Application.Invoices.DTOs;
using HotelSaas.Application.Invoices.Queries.GetInvoiceById;
using HotelSaas.Application.Invoices.Queries.GetInvoices;
using HotelSaas.Application.Invoices.Queries.GetMonthlyArSummary;
using HotelSaas.Domain.Enums;
using HotelSaas.WebApi.Authorization;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HotelSaas.WebApi.Controllers;

/// <summary>
/// Exposes official B2B/PMS invoice ledger queries, accounts receivable (AR) summaries,
/// and official invoice issuance under strict RBAC and tenant/branch isolation.
/// </summary>
[ApiController]
[Route("api/invoices")]
[Produces("application/json")]
[Authorize]
public sealed class InvoicesController(ISender mediator) : ControllerBase
{
    private readonly ISender _mediator = mediator ?? throw new ArgumentNullException(nameof(mediator));

    /// <summary>
    /// Retrieves paginated official invoices filtered by status, issue date window, and search term.
    /// </summary>
    [HttpGet]
    [RequirePermission("INVOICES", PermissionAction.Read)]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<InvoiceListItemDto>>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetInvoices(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = ListQuery.DefaultSize,
        [FromQuery] Guid? propertyId = null,
        [FromQuery] InvoiceStatus? status = null,
        [FromQuery] DateOnly? fromDate = null,
        [FromQuery] DateOnly? toDate = null,
        [FromQuery] string? search = null,
        CancellationToken cancellationToken = default,
        [FromQuery] string? sortBy = null,
        [FromQuery] string? sortDirection = null)
    {
        try
        {
            var result = await _mediator.Send(
                new GetInvoicesQuery(page, pageSize, propertyId, status, fromDate, toDate, search, sortBy, sortDirection),
                cancellationToken);
            return Ok(ApiResponse.Ok(result));
        }
        catch (BadRequestException ex)
        {
            return BadRequest(ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
        catch (ForbiddenException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
    }

    /// <summary>
    /// Retrieves full invoice breakdown including ordered line items and reservation payments.
    /// </summary>
    [HttpGet("{id:guid}")]
    [RequirePermission("INVOICES", PermissionAction.Read)]
    [ProducesResponseType(typeof(ApiResponse<InvoiceDetailDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetInvoiceById(
        Guid id,
        [FromQuery] Guid? propertyId = null,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var result = await _mediator.Send(new GetInvoiceByIdQuery(id, propertyId), cancellationToken);
            return Ok(ApiResponse.Ok(result));
        }
        catch (NotFoundException ex)
        {
            return NotFound(ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
        catch (ForbiddenException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
    }

    /// <summary>
    /// Retrieves aggregated monthly accounts receivable (AR) totals for the requested billing month.
    /// </summary>
    [HttpGet("ar-summary")]
    [RequirePermission("INVOICES", PermissionAction.Read)]
    [ProducesResponseType(typeof(ApiResponse<MonthlyArSummaryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetMonthlyArSummary(
        [FromQuery] int? year = null,
        [FromQuery] int? month = null,
        [FromQuery] Guid? propertyId = null,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var result = await _mediator.Send(
                new GetMonthlyArSummaryQuery(year, month, propertyId),
                cancellationToken);
            return Ok(ApiResponse.Ok(result));
        }
        catch (BadRequestException ex)
        {
            return BadRequest(ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
        catch (ForbiddenException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
    }

    /// <summary>
    /// Issues a formal invoice from an eligible reservation, reconciling completed receipts.
    /// </summary>
    [HttpPost("issue")]
    [RequirePermission("INVOICES", PermissionAction.Create)]
    [ProducesResponseType(typeof(ApiResponse<InvoiceDetailDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> IssueOfficialInvoice(
        [FromBody] IssueOfficialInvoiceRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request is null)
        {
            return BadRequest(ApiResponse.Fail("ERR_INVALID_REQUEST", "Yêu cầu phát hành hóa đơn không hợp lệ."));
        }

        try
        {
            var result = await _mediator.Send(new IssueOfficialInvoiceCommand(
                request.ReservationId,
                request.PropertyId,
                request.BuyerCompanyName,
                request.BuyerTaxCode,
                request.BuyerAddress,
                request.BuyerEmail,
                request.Notes), cancellationToken);
            return Ok(ApiResponse.Ok(result));
        }
        catch (BadRequestException ex)
        {
            return BadRequest(ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
        catch (NotFoundException ex)
        {
            return NotFound(ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
        catch (ConflictException ex)
        {
            return Conflict(ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
        catch (ForbiddenException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
    }

    /// <summary>
    /// Sends or resends an invoice email (with PDF attachment when available) for an authorized staff member or booking owner.
    /// </summary>
    [HttpPost("send-email")]
    [ProducesResponseType(typeof(ApiResponse<SendInvoiceEmailResultDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SendInvoiceEmail(
        [FromBody] SendInvoiceEmailRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request is null)
        {
            return BadRequest(ApiResponse.Fail("ERR_INVALID_REQUEST", "Yêu cầu gửi email hóa đơn không hợp lệ."));
        }

        try
        {
            var result = await _mediator.Send(new SendInvoiceEmailCommand(
                request.InvoiceId,
                request.ReservationId,
                request.RecipientEmail,
                request.PropertyId), cancellationToken);
            return Ok(ApiResponse.Ok(result, result.Message));
        }
        catch (BadRequestException ex)
        {
            return BadRequest(ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
        catch (NotFoundException ex)
        {
            return NotFound(ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
        catch (ForbiddenException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
    }
}

/// <summary>
/// HTTP payload accepted by <see cref="InvoicesController.IssueOfficialInvoice"/>.
/// </summary>
/// <param name="ReservationId">Target reservation ID.</param>
/// <param name="PropertyId">Optional branch verification filter.</param>
/// <param name="BuyerCompanyName">Optional corporate buyer name for VAT invoice.</param>
/// <param name="BuyerTaxCode">Optional corporate tax code.</param>
/// <param name="BuyerAddress">Optional corporate billing address.</param>
/// <param name="BuyerEmail">Optional corporate billing email.</param>
/// <param name="Notes">Optional invoice remarks.</param>
public sealed record IssueOfficialInvoiceRequest(
    Guid ReservationId,
    Guid? PropertyId = null,
    string? BuyerCompanyName = null,
    string? BuyerTaxCode = null,
    string? BuyerAddress = null,
    string? BuyerEmail = null,
    string? Notes = null);

/// <summary>
/// HTTP payload accepted by <see cref="InvoicesController.SendInvoiceEmail"/>.
/// </summary>
public sealed record SendInvoiceEmailRequest(
    Guid? InvoiceId = null,
    Guid? ReservationId = null,
    string? RecipientEmail = null,
    Guid? PropertyId = null);
