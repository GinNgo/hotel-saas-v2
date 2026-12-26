using System;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Ai.Commands.ApplyDynamicPricing;
using HotelSaas.Application.Ai.DTOs;
using HotelSaas.Application.Ai.Queries.GetAiUsageStatus;
using HotelSaas.Application.Ai.Queries.GetDynamicPricingRecommendations;
using HotelSaas.Application.Ai.Queries.ProcessAiChat;
using HotelSaas.Application.Ai.Queries.ProcessAiConcierge;
using HotelSaas.Application.Ai.Queries.ProcessAiSmartSearch;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Pricing.Services;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.RoomTypes.DTOs;
using HotelSaas.Domain.Enums;
using HotelSaas.WebApi.Authorization;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HotelSaas.WebApi.Controllers;

/// <summary>
/// Exposes grounded hospitality assistance, public room discovery, and staff pricing tools.
/// </summary>
/// <remarks>Public AI routes share rate limiting. The application layer enforces inventory visibility.</remarks>
[ApiController]
[Route("api/ai")]
[Produces("application/json")]
[EnableRateLimiting("ai-chat")]
public sealed class AiController : ControllerBase
{
    private readonly ISender _mediator;
    private readonly ICurrentUserContext? _currentUser;
    private readonly IMembershipLookupService? _membershipLookup;
    private readonly ICurrentPropertyService? _currentProperty;

    /// <summary>Creates the controller with its application query and command dispatcher.</summary>
    /// <param name="mediator">Dispatches AI queries and staff commands.</param>
    /// <param name="currentUser">The current user context used by the AI handlers.</param>
    /// <param name="membershipLookup">Resolves authoritative staff membership for the signed-in user.</param>
    /// <param name="currentProperty">The current property scope used by data filters.</param>
    public AiController(
        ISender mediator,
        ICurrentUserContext? currentUser = null,
        IMembershipLookupService? membershipLookup = null,
        ICurrentPropertyService? currentProperty = null)
    {
        _mediator = mediator ?? throw new ArgumentNullException(nameof(mediator));
        _currentUser = currentUser;
        _membershipLookup = membershipLookup;
        _currentProperty = currentProperty;
    }

    /// <summary>
    /// Answers a guest or staff question using property policies and eligible inventory.
    /// </summary>
    /// <param name="request">The question and optional property slug.</param>
    /// <param name="cancellationToken">Cancels processing when the client disconnects.</param>
    /// <returns>The grounded reply, room cards, extracted criteria, and generation metadata.</returns>
    /// <remarks>The handler applies the same visibility rules whether Gemini is available or fallback is used.</remarks>
    [HttpPost("concierge")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AiConciergeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ProcessConciergeQuery([FromBody] AiConciergeRequest request, CancellationToken cancellationToken)
    {
        if (await EnsureConciergeScopeAsync(cancellationToken) is { } scopeError)
        {
            return scopeError;
        }

        try
        {
            var response = await _mediator.Send(
                new ProcessAiConciergeQuery(request?.Message ?? string.Empty, request?.PropertySlug),
                cancellationToken);
            return Ok(response);
        }
        catch (BadRequestException ex)
        {
            return BadRequest(new { code = ex.ErrorCode, message = ex.Message });
        }
    }

    /// <summary>
    /// Checks current tenant AI consumption against monthly subscription quota.
    /// </summary>
    [HttpGet("usage-status")]
    [Authorize]
    [ProducesResponseType(typeof(AiUsageStatusDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAiUsageStatus(CancellationToken cancellationToken)
    {
        try
        {
            var result = await _mediator.Send(new GetAiUsageStatusQuery(), cancellationToken);
            return Ok(result);
        }
        catch (BadRequestException ex)
        {
            return BadRequest(new { code = ex.ErrorCode, message = ex.Message });
        }
    }

    /// <summary>
    /// Analyzes real-time inventory occupancy and returns AI Dynamic Pricing recommendations for a property.
    /// </summary>
    [HttpGet("dynamic-pricing/recommendations")]
    [RequireAdvancedReports]
    [Authorize]
    [RequirePermission("AI_FEATURES", PermissionAction.Read)]
    [ProducesResponseType(typeof(DynamicPricingSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDynamicPricingRecommendations(
        [FromQuery] Guid? propertyId,
        [FromQuery] DateOnly? date,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await _mediator.Send(new GetDynamicPricingRecommendationsQuery(propertyId, date), cancellationToken);
            if (result == null)
            {
                return Ok(new { message = "Dịch vụ định giá động AI chưa được kích hoạt." });
            }

            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            var (code, msg) = ParseUnauthorized(ex.Message, "ERR_TENANT_REQUIRED");
            return Unauthorized(ApiResponse.Fail(code, msg));
        }
        catch (ForbiddenException)
        {
            return Forbid();
        }
        catch (NotFoundException ex)
        {
            return NotFound(ApiResponse.Fail("ERR_PROPERTY_NOT_FOUND", ex.Message));
        }
        catch (BadRequestException ex)
        {
            return BadRequest(ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
    }

    /// <summary>
    /// Applies a selected AI dynamic pricing recommendation by creating or interval-splitting an active room type rate.
    /// </summary>
    [HttpPost("dynamic-pricing/apply")]
    [RequireAdvancedReports]
    [Authorize]
    [RequirePermission("AI_FEATURES", PermissionAction.Update)]
    [ProducesResponseType(typeof(RoomTypeRateDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ApplyDynamicPricingRecommendation(
        [FromBody] ApplyDynamicPricingRequest request,
        CancellationToken cancellationToken)
    {
        if (request == null)
        {
            return BadRequest(ApiResponse.Fail("ERR_INVALID_REQUEST", "Vui lòng chọn hạng phòng hợp lệ để áp dụng giá AI."));
        }

        try
        {
            var createdRate = await _mediator.Send(new ApplyDynamicPricingCommand(
                request.RoomTypeId,
                request.NightlyPrice,
                request.PropertyId,
                request.EffectiveFrom,
                request.EffectiveTo,
                request.FirstHours,
                request.FirstHoursPrice,
                request.AdditionalHourPrice,
                request.Currency,
                request.ChangeReason), cancellationToken);

            return Ok(createdRate);
        }
        catch (UnauthorizedAccessException ex)
        {
            var (code, msg) = ParseUnauthorized(ex.Message, "ERR_TENANT_REQUIRED");
            return Unauthorized(ApiResponse.Fail(code, msg));
        }
        catch (ForbiddenException)
        {
            return Forbid();
        }
        catch (NotFoundException ex)
        {
            return NotFound(ApiResponse.Fail("ERR_ROOM_TYPE_NOT_FOUND", ex.Message));
        }
        catch (BadRequestException ex)
        {
            return BadRequest(ApiResponse.Fail(ex.ErrorCode, ex.Message));
        }
    }

    /// <summary>
    /// Searches public properties using criteria extracted from a Vietnamese query.
    /// </summary>
    /// <param name="request">The search query and optional location coordinates.</param>
    /// <param name="cancellationToken">Cancels processing when the client disconnects.</param>
    /// <returns>Matching published properties, extracted criteria, and suggested filter chips.</returns>
    [HttpPost("smart-search")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AiSmartSearchResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SmartSearch([FromBody] AiSmartSearchRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var response = await _mediator.Send(
                new ProcessAiSmartSearchQuery(request?.Query ?? string.Empty, request?.UserLatitude, request?.UserLongitude),
                cancellationToken);
            return Ok(response);
        }
        catch (BadRequestException ex)
        {
            return BadRequest(new { code = ex.ErrorCode, message = ex.Message });
        }
    }

    /// <summary>
    /// Processes a conversation turn using recent context and current inventory.
    /// </summary>
    /// <param name="request">The question, optional history, and optional coordinates.</param>
    /// <param name="cancellationToken">Cancels processing when the client disconnects.</param>
    /// <returns>The grounded answer, matching room cards, map links, and generation metadata.</returns>
    /// <remarks>The handler limits and sanitizes user input before processing it.</remarks>
    [HttpPost("chat")]
    [Produces("application/json", "text/event-stream")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AiChatResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ProcessChatQuery(
        [FromBody] AiChatRequest? request,
        CancellationToken cancellationToken)
    {
        if (await EnsureConciergeScopeAsync(cancellationToken) is { } scopeError)
        {
            return scopeError;
        }

        try
        {
            var query = new ProcessAiChatQuery(request?.Message, request?.Messages, request?.Location);
            if (!ChatEventStream.Requested(HttpContext))
            {
                return Ok(await _mediator.Send(query, cancellationToken));
            }

            var stream = new ChatEventStream(Response, cancellationToken);
            var reply = await _mediator.Send(query with { OnDelta = stream.SendDeltaAsync }, cancellationToken);
            return await stream.CompleteAsync(reply);
        }
        catch (BadRequestException ex)
        {
            return BadRequest(new { code = ex.ErrorCode, message = ex.Message });
        }
    }

    /// <summary>Establishes a verified staff scope for the concierge endpoints that allow guests.</summary>
    /// <param name="cancellationToken">Cancels the membership lookup when the client disconnects.</param>
    /// <returns>An HTTP error for an invalid staff scope, otherwise a value allowing the request to proceed.</returns>
    /// <remarks>Public endpoints skip the standard tenant middleware. Signed-in staff must pass a live membership
    /// check on these routes before the handlers see tenant data.</remarks>
    private async Task<IActionResult?> EnsureConciergeScopeAsync(CancellationToken cancellationToken)
    {
        var principal = HttpContext?.User;
        if (principal?.Identity?.IsAuthenticated != true)
        {
            return null;
        }

        if (!Enum.TryParse<GlobalUserRole>(principal.FindFirst("globalRole")?.Value, ignoreCase: true, out var role))
        {
            return Unauthorized(ApiResponse.Fail("ERR_UNAUTHORIZED", "Token danh tính không hợp lệ."));
        }

        if (role == GlobalUserRole.Customer)
        {
            return null;
        }

        if (role != GlobalUserRole.TenantStaff || _currentUser is null || _membershipLookup is null || _currentProperty is null)
        {
            return StatusCode(StatusCodes.Status403Forbidden, ApiResponse.Fail("ERR_FORBIDDEN", "Yêu cầu quyền nhân sự hợp lệ."));
        }

        if (!TryReadScopeClaim(principal, ClaimTypes.NameIdentifier, "sub", out var userId) || !userId.HasValue
            || !TryReadScopeClaim(principal, "tenantId", "tid", out var tenantId) || !tenantId.HasValue
            || !TryReadScopeClaim(principal, "propertyId", "pid", out var tokenPropertyId))
        {
            return Unauthorized(ApiResponse.Fail("ERR_TENANT_REQUIRED", "Token không chứa ngữ cảnh doanh nghiệp hợp lệ."));
        }

        var headers = Request.Headers;
        if (headers.TryGetValue("X-Tenant-Id", out var tenantHeader)
            && (!Guid.TryParse(tenantHeader.ToString(), out var headerTenantId) || headerTenantId != tenantId))
        {
            return BadRequest(ApiResponse.Fail("ERR_CONTEXT_MISMATCH", "Doanh nghiệp trong yêu cầu không khớp với token."));
        }

        Guid? headerPropertyId = null;
        if (headers.TryGetValue("X-Property-Id", out var propertyHeader))
        {
            if (!Guid.TryParse(propertyHeader.ToString(), out var parsedPropertyId) || parsedPropertyId == Guid.Empty)
            {
                return BadRequest(ApiResponse.Fail("ERR_CONTEXT_MISMATCH", "Chi nhánh trong yêu cầu không hợp lệ."));
            }

            if (tokenPropertyId.HasValue && tokenPropertyId != parsedPropertyId
                && !string.Equals(principal.FindFirst("scope")?.Value, "TenantWide", StringComparison.OrdinalIgnoreCase))
            {
                return StatusCode(StatusCodes.Status403Forbidden, ApiResponse.Fail("ERR_PROPERTY_FORBIDDEN", "Bạn không có quyền đổi chi nhánh."));
            }

            headerPropertyId = parsedPropertyId;
        }

        var membership = await _membershipLookup.ResolveMembershipAsync(
            tenantId.Value, userId.Value, headerPropertyId ?? tokenPropertyId, cancellationToken);
        if (membership.Status != MembershipLookupStatus.Success)
        {
            return StatusCode(StatusCodes.Status403Forbidden, ApiResponse.Fail("ERR_FORBIDDEN", "Yêu cầu quyền nhân sự hợp lệ."));
        }

        _currentProperty.HeaderPropertyId = headerPropertyId;
        _currentProperty.TokenPropertyId = tokenPropertyId;
        _currentProperty.ExcludedPropertyIds = membership.ExcludedPropertyIds;
        _currentUser.SetUser(userId.Value, string.Empty, role);
        _currentUser.SetMembershipContext(
            tenantId.Value, TenantStatus.Active, membership.PropertyId, membership.PropertyStatus,
            membership.StaffRole, membership.RoleId, membership.IsTenantWide);
        return null;
    }

    /// <summary>Reads a signed scope identifier and enforces agreement between supported claim names.</summary>
    /// <param name="principal">The authenticated request principal.</param>
    /// <param name="claimType">The primary claim name.</param>
    /// <param name="alias">The alternative claim name accepted by the existing authentication scheme.</param>
    /// <param name="value">The verified identifier, or null when both claim names are absent.</param>
    /// <returns>Whether any supplied claim names identify the same non-empty GUID.</returns>
    private static bool TryReadScopeClaim(ClaimsPrincipal principal, string claimType, string alias, out Guid? value)
    {
        var primary = principal.FindFirst(claimType)?.Value;
        var alternative = principal.FindFirst(alias)?.Value;
        value = null;
        if (primary is null && alternative is null)
        {
            return true;
        }

        if (!Guid.TryParse(primary ?? alternative, out var id) || id == Guid.Empty
            || (alternative != null && (!Guid.TryParse(alternative, out var alternateId) || alternateId != id)))
        {
            return false;
        }

        value = id;
        return true;
    }

    private static (string Code, string Message) ParseUnauthorized(string message, string defaultCode)
    {
        var idx = message.IndexOf(':');
        if (message.StartsWith("ERR_", StringComparison.Ordinal) && idx > 0)
        {
            return (message[..idx].Trim(), message[(idx + 1)..].Trim());
        }

        return (defaultCode, message);
    }
}
