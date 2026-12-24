using HotelSaas.Application.Common.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace HotelSaas.WebApi.Controllers;

/// <summary>Only exposes effective client switches. Each feature enforces its own access checks.</summary>
public sealed class ExperienceController(IOptions<ExperienceOptions> options) : BaseApiController
{
    [HttpGet("features")]
    [AllowAnonymous]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public ActionResult<ApiResponse<ExperienceOptions>> Features() => OkResponse(options.Value);
}
