namespace HotelSaas.Application.Reports.DTOs;

/// <summary>
/// Vietnamese revenue analysis and the scoped metrics used to produce it.
/// </summary>
/// <param name="Summary">Narrative describing the current reporting period.</param>
/// <param name="Highlights">Observations grounded in the calculated metrics.</param>
/// <param name="Recommendations">Actions suggested by activity in the reporting period.</param>
/// <param name="Metrics">Metrics for the current period.</param>
/// <param name="Comparison">Metrics for the prior period and their relative changes.</param>
/// <param name="ModelUsed">Identifier of the analysis method.</param>
/// <param name="IsFallback">Whether the deterministic analysis was used.</param>
public sealed record AiRevenueSummaryDto(
    string Summary,
    IReadOnlyList<string> Highlights,
    IReadOnlyList<string> Recommendations,
    AiRevenueMetricsDto Metrics,
    AiRevenueComparisonDto Comparison,
    string ModelUsed,
    bool IsFallback);

/// <summary>
/// Report metrics. Revenue, ADR, and RevPAR are in VND. Occupancy and cancellation rate are percentages.
/// </summary>
/// <param name="Revenue">Reservation revenue allocated to nights in the period.</param>
/// <param name="Occupancy">Percentage of available room nights sold.</param>
/// <param name="Adr">Revenue per sold room night.</param>
/// <param name="RevPar">Revenue per available room night.</param>
/// <param name="Bookings">Number of active or fulfilled bookings overlapping the period.</param>
/// <param name="CancellationRate">Percentage of overlapping reservations that were cancelled.</param>
public sealed record AiRevenueMetricsDto(
    decimal Revenue,
    decimal Occupancy,
    decimal Adr,
    decimal RevPar,
    int Bookings,
    decimal CancellationRate);

/// <summary>
/// Compares the current period with the immediately preceding period of equal length.
/// </summary>
/// <param name="PreviousPeriod">Metrics for the preceding period.</param>
/// <param name="PercentageChange">Relative percentage changes from the preceding period.</param>
public sealed record AiRevenueComparisonDto(
    AiRevenueMetricsDto PreviousPeriod,
    AiRevenuePercentageChangeDto PercentageChange);

/// <summary>
/// Relative percentage change for each metric. A null value indicates a zero baseline.
/// </summary>
public sealed record AiRevenuePercentageChangeDto(
    decimal? Revenue,
    decimal? Occupancy,
    decimal? Adr,
    decimal? RevPar,
    decimal? Bookings,
    decimal? CancellationRate);
