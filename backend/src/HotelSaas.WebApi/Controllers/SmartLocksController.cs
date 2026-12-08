using HotelSaas.Application.Common.Models;
using HotelSaas.Application.SmartLocks.Commands.TriggerSmartLockTest;
using HotelSaas.Application.SmartLocks.Commands.UpsertSmartLockDevice;
using HotelSaas.Application.SmartLocks.DTOs;
using HotelSaas.Application.SmartLocks.Queries.GetSmartLockAccessLogs;
using HotelSaas.Application.SmartLocks.Queries.GetSmartLockDevices;
using HotelSaas.WebApi.Authorization;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HotelSaas.WebApi.Controllers;

/// <summary>
/// Quản lý thiết bị khóa thông minh SmartLock theo phòng và nhật ký truy cập (chỉ hiển thị MaskedPin).
/// </summary>
[ApiController]
[Route("api/smart-locks")]
[Produces("application/json")]
[Authorize]
public sealed class SmartLocksController : ControllerBase
{
    private readonly ISender _mediator;

    public SmartLocksController(ISender mediator)
    {
        _mediator = mediator;
    }

    /// <summary>
    /// Lấy danh sách thiết bị SmartLock của chi nhánh (có thể lọc theo RoomId).
    /// </summary>
    [HttpGet("devices")]
    [RequirePermission("ROOMS", PermissionAction.Read)]
    [ProducesResponseType(typeof(ApiResponse<SmartLockDeviceListResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDevices(
        [FromQuery] Guid? roomId = null,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new GetSmartLockDevicesQuery(roomId), cancellationToken);
        return Ok(ApiResponse.Ok(result));
    }

    /// <summary>
    /// Gán mới hoặc cập nhật cấu hình thiết bị SmartLock cho một phòng.
    /// </summary>
    [HttpPut("devices")]
    [RequirePermission("ROOMS", PermissionAction.Update)]
    [ProducesResponseType(typeof(ApiResponse<SmartLockDeviceDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpsertDevice(
        [FromBody] UpsertSmartLockDeviceCommand command,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(ApiResponse.Ok(result, "Lưu cấu hình thiết bị SmartLock thành công."));
    }

    /// <summary>
    /// Lấy nhật ký truy cập SmartLock (chỉ trả về MaskedPin, tuyệt đối không trả về PIN gốc).
    /// </summary>
    [HttpGet("access-logs")]
    [RequirePermission("ROOMS", PermissionAction.Read)]
    [ProducesResponseType(typeof(ApiResponse<IReadOnlyList<SmartLockAccessLogDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAccessLogs(
        [FromQuery] Guid? roomId = null,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new GetSmartLockAccessLogsQuery(roomId, limit), cancellationToken);
        return Ok(ApiResponse.Ok(result));
    }

    /// <summary>
    /// Thực hiện kiểm tra kết nối (TestConnection) tới thiết bị SmartLock của phòng và ghi nhật ký.
    /// </summary>
    [HttpPost("devices/{roomId:guid}/test")]
    [RequirePermission("ROOMS", PermissionAction.Update)]
    [ProducesResponseType(typeof(ApiResponse<SmartLockTestResultDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> TriggerTest(
        [FromRoute] Guid roomId,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new TriggerSmartLockTestCommand(roomId), cancellationToken);
        return Ok(ApiResponse.Ok(result, "Kiểm tra kết nối SmartLock hoàn tất."));
    }
}
