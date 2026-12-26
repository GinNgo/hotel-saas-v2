using System.Text;
using ClosedXML.Excel;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Invoices.Queries.GetInvoices;
using HotelSaas.Application.Invoices.Queries.GetMonthlyArSummary;
using HotelSaas.Application.Reports.Queries.ExportReportCsv;
using HotelSaas.Application.Reports.Queries.GetGroupAnalytics;
using HotelSaas.Application.Reports.Queries.GetPmsKpi;
using HotelSaas.Application.Reports.Queries.GetRevenueSummary;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;

namespace HotelSaas.WebApi.Tests.Controllers;

public sealed partial class ReportsAndAiSecurityTests
{
    private static readonly DateOnly FirstDay = new(2026, 12, 1);
    private static readonly DateOnly SecondDay = new(2026, 12, 2);

    // One independent ledger for stays, payment instants, invoice issue dates and current balances.
    private static (FakeReportsDbContext Db, Property A, Property B) ReconciliationLedger()
    {
        var db = new FakeReportsDbContext();
        var tenant = Guid.NewGuid();
        var a = new Property { TenantId = tenant, Id = Guid.NewGuid(), Name = "Alpha" };
        var b = new Property { TenantId = tenant, Id = Guid.NewGuid(), Name = "Beta" };
        var other = new Property { TenantId = Guid.NewGuid(), Id = Guid.NewGuid(), Name = "Other" };
        db.PropertiesSet.AddRange(a, b, other);
        var midnight = new DateTime(2026, 11, 30, 17, 0, 0, DateTimeKind.Utc);

        Reservation Stay(Property branch, string code, int arrival, int departure, decimal amount,
            ReservationStatus status = ReservationStatus.CheckedOut)
        {
            var stay = new Reservation
            {
                Id = Guid.NewGuid(), TenantId = branch.TenantId, PropertyId = branch.Id, Property = branch,
                ConfirmationCode = code, GuestName = "Test", CreatedAtUtc = midnight.AddDays(-10),
                CheckInDate = FirstDay.AddDays(arrival), CheckOutDate = FirstDay.AddDays(departure),
                TotalAmount = amount, Status = status
            };
            db.ReservationsSet.Add(stay);
            return stay;
        }

        void Receipt(Reservation stay, PaymentMethod method, decimal amount, DateTime time,
            PaymentStatus status = PaymentStatus.Completed, string? reference = null)
        {
            var payment = new Payment
            {
                Id = Guid.NewGuid(), TenantId = stay.TenantId, PropertyId = stay.PropertyId, ReservationId = stay.Id,
                Amount = amount, Method = method, PaidAtUtc = time, Status = status, TransactionRef = reference
            };
            db.PaymentsSet.Add(payment);
            stay.Payments.Add(payment);
        }

        void Issue(Reservation stay, decimal paidAtIssue, DateTime issuedAt, InvoiceStatus status = InvoiceStatus.Issued)
        {
            db.InvoicesSet.Add(new Invoice
            {
                Id = Guid.NewGuid(), TenantId = stay.TenantId, ReservationId = stay.Id,
                InvoiceNumber = "INV-" + stay.ConfirmationCode, IssuedAtUtc = issuedAt, Status = status,
                Subtotal = stay.TotalAmount, GrandTotal = stay.TotalAmount,
                PaidAmount = paidAtIssue, Balance = stay.TotalAmount - paidAtIssue
            });
        }

        var twoNights = Stay(a, "A1", 0, 2, 1_200_000m);
        Receipt(twoNights, PaymentMethod.Cash, 600_000m, midnight);
        Issue(twoNights, 600_000m, midnight.AddHours(1));
        Receipt(twoNights, PaymentMethod.CreditCard, 300_000m, midnight.AddDays(2).AddSeconds(-1));

        var hourly = Stay(a, "A2", 1, 1, 300_000m);
        Receipt(hourly, PaymentMethod.VNPay, 300_000m, midnight.AddSeconds(-1));
        Issue(hourly, 300_000m, midnight.AddDays(1));

        var cancelled = Stay(a, "CANCEL", 0, 1, 800_000m, ReservationStatus.Cancelled);
        Receipt(cancelled, PaymentMethod.Cash, 800_000m, midnight, PaymentStatus.Refunded);
        Receipt(cancelled, PaymentMethod.Cash, 800_000m, midnight, reference: "POS-refund-01");
        Issue(cancelled, 0m, midnight, InvoiceStatus.Voided);
        Stay(a, "HOLD", 0, 1, 150_000m, ReservationStatus.PendingPayment);
        Stay(a, "ABSENT", 1, 2, 250_000m, ReservationStatus.NoShow);
        Issue(Stay(a, "OLD", -1, 0, 450_000m), 0m, midnight.AddSeconds(-1));
        Issue(Stay(a, "NEXT", 31, 32, 550_000m), 0m, midnight.AddDays(31));

        var beta = Stay(b, "B1", 0, 1, 700_000m);
        var room = new Room { Id = Guid.NewGuid(), PropertyId = b.Id, TenantId = tenant, RoomTypeId = Guid.NewGuid() };
        db.RoomsSet.Add(room);
        beta.RoomId = room.Id;
        Issue(beta, 0m, midnight);
        Receipt(beta, PaymentMethod.BankTransfer, 700_000m, midnight.AddDays(2));
        var outside = Stay(other, "FOREIGN", 0, 1, 9_000_000m);
        Issue(outside, 9_000_000m, midnight);
        Receipt(outside, PaymentMethod.Cash, 9_000_000m, midnight);
        return (db, a, b);
    }

    [Fact]
    public async Task Reconciliation_BranchDistinguishesStayRevenueAndPaymentDates()
    {
        var (db, a, b) = ReconciliationLedger();
        var user = CreateUserContext(a.TenantId, a.Id, false);
        var handler = new GetRevenueSummaryQueryHandler(db, user);
        var summary = await handler.Handle(new(FirstDay, SecondDay), default);
        Assert.Equal((2, 1_500_000m), (summary.TotalBookings, summary.TotalRevenue));
        Assert.Equal(new[] { 600_000m, 900_000m }, summary.DailySeries.Select(d => d.Revenue));
        Assert.Equal(2, summary.PaymentBreakdown.Sum(p => p.Count));
        Assert.Equal(900_000m, summary.PaymentBreakdown.Sum(p => p.Amount));
        Assert.Equal(600_000m, summary.PaymentBreakdown.Single(p => p.Method.Contains("Cash")).Amount);
        Assert.Equal(300_000m, summary.PaymentBreakdown.Single(p => p.Method.Contains("Card")).Amount);

        var kpi = await new GetPmsKpiQueryHandler(db, user).Handle(new(FirstDay, SecondDay), default);
        Assert.Equal((1_500_000m, 3, 1, 1), (kpi.TotalRevenue, kpi.TotalSoldNights, kpi.HourlyBookings, kpi.CancelledBookings));
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(new(FirstDay, SecondDay, b.Id), default));
    }

    [Fact]
    public async Task Reconciliation_GroupExcludesRefundsRegardlessOfCase()
    {
        var (db, a, b) = ReconciliationLedger();
        var owner = CreateUserContext(a.TenantId, null, true);
        var summary = await new GetRevenueSummaryQueryHandler(db, owner).Handle(new(FirstDay, SecondDay), default);
        Assert.Equal((3, 2_200_000m), (summary.TotalBookings, summary.TotalRevenue));
        Assert.Equal(900_000m, summary.PaymentBreakdown.Sum(p => p.Amount));
        var group = await new GetGroupAnalyticsQueryHandler(db, new CurrentTenantService { TenantId = a.TenantId },
            new CurrentPropertyService { IsTenantWide = true }).Handle(new(FirstDay, SecondDay), default);
        Assert.NotNull(group.Data);
        Assert.Equal(2, group.Data.TotalProperties);
        Assert.Equal(1_500_000m, group.Data.Properties.Single(p => p.PropertyId == a.Id).Revenue);
        Assert.Equal(700_000m, group.Data.Properties.Single(p => p.PropertyId == b.Id).Revenue);
        Assert.Equal(new[] { 1_300_000m, 900_000m }, group.Data.DailyTrends.Select(d => d.TotalRevenue));
        Assert.Equal(900_000m, group.Data.PaymentDistribution.Sum(p => p.Amount));
        Assert.Equal(2, group.Data.PaymentDistribution.Sum(p => p.Count));
    }

    [Fact]
    public async Task Reconciliation_RoomTypeIncludesCollectionAfterCheckout()
    {
        var (db, _, b) = ReconciliationLedger();
        var room = Assert.Single(db.RoomsSet.Items);
        var paidOn = SecondDay.AddDays(1);
        var handler = new GetRevenueSummaryQueryHandler(db, CreateUserContext(b.TenantId, b.Id, false));
        var result = await handler.Handle(new(paidOn, paidOn, RoomTypeId: room.RoomTypeId), default);
        Assert.Equal((0, 0m), (result.TotalBookings, result.TotalRevenue));
        Assert.Equal(700_000m, result.PaymentBreakdown.Sum(p => p.Amount));
        var otherType = await handler.Handle(new(paidOn, paidOn, RoomTypeId: Guid.NewGuid()), default);
        Assert.Equal(0m, otherType.PaymentBreakdown.Sum(p => p.Amount));
    }

    [Fact]
    public async Task Reconciliation_MonthlyDebtMatchesPagedLedgerAfterLateReceipt()
    {
        var (db, a, b) = ReconciliationLedger();
        var owner = CreateUserContext(a.TenantId, null, true);
        var monthly = new GetMonthlyArSummaryQueryHandler(db, owner);
        var all = await monthly.Handle(new(2026, 12), default);
        Assert.Equal((3, 1, 1), (all.IssuedInvoicesCount, all.VoidedInvoicesCount, all.UnpaidInvoicesCount));
        Assert.Equal((2_200_000m, 1_900_000m, 300_000m),
            (all.TotalInvoicedAmount, all.TotalCollectedAmount, all.TotalOutstandingBalance));
        var alpha = await monthly.Handle(new(2026, 12, a.Id), default);
        Assert.Equal((1_500_000m, 1_200_000m, 300_000m),
            (alpha.TotalInvoicedAmount, alpha.TotalCollectedAmount, alpha.TotalOutstandingBalance));
        var beta = await monthly.Handle(new(2026, 12, b.Id), default);
        Assert.Equal((700_000m, 700_000m, 0m),
            (beta.TotalInvoicedAmount, beta.TotalCollectedAmount, beta.TotalOutstandingBalance));

        var list = new GetInvoicesQueryHandler(db, CreateUserContext(a.TenantId, a.Id, false));
        var query = new GetInvoicesQuery(PageSize: 1, Status: InvoiceStatus.Issued, FromDate: FirstDay, ToDate: SecondDay);
        var page = await list.Handle(query, default);
        Assert.Equal((2, 2, true), (page.TotalCount, page.TotalPages, page.HasNextPage));
        var latest = Assert.Single(page.Items);
        Assert.Equal(("A2", 300_000m, 0m), (latest.ConfirmationCode, latest.PaidAmount, latest.Balance));
        var next = await list.Handle(query with { Page = 2 }, default);
        var older = Assert.Single(next.Items);
        Assert.Equal(("A1", 900_000m, 300_000m), (older.ConfirmationCode, older.PaidAmount, older.Balance));
        Assert.False(next.HasNextPage);
        Assert.Empty((await list.Handle(query with { Page = 3 }, default)).Items);
        await Assert.ThrowsAsync<ForbiddenException>(() => list.Handle(query with { PropertyId = b.Id }, default));
    }

    [Fact]
    public async Task Reconciliation_ExportsExcludePriorCheckoutAndKeepHourlyStay()
    {
        var (db, a, _) = ReconciliationLedger();
        var user = CreateUserContext(a.TenantId, a.Id, false);
        var csv = await new ExportReportCsvQueryHandler(db, user).Handle(new(FirstDay, SecondDay), default);
        var rows = Encoding.UTF8.GetString(csv.Content).Split('\n', StringSplitOptions.RemoveEmptyEntries).Skip(1).ToArray();
        Assert.Equal(2, rows.Length);
        Assert.Contains(rows, row => row.StartsWith("\"A1\",") && row.Contains(",1200000,"));
        Assert.Contains(rows, row => row.StartsWith("\"A2\",") && row.Contains(",300000,"));
        var service = new ReportExportService(db, user);
        var pdf = await service.ExportRevenuePdfAsync(FirstDay, SecondDay, null, null, default);
        Assert.StartsWith("%PDF-", Encoding.ASCII.GetString(pdf, 0, 5));
        Assert.EndsWith("%%EOF", Encoding.ASCII.GetString(pdf[^20..]).TrimEnd());
    }

    [Theory]
    [InlineData(true, 0)]
    [InlineData(true, 30000)]
    [InlineData(false, 0)]
    public async Task Reconciliation_ExcelSeparatesFolioChargesOnce(bool issued, int invoicedFee)
    {
        var (db, a, _) = ReconciliationLedger();
        var stay = db.ReservationsSet.Single(r => r.ConfirmationCode == "A2");
        stay.Notes = """
            {"TotalAmount":300000,"Breakdown":[{"Category":"ROOM","Amount":270000},
             {"Category":"Minibar","Amount":30000}]}
            """;
        var invoice = db.InvoicesSet.Single(i => i.ReservationId == stay.Id);
        invoice.ServiceFeeAmount = invoicedFee;
        if (!issued) invoice.Status = InvoiceStatus.Voided;
        var service = new ReportExportService(db, CreateUserContext(a.TenantId, a.Id, false));
        var excel = await service.ExportReservationsExcelAsync(SecondDay, SecondDay, null, null, default);
        using var workbook = new XLWorkbook(new MemoryStream(excel));
        var sheet = workbook.Worksheet("Doanh thu");
        Assert.Equal("A2", sheet.Cell("A6").GetString());
        Assert.Equal(270_000m, sheet.Cell("F6").GetValue<decimal>());
        Assert.Equal(30_000m, sheet.Cell("G6").GetValue<decimal>());
        Assert.Equal(300_000m, sheet.Cell("I6").GetValue<decimal>());
        Assert.Equal(300_000m, sheet.Cell("K6").GetValue<decimal>());
        Assert.Equal(1_470_000m, sheet.Cell("F7").GetValue<decimal>());
        Assert.Equal(30_000m, sheet.Cell("G7").GetValue<decimal>());
    }

    [Fact]
    public async Task Reconciliation_ExcelUsesCurrentReceiptsAndFullBookingValues()
    {
        var (db, a, _) = ReconciliationLedger();
        var service = new ReportExportService(db, CreateUserContext(a.TenantId, a.Id, false));
        var excel = await service.ExportReservationsExcelAsync(SecondDay, SecondDay, null, null, default);
        using var workbook = new XLWorkbook(new MemoryStream(excel));
        var sheet = workbook.Worksheet("Doanh thu");
        Assert.Equal("A1", sheet.Cell("A5").GetString());
        Assert.Equal("A2", sheet.Cell("A6").GetString());
        Assert.Equal(900_000m, sheet.Cell("I5").GetValue<decimal>());
        Assert.Equal(300_000m, sheet.Cell("I6").GetValue<decimal>());
        Assert.Equal(1_200_000m, sheet.Cell("I7").GetValue<decimal>());
        Assert.Equal(1_500_000m, sheet.Cell("K7").GetValue<decimal>());
    }
}
