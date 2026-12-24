using System;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Reports.DTOs;
using HotelSaas.Application.Reports.Queries.ExportReportCsv;
using HotelSaas.Application.Reports.Queries.ExportReportExcel;
using HotelSaas.Application.Reports.Queries.ExportReportPdf;
using HotelSaas.Application.Reports.Queries.ExportReservationInvoicePdf;
using HotelSaas.Application.Reports.Queries.GetAiRevenueSummary;
using HotelSaas.Application.Reports.Queries.GetGroupAnalytics;
using HotelSaas.Application.Reports.Queries.GetPmsKpi;
using HotelSaas.Application.Reports.Queries.GetReportRoomTypes;
using HotelSaas.Application.Reports.Queries.GetRevenueSummary;
using HotelSaas.Application.Subscriptions.Queries.GetCurrentSubscription;
using HotelSaas.WebApi.Authorization;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HotelSaas.WebApi.Controllers;

/// <summary>
/// Provides PMS financial reporting, hospitality performance KPIs (ADR, RevPAR, Occupancy),
/// multi-property group analytics, and accounting exports for hotel managers and enterprise accountants.
/// </summary>
[ApiController]
[Route("api/reports")]
[Produces("application/json")]
[Authorize]
[RequirePermission("REPORTS", 1)]
public sealed class ReportsController : ControllerBase
{
    private readonly ISender _mediator;

    public ReportsController(ISender mediator)
    {
        _mediator = mediator ?? throw new ArgumentNullException(nameof(mediator));
    }

    private async Task<bool> HasAdvancedReportsAsync(CancellationToken cancellationToken) =>
        (await _mediator.Send(new GetSubscriptionFeaturesQuery(), cancellationToken)).HasAdvancedReports;

    /// <summary>
    /// Retrieves consolidated multi-property portfolio KPIs, cross-branch comparison matrix, daily trends, and distribution channels.
    /// </summary>
    [HttpGet("group-analytics")]
    [ProducesResponseType(typeof(ApiResponse<GroupAnalyticsDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetGroupAnalytics(
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetGroupAnalyticsQuery(fromDate, toDate), cancellationToken);
        if (result.Data is { } group && !await HasAdvancedReportsAsync(cancellationToken))
        {
            group.PortfolioAdr = group.PortfolioRevPar = null;
            foreach (var branch in group.Properties)
                branch.Adr = branch.RevPar = null;
        }
        return Ok(result);
    }

    /// <summary>
    /// Retrieves financial revenue summary, payment method breakdown, and daily revenue timeline.
    /// </summary>
    [HttpGet("revenue-summary")]
    [ProducesResponseType(typeof(RevenueSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetRevenueSummary(
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        [FromQuery] Guid? propertyId,
        [FromQuery] Guid? roomTypeId,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await _mediator.Send(
                new GetRevenueSummaryQuery(fromDate, toDate, propertyId, roomTypeId),
                cancellationToken);
            return Ok(result);
        }
        catch (BadRequestException ex)
        {
            return BadRequest(new { code = ex.ErrorCode, message = ex.Message });
        }
    }

    /// <summary>
    /// Analyzes scoped revenue and hospitality KPIs against the previous period of equal length.
    /// </summary>
    [HttpGet("ai-summary")]
    [RequireAdvancedReports]
    [RequirePermission("REPORTS", 1)]
    [ProducesResponseType(typeof(AiRevenueSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetAiRevenueSummary(
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        [FromQuery] Guid? propertyId,
        [FromQuery] Guid? roomTypeId,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await _mediator.Send(
                new GetAiRevenueSummaryQuery(fromDate, toDate, propertyId, roomTypeId),
                cancellationToken);
            return Ok(result);
        }
        catch (BadRequestException ex)
        {
            return BadRequest(new { code = ex.ErrorCode, message = ex.Message });
        }
    }

    /// <summary>Prioritizes eligible actions for report readers with AI feature access.</summary>
    [HttpPost("ai-summary/prioritize")]
    [RequireAdvancedReports]
    [RequirePermission("AI_FEATURES", PermissionAction.Read)]
    [Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("ai-chat")]
    [ProducesResponseType(typeof(AiRevenueSummaryDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> PrioritizeRevenueActions(
        [FromQuery] DateOnly? fromDate, [FromQuery] DateOnly? toDate,
        [FromQuery] Guid? propertyId, [FromQuery] Guid? roomTypeId, CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new GetAiRevenueSummaryQuery(fromDate, toDate, propertyId, roomTypeId, Prioritize: true),
            cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Computes international PMS performance indicators: Occupancy Rate, ADR, RevPAR, and operational ratios.
    /// </summary>
    [HttpGet("pms-kpi")]
    [ProducesResponseType(typeof(PmsKpiDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetPmsKpi(
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        [FromQuery] Guid? propertyId,
        [FromQuery] Guid? roomTypeId,
        CancellationToken cancellationToken)
    {
        try
        {
            var kpi = await _mediator.Send(
                new GetPmsKpiQuery(fromDate, toDate, propertyId, roomTypeId),
                cancellationToken);
            if (!await HasAdvancedReportsAsync(cancellationToken))
                kpi.AverageDailyRate = kpi.RevPAR = null;
            return Ok(kpi);
        }
        catch (BadRequestException ex)
        {
            return BadRequest(new { code = ex.ErrorCode, message = ex.Message });
        }
    }

    [HttpGet("room-types")]
    public async Task<IActionResult> GetReportRoomTypes(
        CancellationToken cancellationToken,
        [FromQuery] Guid? propertyId = null)
    {
        try
        {
            var types = await _mediator.Send(new GetReportRoomTypesQuery(propertyId), cancellationToken);
            return Ok(types);
        }
        catch (BadRequestException ex)
        {
            return BadRequest(new { code = ex.ErrorCode, message = ex.Message });
        }
    }

    /// <summary>
    /// Exports reservation and financial ledger data to Excel-friendly CSV with UTF-8 BOM encoding.
    /// </summary>
    [HttpGet("export-csv")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK, "text/csv")]
    [ProducesResponseType(typeof(ReportError), StatusCodes.Status400BadRequest, "application/json")]
    public async Task<IActionResult> ExportCsv(
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        [FromQuery] Guid? propertyId,
        CancellationToken cancellationToken,
        [FromQuery] Guid? roomTypeId = null)
    {
        try
        {
            var file = await _mediator.Send(new ExportReportCsvQuery(fromDate, toDate, propertyId, roomTypeId), cancellationToken);
            return File(file.Content, file.ContentType, file.FileName);
        }
        catch (BadRequestException ex)
        {
            return new JsonResult(new ReportError(ex.ErrorCode, ex.Message)) { StatusCode = StatusCodes.Status400BadRequest };
        }
    }

    [HttpGet("export-excel")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")]
    [ProducesResponseType(typeof(ReportError), StatusCodes.Status400BadRequest, "application/json")]
    public async Task<IActionResult> ExportExcel(
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        [FromQuery] Guid? propertyId,
        CancellationToken cancellationToken,
        [FromQuery] Guid? roomTypeId = null)
    {
        try
        {
            var file = await _mediator.Send(new ExportReportExcelQuery(fromDate, toDate, propertyId, roomTypeId), cancellationToken);
            return File(file.Content, file.ContentType, file.FileName);
        }
        catch (BadRequestException ex)
        {
            return new JsonResult(new ReportError(ex.ErrorCode, ex.Message)) { StatusCode = StatusCodes.Status400BadRequest };
        }
    }

    [HttpGet("export-pdf")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK, "application/pdf")]
    [ProducesResponseType(typeof(ReportError), StatusCodes.Status400BadRequest, "application/json")]
    public async Task<IActionResult> ExportPdf(
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        [FromQuery] Guid? propertyId,
        CancellationToken cancellationToken,
        [FromQuery] Guid? roomTypeId = null)
    {
        try
        {
            var file = await _mediator.Send(new ExportReportPdfQuery(fromDate, toDate, propertyId, roomTypeId), cancellationToken);
            return File(file.Content, file.ContentType, file.FileName);
        }
        catch (BadRequestException ex)
        {
            return new JsonResult(new ReportError(ex.ErrorCode, ex.Message)) { StatusCode = StatusCodes.Status400BadRequest };
        }
    }

    [HttpGet("reservations/{reservationId:guid}/invoice.pdf")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK, "application/pdf")]
    [ProducesResponseType(typeof(ReportError), StatusCodes.Status400BadRequest, "application/json")]
    [ProducesResponseType(typeof(ReportError), StatusCodes.Status404NotFound, "application/json")]
    public async Task<IActionResult> ExportInvoicePdf(Guid reservationId, CancellationToken cancellationToken)
    {
        try
        {
            var file = await _mediator.Send(new ExportReservationInvoicePdfQuery(reservationId), cancellationToken);
            return file is null
                ? new JsonResult(new ReportError("ERR_INVOICE_NOT_FOUND", "Không tìm thấy hóa đơn của đơn đặt phòng."))
                    { StatusCode = StatusCodes.Status404NotFound }
                : File(file.Content, file.ContentType, file.FileName);
        }
        catch (BadRequestException ex)
        {
            return new JsonResult(new ReportError(ex.ErrorCode, ex.Message)) { StatusCode = StatusCodes.Status400BadRequest };
        }
    }

    public sealed record ReportError(string Code, string Message);
}
