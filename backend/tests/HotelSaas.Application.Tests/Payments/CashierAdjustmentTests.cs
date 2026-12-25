using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Payments.Commands.AddFolioItem;
using HotelSaas.Application.Payments.Commands.AdjustFolioItem;
using HotelSaas.Application.Payments.Commands.CreatePayment;
using HotelSaas.Application.Payments.DTOs;
using HotelSaas.Application.Payments.Queries.GetFolio;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    public sealed class CashierAdjustmentTests
    {
        private readonly StubTenantService _tenant;
        private readonly StubPropertyService _scope;
        private readonly StubUserContext _user;
        private readonly StubApplicationDbContext _db;
        private readonly StubMembershipLookupService _membership;
        private readonly StubSender _sender = new();
        private readonly Reservation _stay;
        private readonly QuoteBreakdownItemDto _service = new()
        {
            ItemCode = "MINI-AQUA", Description = "Water", Category = "Minibar",
            Quantity = 2, UnitPrice = 15_000m, Amount = 30_000m,
            CatalogItemId = Guid.NewGuid(), FolioLineId = Guid.NewGuid()
        };
        private readonly AdjustFolioItemCommand _adjust;
        private readonly AddFolioItemCommand _add;
        private readonly CreatePaymentCommand _deposit;

        public CashierAdjustmentTests()
        {
            var seed = CreateSeededFixture();
            (_tenant, _scope, _user, _db) = (seed.TenantSvc, seed.PropSvc, seed.UserCtx, seed.Context);
            _membership = new StubMembershipLookupService(seed.Property.Id);
            _stay = new Reservation
            {
                Id = Guid.NewGuid(), TenantId = seed.Property.TenantId, PropertyId = seed.Property.Id,
                RoomId = seed.Room.Id, Room = seed.Room, Property = seed.Property,
                Status = ReservationStatus.CheckedIn, TotalAmount = 830_000m,
                ConfirmationCode = "RES-C71234"
            };
            _db.ReservationList.Add(_stay);
            _adjust = new(_stay.Id, _stay.PropertyId, _service.FolioLineId!.Value, "Wrong quantity", true, 0m);
            _add = new(_stay.Id, _stay.PropertyId, "MINI-AQUA", "Water", 1, 15_000m, "Minibar");
            _deposit = new(_stay.PropertyId, _stay.Id, 249_000m, PaymentMethod.Cash, " [receipt] ", "cash-desk-1", true);
            _stay.Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
            {
                Breakdown =
                [
                    new QuoteBreakdownItemDto
                    {
                        ItemCode = "ROOM", Description = "Room", Category = "Room",
                        Quantity = 1, UnitPrice = 800_000m, Amount = 800_000m
                    },
                    _service
                ],
                TotalAmount = _stay.TotalAmount, DepositRequired = _deposit.Amount,
                StartAtUtc = new DateTime(2027, 1, 20, 7, 0, 0, DateTimeKind.Utc)
            });
        }

        private Task<FolioDto> Adjust(AdjustFolioItemCommand request) =>
            new AdjustFolioItemCommandHandler(_db, _tenant, _user, _membership, _sender).Handle(request, default);

        private Task<FolioDto> Add() =>
            new AddFolioItemCommandHandler(_db, _tenant, _user, _membership, _sender).Handle(_add, default);

        private Task<PaymentDto> Collect(CreatePaymentCommand request) =>
            new CreatePaymentCommandHandler(_db, _tenant, _user, _membership, _scope).Handle(request, default);

        private Task<FolioDto> Read() =>
            new GetFolioQueryHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new GetFolioQuery(_stay.Id, _stay.PropertyId), default);

        [Theory]
        [InlineData(StaffRole.Housekeeper, false)]
        [InlineData(StaffRole.Owner, true)]
        [InlineData(StaffRole.Manager, true)]
        public async Task UnauthorizedStaffOrOtherBranch_CannotPostOrAdjust(StaffRole role, bool anotherBranch)
        {
            _membership.Result = MembershipLookupResult.Succeeded(Guid.NewGuid(), role,
                anotherBranch ? Guid.NewGuid() : _stay.PropertyId, false, [], PropertyStatus.Active);
            var before = _stay.Notes;
            Assert.Equal("ERR_MEMBERSHIP_FORBIDDEN", (await Assert.ThrowsAsync<ForbiddenException>(Add)).ErrorCode);
            Assert.Equal("ERR_MEMBERSHIP_FORBIDDEN",
                (await Assert.ThrowsAsync<ForbiddenException>(() => Adjust(_adjust))).ErrorCode);
            Assert.Equal(before, _stay.Notes);
            Assert.Empty(_db.MovementList);
            Assert.Null(_sender.LastSentRequest);
        }

        [Fact]
        public async Task Adjust_RejectsReceptionistAndUnauthenticatedManager()
        {
            _membership.Result = MembershipLookupResult.Succeeded(Guid.NewGuid(), StaffRole.Receptionist,
                _stay.PropertyId, false, [], PropertyStatus.Active);
            await Assert.ThrowsAsync<ForbiddenException>(() => Adjust(_adjust));
            _membership.Result = new StubMembershipLookupService(_stay.PropertyId).Result;
            _user.IsAuthenticated = false;
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Adjust(_adjust));
            _user.IsAuthenticated = true;
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Adjust(_adjust with { PropertyId = Guid.Empty }));
            _tenant.TenantId = null;
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Adjust(_adjust));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(Add);
            _tenant.TenantId = _stay.TenantId;
            _user.UserId = Guid.Empty;
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Adjust(_adjust));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(Add);
            Assert.Null(_sender.LastSentRequest);
        }

        [Theory]
        [InlineData(ReservationStatus.PendingPayment, "ERR_FOLIO_STATUS")]
        [InlineData(ReservationStatus.NoShow, "ERR_FOLIO_STATUS")]
        [InlineData(ReservationStatus.CheckedOut, "ERR_RESERVATION_CHECKEDOUT")]
        [InlineData(ReservationStatus.Cancelled, "ERR_RESERVATION_CANCELLED")]
        public async Task InactiveStay_RejectsBothFeeOperations(ReservationStatus status, string code)
        {
            _stay.Status = status;
            if (code == "ERR_FOLIO_STATUS")
                Assert.Equal(code, (await Assert.ThrowsAsync<ConflictException>(Add)).ErrorCode);
            else
                Assert.Equal(code, (await Assert.ThrowsAsync<BadRequestException>(Add)).ErrorCode);
            var error = await Assert.ThrowsAsync<ConflictException>(() => Adjust(_adjust));
            Assert.Equal("ERR_FOLIO_STATUS", error.ErrorCode);
            Assert.Equal(830_000m, _stay.TotalAmount);
            Assert.Empty(_db.MovementList);
        }

        [Fact]
        public async Task MissingStayOrInconsistentPriceSnapshot_RejectsBothFeeOperations()
        {
            _stay.PropertyId = Guid.NewGuid();
            await Assert.ThrowsAsync<NotFoundException>(Add);
            await Assert.ThrowsAsync<NotFoundException>(() => Adjust(_adjust));
            _stay.PropertyId = _adjust.PropertyId;
            _stay.TotalAmount += 1m;
            foreach (var notes in new[] { _stay.Notes, null, "{}" })
            {
                _stay.Notes = notes;
                Assert.Equal("ERR_FOLIO_SNAPSHOT", (await Assert.ThrowsAsync<ConflictException>(Add)).ErrorCode);
                Assert.Equal("ERR_FOLIO_SNAPSHOT",
                    (await Assert.ThrowsAsync<ConflictException>(() => Adjust(_adjust))).ErrorCode);
                Assert.Equal(notes, _stay.Notes);
            }
            Assert.Empty(_db.MovementList);
        }

        [Theory]
        [InlineData(true, 1, "Void with discount")]
        [InlineData(false, 0, "Zero")]
        [InlineData(false, 30_000, "Entire charge")]
        [InlineData(false, 1, "  ")]
        public async Task InvalidAdjustment_CannotChangeBalance(bool cancel, int discount, string reason)
        {
            var before = _stay.Notes;
            var command = _adjust with { Void = cancel, DiscountAmount = discount, Reason = reason };
            var error = await Assert.ThrowsAsync<BadRequestException>(() => Adjust(command));
            Assert.Equal("ERR_FOLIO_ADJUSTMENT", error.ErrorCode);
            Assert.Equal(before, _stay.Notes);
            Assert.Equal(830_000m, _stay.TotalAmount);
        }

        [Theory]
        [InlineData(PaymentStatus.Pending, 1)]
        [InlineData(PaymentStatus.Completed, 800_001)]
        public async Task Void_WhenPaymentIsPendingOrWouldExceedBalance_RequiresReconciliation(
            PaymentStatus status, int amount)
        {
            _stay.Payments.Add(new Payment { Status = status, Amount = amount, ReservationId = _stay.Id });
            var error = await Assert.ThrowsAsync<ConflictException>(() => Adjust(_adjust));
            Assert.Equal("ERR_FOLIO_PAYMENT", error.ErrorCode);
            Assert.Equal(830_000m, _stay.TotalAmount);
            Assert.Empty(_db.MovementList);
        }

        [Theory]
        [InlineData(false)]
        [InlineData(true)]
        public async Task Replay_ReconcilesAllPayloadFields_EvenIfPaymentAppearsOnlyUnderReservationLock(
            bool visibleInitially)
        {
            var first = await Collect(_deposit);
            Assert.Equal($"[PURPOSE:DEPOSIT][IK:cash-desk-1][BY:{_user.UserId}] (receipt)", first.TransactionRef);
            var payment = Assert.Single(_db.PaymentList);
            // Model a competing commit between the preliminary lookup and the locked stay read.
            _stay.Payments.Add(payment);
            if (!visibleInitially)
                _db.PaymentList.Clear();
            var repeat = await Collect(_deposit with { TransactionRef = "(receipt)" });
            Assert.Equal(first, repeat);
            foreach (var changed in new[]
            {
                _deposit with { Amount = _deposit.Amount + 1m },
                _deposit with { Method = PaymentMethod.BankTransfer },
                _deposit with { IsDeposit = false },
                _deposit with { TransactionRef = "other" }
            })
            {
                var error = await Assert.ThrowsAsync<ConflictException>(() => Collect(changed));
                Assert.Equal("ERR_IDEMPOTENCY_PAYLOAD_MISMATCH", error.ErrorCode);
            }
            Assert.Equal(visibleInitially ? 1 : 0, _db.PaymentList.Count);
            var folio = await Read();
            Assert.Equal(_deposit.Amount, folio.DepositPaid);
            Assert.Equal(581_000m, folio.RemainingBalance);
            Assert.Equal(first, Assert.Single(folio.Payments));
            Assert.Equal(800_000m, folio.BaseRoomAmount);
            Assert.Equal(30_000m, folio.ServicesAmount);
        }

        [Theory]
        [InlineData(PaymentStatus.Pending, "PendingApproval", 0)]
        [InlineData(PaymentStatus.Completed, "Refunded", 249_000)]
        [InlineData(PaymentStatus.Failed, "Failed", 0)]
        public async Task EarlyCancellation_OnlyCompletedPayoutReducesNet(
            PaymentStatus refundState, string expectedStatus, int returned)
        {
            _stay.CancelledAtUtc = new DateTime(2027, 1, 1, 0, 0, 0, DateTimeKind.Utc);
            _stay.Status = ReservationStatus.Cancelled;
            _stay.Payments.Add(new Payment { Status = PaymentStatus.Completed, Amount = _deposit.Amount });
            _stay.Payments.Add(new Payment
            {
                Status = refundState, Amount = _deposit.Amount,
                TransactionRef = refundState == PaymentStatus.Completed ? "REFUND-COMPLETED-A" : "REFUND-A"
            });
            var folio = await Read();
            Assert.Equal(expectedStatus, folio.RefundStatus);
            Assert.Equal(_deposit.Amount, folio.PaidAmount);
            Assert.Equal(_deposit.Amount, folio.RefundableAmount);
            Assert.Equal(returned, folio.TotalRefunded);
            Assert.Equal(_deposit.Amount - returned, folio.NetCollected);
            Assert.Equal(0m, folio.RemainingBalance);
            Assert.Equal(returned == 0 ? "CancelledPendingRefund" : "CancelledSettled", folio.FinancialSettlementStatus);
        }
    }
}
