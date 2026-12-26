using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Properties.Commands.ArchiveProperty;
using HotelSaas.WebApi.Authorization;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelSaas.WebApi.Controllers;

[ApiController]
[Route("api/properties")]
[Authorize]
public sealed class PropertyArchiveController(ISender mediator) : ControllerBase
{
    [HttpPost("{id:guid}/archive")]
    [RequirePermission("PROPERTIES", PermissionAction.Delete)]
    public async Task<IActionResult> Archive(Guid id, CancellationToken cancellationToken)
    {
        await mediator.Send(new ArchivePropertyCommand(id), cancellationToken);
        return Ok(ApiResponse.Ok("Đã ngừng hoạt động chi nhánh và giữ nguyên lịch sử."));
    }
}
