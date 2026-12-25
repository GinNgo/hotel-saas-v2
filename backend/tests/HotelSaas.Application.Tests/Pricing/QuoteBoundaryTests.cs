using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Quotes.Queries.CalculateQuote;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    [Trait("Module", "M18Pricing")]
    public sealed class QuoteBoundaryTests
    {
        private static CalculateQuoteQuery Overnight(Property property, RoomType type)
        {
            var first = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(7);
            return new(property.Id, type.Id, RentalType.Overnight,
                first.ToDateTime(new TimeOnly(7, 0), DateTimeKind.Utc),
                first.AddDays(2).ToDateTime(new TimeOnly(5, 0), DateTimeKind.Utc), first, first.AddDays(2));
        }

        [Theory]
        [InlineData(RentalType.Overnight)]
        [InlineData(RentalType.Daily)]
        public void Validator_RequiresBothLocalDates_AcrossMidnightInVietnam(RentalType rental)
        {
            var start = DateTime.UtcNow.Date.AddDays(10).AddHours(17);
            var localDay = DateOnly.FromDateTime(start).AddDays(1);
            var query = new CalculateQuoteQuery(Guid.NewGuid(), Guid.NewGuid(), rental,
                start, start.AddDays(2), localDay, localDay.AddDays(2));
            var validator = new CalculateQuoteQueryValidator();

            Assert.True(validator.Validate(query).IsValid);
            var missing = validator.Validate(query with { CheckInDate = null, CheckOutDate = null });
            Assert.Equal(new[] { "CheckInDate", "CheckOutDate" }, missing.Errors
                .Where(e => e.ErrorCode == "ERR_INVALID_OVERNIGHT").Select(e => e.PropertyName));
            var utcDates = validator.Validate(query with
            {
                CheckInDate = localDay.AddDays(-1), CheckOutDate = localDay.AddDays(1)
            });
            Assert.Equal(new[] { "CheckInDate", "CheckOutDate" }, utcDates.Errors
                .Where(e => e.ErrorCode == "ERR_DATE_TIMEZONE_MISMATCH").Select(e => e.PropertyName));
            var sameDay = validator.Validate(query with { EndAtUtc = start.AddHours(2), CheckOutDate = localDay });
            Assert.Equal("ERR_INVALID_OVERNIGHT", Assert.Single(sameDay.Errors).ErrorCode);
        }

        [Fact]
        public void Validator_AcceptsHourlyWalkInWithinTolerance_RejectsOldOrEmptyIntervals()
        {
            var start = DateTime.UtcNow.AddMinutes(-29);
            var query = new CalculateQuoteQuery(Guid.NewGuid(), Guid.NewGuid(), RentalType.Hourly,
                start, start.AddHours(2));
            var validator = new CalculateQuoteQueryValidator();

            Assert.True(validator.Validate(query).IsValid);
            Assert.Equal("ERR_PAST_DATE", Assert.Single(validator.Validate(
                query with { StartAtUtc = start.AddMinutes(-2) }).Errors).ErrorCode);
            Assert.Equal("ERR_INVALID_DURATION", Assert.Single(validator.Validate(
                query with { EndAtUtc = start }).Errors).ErrorCode);
            Assert.Contains(validator.Validate(query with { RentalType = (RentalType)99 }).Errors,
                e => e.ErrorCode == "ERR_INVALID_RENTAL_TYPE");
        }

        [Theory]
        [InlineData(MembershipLookupStatus.MembershipRevoked, "ERR_MEMBERSHIP_REVOKED")]
        [InlineData(MembershipLookupStatus.PropertyForbidden, "ERR_PROPERTY_FORBIDDEN")]
        [InlineData(MembershipLookupStatus.TenantNotFoundOrInactive, "ERR_TENANT_INACTIVE")]
        [InlineData(MembershipLookupStatus.NoMembership, "ERR_FORBIDDEN")]
        public async Task StaffQuote_RejectsInvalidMembershipBeforeReturningRates(
            MembershipLookupStatus status, string expectedCode)
        {
            var (tenant, scope, user, db, property, type, _) = CreateSeededFixture();
            var membership = new StubMembershipLookupService(property.Id);
            var handler = new CalculateQuoteQueryHandler(db, tenant, user, membership, scope);
            var request = Overnight(property, type);

            membership.Result = new MembershipLookupResult { Status = status };
            var fallback = await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(request, default));
            Assert.Equal(expectedCode, fallback.ErrorCode);
            Assert.False(string.IsNullOrWhiteSpace(fallback.Message));

            membership.Result = MembershipLookupResult.Failed(status, "Access denied by membership");
            var explicitError = await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(request, default));
            Assert.Equal(expectedCode, explicitError.ErrorCode);
            Assert.Equal(membership.Result.ErrorMessage, explicitError.Message);
        }

        [Fact]
        public async Task StaffQuote_FailsClosedOnMissingIdentityAndPropertyMismatch()
        {
            var (tenant, scope, user, db, property, type, _) = CreateSeededFixture();
            var membership = new StubMembershipLookupService(property.Id);
            var handler = new CalculateQuoteQueryHandler(db, tenant, user, membership, scope);
            var request = Overnight(property, type);

            tenant.TenantId = null;
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => handler.Handle(request, default));
            tenant.TenantId = Guid.Empty;
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => handler.Handle(request, default));
            tenant.TenantId = property.TenantId;
            user.UserId = Guid.Empty;
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => handler.Handle(request, default));
            user.UserId = Guid.NewGuid();
            scope.HeaderPropertyId = Guid.NewGuid();
            var header = await Assert.ThrowsAsync<BadRequestException>(() => handler.Handle(request, default));
            Assert.Equal("ERR_CONTEXT_MISMATCH", header.ErrorCode);
            scope.HeaderPropertyId = property.Id;
            scope.IsTenantWide = false;
            scope.TokenPropertyId = Guid.NewGuid();
            var token = await Assert.ThrowsAsync<BadRequestException>(() => handler.Handle(request, default));
            Assert.Equal("ERR_CONTEXT_MISMATCH", token.ErrorCode);

            scope.TokenPropertyId = property.Id;
            await Assert.ThrowsAsync<NotFoundException>(() =>
                handler.Handle(request with { RoomTypeId = Guid.NewGuid() }, default));
            membership.Result = new MembershipLookupResult { Status = MembershipLookupStatus.PropertyInactive };
            var inactive = await Assert.ThrowsAsync<ConflictException>(() => handler.Handle(request, default));
            Assert.Equal("ERR_PROPERTY_INACTIVE", inactive.ErrorCode);
            membership.Result = new MembershipLookupResult { Status = MembershipLookupStatus.PropertyNotFound };
            await Assert.ThrowsAsync<NotFoundException>(() => handler.Handle(request, default));
        }

        // Both channels must charge the same amount, including the line-level VND rounding.
        private static Task<QuoteDto> Quote(bool staff, StubApplicationDbContext db, Property property,
            RoomType type, CalculateQuoteQuery query)
        {
            if (!staff)
                return new PricingCalculator(db).CalculateAsync(property, type, query.RentalType,
                    query.StartAtUtc, query.EndAtUtc, query.CheckInDate, query.CheckOutDate, default, query.PromoCode);

            return new CalculateQuoteQueryHandler(db, new StubTenantService { TenantId = property.TenantId },
                new StubUserContext { TenantId = property.TenantId }, new StubMembershipLookupService(property.Id))
                .Handle(query, default);
        }

        [Theory]
        [InlineData(true)]
        [InlineData(false)]
        public async Task HourlyCrossingMidnight_UsesArrivalRateAndVoucherForEachExtraHour(bool staff)
        {
            var (_, _, _, db, property, type, _) = CreateSeededFixture();
            var arrival = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(5);
            var start = arrival.ToDateTime(new TimeOnly(16, 0), DateTimeKind.Utc); // 23:00 ICT
            db.RateList.Single().EffectiveTo = arrival.AddDays(1);
            var promo = new Promotion
            {
                Id = Guid.NewGuid(), TenantId = property.TenantId, Code = "HOUR", IsActive = true,
                StartsAtUtc = start.AddDays(-10), EndsAtUtc = start, MinNights = 1,
                Type = PromotionType.PercentDiscount, Value = 10m, StayStartsOn = arrival, StayEndsOn = arrival
            };
            db.PromotionList.Add(promo);
            var request = new CalculateQuoteQuery(property.Id, type.Id, RentalType.Hourly, start,
                start.AddHours(2).AddSeconds(1), PromoCode: promo.Code);
            var result = await Quote(staff, db, property, type, request);
            Assert.Equal(new[] { 300_000m, 80_000m, -38_000m }, result.Breakdown.Select(line => line.Amount));
            Assert.Equal(342_000m, result.TotalAmount);
            Assert.Equal(new bool?[] { true, true, null }, result.Breakdown.Select(line => line.PromoEligible));

            // Moving only the offer to tomorrow does not discount the post-midnight hours.
            promo.StayStartsOn = promo.StayEndsOn = arrival.AddDays(1);
            var rejected = await Assert.ThrowsAsync<BadRequestException>(() =>
                Quote(staff, db, property, type, request));
            Assert.Equal("ERR_INVALID_PROMO_CODE", rejected.ErrorCode);
            Assert.Equal(0, promo.CurrentUsage);
        }

        [Theory]
        [InlineData(true, true)]
        [InlineData(false, true)]
        [InlineData(true, false)]
        [InlineData(false, false)]
        public async Task BothChannels_ApplySurchargesToCorrectNight_AndExcludeThemFromVoucher(
            bool staff, bool earlyFlat)
        {
            var (_, _, _, db, property, type, _) = CreateSeededFixture();
            var request = Overnight(property, type);
            var first = request.CheckInDate!.Value;
            var last = first.AddDays(1);
            var rate = db.RateList.Single();
            rate.EffectiveTo = last;
            rate.NightlyPrice = 500_001m;
            db.RateList.Add(new RoomTypeRate
            {
                TenantId = property.TenantId, PropertyId = property.Id, RoomTypeId = type.Id,
                EffectiveFrom = last, EffectiveTo = last.AddDays(1), NightlyPrice = 900_001m, IsActive = true
            });
            PropertySurchargePolicy Policy(SurchargeType kind, int from, int to, bool flat) => new()
            {
                TenantId = property.TenantId, PropertyId = property.Id, SurchargeType = kind,
                FromTime = new TimeOnly(from, 0), ToTime = new TimeOnly(to, 0), IsActive = true,
                CalculationMethod = flat ? SurchargeCalculationMethod.FlatAmount
                    : SurchargeCalculationMethod.PercentageOfNightly,
                FlatAmount = flat ? 75_000.5m : null, Percentage = flat ? null : 50m
            };
            db.SurchargePolicyList.AddRange([
                Policy(SurchargeType.EarlyCheckIn, 10, 13, earlyFlat),
                Policy(SurchargeType.LateCheckOut, 13, 15, !earlyFlat)
            ]);
            db.PromotionList.Add(new Promotion
            {
                Id = Guid.NewGuid(), TenantId = property.TenantId, Code = "LAST", Type = PromotionType.PercentDiscount,
                Value = 50m, MinNights = 1, IsActive = true, StayStartsOn = last, StayEndsOn = last,
                StartsAtUtc = DateTime.UtcNow.AddDays(-1), EndsAtUtc = DateTime.UtcNow.AddDays(1)
            });
            var result = await Quote(staff, db, property, type, request with
            {
                RentalType = RentalType.Daily, StartAtUtc = request.StartAtUtc.AddHours(-4),
                EndAtUtc = request.EndAtUtc.AddHours(3), PromoCode = " last "
            });

            Assert.Equal("LAST", result.PromoCode);
            Assert.Equal(450_001m, result.PromoDiscountAmount);
            Assert.Equal(new bool?[] { false, true }, result.Breakdown
                .Where(line => line.Category == "Room").Select(line => line.PromoEligible));
            Assert.Equal(new[] { 500_001m, 900_001m, earlyFlat ? 75_001m : 250_001m,
                earlyFlat ? 450_001m : 75_001m, -450_001m }, result.Breakdown.Select(line => line.Amount));
            Assert.Equal(earlyFlat ? 1_475_003m : 1_275_003m, result.TotalAmount);
            Assert.Equal(result.Breakdown.Sum(line => line.Amount), result.TotalAmount);
        }

        [Theory]
        [InlineData(true)]
        [InlineData(false)]
        public async Task BothChannels_RejectInvalidRentalOrDatesBeforePricing(bool staff)
        {
            var (_, _, _, db, property, type, _) = CreateSeededFixture();
            var request = Overnight(property, type);
            async Task Reject(CalculateQuoteQuery invalid, string code)
            {
                var error = await Assert.ThrowsAsync<BadRequestException>(() =>
                    Quote(staff, db, property, type, invalid));
                Assert.Equal(code, error.ErrorCode);
            }

            await Reject(request with { RentalType = (RentalType)99 }, "ERR_INVALID_RENTAL_TYPE");
            await Reject(request with { RentalType = RentalType.Hourly, EndAtUtc = request.StartAtUtc },
                "ERR_INVALID_DURATION");
            await Reject(request with { CheckInDate = request.CheckInDate?.AddDays(-1) }, "ERR_DATE_TIMEZONE_MISMATCH");
            await Reject(request with { CheckOutDate = request.CheckOutDate?.AddDays(1) }, "ERR_DATE_TIMEZONE_MISMATCH");
            await Reject(request with { CheckInDate = null, CheckOutDate = null, EndAtUtc = request.StartAtUtc.AddHours(1) },
                "ERR_INVALID_OVERNIGHT");
            await Reject(request with { PromoCode = "UNKNOWN" }, "ERR_INVALID_PROMO_CODE");
        }

        [Theory]
        [InlineData(true)]
        [InlineData(false)]
        public async Task BothChannels_NeverReturnPartialOrUnpricedStays(bool staff)
        {
            var (_, _, _, db, property, type, _) = CreateSeededFixture();
            var request = Overnight(property, type);
            async Task Reject(CalculateQuoteQuery invalid, string code)
            {
                var error = await Assert.ThrowsAsync<UnprocessableEntityException>(() =>
                    Quote(staff, db, property, type, invalid));
                Assert.Equal(code, error.ErrorCode);
            }

            await Reject(request with { EndAtUtc = request.EndAtUtc.AddMinutes(1) }, "ERR_SURCHARGE_NOT_CONFIGURED");
            await Reject(request with { StartAtUtc = request.StartAtUtc.AddMinutes(-1) }, "ERR_SURCHARGE_NOT_CONFIGURED");
            var hourly = request with { RentalType = RentalType.Hourly, CheckInDate = null, CheckOutDate = null };
            await Reject(hourly, "ERR_HOURLY_LIMIT_EXCEEDED");
            var rate = db.RateList.Single();
            rate.NightlyPrice = 0;
            await Reject(request, "ERR_INVALID_QUOTE_TOTAL");
            rate.NightlyPrice = 800_000m;
            rate.EffectiveTo = request.CheckInDate!.Value.AddDays(1);
            await Reject(request, "ERR_PRICING_NOT_CONFIGURED");
            await Reject(hourly with { StartAtUtc = hourly.EndAtUtc.AddHours(-1) }, "ERR_PRICING_NOT_CONFIGURED");
        }
    }
}
