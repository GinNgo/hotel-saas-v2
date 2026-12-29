using System.Text.RegularExpressions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.RoomTypes.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.RoomTypes.Queries.GetRoomTypes;

/// <summary>
/// Handles the retrieval of a paginated list of room types.
/// </summary>
public sealed class GetRoomTypesQueryHandler : IRequestHandler<GetRoomTypesQuery, PagedResult<RoomTypeDto>>
{
    private readonly IApplicationDbContext _context;

    /// <summary>
    /// Initializes a new instance of <see cref="GetRoomTypesQueryHandler"/>.
    /// </summary>
    /// <param name="context">Database context.</param>
    public GetRoomTypesQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    /// <inheritdoc />
    public async Task<PagedResult<RoomTypeDto>> Handle(GetRoomTypesQuery request, CancellationToken cancellationToken)
    {
        var query = _context.RoomTypes
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim().ToLowerInvariant();
            var namePattern = ListQuery.NamePattern(search);
            query = query.Where(rt =>
                (rt.Name.ToLower().Contains(search) || (namePattern != null && Regex.IsMatch(rt.Name.ToLower(), namePattern))) ||
                rt.Code.ToLower().Contains(search) ||
                (rt.Description != null && (rt.Description.ToLower().Contains(search) || (namePattern != null && Regex.IsMatch(rt.Description.ToLower(), namePattern)))));
        }

        if (request.PropertyId.HasValue)
        {
            query = query.Where(rt => rt.PropertyId == request.PropertyId.Value);
        }

        var page = Math.Max(1, request.Page);
        var pageSize = ListQuery.Size(request.PageSize);

        var totalCount = await query.CountAsync(cancellationToken);

        var ordered = request.SortBy?.Trim().ToLowerInvariant() switch
        {
            "name" => query.OrderField(rt => rt.Name, request.SortDirection),
            "code" => query.OrderField(rt => rt.Code, request.SortDirection),
            "maxoccupancy" => query.OrderField(rt => rt.MaxOccupancy, request.SortDirection),
            "roomcount" => query.OrderField(rt => rt.Rooms.Count, request.SortDirection),
            "baseprice" => query.OrderField(rt => rt.BasePrice, request.SortDirection),
            _ => query.OrderBy(rt => rt.Name)
        };

        var items = await ordered
            .ThenBy(rt => rt.Id)
            .Skip(ListQuery.Offset(page, pageSize))
            .Take(pageSize)
            .Select(rt => new RoomTypeDto(
                rt.Id,
                rt.PropertyId,
                rt.Name,
                rt.Code,
                rt.Description,
                rt.BasePrice,
                rt.MaxOccupancy,
                rt.BedType,
                rt.SquareMeters,
                rt.ImageUrl,
                rt.Rooms.Count,
                rt.CreatedAtUtc,
                RoomTypeGallery.Read(rt.ImageUrl, rt.AdditionalImageUrls)))
            .ToListAsync(cancellationToken);

        return new PagedResult<RoomTypeDto>(items, totalCount, page, pageSize);
    }
}
