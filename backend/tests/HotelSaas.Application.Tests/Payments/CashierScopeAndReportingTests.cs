using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Payments.Commands.CreatePayment;
using HotelSaas.Application.Payments.DTOs;
using HotelSaas.Application.Payments.Queries.GetFolio;
using HotelSaas.Application.Payments.Queries.GetPayments;
using HotelSaas.Application.Payments.Queries.GetPaymentSummary;
using HotelSaas.Application.Payments.Queries.GetShiftReport;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

// Reuse the in-memory booking fixture. All five handlers must enforce the same cashier scope.
public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    public sealed class CashierScopeAndReportingTests
    {
        private readonly StubTenantService _tenant;
        private readonly StubPropertyService _scope;
        private readonly StubUserContext _user;
        private readonly StubApplicationDbContext _db;
        private readonly Property _property;
        private readonly StubMembershipLookupService _membership;
        private readonly Guid _reservationId = Guid.NewGuid();

        public CashierScopeAndReportingTests()
        {
            (_tenant, _scope, _user, _db, _property, _, _) = CreateSeededFixture();
            _scope.IsTenantWide = false;
            _scope.HeaderPropertyId = _scope.TokenPropertyId = _property.Id;
            _membership = new StubMembershipLookupService(_property.Id);
        }

        private IEnumerable<Func<Task>> Requests()
        {
            var branch = _property.Id;
            yield return () => new CreatePaymentCommandHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new CreatePaymentCommand(branch, _reservationId, 10_000m, PaymentMethod.Cash), default);
            yield return () => new GetPaymentsQueryHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new GetPaymentsQuery(branch), default);
            yield return () => new GetPaymentSummaryQueryHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new GetPaymentSummaryQuery(branch), default);
            yield return () => new GetShiftReportQueryHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new GetShiftReportQuery(branch), default);
            yield return () => new GetFolioQueryHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new GetFolioQuery(_reservationId, branch), default);
        }

        [Theory]
        [InlineData(MembershipLookupStatus.MembershipRevoked, typeof(ForbiddenException), "ERR_MEMBERSHIP_REVOKED")]
        [InlineData(MembershipLookupStatus.PropertyForbidden, typeof(ForbiddenException), "ERR_PROPERTY_FORBIDDEN")]
        [InlineData(MembershipLookupStatus.TenantNotFoundOrInactive, typeof(ForbiddenException), "ERR_TENANT_INACTIVE")]
        [InlineData(MembershipLookupStatus.PropertyInactive, typeof(ConflictException), "ERR_PROPERTY_INACTIVE")]
        [InlineData(MembershipLookupStatus.PropertyNotFound, typeof(NotFoundException), "ERR_NOT_FOUND")]
        [InlineData(MembershipLookupStatus.UserNotFoundOrInactive, typeof(UnauthorizedAccessException), null)]
        [InlineData(MembershipLookupStatus.NoMembership, typeof(UnauthorizedAccessException), null)]
        [InlineData(MembershipLookupStatus.PropertyRequired, typeof(UnauthorizedAccessException), null)]
        public async Task MembershipFailure_RejectsReadsAndCollection_WithAuthoritativeReason(
            MembershipLookupStatus status, Type expectedType, string? expectedCode)
        {
            foreach (var reason in new string?[] { null, "Branch membership denied" })
            {
                _membership.Result = new MembershipLookupResult { Status = status, ErrorMessage = reason };
                foreach (var request in Requests())
                {
                    var error = await Assert.ThrowsAsync(expectedType, request);
                    Assert.Equal(expectedCode, error switch
                    {
                        ForbiddenException forbidden => forbidden.ErrorCode,
                        ConflictException conflict => conflict.ErrorCode,
                        NotFoundException missing => missing.ErrorCode,
                        UnauthorizedAccessException => null,
                        _ => throw error
                    });
                    if (reason is null)
                        Assert.False(string.IsNullOrWhiteSpace(error.Message));
                    else
                        Assert.Equal(reason, error.Message);
                }
            }
            Assert.Empty(_db.PaymentList);
        }

        [Theory]
        [InlineData(true)]
        [InlineData(false)]
        public async Task ConflictingBranch_RejectsRequestsBeforeMembershipLookup(bool mismatchInHeader)
        {
            if (mismatchInHeader)
                _scope.HeaderPropertyId = Guid.NewGuid();
            else
                _scope.TokenPropertyId = Guid.NewGuid();
            _membership.Result = new MembershipLookupResult { Status = MembershipLookupStatus.MembershipRevoked };

            foreach (var request in Requests())
            {
                var error = await Assert.ThrowsAsync<BadRequestException>(request);
                Assert.Equal("ERR_CONTEXT_MISMATCH", error.ErrorCode);
            }
            Assert.Empty(_db.PaymentList);
        }

        [Fact]
        public async Task AbsentOrEmptyIdentity_RejectsCashierRequests()
        {
            foreach (var request in Requests())
            {
                _tenant.TenantId = null;
                _user.UserId = Guid.NewGuid();
                await Assert.ThrowsAsync<UnauthorizedAccessException>(request);
                _tenant.TenantId = Guid.Empty;
                await Assert.ThrowsAsync<UnauthorizedAccessException>(request);
                _tenant.TenantId = _property.TenantId;
                _user.UserId = Guid.Empty;
                await Assert.ThrowsAsync<UnauthorizedAccessException>(request);
            }
            Assert.Empty(_db.PaymentList);
        }

        [Theory]
        [InlineData(ShiftType.Morning, 6)]
        [InlineData(ShiftType.Afternoon, 14)]
        [InlineData(ShiftType.Night, 22)]
        public async Task ShiftTotals_StartInclusiveEndExclusive_InVietnamTime(ShiftType shift, int startHour)
        {
            var date = new DateOnly(2026, 12, 31);
            var start = date.ToDateTime(new TimeOnly(startHour, 0), DateTimeKind.Utc).AddHours(-7);
            var end = start.AddHours(8);
            Collect(start.AddTicks(-1), 100_000m);
            var cash = Collect(start, 50_000m);
            var transfer = Collect(start.AddMinutes(30), 75_000m, PaymentMethod.BankTransfer);
            transfer.TransactionRef = "transfer-1";
            var card = Collect(end.AddMinutes(-20), 30_000m, PaymentMethod.CreditCard);
            var payout = Collect(end.AddTicks(-1), 10_000m);
            payout.Status = PaymentStatus.Refunded;
            payout.TransactionRef = "refund-completed-12";
            Collect(end, 90_000m);
            Collect(start, 900_000m).PropertyId = Guid.NewGuid();
            Collect(start, 800_000m).TenantId = Guid.NewGuid();
            Collect(start, 700_000m).Status = PaymentStatus.Failed;

            var report = await new GetShiftReportQueryHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new GetShiftReportQuery(_property.Id, date, shift), default);

            Assert.Equal(start, report.ShiftStartUtc);
            Assert.Equal(end, report.ShiftEndUtc);
            Assert.Equal(new[] { payout.Id, card.Id, transfer.Id, cash.Id }, report.Payments.Select(p => p.Id));
            Assert.Equal(3, report.CompletedCount);
            Assert.Equal(50_000m, report.CashCollected);
            Assert.Equal(75_000m, report.BankTransferCollected);
            Assert.Equal(30_000m, report.CreditCardCollected);
            Assert.Equal(155_000m, report.TotalCollected);
            Assert.Equal(10_000m, report.TotalRefunded);
            Assert.Equal(145_000m, report.NetCollected);
        }

        [Fact]
        public async Task DailySummary_LocalMidnightSeparatesCollections_OnlyCompletedPayoutReducesNet()
        {
            var midnight = new DateTime(2026, 12, 31, 17, 0, 0, DateTimeKind.Utc);
            Collect(midnight.AddTicks(-1), 1_000_000m);
            Collect(midnight, 20_000m);
            Collect(midnight.AddHours(4), 15_000m, PaymentMethod.BankTransfer).TransactionRef = "receipt-1";
            Collect(midnight.AddHours(4), 12_000m).TransactionRef = "REFUND-PENDING-01";
            var payout = Collect(midnight.AddHours(5), 5_000m);
            payout.Status = PaymentStatus.Refunded;
            payout.TransactionRef = "REFUND-COMPLETED-01";
            Collect(midnight.AddDays(1).AddTicks(-1), 10_000m, PaymentMethod.CreditCard);
            Collect(midnight.AddDays(1), 2_000_000m);
            Collect(midnight, 200_000m).PropertyId = Guid.NewGuid();
            Collect(midnight, 300_000m).TenantId = Guid.NewGuid();
            Collect(midnight, 400_000m).Status = PaymentStatus.Pending;

            var date = new DateOnly(2027, 1, 1);
            var summary = await new GetPaymentSummaryQueryHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new GetPaymentSummaryQuery(_property.Id, date), default);

            Assert.Equal(new PaymentSummaryDto(_property.Id, date, 45_000m, 20_000m, 15_000m, 10_000m,
                CompletedCount: 3, TotalRefunded: 5_000m, NetCollected: 40_000m), summary);
        }

        [Theory]
        [InlineData(0, 10)]
        [InlineData(100, 100)]
        [InlineData(101, 100)]
        public async Task History_CombinesFiltersBeforeCountingAndNormalizesInvalidPage(int size, int expectedSize)
        {
            var day = new DateOnly(2026, 12, 25);
            var start = day.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            var first = Collect(start, 25_000m);
            var last = Collect(start.AddDays(1).AddTicks(-1), 75_000m);
            Collect(start.AddTicks(-1), 10m);
            Collect(start.AddDays(1), 20m);
            Collect(start, 30m, PaymentMethod.BankTransfer);
            Collect(start, 40m).ReservationId = Guid.NewGuid();
            Collect(start, 50m).Status = PaymentStatus.Failed;
            Collect(start, 60m).PropertyId = Guid.NewGuid();
            Collect(start, 70m).TenantId = Guid.NewGuid();

            var handler = new GetPaymentsQueryHandler(_db, _tenant, _user, _membership, _scope);
            var query = new GetPaymentsQuery(_property.Id, _reservationId, PaymentMethod.Cash,
                PaymentStatus.Completed, day, day, Page: 0, PageSize: size);
            var history = await handler.Handle(query, default);

            Assert.Equal(2, history.TotalCount);
            Assert.Equal(1, history.Page);
            Assert.Equal(expectedSize, history.PageSize);
            Assert.Equal(new[] { last.Id, first.Id }, history.Items.Select(p => p.Id));

            var secondPage = await handler.Handle(query with { Page = 2, PageSize = 1 }, default);
            Assert.Equal(2, secondPage.TotalCount);
            Assert.Equal(first.Id, Assert.Single(secondPage.Items).Id);
        }

        private Payment Collect(DateTime utc, decimal amount, PaymentMethod method = PaymentMethod.Cash)
        {
            var payment = new Payment
            {
                Id = Guid.NewGuid(), TenantId = _property.TenantId, PropertyId = _property.Id,
                ReservationId = _reservationId, Amount = amount, Method = method,
                CreatedAtUtc = utc, PaidAtUtc = utc, Status = PaymentStatus.Completed
            };
            _db.PaymentList.Add(payment);
            return payment;
        }
    }
}
