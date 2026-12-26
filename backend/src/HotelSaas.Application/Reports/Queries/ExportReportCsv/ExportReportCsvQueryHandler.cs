using System;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reports.Common;
using HotelSaas.Application.Reports.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reports.Queries.ExportReportCsv;

public sealed class ExportReportCsvQueryHandler : IRequestHandler<ExportReportCsvQuery, ExportedReportFileDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _currentUser;

    public ExportReportCsvQueryHandler(IApplicationDbContext context, ICurrentUserContext currentUser)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
    }

    public async Task<ExportedReportFileDto> Handle(ExportReportCsvQuery request, CancellationToken cancellationToken)
    {
        var (effectiveFrom, effectiveTo) = ReportExportFormat.Period(request.FromDate, request.ToDate, DateTime.UtcNow);

        var scope = new RevenueReportScope(_context, _currentUser, effectiveFrom, effectiveTo,
            request.PropertyId, request.RoomTypeId);
        var roomTypeLabel = await scope.GetRoomTypeLabelAsync(cancellationToken);
        var list = await scope.Reservations
            .Include(r => r.Property)
            .Include(r => r.Room)
            .OrderByDescending(r => r.CreatedAtUtc)
            .ToListAsync(cancellationToken);

        var sb = new StringBuilder();
        sb.AppendLine($"Mã Đặt Phòng,Khách Hàng,Email,Số Điện Thoại,Chi Nhánh,Số Phòng,Ngày Nhận Phòng,Ngày Trả Phòng,Số Khách,Tổng Tiền (VND),Trạng Thái,Ngày Tạo ({ReportExportFormat.ZoneLabel}),Bộ lọc hạng phòng,Từ ngày,Đến ngày");

        foreach (var r in list)
        {
            var line = string.Format(
                CultureInfo.InvariantCulture,
                "\"{0}\",\"{1}\",\"{2}\",\"{3}\",\"{4}\",\"{5}\",\"{6}\",\"{7}\",{8},{9},\"{10}\",\"{11}\",\"{12}\",\"{13:dd/MM/yyyy}\",\"{14:dd/MM/yyyy}\"",
                ReportScopeHelper.EscapeCsv(r.ConfirmationCode),
                ReportScopeHelper.EscapeCsv(r.GuestName),
                ReportScopeHelper.EscapeCsv(r.GuestEmail),
                ReportScopeHelper.EscapeCsv(r.GuestPhone ?? string.Empty),
                ReportScopeHelper.EscapeCsv(r.Property?.Name ?? "Chi nhánh"),
                ReportScopeHelper.EscapeCsv(r.Room?.RoomNumber ?? "Chưa chỉ định"),
                r.CheckInDate.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture),
                r.CheckOutDate.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture),
                r.NumberOfGuests,
                r.TotalAmount.ToString("F0", CultureInfo.InvariantCulture),
                ReportExportFormat.StatusLabel(r.Status),
                ReportExportFormat.Timestamp(r.CreatedAtUtc),
                ReportScopeHelper.EscapeCsv(roomTypeLabel),
                effectiveFrom,
                effectiveTo
            );

            sb.AppendLine(line);
        }

        var preamble = Encoding.UTF8.GetPreamble();
        var contentBytes = Encoding.UTF8.GetBytes(sb.ToString());
        var fullBytes = new byte[preamble.Length + contentBytes.Length];
        Buffer.BlockCopy(preamble, 0, fullBytes, 0, preamble.Length);
        Buffer.BlockCopy(contentBytes, 0, fullBytes, preamble.Length, contentBytes.Length);

        var filename = FormattableString.Invariant($"BaoCao_DoanhThu_{effectiveFrom:yyyyMMdd}_{effectiveTo:yyyyMMdd}.csv");
        return new ExportedReportFileDto(fullBytes, "text/csv; charset=utf-8", filename);
    }
}
