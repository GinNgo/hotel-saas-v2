using HotelSaas.Application.ServiceCatalog;
using HotelSaas.WebApi.Authorization;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelSaas.WebApi.Controllers;

[ApiController]
[Authorize]
[Route("api/service-catalog")]
public sealed class ServiceCatalogController(ISender sender) : ControllerBase
{
    [HttpGet]
    [RequirePermission("RESERVATIONS", PermissionAction.Read)]
    public async Task<IActionResult> List([FromQuery] bool includeInactive, CancellationToken ct) =>
        Ok(await sender.Send(new ListCatalogQuery(includeInactive), ct));

    [HttpGet("sales")]
    [RequirePermission("PROPERTIES", PermissionAction.Update)]
    [RequirePermission("REPORTS", PermissionAction.Read)]
    public async Task<IActionResult> Sales([FromQuery] DateOnly from, [FromQuery] DateOnly to, CancellationToken ct) =>
        Ok(await sender.Send(new GetServiceSalesQuery(from, to), ct));

    [HttpPost]
    [RequirePermission("PROPERTIES", PermissionAction.Update)]
    public async Task<IActionResult> Create([FromBody] CatalogInput input, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await sender.Send(new SaveCatalogCommand(null, input), ct));

    [HttpPut("{id:guid}")]
    [RequirePermission("PROPERTIES", PermissionAction.Update)]
    public async Task<IActionResult> Update(Guid id, [FromBody] CatalogInput input, CancellationToken ct) =>
        Ok(await sender.Send(new SaveCatalogCommand(id, input), ct));

    [HttpGet("{id:guid}/stock")]
    [RequirePermission("PROPERTIES", PermissionAction.Update)]
    public async Task<IActionResult> Stock(Guid id, CancellationToken ct) =>
        Ok(await sender.Send(new ListStockQuery(id), ct));

    [HttpPost("{id:guid}/stock")]
    [RequirePermission("PROPERTIES", PermissionAction.Update)]
    public async Task<IActionResult> Adjust(Guid id, [FromBody] StockInput input, CancellationToken ct) =>
        Ok(await sender.Send(new AdjustCatalogStockCommand(id, input), ct));
}
