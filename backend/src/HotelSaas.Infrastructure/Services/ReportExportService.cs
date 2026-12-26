using System.Globalization;
using System.Text.RegularExpressions;
using ClosedXML.Excel;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Options;
using HotelSaas.Application.Reports.Common;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using QRCoder;

namespace HotelSaas.Infrastructure.Services;

public sealed class ReportExportService(
    IApplicationDbContext context,
    ICurrentUserContext currentUser,
    IOptions<PlatformLegalOptions>? platformLegalOptions = null) : IReportExportService
{
    private const string PublicBookingLookupBaseUrl = "https://luxustay.duckdns.org/booking/lookup";
    private static readonly Regex InvoiceConfirmationCodeRegex = new(
        @"(RES-[A-Z0-9]{4,16})$",
        RegexOptions.IgnoreCase | RegexOptions.Compiled);
    public async Task<byte[]> ExportReservationsExcelAsync(
        DateOnly fromDate,
        DateOnly toDate,
        Guid? propertyId,
        Guid? roomTypeId,
        CancellationToken cancellationToken)
    {
        var scope = new RevenueReportScope(context, currentUser, fromDate, toDate, propertyId, roomTypeId);
        var roomTypeLabel = await scope.GetRoomTypeLabelAsync(cancellationToken);
        var tenantId = scope.TenantId;
        var effectivePropertyId = scope.PropertyId;
        var query = scope.Reservations
            .Include(reservation => reservation.Property)
            .Include(reservation => reservation.Payments);

        var propertiesQuery = context.Properties
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(property => property.TenantId == tenantId);
        if (effectivePropertyId.HasValue && effectivePropertyId.Value != Guid.Empty)
            propertiesQuery = propertiesQuery.Where(property => property.Id == effectivePropertyId.Value);
        if (currentUser.ExcludedPropertyIds.Count > 0)
        {
            var excluded = currentUser.ExcludedPropertyIds.ToArray();
            propertiesQuery = propertiesQuery.Where(property => !excluded.Contains(property.Id));
        }
        var propertyInfo = await propertiesQuery
            .OrderBy(property => property.Name)
            .Select(property => property.Name + " — " + property.Address)
            .ToListAsync(cancellationToken);

        var reservations = await query.OrderBy(reservation => reservation.CheckInDate)
            .ThenBy(reservation => reservation.ConfirmationCode)
            .ToListAsync(cancellationToken);

        var reservationIds = reservations.Select(reservation => reservation.Id).ToArray();
        var invoices = await context.Invoices.AsNoTracking()
            .Where(invoice => invoice.TenantId == tenantId && reservationIds.Contains(invoice.ReservationId))
            .ToDictionaryAsync(invoice => invoice.ReservationId, cancellationToken);

        var rows = reservations.Select(reservation =>
        {
            invoices.TryGetValue(reservation.Id, out var invoice);
            return new RevenueExportRow(
                reservation.ConfirmationCode,
                reservation.GuestName,
                reservation.Property?.Name ?? string.Empty,
                reservation.CheckInDate,
                reservation.CheckOutDate,
                invoice is null ? reservation.TotalAmount : Math.Max(0m, invoice.Subtotal - invoice.ServiceFeeAmount - invoice.DiscountAmount),
                invoice?.ServiceFeeAmount ?? 0m,
                invoice?.TaxAmount ?? 0m,
                invoice?.PaidAmount ?? reservation.Payments
                    .Where(payment => payment.Status == PaymentStatus.Completed &&
                        (payment.TransactionRef == null ||
                         !payment.TransactionRef.Contains("REFUND", StringComparison.OrdinalIgnoreCase)))
                    .Sum(payment => payment.Amount),
                ReportExportFormat.StatusLabel(reservation.Status),
                reservation.TotalAmount);
        }).ToArray();
        return CreateRevenueWorkbook(fromDate, toDate, rows, propertyInfo.Count == 0 ? "Toàn bộ cơ sở" : string.Join(" | ", propertyInfo), roomTypeLabel);
    }

    public static byte[] CreateRevenueWorkbook(
        DateOnly fromDate,
        DateOnly toDate,
        IReadOnlyCollection<RevenueExportRow> rows,
        string propertyInfo = "Toàn bộ cơ sở",
        string roomTypeLabel = "Tất cả")
    {
        using var workbook = new XLWorkbook();
        var sheet = workbook.Worksheets.Add("Doanh thu");
        sheet.Cell(1, 1).Value = "BÁO CÁO DOANH THU & SỔ CÁI";
        sheet.Range(1, 1, 1, 11).Merge();
        sheet.Cell(2, 1).Value = $"Cơ sở: {propertyInfo}";
        sheet.Range(2, 1, 2, 11).Merge();
        sheet.Cell(3, 1).Value = FormattableString.Invariant(
            $"Kỳ báo cáo: {fromDate:dd/MM/yyyy} - {toDate:dd/MM/yyyy}    |    Hạng phòng: {roomTypeLabel}    |    Ngày xuất: {ReportExportFormat.Timestamp(DateTime.UtcNow)} {ReportExportFormat.ZoneLabel}");
        sheet.Range(3, 1, 3, 11).Merge();
        var headers = new[] { "Mã đặt phòng", "Khách hàng", "Cơ sở", "Ngày nhận", "Ngày trả", "Tiền phòng", "Phụ thu", "VAT", "Thực thu", "Trạng thái", "Giá trị đơn" };
        for (var column = 0; column < headers.Length; column++)
            sheet.Cell(4, column + 1).Value = headers[column];
        var header = sheet.Range(4, 1, 4, headers.Length);
        header.Style.Font.Bold = true;
        header.Style.Fill.BackgroundColor = XLColor.FromHtml("#0D2E28");
        header.Style.Font.FontColor = XLColor.White;

        var row = 5;
        foreach (var item in rows)
        {
            sheet.Cell(row, 1).Value = item.ConfirmationCode;
            sheet.Cell(row, 2).Value = item.GuestName;
            sheet.Cell(row, 3).Value = item.PropertyName;
            sheet.Cell(row, 4).Value = item.CheckInDate.ToDateTime(TimeOnly.MinValue);
            sheet.Cell(row, 5).Value = item.CheckOutDate.ToDateTime(TimeOnly.MinValue);
            sheet.Cell(row, 6).Value = item.RoomAmount;
            sheet.Cell(row, 7).Value = item.SurchargeAmount;
            sheet.Cell(row, 8).Value = item.VatAmount;
            sheet.Cell(row, 9).Value = item.PaidAmount;
            sheet.Cell(row, 10).Value = item.Status;
            sheet.Cell(row, 11).Value = item.BookingAmount ?? item.RoomAmount;
            row++;
        }

        sheet.Cell(row, 5).Value = "TỔNG CỘNG";
        foreach (var column in new[] { "F", "G", "H", "I", "K" })
        {
            var total = sheet.Cell($"{column}{row}");
            if (row == 5) total.Value = 0;
            else total.FormulaA1 = $"SUM({column}5:{column}{row - 1})";
        }
        sheet.Range(row, 5, row, 11).Style.Font.Bold = true;
        sheet.Range(5, 11, row, 11).Style.NumberFormat.Format = "#,##0 ₫";
        sheet.Range(5, 6, row, 9).Style.NumberFormat.Format = "#,##0 \u20ab";
        sheet.Range(5, 4, Math.Max(5, row - 1), 5).Style.DateFormat.Format = "dd/mm/yyyy";
        sheet.SheetView.FreezeRows(4);
        sheet.Columns().AdjustToContents();
        sheet.Column(2).Width = Math.Min(34, Math.Max(sheet.Column(2).Width, 20));
        sheet.Column(3).Width = Math.Min(36, Math.Max(sheet.Column(3).Width, 20));
        using var stream = new MemoryStream();
        workbook.SaveAs(stream, new SaveOptions { EvaluateFormulasBeforeSaving = true });
        return stream.ToArray();
    }

    public async Task<byte[]> ExportRevenuePdfAsync(
        DateOnly fromDate,
        DateOnly toDate,
        Guid? propertyId,
        Guid? roomTypeId,
        CancellationToken cancellationToken)
    {
        var scope = new RevenueReportScope(context, currentUser, fromDate, toDate, propertyId, roomTypeId);
        var roomTypeLabel = await scope.GetRoomTypeLabelAsync(cancellationToken);
        var rawRows = await scope.Reservations.OrderBy(reservation => reservation.CheckInDate)
            .ThenBy(reservation => reservation.ConfirmationCode)
            .Select(reservation => new
            {
                reservation.ConfirmationCode,
                reservation.GuestName,
                PropertyName = reservation.Property != null ? reservation.Property.Name : string.Empty,
                reservation.CheckInDate,
                reservation.CheckOutDate,
                reservation.TotalAmount,
                reservation.Status,
                CompletedPayments = reservation.Payments
                    .Where(payment => payment.Status == PaymentStatus.Completed)
                    .Select(payment => new { payment.Amount, payment.TransactionRef })
            })
            .ToListAsync(cancellationToken);

        var rows = rawRows.Select(reservation => new
        {
            reservation.ConfirmationCode,
            reservation.GuestName,
            reservation.PropertyName,
            reservation.CheckInDate,
            reservation.CheckOutDate,
            reservation.TotalAmount,
            reservation.Status,
            PaidAmount = reservation.CompletedPayments
                .Where(payment => payment.TransactionRef == null ||
                    !payment.TransactionRef.Contains("REFUND", StringComparison.OrdinalIgnoreCase))
                .Sum(payment => payment.Amount)
        }).ToList();

        QuestPDF.Settings.License = LicenseType.Community;
        return Document.Create(document => document.Page(page =>
        {
            page.Size(PageSizes.A4.Landscape());
            page.Margin(30);
            page.DefaultTextStyle(style => style.FontFamily("Lato").FontSize(9));
            page.Header().Column(header =>
            {
                header.Item().Text("BÁO CÁO DOANH THU & SỔ CÁI").FontSize(18).Bold();
                header.Item().Text(FormattableString.Invariant($"Kỳ báo cáo: {fromDate:dd/MM/yyyy} - {toDate:dd/MM/yyyy}"));
                header.Item().Text($"Hạng phòng: {roomTypeLabel}");
                header.Item().Text($"Ngày xuất: {ReportExportFormat.Timestamp(DateTime.UtcNow)} {ReportExportFormat.ZoneLabel}");
            });
            page.Content().PaddingVertical(16).Table(table =>
            {
                table.ColumnsDefinition(columns =>
                {
                    columns.RelativeColumn(1.3f);
                    columns.RelativeColumn(1.3f);
                    columns.RelativeColumn(1.7f);
                    columns.RelativeColumn(1.1f);
                    columns.RelativeColumn(1.1f);
                    columns.RelativeColumn(1f);
                    columns.RelativeColumn(1f);
                    columns.RelativeColumn(1f);
                });
                table.Header(header =>
                {
                    header.Cell().Text("Mã đơn").Bold();
                    header.Cell().Text("Khách hàng").Bold();
                    header.Cell().Text("Cơ sở").Bold();
                    header.Cell().Text("Nhận phòng").Bold();
                    header.Cell().Text("Trả phòng").Bold();
                    header.Cell().Text("Trạng thái").Bold();
                    header.Cell().AlignRight().Text("Giá trị đơn").Bold();
                    header.Cell().AlignRight().Text("Thực thu").Bold();
                });
                foreach (var row in rows)
                {
                    table.Cell().Text(row.ConfirmationCode);
                    table.Cell().Text(row.GuestName);
                    table.Cell().Text(row.PropertyName);
                    table.Cell().Text(row.CheckInDate.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture));
                    table.Cell().Text(row.CheckOutDate.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture));
                    table.Cell().Text(ReportExportFormat.StatusLabel(row.Status));
                    table.Cell().AlignRight().Text(row.TotalAmount.ToString("N0") + " ₫");
                    table.Cell().AlignRight().Text(row.PaidAmount.ToString("N0") + " ₫");
                }
            });
            page.Footer().AlignRight().Text($"Tổng giá trị đơn: {rows.Sum(row => row.TotalAmount):N0} ₫    |    Tổng thực thu: {rows.Sum(row => row.PaidAmount):N0} ₫");
        })).GeneratePdf();
    }

    public async Task<byte[]?> ExportInvoicePdfAsync(Guid reservationId, CancellationToken cancellationToken)
    {
        var tenantId = currentUser.TenantId
            ?? throw new InvalidOperationException("Tenant context is required to export invoices.");

        if (!currentUser.IsTenantWide && (!currentUser.PropertyId.HasValue || currentUser.PropertyId.Value == Guid.Empty))
        {
            throw new ForbiddenException(
                "ERR_PROPERTY_REQUIRED",
                "Yêu cầu ngữ cảnh chi nhánh hợp lệ để xuất hóa đơn.");
        }

        var invoice = await context.Invoices.AsNoTracking()
            .Include(item => item.InvoiceItems)
            .Include(item => item.Reservation)
            .FirstOrDefaultAsync(item => item.TenantId == tenantId && item.ReservationId == reservationId,
                cancellationToken);

        if (invoice is null)
        {
            if (!currentUser.IsTenantWide && currentUser.PropertyId.HasValue)
            {
                var reservationPropertyId = await context.Reservations.IgnoreQueryFilters().AsNoTracking()
                    .Where(r => r.TenantId == tenantId && r.Id == reservationId)
                    .Select(r => (Guid?)r.PropertyId)
                    .FirstOrDefaultAsync(cancellationToken);

                if (reservationPropertyId.HasValue && reservationPropertyId.Value != currentUser.PropertyId.Value)
                {
                    throw new ForbiddenException(
                        "ERR_PROPERTY_FORBIDDEN",
                        "Nhân viên chi nhánh không được phép truy cập hóa đơn của chi nhánh khác.");
                }
            }

            return null;
        }

        Guid? invoicePropertyId = invoice.Reservation?.PropertyId;
        if (!invoicePropertyId.HasValue)
        {
            invoicePropertyId = await context.Reservations.IgnoreQueryFilters().AsNoTracking()
                .Where(r => r.TenantId == tenantId && r.Id == reservationId)
                .Select(r => (Guid?)r.PropertyId)
                .FirstOrDefaultAsync(cancellationToken);
        }

        if (!currentUser.IsTenantWide && currentUser.PropertyId.HasValue)
        {
            if (invoicePropertyId.HasValue && invoicePropertyId.Value != currentUser.PropertyId.Value)
            {
                throw new ForbiddenException(
                    "ERR_PROPERTY_FORBIDDEN",
                    "Nhân viên chi nhánh không được phép truy cập hóa đơn của chi nhánh khác.");
            }
        }

        var fallbackTaxCode = await ResolveInvoiceTaxCodeFallbackAsync(
            tenantId,
            invoicePropertyId,
            invoice.PropertyTaxCode,
            cancellationToken);

        var reservationSnapshot = ReservationSnapshotHelper.TryDeserialize(invoice.Reservation?.Notes);
        var lookupToken = reservationSnapshot is { IsTokenRevoked: false, LookupToken: { Length: > 0 } token } &&
            (!reservationSnapshot.TokenExpiresAtUtc.HasValue || reservationSnapshot.TokenExpiresAtUtc.Value > DateTime.UtcNow)
                ? token
                : null;
        return RenderInvoicePdf(invoice, lookupToken, fallbackTaxCode);
    }

    public static byte[] RenderInvoicePdf(HotelSaas.Domain.Entities.Invoice invoice, string? lookupToken)
        => RenderInvoicePdf(invoice, lookupToken, fallbackTaxCode: null);

    public static byte[] RenderInvoicePdf(
        HotelSaas.Domain.Entities.Invoice invoice,
        string? lookupToken,
        string? fallbackTaxCode)
    {
        ArgumentNullException.ThrowIfNull(invoice);
        var lookupUrl = BuildInvoiceLookupUrl(invoice, lookupToken);
        var lookupQr = string.IsNullOrWhiteSpace(lookupUrl) ? null : CreateLookupQrPng(lookupUrl);
        var effectiveTaxCode = !string.IsNullOrWhiteSpace(invoice.PropertyTaxCode)
            ? invoice.PropertyTaxCode.Trim()
            : !string.IsNullOrWhiteSpace(fallbackTaxCode)
                ? fallbackTaxCode.Trim()
                : "Chưa cập nhật";
        QuestPDF.Settings.License = LicenseType.Community;
        return Document.Create(document => document.Page(page =>
        {
            page.Size(PageSizes.A4);
            page.Margin(36);
            page.DefaultTextStyle(style => style.FontFamily("Lato").FontSize(10));
            page.Header().Column(header =>
            {
                header.Item().Text(invoice.PropertyName).FontSize(18).Bold();
                header.Item().Text(invoice.PropertyAddress);
                header.Item().Text($"MST: {effectiveTaxCode}");
            });
            page.Content().PaddingVertical(18).Column(content =>
            {
                content.Spacing(8);
                content.Item().AlignCenter().Text("HÓA ĐƠN THANH TOÁN").FontSize(20).Bold();
                content.Item().Text($"Số hóa đơn: {invoice.InvoiceNumber}    Ngày xuất: {ReportExportFormat.Timestamp(invoice.IssuedAtUtc)} {ReportExportFormat.ZoneLabel}");
                content.Item().Text($"Khách hàng: {invoice.GuestName}");
                content.Item().Text($"Mã đặt phòng tra cứu: {invoice.Reservation?.ConfirmationCode ?? invoice.ReservationId.ToString()}");
                content.Item().Table(table =>
                {
                    table.ColumnsDefinition(columns =>
                    {
                        columns.RelativeColumn(4);
                        columns.RelativeColumn(1);
                        columns.RelativeColumn(2);
                        columns.RelativeColumn(2);
                    });
                    table.Header(row =>
                    {
                        row.Cell().Text("Khoản mục").Bold();
                        row.Cell().AlignRight().Text("SL").Bold();
                        row.Cell().AlignRight().Text("Đơn giá").Bold();
                        row.Cell().AlignRight().Text("Thành tiền").Bold();
                    });
                    foreach (var line in invoice.InvoiceItems.OrderBy(line => line.SortOrder))
                    {
                        table.Cell().Text(line.Description);
                        table.Cell().AlignRight().Text(line.Quantity.ToString());
                        table.Cell().AlignRight().Text(line.UnitPrice.ToString("N0") + " ₫");
                        table.Cell().AlignRight().Text(line.Amount.ToString("N0") + " ₫");
                    }
                });
                content.Item().AlignRight().Column(totals =>
                {
                    totals.Item().Text($"Tạm tính: {invoice.Subtotal:N0} ₫");
                    totals.Item().Text($"Phí dịch vụ: {invoice.ServiceFeeAmount:N0} ₫");
                    totals.Item().Text($"VAT: {invoice.TaxAmount:N0} ₫");
                    totals.Item().Text($"Đã thanh toán: {invoice.PaidAmount:N0} ₫");
                    totals.Item().Text($"Còn phải trả: {invoice.Balance:N0} ₫").Bold();
                });
                if (lookupQr is not null)
                {
                    content.Item().PaddingTop(16).AlignRight().Column(qr =>
                    {
                        qr.Item().Width(80).Height(80).Image(lookupQr);
                        qr.Item().Width(180).AlignCenter().Text("Quét mã để tra cứu hóa đơn & trạng thái phòng điện tử")
                            .FontSize(8).FontColor(Colors.Grey.Darken2);
                    });
                }
                content.Item().PaddingTop(24).Row(signatures =>
                {
                    signatures.RelativeItem().AlignCenter().Text("Khách hàng\n(Ký và ghi rõ họ tên)");
                    signatures.RelativeItem().AlignCenter().Text("ĐẠI DIỆN KHÁCH SẠN\n(Ký và đóng dấu)").Bold();
                });
            });
            page.Footer().AlignCenter().Text("Cảm ơn Quý khách đã sử dụng dịch vụ.");
        })).GeneratePdf();
    }

    /// <summary>
    /// Builds the public lookup URL embedded in the Invoice PDF QR code.
    /// Online B2C bookings use <c>?token={lookupToken}</c>; walk-in / front-desk bookings without a lookup token
    /// fall back to <c>?code={confirmationCode}</c> so every issued invoice includes a scannable verification QR.
    /// </summary>
    public static string? BuildInvoiceLookupUrl(HotelSaas.Domain.Entities.Invoice invoice, string? lookupToken)
    {
        ArgumentNullException.ThrowIfNull(invoice);

        if (!string.IsNullOrWhiteSpace(lookupToken))
        {
            return $"{PublicBookingLookupBaseUrl}?token={Uri.EscapeDataString(lookupToken.Trim())}";
        }

        var confirmationCode = invoice.Reservation?.ConfirmationCode?.Trim();
        if (string.IsNullOrWhiteSpace(confirmationCode) &&
            !string.IsNullOrWhiteSpace(invoice.InvoiceNumber))
        {
            var match = InvoiceConfirmationCodeRegex.Match(invoice.InvoiceNumber.Trim());
            if (match.Success)
            {
                confirmationCode = match.Groups[1].Value.ToUpperInvariant();
            }
        }

        if (!string.IsNullOrWhiteSpace(confirmationCode))
        {
            return $"{PublicBookingLookupBaseUrl}?code={Uri.EscapeDataString(confirmationCode)}";
        }

        return null;
    }

    private async Task<string?> ResolveInvoiceTaxCodeFallbackAsync(
        Guid tenantId,
        Guid? propertyId,
        string? existingInvoiceTaxCode,
        CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(existingInvoiceTaxCode))
        {
            return existingInvoiceTaxCode.Trim();
        }

        try
        {
            var configs = await context.PrintTemplateConfigs
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(c => c.TenantId == tenantId && (c.PropertyId == propertyId || c.PropertyId == null))
                .Select(c => new { c.PropertyId, c.TaxNumber })
                .ToListAsync(cancellationToken);

            var propertyTax = propertyId.HasValue
                ? configs.FirstOrDefault(c => c.PropertyId == propertyId.Value && !string.IsNullOrWhiteSpace(c.TaxNumber))?.TaxNumber
                : null;
            if (!string.IsNullOrWhiteSpace(propertyTax))
            {
                return propertyTax.Trim();
            }

            var tenantTax = configs.FirstOrDefault(c => c.PropertyId == null && !string.IsNullOrWhiteSpace(c.TaxNumber))?.TaxNumber;
            if (!string.IsNullOrWhiteSpace(tenantTax))
            {
                return tenantTax.Trim();
            }
        }
        catch (NotImplementedException)
        {
            // Isolated unit test DbContext fakes may not implement PrintTemplateConfigs
        }

        var platformTax = platformLegalOptions?.Value?.TaxCode;
        return !string.IsNullOrWhiteSpace(platformTax) ? platformTax.Trim() : null;
    }

    private static byte[] CreateLookupQrPng(string lookupUrl)
    {
        using var generator = new QRCodeGenerator();
        using var data = generator.CreateQrCode(
            lookupUrl,
            QRCodeGenerator.ECCLevel.Q);
        var qrCode = new PngByteQRCode(data);
        return qrCode.GetGraphic(8);
    }
}

public sealed record RevenueExportRow(
    string ConfirmationCode,
    string GuestName,
    string PropertyName,
    DateOnly CheckInDate,
    DateOnly CheckOutDate,
    decimal RoomAmount,
    decimal SurchargeAmount,
    decimal VatAmount,
    decimal PaidAmount,
    string Status,
    decimal? BookingAmount = null);
