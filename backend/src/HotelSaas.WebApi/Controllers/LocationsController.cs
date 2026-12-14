using System.Collections.Generic;
using System.Runtime.CompilerServices;
using System.Text.Json;
using HotelSaas.Application.Common.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace HotelSaas.WebApi.Controllers;

/// <summary>
/// Public API endpoints for retrieving standardized 34 Vietnamese provinces and 2-level administrative divisions.
/// </summary>
[ApiController]
[Route("api/locations")]
[Produces("application/json")]
[AllowAnonymous]
public sealed class LocationsController : ControllerBase
{
    private static readonly JsonSerializerOptions DefaultJsonSerializerOptions = new(JsonSerializerDefaults.Web);
    private static readonly ConditionalWeakTable<
        IReadOnlyList<ProvinceDto>,
        ConditionalWeakTable<JsonSerializerOptions, CachedProvinceResponse>> ProvinceResponseCache = new();

    private readonly ILocationLookupService _locationService;
    private readonly JsonSerializerOptions _jsonSerializerOptions;

    /// <summary>
    /// Initializes a new instance of <see cref="LocationsController"/>.
    /// </summary>
    public LocationsController(
        ILocationLookupService locationService,
        IOptions<JsonOptions>? jsonOptions = null)
    {
        _locationService = locationService;
        _jsonSerializerOptions = jsonOptions?.Value.JsonSerializerOptions
            ?? DefaultJsonSerializerOptions;
    }

    /// <summary>
    /// Gets all 34 standardized Vietnamese provinces and centrally-governed cities (2-level model).
    /// </summary>
    /// <returns>A list of 34 provinces.</returns>
    [HttpGet("provinces")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult GetProvinces()
    {
        var provinces = _locationService.GetProvinces();
        var responsesByOptions = ProvinceResponseCache.GetValue(
            provinces,
            _ => new ConditionalWeakTable<JsonSerializerOptions, CachedProvinceResponse>());
        var response = responsesByOptions.GetValue(
            _jsonSerializerOptions,
            options => new CachedProvinceResponse(
                JsonSerializer.SerializeToUtf8Bytes(new { success = true, data = provinces }, options)));

        return File(response.JsonUtf8, "application/json");
    }

    private sealed record CachedProvinceResponse(byte[] JsonUtf8);

    /// <summary>
    /// Gets all administrative wards, communes, and special zones directly under the specified province (2-level model).
    /// </summary>
    /// <param name="provinceCode">The unique code of the province.</param>
    /// <returns>A list of wards.</returns>
    [HttpGet("provinces/{provinceCode}/wards")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult GetWards([FromRoute] string provinceCode)
    {
        var wards = _locationService.GetWardsByProvince(provinceCode);
        return Ok(new { success = true, data = wards });
    }

    /// <summary>
    /// Gets recognized tourist zones, optionally filtered by province.
    /// </summary>
    [HttpGet("tourist-zones")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult GetTouristZones([FromQuery] string? provinceCode)
    {
        var zones = _locationService.GetTouristZones(provinceCode);
        return Ok(new { success = true, data = zones });
    }

    /// <summary>
    /// Gets prominent landmarks, optionally filtered by province or tourist zone.
    /// </summary>
    [HttpGet("landmarks")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult GetLandmarks([FromQuery] string? provinceCode, [FromQuery] string? touristZoneSlug)
    {
        var landmarks = _locationService.GetLandmarks(provinceCode, touristZoneSlug);
        return Ok(new { success = true, data = landmarks });
    }

    /// <summary>
    /// Reverse-geocodes GPS coordinates to the nearest Vietnamese province, tourist zone, or landmark.
    /// </summary>
    [HttpGet("reverse")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public IActionResult ReverseGeocode([FromQuery] double lat, [FromQuery] double lng)
    {
        if (!double.IsFinite(lat) || lat < -90.0 || lat > 90.0 ||
            !double.IsFinite(lng) || lng < -180.0 || lng > 180.0)
        {
            return BadRequest(new
            {
                code = "ERR_INVALID_COORDINATES",
                message = "Tọa độ GPS không hợp lệ. Vĩ độ phải trong [-90, 90] và kinh độ trong [-180, 180]."
            });
        }

        var result = _locationService.ReverseGeocode(lat, lng);
        return Ok(new { success = true, data = result });
    }
}
