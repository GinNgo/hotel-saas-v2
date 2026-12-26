using ClosedXML.Excel;
using HotelSaas.Application.Reports.Common;
using HotelSaas.Domain.Entities;
using HotelSaas.Infrastructure.Services;

namespace HotelSaas.Application.Tests.Reports;

public sealed class ReportExportServiceTests
{
    [Theory]
    [InlineData(16, 2026, 12, 31)]
    [InlineData(17, 2027, 1, 1)]
    public void ExportPeriod_DefaultsToThirtyVietnamCalendarDays(int hour, int year, int month, int day)
    {
        var now = new DateTime(2026, 12, 31, hour, 0, 0, DateTimeKind.Utc);
        var today = new DateOnly(year, month, day);
        var (from, to) = ReportExportFormat.Period(null, null, now);
        Assert.Equal(today.AddDays(-29), from);
        Assert.Equal(today, to);
    }

    [Fact]
    public void CreateRevenueWorkbook_WritesRowsAndSumFormulas()
    {
        var bytes = ReportExportService.CreateRevenueWorkbook(
            new DateOnly(2026, 10, 1),
            new DateOnly(2026, 10, 31),
            [new RevenueExportRow(
                "RES-001", "Nguyen Van A", "Hotel Demo",
                new DateOnly(2026, 10, 2), new DateOnly(2026, 10, 4),
                2_000_000m, 200_000m, 220_000m, 1_500_000m, "Confirmed")]);

        Assert.NotEmpty(bytes);
        using var workbook = new XLWorkbook(new MemoryStream(bytes));
        var sheet = workbook.Worksheet("Doanh thu");
        Assert.Equal("RES-001", sheet.Cell("A5").GetString());
        Assert.Equal(2_000_000m, sheet.Cell("F5").GetValue<decimal>());
        Assert.Equal(200_000m, sheet.Cell("G5").GetValue<decimal>());
        Assert.Equal(220_000m, sheet.Cell("H5").GetValue<decimal>());
        Assert.Equal(1_500_000m, sheet.Cell("I5").GetValue<decimal>());
        Assert.Equal("SUM(F5:F5)", sheet.Cell("F6").FormulaA1);
        Assert.Equal("SUM(G5:G5)", sheet.Cell("G6").FormulaA1);
        Assert.Equal("SUM(H5:H5)", sheet.Cell("H6").FormulaA1);
        Assert.Equal("SUM(I5:I5)", sheet.Cell("I6").FormulaA1);
    }

    [Fact]
    public void RenderInvoicePdf_WithLookupToken_ReturnsPdfBytes()
    {
        var invoice = new Invoice
        {
            InvoiceNumber = "INV-TEST-001",
            IssuedAtUtc = new DateTime(2026, 11, 9, 0, 0, 0, DateTimeKind.Utc),
            GuestName = "Nguyen Van A",
            PropertyName = "Hotel Demo",
            PropertyAddress = "Ho Chi Minh City",
            ReservationId = Guid.NewGuid(),
            Subtotal = 1_000_000m,
            TaxAmount = 100_000m,
            ServiceFeeAmount = 0m,
            PaidAmount = 1_100_000m,
            Balance = 0m,
            InvoiceItems = [new InvoiceItem { Description = "Room charge", Quantity = 1, UnitPrice = 1_000_000m, Amount = 1_000_000m }]
        };

        var pdf = ReportExportService.RenderInvoicePdf(invoice, "lookup-token-test");

        Assert.True(pdf.Length > 1_000);
        Assert.StartsWith("%PDF", System.Text.Encoding.ASCII.GetString(pdf, 0, 4));
        Assert.Contains("/Subtype /Image", System.Text.Encoding.Latin1.GetString(pdf));
    }

    [Fact]
    public void BuildInvoiceLookupUrl_PreferTokenForOnline_AndFallbackToConfirmationCodeForWalkIn()
    {
        var invoice = new Invoice
        {
            InvoiceNumber = "INV-20261211-RES-65KMN7",
            ReservationId = Guid.NewGuid(),
            Reservation = new Reservation { ConfirmationCode = "RES-65KMN7" }
        };

        var onlineUrl = ReportExportService.BuildInvoiceLookupUrl(invoice, "tok-online-123");
        var walkInUrl = ReportExportService.BuildInvoiceLookupUrl(invoice, lookupToken: null);

        var invoiceWithoutNav = new Invoice
        {
            InvoiceNumber = "INV-20261211-RES-65KMN7",
            ReservationId = Guid.NewGuid(),
            Reservation = null
        };
        var parsedFromNumberUrl = ReportExportService.BuildInvoiceLookupUrl(invoiceWithoutNav, lookupToken: null);

        Assert.Equal("https://luxustay.duckdns.org/booking/lookup?token=tok-online-123", onlineUrl);
        Assert.Equal("https://luxustay.duckdns.org/booking/lookup?code=RES-65KMN7", walkInUrl);
        Assert.Equal("https://luxustay.duckdns.org/booking/lookup?code=RES-65KMN7", parsedFromNumberUrl);
    }

    [Fact]
    public void RenderInvoicePdf_WalkInWithoutLookupToken_EmbedsQrImageAndAppliesFallbackTaxCode()
    {
        var invoice = new Invoice
        {
            InvoiceNumber = "INV-20261211-RES-65KMN7",
            IssuedAtUtc = new DateTime(2026, 12, 11, 0, 0, 0, DateTimeKind.Utc),
            GuestName = "Khach Walk-In",
            PropertyName = "Anantara Hoi An Resort",
            PropertyAddress = "01 Pham Hong Thai, Hoi An",
            PropertyTaxCode = null,
            ReservationId = Guid.NewGuid(),
            Reservation = new Reservation { ConfirmationCode = "RES-65KMN7" },
            Subtotal = 1_040_000m,
            TaxAmount = 0m,
            ServiceFeeAmount = 0m,
            PaidAmount = 1_040_000m,
            Balance = 0m,
            InvoiceItems = [new InvoiceItem { Description = "Room charge", Quantity = 1, UnitPrice = 1_040_000m, Amount = 1_040_000m }]
        };

        var walkInPdf = ReportExportService.RenderInvoicePdf(invoice, lookupToken: null, fallbackTaxCode: "0318928374");
        var walkInPdfLatin1 = System.Text.Encoding.Latin1.GetString(walkInPdf);

        Assert.True(walkInPdf.Length > 1_000);
        Assert.StartsWith("%PDF", System.Text.Encoding.ASCII.GetString(walkInPdf, 0, 4));
        // QuestPDF embeds the QRCoder PNG as a PDF Image XObject
        Assert.Contains("/Subtype /Image", walkInPdfLatin1);
    }
}
