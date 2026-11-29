using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Invoices.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Invoices;

/// <summary>
/// Constrains all invoice ledger reads and issuances to the verified tenant and property scope.
/// </summary>
/// <remarks>
/// Chain-wide HQ operators (<see cref="ICurrentUserContext.IsTenantWide"/>) may query across
/// non-excluded properties or filter to a specific authorized property, whereas branch-scoped staff
/// are fail-closed locked to their assigned branch.
/// </remarks>
internal readonly record struct InvoiceLedgerScope(
    Guid TenantId,
    Guid? PropertyId,
    IReadOnlyCollection<Guid> ExcludedPropertyIds)
{
    /// <summary>
    /// Resolves and validates the caller's invoice ledger scope against optional branch selection.
    /// </summary>
    /// <param name="user">Verified authenticated user and membership context.</param>
    /// <param name="requestedPropertyId">Optional branch filter supplied by the request.</param>
    /// <returns>An immutable, fail-closed tenant and property scope.</returns>
    public static InvoiceLedgerScope Require(ICurrentUserContext user, Guid? requestedPropertyId = null)
    {
        if (user.TenantId is not Guid tenantId || tenantId == Guid.Empty)
        {
            throw new ForbiddenException("ERR_TENANT_REQUIRED", "Yêu cầu ngữ cảnh doanh nghiệp hợp lệ.");
        }

        var excluded = user.ExcludedPropertyIds;
        var cleanRequested = requestedPropertyId.HasValue && requestedPropertyId.Value != Guid.Empty
            ? requestedPropertyId.Value
            : (Guid?)null;

        if (user.IsTenantWide)
        {
            if (cleanRequested.HasValue && excluded.Contains(cleanRequested.Value))
            {
                throw new ForbiddenException("ERR_PROPERTY_FORBIDDEN", "Bạn không có quyền truy cập hóa đơn của chi nhánh này.");
            }

            return new InvoiceLedgerScope(tenantId, cleanRequested, excluded);
        }

        user.EnsurePropertyContext();
        if (user.PropertyId is not Guid assignedPropertyId || assignedPropertyId == Guid.Empty)
        {
            throw new ForbiddenException("ERR_PROPERTY_REQUIRED", "Yêu cầu chọn chi nhánh làm việc.");
        }

        if (cleanRequested.HasValue && cleanRequested.Value != assignedPropertyId)
        {
            throw new ForbiddenException("ERR_PROPERTY_FORBIDDEN", "Nhân viên chi nhánh không được phép truy cập hóa đơn của chi nhánh khác.");
        }

        return new InvoiceLedgerScope(tenantId, assignedPropertyId, excluded);
    }

    /// <summary>
    /// Returns reservations strictly filtered to this tenant and property scope.
    /// </summary>
    public IQueryable<Reservation> Reservations(IApplicationDbContext context)
    {
        var tenantId = TenantId;
        var propertyId = PropertyId;
        var excluded = ExcludedPropertyIds;

        var query = context.Reservations
            .IgnoreQueryFilters()
            .Where(reservation => reservation.TenantId == tenantId);

        if (propertyId.HasValue)
        {
            var pid = propertyId.Value;
            query = query.Where(reservation => reservation.PropertyId == pid);
        }
        else if (excluded.Count > 0)
        {
            query = query.Where(reservation => !excluded.Contains(reservation.PropertyId));
        }

        return query;
    }

    /// <summary>
    /// Returns read-only payment records strictly filtered to this tenant and property scope.
    /// </summary>
    public IQueryable<Payment> Payments(IApplicationDbContext context)
    {
        var tenantId = TenantId;
        var propertyId = PropertyId;
        var excluded = ExcludedPropertyIds;

        var query = context.Payments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(payment => payment.TenantId == tenantId);

        if (propertyId.HasValue)
        {
            var pid = propertyId.Value;
            query = query.Where(payment => payment.PropertyId == pid);
        }
        else if (excluded.Count > 0)
        {
            query = query.Where(payment => !excluded.Contains(payment.PropertyId));
        }

        return query;
    }

    /// <summary>
    /// Returns joined invoice-reservation ledger rows constrained to the verified scope.
    /// </summary>
    public IQueryable<InvoiceLedgerRow> Ledger(IApplicationDbContext context)
    {
        var tenantId = TenantId;
        return from invoice in context.Invoices.IgnoreQueryFilters().AsNoTracking()
               join reservation in Reservations(context).AsNoTracking()
                   on invoice.ReservationId equals reservation.Id
               where invoice.TenantId == tenantId
               select new InvoiceLedgerRow
               {
                   Invoice = invoice,
                   Reservation = reservation
               };
    }

    /// <summary>
    /// Filters payments to completed, non-refund collection receipts.
    /// </summary>
    public static IQueryable<Payment> CompletedReceipts(IQueryable<Payment> payments) =>
        payments.Where(payment => payment.Status == PaymentStatus.Completed &&
            (payment.TransactionRef == null || !payment.TransactionRef.ToUpper().Contains("REFUND")));

    /// <summary>
    /// Projects invoice ledger rows joined with completed reservation collections using EF-translatable
    /// member-init expressions so PostgreSQL can filter, sort, paginate, and aggregate in SQL.
    /// </summary>
    public static IQueryable<InvoiceCollectionRow> WithCollectionRows(
        IQueryable<InvoiceLedgerRow> rows,
        IQueryable<Payment> payments)
    {
        var receipts = CompletedReceipts(payments)
            .GroupBy(payment => payment.ReservationId)
            .Select(group => new { ReservationId = group.Key, Amount = group.Sum(payment => (decimal?)payment.Amount) });

        return from row in rows
               join receiptsForReservation in receipts on row.Invoice.ReservationId equals receiptsForReservation.ReservationId
                   into collection
               from receipt in collection.DefaultIfEmpty()
               let collectedAmount = receipt != null ? receipt.Amount : null
               let paid = row.Invoice.Status == InvoiceStatus.Issued && collectedAmount != null
                   ? collectedAmount.Value
                   : row.Invoice.PaidAmount
               let balance = row.Invoice.Status == InvoiceStatus.Issued && collectedAmount != null
                   ? (row.Invoice.GrandTotal > paid ? row.Invoice.GrandTotal - paid : 0m)
                   : row.Invoice.Balance
               select new InvoiceCollectionRow
               {
                   Id = row.Invoice.Id,
                   ReservationId = row.Invoice.ReservationId,
                   PropertyId = row.Reservation.PropertyId,
                   InvoiceNumber = row.Invoice.InvoiceNumber,
                   GuestName = row.Invoice.GuestName,
                   ConfirmationCode = row.Reservation.ConfirmationCode,
                   Status = row.Invoice.Status,
                   IssuedAtUtc = row.Invoice.IssuedAtUtc,
                   GrandTotal = row.Invoice.GrandTotal,
                   PaidAmount = paid,
                   Balance = balance
               };
    }

    /// <summary>
    /// Projects invoice ledger rows joined with completed reservation collections into API DTOs.
    /// </summary>
    public static IQueryable<InvoiceListItemDto> WithCollections(
        IQueryable<InvoiceLedgerRow> rows,
        IQueryable<Payment> payments) =>
        WithCollectionRows(rows, payments)
            .Select(item => new InvoiceListItemDto(
                item.Id,
                item.ReservationId,
                item.PropertyId,
                item.InvoiceNumber,
                item.GuestName,
                item.ConfirmationCode,
                item.Status,
                item.IssuedAtUtc,
                item.GrandTotal,
                item.PaidAmount,
                item.Balance));

    /// <summary>
    /// Projects chronological payment details for an invoice detail response.
    /// </summary>
    public static IQueryable<InvoicePaymentDto> TransactionDetails(IQueryable<Payment> payments) =>
        payments
            .OrderByDescending(payment => payment.CreatedAtUtc)
            .ThenBy(payment => payment.Id)
            .Select(payment => new InvoicePaymentDto(
                payment.Id,
                payment.Method,
                payment.Status,
                payment.Amount,
                payment.PaidAtUtc,
                payment.CreatedAtUtc,
                payment.TransactionRef));

    /// <summary>
    /// Converts a Vietnam business calendar date to its UTC start instant.
    /// </summary>
    public static DateTime BusinessDayStartUtc(DateOnly date) =>
        TimeZoneInfo.ConvertTimeToUtc(date.ToDateTime(TimeOnly.MinValue), ReservationTimeHelper.GetVietnamTimeZone());
}

/// <summary>
/// Paired invoice and scoped reservation row using property initializers for EF Core SQL translation.
/// </summary>
internal sealed class InvoiceLedgerRow
{
    public Invoice Invoice { get; init; } = null!;
    public Reservation Reservation { get; init; } = null!;
}

/// <summary>
/// Intermediate SQL-translatable invoice collection projection before DTO materialization or SQL GROUP BY.
/// </summary>
internal sealed class InvoiceCollectionRow
{
    public Guid Id { get; init; }
    public Guid ReservationId { get; init; }
    public Guid PropertyId { get; init; }
    public string InvoiceNumber { get; init; } = string.Empty;
    public string GuestName { get; init; } = string.Empty;
    public string ConfirmationCode { get; init; } = string.Empty;
    public InvoiceStatus Status { get; init; }
    public DateTime IssuedAtUtc { get; init; }
    public decimal GrandTotal { get; init; }
    public decimal PaidAmount { get; init; }
    public decimal Balance { get; init; }
}
