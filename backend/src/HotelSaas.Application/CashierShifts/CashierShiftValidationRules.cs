namespace HotelSaas.Application.CashierShifts;

/// <summary>
/// Shared Foundation-independent validation bounds for cashier shift operations.
/// Ready for direct reuse inside FluentValidation validators once Foundation entities merge.
/// </summary>
public static class CashierShiftValidationRules
{
    public const decimal MaxCashAmountVnd = 100_000_000_000m; // 100 billion VND upper sanity bound
    public const int MaxHandoverNotesLength = 1000;

    public static bool IsValidOpeningFloat(decimal amount) =>
        amount >= 0m && amount <= MaxCashAmountVnd && decimal.Truncate(amount) == amount;

    public static bool IsValidActualCountedCash(decimal amount) =>
        amount >= 0m && amount <= MaxCashAmountVnd && decimal.Truncate(amount) == amount;

    public static bool IsValidHandoverNotes(string? notes) =>
        notes is null || notes.Trim().Length <= MaxHandoverNotesLength;
}
