using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Invoices;
using HotelSaas.Application.Invoices.Commands.IssueOfficialInvoice;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    public sealed class CashierInvoiceTests
    {
        [Fact]
        public void InvoiceScope_RejectsMissingTenantOrBranch_AndBindsEmptyFilterToStaffBranch()
        {
            var (_, _, user, _, branch, _, _) = CreateSeededFixture();
            user.IsTenantWide = false;
            foreach (var invalid in new Guid?[] { null, Guid.Empty })
            {
                user.TenantId = invalid;
                Assert.Equal("ERR_TENANT_REQUIRED", Assert.Throws<ForbiddenException>(
                    () => InvoiceLedgerScope.Require(user)).ErrorCode);
                user.TenantId = branch.TenantId;
                user.PropertyId = invalid;
                Assert.Equal("ERR_PROPERTY_REQUIRED", Assert.Throws<ForbiddenException>(
                    () => InvoiceLedgerScope.Require(user, branch.Id)).ErrorCode);
                user.PropertyId = branch.Id;
                Assert.Equal(branch.Id, InvoiceLedgerScope.Require(user, invalid).PropertyId);
            }
            Assert.Equal("ERR_PROPERTY_FORBIDDEN", Assert.Throws<ForbiddenException>(
                () => InvoiceLedgerScope.Require(user, Guid.NewGuid())).ErrorCode);
        }

        [Theory]
        [InlineData(true)]
        [InlineData(false)]
        public void HeadquartersLedger_AppliesExcludedBranchesToPaymentsAndStays(bool filterBranch)
        {
            var (_, _, user, db, branch, _, _) = CreateSeededFixture();
            var excluded = Guid.NewGuid();
            user.IsTenantWide = true;
            user.ExcludedPropertyIds = [excluded];
            Assert.Equal("ERR_PROPERTY_FORBIDDEN", Assert.Throws<ForbiddenException>(
                () => InvoiceLedgerScope.Require(user, excluded)).ErrorCode);
            var sibling = Guid.NewGuid();
            foreach (var id in new[] { branch.Id, sibling, excluded })
            {
                db.ReservationList.Add(new Reservation { Id = Guid.NewGuid(), TenantId = branch.TenantId, PropertyId = id });
                db.PaymentList.Add(new Payment { Id = Guid.NewGuid(), TenantId = branch.TenantId, PropertyId = id });
            }
            db.ReservationList.Add(new Reservation { TenantId = Guid.NewGuid(), PropertyId = branch.Id });
            db.PaymentList.Add(new Payment { TenantId = Guid.NewGuid(), PropertyId = branch.Id });

            var scope = InvoiceLedgerScope.Require(user, filterBranch ? branch.Id : null);
            Guid[] expected = filterBranch ? [branch.Id] : [branch.Id, sibling];
            Assert.Equal(expected.Order(), scope.Reservations(db).Select(r => r.PropertyId).OrderBy(id => id));
            Assert.Equal(expected.Order(), scope.Payments(db).Select(p => p.PropertyId).OrderBy(id => id));
        }

        [Fact]
        public void InvoiceDiscounts_UseIssuedPointsAndRemoveOnlyOneMatchingVoucherLine()
        {
            var stay = new Reservation { PointsRedeemed = 8, PointsDiscountAmount = 8_000m };
            var snapshot = new ReservationSnapshot { PromoCode = " SUMMER ", PromoDiscountAmount = 40_000m };
            var voucher = new InvoiceItem { ItemCode = "DISCOUNT", Amount = -40_000m, SortOrder = 0 };
            var manual = new InvoiceItem { ItemCode = "DISCOUNT", Amount = -40_000m, SortOrder = 3 };
            var other = new InvoiceItem { ItemCode = "DISCOUNT", Amount = -10_000m, SortOrder = 2 };
            var room = new InvoiceItem { ItemCode = "ROOM", Amount = 600_000m, SortOrder = 1 };
            var invoice = new Invoice
            {
                PointsRedeemed = 10, PointsDiscountAmount = 10_000m, DiscountAmount = 60_000m,
                InvoiceItems = [room, other, voucher, manual]
            };

            var discounts = InvoiceDiscounts.From(stay, snapshot, invoice);
            Assert.Equal(new InvoiceDiscounts("SUMMER", 40_000m, 10, 10_000m, 50_000m), discounts);
            Assert.Equal(100_000m, discounts.Total);
            Assert.Equal(new[] { room, other, manual }, discounts.Charges(invoice));
        }

        [Fact]
        public void InvoiceDiscounts_LegacyBookingFallsBackToStayPoints_AndNeverDeductsNegativeAmounts()
        {
            var stay = new Reservation { PointsRedeemed = 4, PointsDiscountAmount = 4_000m };
            Assert.Equal(new InvoiceDiscounts(null, 0m, 4, 4_000m, 0m),
                InvoiceDiscounts.From(stay, null, null));
            var legacy = new Invoice { DiscountAmount = 2_000m };
            var snapshot = new ReservationSnapshot { PromoCode = "VOID", PromoDiscountAmount = -12_000m };
            Assert.Equal(new InvoiceDiscounts(null, 0m, 4, 4_000m, 0m),
                InvoiceDiscounts.From(stay, snapshot, legacy));
            stay.PointsDiscountAmount = -1m;
            Assert.Equal(new InvoiceDiscounts(null, 0m, 0, 0m, 2_000m),
                InvoiceDiscounts.From(stay, snapshot, legacy));
        }

        [Fact]
        public void InvoiceValidator_AcceptsFieldLimitsAndOptionalBuyer_RejectsExcessOrInvalidEmail()
        {
            var validator = new IssueOfficialInvoiceCommandValidator();
            var command = new IssueOfficialInvoiceCommand(Guid.NewGuid());
            Assert.True(validator.Validate(command).IsValid);
            var limits = command with
            {
                BuyerCompanyName = new string('a', 200), BuyerAddress = new string('b', 300),
                BuyerEmail = "guest@example.test", BuyerTaxCode = new string('1', 50), Notes = new string('c', 500)
            };
            Assert.True(validator.Validate(limits).IsValid);
            var invalid = limits with
            {
                ReservationId = Guid.Empty, BuyerCompanyName = limits.BuyerCompanyName + "x",
                BuyerAddress = limits.BuyerAddress + "x", BuyerEmail = "missing-at-sign",
                BuyerTaxCode = limits.BuyerTaxCode + "1", Notes = limits.Notes + "x"
            };
            var errors = validator.Validate(invalid).Errors;
            Assert.Equal(new[] { "BuyerAddress", "BuyerCompanyName", "BuyerEmail", "BuyerTaxCode", "Notes", "ReservationId" },
                errors.Select(e => e.PropertyName).Order(StringComparer.Ordinal));
        }
    }
}
