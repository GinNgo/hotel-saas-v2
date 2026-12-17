using System;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.WebApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HotelSaas.WebApi.Controllers;

/// <summary>
/// SuperAdmin 4-tier platform monitoring endpoints (infrastructure health, distributed correlation traces,
/// operational overview) plus authenticated client-side Tier-1 error telemetry ingestion.
/// </summary>
[ApiController]
[Route("api/platform/monitoring")]
[Produces("application/json")]
public sealed class PlatformMonitoringController : ControllerBase
{
    private readonly IPlatformMonitoringService _monitoringService;
    private readonly IPlatformTelemetryStore _telemetryStore;

    public PlatformMonitoringController(
        IPlatformMonitoringService monitoringService,
        IPlatformTelemetryStore telemetryStore)
    {
        _monitoringService = monitoringService ?? throw new ArgumentNullException(nameof(monitoringService));
        _telemetryStore = telemetryStore ?? throw new ArgumentNullException(nameof(telemetryStore));
    }

    [HttpGet("health")]
    [Authorize(Roles = "SuperAdmin")]
    [ProducesResponseType(typeof(PlatformMonitoringHealthDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetHealth(CancellationToken cancellationToken)
    {
        var result = await _monitoringService.GetHealthAsync(cancellationToken);
        return Ok(result);
    }

    [HttpGet("traces")]
    [Authorize(Roles = "SuperAdmin")]
    [ProducesResponseType(typeof(PlatformMonitoringTraceResultDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetTraces(
        [FromQuery] string? correlationId = null,
        [FromQuery] string? level = null,
        [FromQuery] int minutes = 120,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var result = await _monitoringService.GetTracesAsync(correlationId, level, minutes, limit, cancellationToken);
        return Ok(result);
    }

    [HttpGet("overview")]
    [Authorize(Roles = "SuperAdmin")]
    [ProducesResponseType(typeof(PlatformMonitoringOverviewDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetOverview(
        [FromQuery] int minutes = 60,
        CancellationToken cancellationToken = default)
    {
        var result = await _monitoringService.GetOverviewAsync(minutes, cancellationToken);
        return Ok(result);
    }

    [HttpPost("client-errors")]
    [Authorize]
    [EnableRateLimiting("webhooks")]
    [ProducesResponseType(typeof(ReportClientErrorResponse), StatusCodes.Status202Accepted)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public IActionResult ReportClientError([FromBody] ReportClientErrorRequest? request)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Message))
        {
            return BadRequest(new
            {
                errorCode = "ERR_INVALID_CLIENT_ERROR",
                message = "Thông điệp lỗi client (message) không được để trống."
            });
        }

        var correlationId = _telemetryStore.RecordClientError(request);
        return Accepted(new ReportClientErrorResponse(Accepted: true, CorrelationId: correlationId));
    }
}
