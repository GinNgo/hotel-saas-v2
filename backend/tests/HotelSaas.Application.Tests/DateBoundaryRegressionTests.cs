using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Invoices.Queries.GetInvoices;
using HotelSaas.Application.Payments.DTOs;
using HotelSaas.Application.Payments.Queries.GetPaymentSummary;
using HotelSaas.Application.Payments.Queries.GetShiftReport;
using HotelSaas.Application.Reports.Queries.GetGroupAnalytics;
using HotelSaas.Application.Reports.Queries.GetPmsKpi;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Tests;

public sealed class DateBoundaryRegressionTests : IDisposable
{
    private readonly CurrentTenantService _tenant = new() { TenantId = Guid.NewGuid() };
    private readonly CurrentPropertyService _property = new() { IsTenantWide = true };
    private readonly CurrentUserContext _user;
    private readonly ApplicationDbContext _db;

    public DateBoundaryRegressionTests()
    {
        _user = new CurrentUserContext(_tenant, _property) { UserId = Guid.NewGuid() };
        // No provider is configured. Invalid dates must fail before a ledger or report query is built.
        _db = new ApplicationDbContext(new DbContextOptionsBuilder<ApplicationDbContext>().Options, _tenant, _property);
    }

    [Fact]
    public async Task Invoices_RejectsUnrepresentableExclusiveEndWithNoStartFilter()
    {
        var handler = new GetInvoicesQueryHandler(_db, _user);
        await AssertInvalidDate(() => handler.Handle(new GetInvoicesQuery(ToDate: DateOnly.MaxValue), default));
    }

    [Fact]
    public async Task PmsKpi_RejectsUnrepresentableExclusiveEnd()
    {
        var handler = new GetPmsKpiQueryHandler(_db, _user);
        var query = new GetPmsKpiQuery(DateOnly.MaxValue.AddDays(-1), DateOnly.MaxValue);
        await AssertInvalidDate(() => handler.Handle(query, default));
    }

    [Fact]
    public async Task GroupAnalytics_RejectsFinalDayBeforeBuildingDailySeries()
    {
        var handler = new GetGroupAnalyticsQueryHandler(_db, _tenant, _property);
        var query = new GetGroupAnalyticsQuery(DateOnly.MaxValue.AddDays(-1), DateOnly.MaxValue);
        await AssertInvalidDate(() => handler.Handle(query, default));
    }

    [Theory]
    [InlineData(ShiftType.Morning, 1, 1, 1)]
    [InlineData(ShiftType.Night, 9999, 12, 31)]
    public async Task ShiftReport_RejectsUnrepresentableShiftBoundary(ShiftType shift, int year, int month, int day)
    {
        var handler = new GetShiftReportQueryHandler(_db, _tenant, _user, new ActiveMembership());
        var query = new GetShiftReportQuery(Guid.NewGuid(), new DateOnly(year, month, day), shift);
        await AssertInvalidDate(() => handler.Handle(query, default));
    }

    [Fact]
    public async Task PaymentSummary_RejectsLocalMidnightBeforeFirstUtcDay()
    {
        var handler = new GetPaymentSummaryQueryHandler(_db, _tenant, _user, new ActiveMembership());
        var query = new GetPaymentSummaryQuery(Guid.NewGuid(), DateOnly.MinValue);
        await AssertInvalidDate(() => handler.Handle(query, default));
    }

    [Fact]
    public async Task GroupAnalytics_ChecksTenantWidePermissionBeforeDates()
    {
        _property.IsTenantWide = false;
        var handler = new GetGroupAnalyticsQueryHandler(_db, _tenant, _property);
        var query = new GetGroupAnalyticsQuery(DateOnly.MaxValue.AddDays(-1), DateOnly.MaxValue);
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(query, default));
    }

    private static async Task AssertInvalidDate(Func<Task> act)
    {
        var error = await Assert.ThrowsAsync<BadRequestException>(act);
        Assert.Equal("ERR_INVALID_DATE_RANGE", error.ErrorCode);
    }

    private sealed class ActiveMembership : IMembershipLookupService
    {
        public Task<MembershipLookupResult> ResolveMembershipAsync(
            Guid tenantId, Guid userId, Guid? targetPropertyId, CancellationToken cancellationToken = default) =>
            Task.FromResult(MembershipLookupResult.Succeeded(Guid.NewGuid(), StaffRole.Receptionist, targetPropertyId, false));
    }

    public void Dispose() => _db.Dispose();
}
