using System.Net;
using System.Text;
using System.Text.Json;
using ClosedXML.Excel;
using HotelSaas.Application.Reports.DTOs;
using HotelSaas.Application.Reports.Queries.ExportReservationInvoicePdf;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using HotelSaas.WebApi.Controllers;
using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace HotelSaas.WebApi.Tests.Controllers;

public sealed partial class ReportsAndAiSecurityTests
{
    [Theory]
    [InlineData("A", 1, 1_200_000)]
    [InlineData("B", 1, 800_000)]
    [InlineData("Empty", 0, 0)]
    [InlineData(null, 2, 2_000_000)]
    public async Task RoomTypeFilter_AppliesToSummaryAndDownloads(string? selection, int count, int amount)
    {
        var tenant = Guid.NewGuid();
        var branch = new Property { Id = Guid.NewGuid(), TenantId = tenant, Name = "Demo" };
        var day = new DateOnly(2026, 12, 1);
        var db = new FakeReportsDbContext();
        db.PropertiesSet.Add(branch);
        Guid? selected = null;
        foreach (var name in new[] { "A", "B", "Empty" })
        {
            var type = new RoomType { Id = Guid.NewGuid(), TenantId = tenant, PropertyId = branch.Id, Name = name };
            db.RoomTypesSet.Add(type);
            if (selection == name) selected = type.Id;
            var room = new Room { Id = Guid.NewGuid(), TenantId = tenant, PropertyId = branch.Id, RoomTypeId = type.Id };
            db.RoomsSet.Add(room);
            if (name == "Empty") continue;
            foreach (var status in new[] { ReservationStatus.Confirmed, ReservationStatus.Cancelled })
            {
                db.ReservationsSet.Add(new Reservation
                {
                    Id = Guid.NewGuid(), TenantId = tenant, PropertyId = branch.Id, Property = branch,
                    RoomId = room.Id, Room = room, ConfirmationCode = $"{status}-{name}",
                    CheckInDate = day, CheckOutDate = day.AddDays(1),
                    TotalAmount = name == "A" ? 1_200_000 : 800_000, Status = status
                });
            }
        }

        var user = CreateUserContext(tenant, branch.Id, isTenantWide: false);
        var controller = CreateReportsController(db, user, new ReportExportService(db, user));
        var ct = CancellationToken.None;
        var summary = Assert.IsType<RevenueSummaryDto>(Assert.IsType<OkObjectResult>(
            await controller.GetRevenueSummary(day, day, null, selected, ct)).Value);
        Assert.Equal(count, summary.TotalBookings);
        Assert.Equal((decimal)amount, summary.TotalRevenue);
        var csv = Assert.IsType<FileContentResult>(await controller.ExportCsv(day, day, null, ct, selected));
        var lines = Encoding.UTF8.GetString(csv.FileContents).Split('\n', StringSplitOptions.RemoveEmptyEntries);
        Assert.Equal(count + 1, lines.Length);
        Assert.Equal(amount, lines.Skip(1).Sum(line => int.Parse(line.Split(',')[9])));
        Assert.All(lines.Skip(1), line => Assert.Contains($"\"{selection ?? "Tất cả"}\",\"01/12/2026\"", line));

        var excel = Assert.IsType<FileContentResult>(await controller.ExportExcel(day, day, null, ct, selected));
        using var workbook = new XLWorkbook(new MemoryStream(excel.FileContents));
        var sheet = workbook.Worksheet("Doanh thu");
        Assert.Contains($"Hạng phòng: {selection ?? "Tất cả"}", sheet.Cell("A3").GetString());
        Assert.Equal("TỔNG CỘNG", sheet.Cell(count + 5, 5).GetString());
        Assert.Equal((decimal)amount, sheet.Cell(count + 5, 11).GetValue<decimal>());
        var pdf = Assert.IsType<FileContentResult>(await controller.ExportPdf(day, day, null, ct, selected));
        Assert.StartsWith("%PDF", Encoding.ASCII.GetString(pdf.FileContents, 0, 4));
    }

    [Fact]
    public async Task Exports_RejectRoomTypesOutsideBranchOrTenant()
    {
        var tenant = Guid.NewGuid();
        var branch = Guid.NewGuid();
        var user = CreateUserContext(tenant, branch, isTenantWide: false);
        var db = new FakeReportsDbContext();
        var controller = CreateReportsController(db, user, new ReportExportService(db, user));
        foreach (var type in new[]
        {
            new RoomType { Id = Guid.NewGuid(), TenantId = tenant, PropertyId = Guid.NewGuid(), Name = "Other branch" },
            new RoomType { Id = Guid.NewGuid(), TenantId = Guid.NewGuid(), PropertyId = branch, Name = "Other tenant" }
        })
        {
            db.RoomTypesSet.Add(type);
            var ct = CancellationToken.None;
            foreach (var response in new[]
            {
                await controller.ExportCsv(null, null, null, ct, type.Id),
                await controller.ExportExcel(null, null, null, ct, type.Id),
                await controller.ExportPdf(null, null, null, ct, type.Id)
            })
            {
                var error = Assert.IsType<JsonResult>(response);
                Assert.Equal(400, error.StatusCode);
                Assert.Equal("ERR_INVALID_ROOM_TYPE", Assert.IsType<ReportsController.ReportError>(error.Value).Code);
            }
        }
    }

    [Theory]
    [InlineData("*/*")]
    [InlineData("application/pdf")]
    [InlineData("application/json")]
    public async Task InvoiceDownload_RespectsStatusAndContentTypeRegardlessOfAccept(string accept)
    {
        var existing = Guid.NewGuid();
        var sender = new StubSender((request, _) => Task.FromResult<object?>(
            request is ExportReservationInvoicePdfQuery query && query.ReservationId == existing
                ? new ExportedReportFileDto("%PDF"u8.ToArray(), "application/pdf", "invoice.pdf") : null));
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        builder.Services.AddSingleton<ISender>(sender);
        builder.Services.AddControllers(options => options.ReturnHttpNotAcceptable = true)
            .AddApplicationPart(typeof(ReportsController).Assembly);
        await using var app = builder.Build();
        // Only MVC negotiation is under test in this isolated, in-memory server.
        app.MapControllers().AllowAnonymous();
        await app.StartAsync();
        using var client = app.GetTestClient();
        client.DefaultRequestHeaders.Accept.ParseAdd(accept);
        using var missing = await client.GetAsync($"/api/reports/reservations/{Guid.NewGuid()}/invoice.pdf");
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
        Assert.Equal("application/json", missing.Content.Headers.ContentType?.MediaType);
        using var json = JsonDocument.Parse(await missing.Content.ReadAsStringAsync());
        Assert.Equal("ERR_INVOICE_NOT_FOUND", json.RootElement.GetProperty("code").GetString());

        using var found = await client.GetAsync($"/api/reports/reservations/{existing}/invoice.pdf");
        Assert.Equal(HttpStatusCode.OK, found.StatusCode);
        Assert.Equal("application/pdf", found.Content.Headers.ContentType?.MediaType);
        Assert.Equal("%PDF", await found.Content.ReadAsStringAsync());
    }
}
