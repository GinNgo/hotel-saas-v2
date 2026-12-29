using HotelSaas.Application.Common.Models;
using HotelSaas.Application.RoomTypes.DTOs;
using MediatR;

namespace HotelSaas.Application.RoomTypes.Queries.GetRoomTypes;

/// <summary>
/// Query to retrieve a paginated list of room types with optional filtering.
/// </summary>
/// <param name="Search">Optional search keyword to match room type name, code or description.</param>
/// <param name="PropertyId">Optional filter by property identifier.</param>
/// <param name="Page">1-based page number (defaults to 1).</param>
/// <param name="PageSize">Number of items per page (defaults to 10).</param>
/// <param name="SortBy">Optional sorting field.</param>
/// <param name="SortDirection">Ascending (asc) or descending (desc).</param>
public sealed record GetRoomTypesQuery(
    string? Search = null,
    int Page = 1,
    int PageSize = ListQuery.DefaultSize,
    Guid? PropertyId = null,
    string? SortBy = null,
    string? SortDirection = null) : IRequest<PagedResult<RoomTypeDto>>;
