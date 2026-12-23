using HotelSaas.Application.Reports.DTOs;
using MediatR;

namespace HotelSaas.Application.Reports.Queries.GetAiRevenueSummary;

/// <summary>
/// Requests a revenue analysis for an inclusive date range and its immediately preceding period of equal length.
/// </summary>
/// <param name="FromDate">First business date in the current period.</param>
/// <param name="ToDate">Last business date in the current period.</param>
/// <param name="PropertyId">Optional property filter within the caller's authorized scope.</param>
/// <param name="RoomTypeId">Optional room type filter within the selected scope.</param>
/// <param name="Prioritize">Ask the configured model to select a priority from applicable actions.</param>
public sealed record GetAiRevenueSummaryQuery(
    DateOnly? FromDate = null,
    DateOnly? ToDate = null,
    Guid? PropertyId = null,
    Guid? RoomTypeId = null,
    bool Prioritize = false) : IRequest<AiRevenueSummaryDto>;
