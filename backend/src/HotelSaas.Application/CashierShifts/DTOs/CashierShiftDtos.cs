using HotelSaas.Domain.Entities;

namespace HotelSaas.Application.CashierShifts.DTOs;

public sealed record CashierShiftDto
{
    public Guid Id { get; init; }
    public Guid TenantId { get; init; }
    public Guid PropertyId { get; init; }
    public string? PropertyName { get; init; }
    public Guid CashierUserId { get; init; }
    public string CashierName { get; init; } = string.Empty;
    public string ShiftCode { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public DateTime OpenedAtUtc { get; init; }
    public DateTime? ClosedAtUtc { get; init; }
    public decimal OpeningFloatVnd { get; init; }
    public decimal CashRevenueVnd { get; init; }
    public decimal TransferRevenueVnd { get; init; }
    public decimal RefundPayoutVnd { get; init; }
    public int UnattributedCashExcludedCount { get; init; }
    public decimal CashRefundPayoutVnd { get; init; }
    public decimal ExpectedCashVnd { get; init; }
    public decimal? ActualCountedCashVnd { get; init; }
    public decimal? VarianceVnd { get; init; }
    public string? HandoverNotes { get; init; }

    public static CashierShiftDto FromEntity(
        CashierShift shift,
        string? propertyName = null,
        decimal? cashRefundPayoutVnd = null,
        CashierShiftReconciliationResult? liveReconciliation = null)
    {
        return new CashierShiftDto
        {
            Id = shift.Id,
            TenantId = shift.TenantId,
            PropertyId = shift.PropertyId,
            PropertyName = propertyName ?? shift.Property?.Name,
            CashierUserId = shift.CashierUserId,
            CashierName = shift.CashierName,
            ShiftCode = shift.ShiftCode,
            Status = shift.Status.ToString(),
            OpenedAtUtc = shift.OpenedAtUtc,
            ClosedAtUtc = shift.ClosedAtUtc,
            OpeningFloatVnd = shift.OpeningFloatVnd,
            CashRevenueVnd = liveReconciliation?.CashRevenueVnd ?? shift.CashRevenueVnd,
            TransferRevenueVnd = liveReconciliation is not null
                ? liveReconciliation.TransferRevenueVnd + liveReconciliation.CardRevenueVnd
                : shift.TransferRevenueVnd,
            RefundPayoutVnd = liveReconciliation?.RefundPayoutVnd ?? shift.RefundPayoutVnd,
            UnattributedCashExcludedCount = liveReconciliation?.UnattributedCashExcludedCount ?? 0,
            CashRefundPayoutVnd = liveReconciliation?.CashRefundPayoutVnd ?? cashRefundPayoutVnd
                ?? Math.Clamp(shift.OpeningFloatVnd + shift.CashRevenueVnd - shift.ExpectedCashVnd, 0m, shift.RefundPayoutVnd),
            ExpectedCashVnd = liveReconciliation?.ExpectedCashVnd ?? shift.ExpectedCashVnd,
            ActualCountedCashVnd = shift.ActualCountedCashVnd,
            VarianceVnd = shift.VarianceVnd,
            HandoverNotes = shift.HandoverNotes
        };
    }
}

public sealed record CurrentCashierShiftResponse(
    bool HasActiveShift,
    CashierShiftDto? Shift);

public sealed record CashierShiftHistoryResponse(
    IReadOnlyList<CashierShiftDto> Items,
    int TotalCount,
    int PageNumber,
    int PageSize);
