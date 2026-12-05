namespace HotelSaas.Domain.Enums;

/// <summary>
/// Represents the lifecycle status of a front-desk cashier shift.
/// </summary>
public enum CashierShiftStatus
{
    /// <summary>
    /// Shift is currently open and accepting cash/transfer reconciliation.
    /// </summary>
    Open = 1,

    /// <summary>
    /// Shift has been closed and cash variance has been finalized.
    /// </summary>
    Closed = 2
}
