using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Payments.Commands.CreateVnpayUrl;
using HotelSaas.Application.Payments.Commands.ProcessSepayWebhook;
using HotelSaas.Application.Payments.Commands.ProcessVnpayIpn;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    public sealed class CashierGatewayTests
    {
        private readonly StubApplicationDbContext _db;
        private readonly StubTenantService _tenant;
        private readonly StubPropertyService _scope;
        private readonly Reservation _stay;
        private readonly Gateway _gateway = new();
        private const string Lookup = "lookup-A6262-unique";

        public CashierGatewayTests()
        {
            var seed = CreateSeededFixture();
            _db = seed.Context;
            _tenant = seed.TenantSvc;
            _scope = seed.PropSvc;
            _stay = new Reservation
            {
                Id = Guid.NewGuid(), TenantId = seed.Property.TenantId, PropertyId = seed.Property.Id,
                Property = seed.Property, RoomId = seed.Room.Id, Room = seed.Room,
                ConfirmationCode = "RES-A12345", TotalAmount = 1_000_000m,
                Status = ReservationStatus.PendingPayment,
                Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
                {
                    LookupToken = Lookup, IsOnlineHold = true, HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(15)
                })
            };
            _db.ReservationList.Add(_stay);
        }

        [Theory]
        [InlineData("id", null)]
        [InlineData("guid", " ")]
        [InlineData("code", "192.0.2.1")]
        [InlineData("lookup", "192.0.2.2")]
        public async Task CheckoutLink_ChargesOnlyUnpaidBalance_ForEveryLookupMode(string mode, string? ip)
        {
            _db.PaymentList.AddRange([
                new Payment { ReservationId = _stay.Id, Status = PaymentStatus.Completed, Amount = 300_000m },
                new Payment { ReservationId = _stay.Id, Status = PaymentStatus.Failed, Amount = 700_000m },
                new Payment { ReservationId = _stay.Id, Status = PaymentStatus.Pending, Amount = 500_000m },
                new Payment { ReservationId = Guid.NewGuid(), Status = PaymentStatus.Completed, Amount = 900_000m }
            ]);
            var token = mode switch
            {
                "id" => null,
                "guid" => _stay.Id.ToString(),
                "code" => $" {_stay.ConfirmationCode} ",
                "lookup" => Lookup,
                _ => throw new ArgumentException(nameof(mode))
            };
            const string returnUrl = "https://example.test/booking";
            var link = await Link(new CreateVnpayUrlCommand(mode == "id" ? _stay.Id : null, token, ip, returnUrl));

            Assert.Equal(700_000m, link.AmountVnd);
            Assert.Equal(_stay.ConfirmationCode, link.TransactionRef);
            Assert.Equal(_stay.Id, _gateway.Booking);
            Assert.Equal(string.IsNullOrWhiteSpace(ip) ? "127.0.0.1" : ip, _gateway.ClientIp);
            Assert.Equal(returnUrl, _gateway.ReturnUrl);
            Assert.Contains(_stay.Property!.Name, _gateway.OrderInfo);
            Assert.Equal(ReservationStatus.PendingPayment, _stay.Status);
        }

        [Theory]
        [InlineData(ReservationStatus.Cancelled, "ERR_RESERVATION_CANCELLED")]
        [InlineData(ReservationStatus.CheckedIn, "ERR_INVALID_STATUS")]
        [InlineData(ReservationStatus.CheckedOut, "ERR_INVALID_STATUS")]
        public async Task CheckoutLink_RejectsInactiveStayBeforeGateway(ReservationStatus status, string code)
        {
            _stay.Status = status;
            var error = await Assert.ThrowsAsync<BadRequestException>(() => Link(new(_stay.Id, null, null)));
            Assert.Equal(code, error.ErrorCode);
            Assert.Null(_gateway.Booking);
        }

        [Fact]
        public async Task CheckoutLink_RequiresKnownStayAndPositiveBalance()
        {
            var empty = await Assert.ThrowsAsync<BadRequestException>(() => Link(new(null, " ", null)));
            Assert.Equal("ERR_RESERVATION_REQUIRED", empty.ErrorCode);
            await Assert.ThrowsAsync<NotFoundException>(() => Link(new(null, "missing", null)));
            await Assert.ThrowsAsync<NotFoundException>(() => Link(new(Guid.NewGuid(), Lookup, null)));

            _db.PaymentList.Add(new Payment
            {
                ReservationId = _stay.Id, Status = PaymentStatus.Completed, Amount = _stay.TotalAmount
            });
            var error = await Assert.ThrowsAsync<ConflictException>(() => Link(new(_stay.Id, null, null)));
            Assert.Equal("ERR_ALREADY_PAID", error.ErrorCode);
            Assert.Null(_gateway.Booking);
        }

        [Theory]
        [InlineData(null, true)]
        [InlineData("http://localhost/booking", true)]
        [InlineData("https://example.test/return", true)]
        [InlineData("/relative", false)]
        [InlineData("ftp://example.test/return", false)]
        public void CheckoutValidator_AllowsOnlyAbsoluteHttpReturnUrlsWhenPresent(string? returnUrl, bool valid)
        {
            var validator = new CreateVnpayUrlCommandValidator();
            var result = validator.Validate(new CreateVnpayUrlCommand(_stay.Id, null, null, returnUrl));
            Assert.Equal(valid, result.IsValid);
            if (!valid)
                Assert.Equal("ReturnUrl", Assert.Single(result.Errors).PropertyName);
        }

        [Theory]
        [InlineData("97", true, "RES-A12345", 1_000_000, "97")]
        [InlineData("00", false, "RES-A12345", 1_000_000, "97")]
        [InlineData("00", true, " ", 1_000_000, "01")]
        [InlineData("00", true, "RES-B00000", 1_000_000, "01")]
        [InlineData("00", true, "RES-A12345", 199_999, "04")]
        public async Task Ipn_DeclinesBadOrInsufficientConfirmation_WithoutCredit(
            string response, bool verified, string code, int amount, string expected)
        {
            _gateway.Callback = new(verified, response, "00", "tx-1", code, amount, null, verified, true);

            Assert.Equal(expected, (await Notify()).RspCode);
            Assert.Empty(_db.PaymentList);
            Assert.Equal(ReservationStatus.PendingPayment, _stay.Status);
            Assert.Null(_stay.SmartLockPin);
        }

        [Fact]
        public async Task Ipn_OnlineHoldMissingExpiryCannotBeConfirmed()
        {
            _stay.Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot { IsOnlineHold = true });
            _gateway.Callback = new(true, "00", "00", "txn", _stay.ConfirmationCode, 1_000_000m, null, true, true);

            Assert.Equal("02", (await Notify()).RspCode);
            Assert.Equal(ReservationStatus.PendingPayment, _stay.Status);
            Assert.Empty(_db.PaymentList);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("bank-decline-1")]
        public async Task Ipn_DeclineThenSuccessfulRetry_RecordsSeparateAttemptsAndNoDuplicate(string? reference)
        {
            _gateway.Callback = new(false, "24", "02", reference, _stay.Id.ToString(), 1_000_000m, null, true, false);
            Assert.Equal("00", (await Notify()).RspCode);
            var failed = Assert.Single(_db.PaymentList);
            Assert.Equal(PaymentStatus.Failed, failed.Status);
            Assert.Null(failed.PaidAtUtc);
            if (reference == null)
                Assert.StartsWith("FAIL-", failed.TransactionRef);
            else
                Assert.Equal(reference, failed.TransactionRef);
            Assert.Equal(ReservationStatus.PendingPayment, _stay.Status);

            _gateway.Callback = new(true, "00", "00", null, _stay.ConfirmationCode, 200_000m, null, true, true);
            Assert.Equal("00", (await Notify()).RspCode);
            Assert.Equal("02", (await Notify()).RspCode);

            var completed = Assert.Single(_db.PaymentList, p => p.Status == PaymentStatus.Completed);
            Assert.Equal(200_000m, completed.Amount);
            Assert.StartsWith("VNP-", completed.TransactionRef);
            Assert.NotNull(completed.PaidAtUtc);
            Assert.Equal(PaymentMethod.VNPay, completed.Method);
            Assert.Equal(_stay.Id, completed.ReservationId);
            Assert.Equal(_stay.PropertyId, completed.PropertyId);
            Assert.Equal(_stay.TenantId, completed.TenantId);
            Assert.Equal(ReservationStatus.Confirmed, _stay.Status);
            Assert.Null(_stay.SmartLockPin);
            Assert.Equal(2, _db.PaymentList.Count);
        }

        [Theory]
        [InlineData("out", 1000, 1, "RES-A12345")]
        [InlineData("in", 0, 1, "RES-A12345")]
        [InlineData("in", -100, 1, "RES-A12345")]
        [InlineData("in", 1000, 0, "RES-A12345")]
        [InlineData("in", 1000, 1, "Reservation")]
        [InlineData("in", 1000, 1, "RES-NO0000")]
        public async Task Sepay_IgnoresUnusableTransfersOnlyAfterAuthentication(
            string type, int amount, int id, string content)
        {
            var handler = new ProcessSepayWebhookCommandHandler(_db);
            var request = new ProcessSepayWebhookCommand(id, null, null, null, null, null,
                content, type, null, amount, null, null, IsGlobalApiKeyMatched: false);
            var rejected = await handler.Handle(request, default);
            var ignored = await handler.Handle(request with { IsGlobalApiKeyMatched = true }, default);

            Assert.Equal("unauthorized", rejected.Status);
            Assert.Equal("ignored", ignored.Status);
            Assert.Null(ignored.PaymentId);
            Assert.Empty(_db.PaymentList);
            Assert.Equal(ReservationStatus.PendingPayment, _stay.Status);
        }

        [Fact]
        public void Sepay_MemoNormalizesSeparatorsAndRemovesDuplicatesAcrossFields()
        {
            var reservations = ProcessSepayWebhookCommandHandler.ExtractReservationCodes(
                "res_abc123 RES-ABC123", "RES 654321", null, "RES12345678 RESERVATION");
            var subscriptions = ProcessSepayWebhookCommandHandler.ExtractSubscriptionRefs(
                "sub_2_1_a1b2c3 SUB-2-1-A1B2C3", "SUB_AB___D", "SUB ABC123", null);

            Assert.Equal(new[] { "RES-ABC123", "RES-654321" }, reservations);
            Assert.Equal(new[] { "SUB21A1B2C3", "SUBABC123" }, subscriptions);
            Assert.Equal("SUB21A1B2C3", ProcessSepayWebhookCommandHandler.NormalizeSubscriptionRef("sub_2_1_a1b2c3|SEPAY-11"));
        }

        private Task<VnpayCreateUrlResult> Link(CreateVnpayUrlCommand request) =>
            new CreateVnpayUrlCommandHandler(_db, _gateway).Handle(request, default);

        private Task<VnpayIpnResponseDto> Notify() =>
            new ProcessVnpayIpnCommandHandler(_db, _gateway, _tenant, _scope)
                .Handle(new ProcessVnpayIpnCommand(new Dictionary<string, string>()), default);

        private sealed class Gateway : IVnpayPaymentService
        {
            public Guid? Booking { get; private set; }
            public string? ClientIp { get; private set; }
            public string? ReturnUrl { get; private set; }
            public string? OrderInfo { get; private set; }
            public VnpayVerificationResult? Callback { get; set; }

            public VnpayCreateUrlResult CreatePaymentUrl(Guid reservationId, string confirmationCode,
                decimal amountVnd, string orderInfo, string clientIp, string? returnUrl = null)
            {
                (Booking, ClientIp, ReturnUrl, OrderInfo) = (reservationId, clientIp, returnUrl, orderInfo);
                return new("https://example.test/checkout", confirmationCode, amountVnd);
            }

            public VnpayVerificationResult VerifyCallback(IDictionary<string, string> queryParams)
                => Callback ?? throw new InvalidOperationException("Unexpected callback");
        }
    }
}
