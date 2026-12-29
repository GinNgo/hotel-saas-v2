using HotelSaas.Application.CashierShifts.Commands.CloseCashierShift;
using HotelSaas.Application.CashierShifts.Commands.OpenCashierShift;
using HotelSaas.Application.CashierShifts.DTOs;
using HotelSaas.Application.CashierShifts.Queries.GetCashierShiftHistory;
using HotelSaas.Application.CashierShifts.Queries.GetCurrentCashierShift;
using HotelSaas.Application.Common.Models;
using HotelSaas.WebApi.Authorization;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HotelSaas.WebApi.Controllers;

/// <summary>
/// Quản lý ca thu ngân, chốt két tiền và lịch sử đối soát ca (Cashier Shift).
/// </summary>
[ApiController]
[Route("api/cashier-shifts")]
[Produces("application/json")]
[Authorize]
public sealed class CashierShiftsController : ControllerBase
{
    private readonly ISender _mediator;

    public CashierShiftsController(ISender mediator)
    {
        _mediator = mediator;
    }

    /// <summary>
    /// Lấy ca thu ngân đang mở của nhân viên hiện tại tại chi nhánh đang chọn.
    /// </summary>
    [HttpGet("current")]
    [RequirePermission("PAYMENTS", PermissionAction.Read)]
    [ProducesResponseType(typeof(ApiResponse<CurrentCashierShiftResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCurrentShift(CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new GetCurrentCashierShiftQuery(), cancellationToken);
        return Ok(ApiResponse.Ok(result));
    }

    /// <summary>
    /// Lấy danh sách lịch sử các ca thu ngân của chi nhánh hiện tại.
    /// </summary>
    [HttpGet("history")]
    [RequirePermission("PAYMENTS", PermissionAction.Read)]
    [ProducesResponseType(typeof(ApiResponse<CashierShiftHistoryResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetHistory(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = ListQuery.DefaultSize,
        CancellationToken cancellationToken = default,
        [FromQuery] string? search = null,
        [FromQuery] string? sortBy = null,
        [FromQuery] string? sortDirection = null)
    {
        var result = await _mediator.Send(
            new GetCashierShiftHistoryQuery
            {
                PageNumber = pageNumber,
                PageSize = pageSize,
                Search = search,
                SortBy = sortBy,
                SortDirection = sortDirection
            },
            cancellationToken);
        return Ok(ApiResponse.Ok(result));
    }

    /// <summary>
    /// Mở một ca thu ngân mới với số tiền quỹ đầu ca.
    /// </summary>
    [HttpPost("open")]
    [RequirePermission("PAYMENTS", PermissionAction.Update)]
    [ProducesResponseType(typeof(ApiResponse<CashierShiftDto>), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> OpenShift(
        [FromBody] OpenCashierShiftCommand command,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(result, "Mở ca thu ngân thành công."));
    }

    /// <summary>
    /// Đóng ca thu ngân hiện tại và chốt biên bản đối soát két tiền.
    /// </summary>
    [HttpPost("{id:guid}/close")]
    [RequirePermission("PAYMENTS", PermissionAction.Update)]
    [ProducesResponseType(typeof(ApiResponse<CashierShiftDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CloseShift(
        [FromRoute] Guid id,
        [FromBody] CloseCashierShiftBody request,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(
            new CloseCashierShiftCommand
            {
                ShiftId = id,
                ActualCountedCashVnd = request.ActualCountedCashVnd,
                HandoverNotes = request.HandoverNotes
            },
            cancellationToken);
        return Ok(ApiResponse.Ok(result, "Đóng ca thu ngân và đối soát két tiền thành công."));
    }
}

public sealed record CloseCashierShiftBody
{
    public decimal ActualCountedCashVnd { get; init; }
    public string? HandoverNotes { get; init; }
}
