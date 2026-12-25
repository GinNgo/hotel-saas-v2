using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Promotions.Commands.CreatePromotion;
using HotelSaas.Application.Promotions.Commands.TogglePromotionStatus;
using HotelSaas.Application.Promotions.Commands.UpdatePromotion;
using HotelSaas.Application.Promotions.Queries.GetPromotions;
using HotelSaas.Application.Promotions.Queries.GetPublicPromotions;
using HotelSaas.Application.Promotions.Services;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

// Reuse the in-memory booking fixture so management and redemption exercise the same allocations.
public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    [Trait("Module", "M18Pricing")]
    public sealed class PromotionManagementTests
    {
        private static Promotion Campaign(Guid tenantId, string code = "SUMMER") => new()
        {
            Id = Guid.NewGuid(), TenantId = tenantId, Code = code, Name = "Seasonal offer",
            StartsAtUtc = DateTime.UtcNow.AddDays(-1), EndsAtUtc = DateTime.UtcNow.AddDays(7),
            Type = PromotionType.PercentDiscount, Value = 10m, MinNights = 1,
            IsActive = true, MaxUsage = 10, CurrentUsage = 2
        };

        private static UpdatePromotionCommand Edit(Promotion promo) =>
            new(promo.Id, "autumn_20", "  Autumn  ", "  Weekend  ", promo.Type, 20m, 2,
                promo.CurrentUsage, promo.StartsAtUtc, promo.EndsAtUtc, false, MaxUsagePerUser: 1);

        [Theory]
        [InlineData(PromotionType.PercentDiscount, 100, true)]
        [InlineData(PromotionType.PercentDiscount, 101, false)]
        [InlineData(PromotionType.FixedDiscount, 101, true)]
        [InlineData(PromotionType.FixedDiscount, 0, false)]
        public void CreateAndEdit_ValidatePercentageCeilingSeparatelyFromFixedAmounts(
            PromotionType type, int value, bool valid)
        {
            var promo = Campaign(Guid.NewGuid());
            var edit = Edit(promo) with { Type = type, Value = value, MaxUsage = null };
            var create = new CreatePromotionCommand(edit.Code, edit.Name, edit.Description, type, value,
                edit.MinNights, edit.MaxUsage, edit.StartsAtUtc, edit.EndsAtUtc);
            var validations = new[] { new CreatePromotionCommandValidator().Validate(create),
                new UpdatePromotionCommandValidator().Validate(edit) };
            Assert.All(validations, result =>
            {
                Assert.Equal(valid, result.IsValid);
                if (!valid) Assert.Equal("Value", Assert.Single(result.Errors).PropertyName);
            });
        }

        [Theory]
        [InlineData(true)]
        [InlineData(false)]
        public async Task MissingTenant_RejectsEveryManagementOperation(bool missing)
        {
            var (tenant, _, _, db, property, _, _) = CreateSeededFixture();
            var promo = Campaign(property.TenantId);
            db.PromotionList.Add(promo);
            tenant.TenantId = missing ? null : Guid.Empty;

            await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                new GetPromotionsQueryHandler(db, tenant).Handle(new(), default));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                new CreatePromotionCommandHandler(db, tenant).Handle(new("NEW", "New", null, promo.Type,
                    5, 1, null, promo.StartsAtUtc, promo.EndsAtUtc), default));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                new UpdatePromotionCommandHandler(db, tenant).Handle(Edit(promo), default));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                new TogglePromotionStatusCommandHandler(db, tenant).Handle(new(promo.Id), default));

            Assert.Same(promo, Assert.Single(db.PromotionList));
            Assert.Equal("SUMMER", promo.Code);
            Assert.True(promo.IsActive);
        }

        [Fact]
        public async Task ForeignCampaign_CannotBeListedEditedOrDisabled()
        {
            var (tenant, _, _, db, _, _, _) = CreateSeededFixture();
            var foreign = Campaign(Guid.NewGuid());
            db.PromotionList.Add(foreign);

            Assert.Empty(await new GetPromotionsQueryHandler(db, tenant).Handle(new(), default));
            await Assert.ThrowsAsync<NotFoundException>(() =>
                new UpdatePromotionCommandHandler(db, tenant).Handle(Edit(foreign), default));
            await Assert.ThrowsAsync<NotFoundException>(() =>
                new TogglePromotionStatusCommandHandler(db, tenant).Handle(new(foreign.Id, false), default));

            Assert.Equal("SUMMER", foreign.Code);
            Assert.True(foreign.IsActive);
        }

        [Fact]
        public async Task Edit_RejectsDuplicateOrQuotaBelowClaimedCount_WithoutMutatingExistingTerms()
        {
            var (tenant, _, _, db, property, _, _) = CreateSeededFixture();
            var promo = Campaign(property.TenantId);
            db.PromotionList.AddRange([promo, Campaign(property.TenantId, "CONFLICT")]);
            var handler = new UpdatePromotionCommandHandler(db, tenant);
            var edit = Edit(promo);

            var duplicate = await Assert.ThrowsAsync<ConflictException>(() =>
                handler.Handle(edit with { Code = "conflict" }, default));
            Assert.Equal("ERR_PROMOTION_CODE_EXISTS", duplicate.ErrorCode);
            var insufficient = await Assert.ThrowsAsync<BadRequestException>(() =>
                handler.Handle(edit with { MaxUsage = 1 }, default));
            Assert.Equal("ERR_INVALID_MAX_USAGE", insufficient.ErrorCode);
            Assert.Equal("SUMMER", promo.Code);
            Assert.True(promo.IsActive);
            Assert.Equal(10, promo.MaxUsage);
            Assert.Equal(2, promo.CurrentUsage);
        }

        [Fact]
        public async Task Edit_SharesCodeOnlyAcrossTenants_AndKeepsHeldAndSpentUsesSeparate()
        {
            var (tenant, _, _, db, property, _, _) = CreateSeededFixture();
            var promo = Campaign(property.TenantId);
            var foreign = Campaign(Guid.NewGuid(), "AUTUMN_20");
            db.PromotionList.AddRange([promo, foreign]);
            db.ReservationList.AddRange([
                new() { TenantId = promo.TenantId, PromotionId = promo.Id, Status = ReservationStatus.PendingPayment },
                new() { TenantId = promo.TenantId, PromotionId = promo.Id, Status = ReservationStatus.Confirmed },
                new() { TenantId = foreign.TenantId, PromotionId = foreign.Id, Status = ReservationStatus.PendingPayment }
            ]);
            var handler = new UpdatePromotionCommandHandler(db, tenant);
            var night = DateOnly.FromDateTime(promo.EndsAtUtc);
            var edit = Edit(promo) with
            {
                StartsAtUtc = promo.StartsAtUtc.ToLocalTime(),
                EndsAtUtc = DateTime.SpecifyKind(promo.EndsAtUtc, DateTimeKind.Unspecified),
                StayStartsOn = night,
                StayEndsOn = night
            };
            var originalStart = promo.StartsAtUtc;

            var updated = await handler.Handle(edit, default);

            Assert.Equal(promo.Id, updated.Id);
            Assert.Equal("AUTUMN_20", updated.Code);
            Assert.Equal("Autumn", updated.Name);
            Assert.Equal("Weekend", updated.Description);
            Assert.False(updated.IsActive);
            Assert.True(foreign.IsActive);
            Assert.Equal(originalStart, updated.StartsAtUtc);
            Assert.Equal(DateTimeKind.Utc, updated.StartsAtUtc.Kind);
            Assert.Equal(DateTimeKind.Utc, updated.EndsAtUtc.Kind);
            Assert.Equal(night, updated.StayStartsOn);
            Assert.Equal(night, updated.StayEndsOn);
            Assert.Equal(1, updated.MaxUsagePerUser);
            Assert.Equal(2, updated.MaxUsage);
            Assert.Equal(2, updated.CurrentUsage);
            Assert.Equal(1, updated.HeldUsage);

            var unlimited = await handler.Handle(edit with { Description = "  ", MaxUsage = null }, default);
            Assert.Null(unlimited.Description);
            Assert.Null(unlimited.MaxUsage);
            Assert.Equal(2, unlimited.CurrentUsage);
            Assert.Equal(1, unlimited.HeldUsage);
        }

        [Fact]
        public async Task Status_ExplicitDisableIsIdempotent_ImplicitToggleRestoresFilteredCampaign()
        {
            var (tenant, _, _, db, property, _, _) = CreateSeededFixture();
            var promo = Campaign(property.TenantId);
            promo.Description = "Guest rewards";
            db.PromotionList.AddRange([promo, Campaign(property.TenantId, "OTHER")]);
            db.ReservationList.Add(new Reservation
            {
                TenantId = promo.TenantId, PromotionId = promo.Id, Status = ReservationStatus.PendingPayment
            });
            var toggle = new TogglePromotionStatusCommandHandler(db, tenant);
            var list = new GetPromotionsQueryHandler(db, tenant);
            var disable = new TogglePromotionStatusCommand(promo.Id, false);

            Assert.False((await toggle.Handle(disable, default)).IsActive);
            Assert.False((await toggle.Handle(disable, default)).IsActive);
            Assert.Empty(await list.Handle(new(true, "SUMMER"), default));
            var disabled = Assert.Single(await list.Handle(new(false, "  REWARDs "), default));
            Assert.Equal(promo.Id, disabled.Id);
            Assert.Equal(1, disabled.HeldUsage);
            var restored = await toggle.Handle(new(promo.Id), default);
            Assert.True(restored.IsActive);
            Assert.Equal(1, restored.HeldUsage);
            Assert.Equal(2, restored.CurrentUsage);
            Assert.Equal(promo.Id, Assert.Single(await list.Handle(new(true, "summer"), default)).Id);
        }

        [Fact]
        public async Task PublicDeals_FilterByTenantAndPublishedProperty_AndShowGuestAllowance()
        {
            var (_, _, _, db, property, _, _) = CreateSeededFixture();
            db.TenantList.Single().Slug = "hotel";
            property.City = "  Da Lat  ";
            var promo = Campaign(property.TenantId);
            promo.Type = PromotionType.FreeNight;
            promo.Value = 1;
            promo.MaxUsagePerUser = 2;
            db.PromotionList.Add(promo);
            var guest = Guid.NewGuid();
            db.ReservationList.Add(new Reservation
            {
                TenantId = promo.TenantId, PromotionId = promo.Id, Status = ReservationStatus.PendingPayment,
                GuestUserId = guest
            });
            var handler = new GetPublicPromotionsQueryHandler(db);
            var request = new GetPublicPromotionsQuery(" HOTEL ", guest);

            var deal = Assert.Single(await handler.Handle(request, default));
            Assert.Equal("FreeNight", deal.DiscountType);
            Assert.Equal("TẶNG 1 ĐÊM", deal.DiscountBadge);
            Assert.Equal(1, deal.HeldUsage);
            Assert.Equal(1, deal.RemainingUsageForUser);
            Assert.Equal("Da Lat", Assert.Single(deal.ApplicableDestinations));
            Assert.Equal(property.Slug, deal.PropertySlug);
            Assert.Empty(await handler.Handle(request with { TenantSlug = "other" }, default));
            property.IsPublished = false;
            Assert.Empty(await handler.Handle(request, default));
            property.IsPublished = true;
            promo.MaxUsage = promo.CurrentUsage;
            Assert.Empty(await handler.Handle(request, default));
        }

        [Theory]
        [InlineData(0)]
        [InlineData(9_999)]
        public async Task Claim_StaleOrZeroDiscountCannotConsumeRemainingQuota(int oldDiscount)
        {
            var (_, _, _, db, property, _, _) = CreateSeededFixture();
            var promo = Campaign(property.TenantId);
            promo.MaxUsage = promo.CurrentUsage + 1;
            db.PromotionList.Add(promo);
            var day = DateOnly.FromDateTime(DateTime.UtcNow);
            var quote = new QuoteDto
            {
                PromoCode = " summer ", PromoDiscountAmount = oldDiscount,
                Breakdown = [new() { Category = "Room", Amount = 100_000m }]
            };

            var error = await Assert.ThrowsAsync<ConflictException>(() =>
                PromotionUsageService.ClaimAsync(db, promo.TenantId, null, quote, RentalType.Hourly, day, day, default));
            Assert.Equal("ERR_QUOTE_MISMATCH", error.ErrorCode);
            Assert.Equal(2, promo.CurrentUsage);

            var fresh = quote with { PromoDiscountAmount = 10_000m };
            var claimed = await PromotionUsageService.ClaimAsync(db, promo.TenantId, null, fresh,
                RentalType.Hourly, day, day, default);
            Assert.Equal(promo.Id, claimed.Id);
            Assert.Equal(3, promo.CurrentUsage);
            var exhausted = await Assert.ThrowsAsync<BadRequestException>(() =>
                PromotionUsageService.ClaimAsync(db, promo.TenantId, null, fresh, RentalType.Hourly, day, day, default));
            Assert.Equal("ERR_INVALID_PROMO_CODE", exhausted.ErrorCode);
            Assert.Equal(3, promo.CurrentUsage);
        }

        [Fact]
        public async Task Claim_ForeignVoucherAndEmptyAccountCannotSpendQuota()
        {
            var (_, _, _, db, property, _, _) = CreateSeededFixture();
            var promo = Campaign(property.TenantId);
            promo.MaxUsagePerUser = 1;
            db.PromotionList.Add(promo);
            var arrival = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(3);
            var quote = new QuoteDto
            {
                PromoCode = promo.Code, PromoDiscountAmount = 10_000m,
                Breakdown = [new() { Category = "Room", Amount = 100_000m }]
            };
            var foreign = await Assert.ThrowsAsync<BadRequestException>(() =>
                PromotionUsageService.ClaimAsync(db, Guid.NewGuid(), Guid.NewGuid(), quote, RentalType.Overnight,
                    arrival, arrival.AddDays(1), default));
            Assert.Equal("ERR_INVALID_PROMO_CODE", foreign.ErrorCode);
            var anonymous = await Assert.ThrowsAsync<BadRequestException>(() =>
                PromotionUsageService.ClaimAsync(db, promo.TenantId, Guid.Empty, quote, RentalType.Overnight,
                    arrival, arrival.AddDays(1), default));
            Assert.Equal("ERR_PROMO_AUTH_REQUIRED", anonymous.ErrorCode);
            Assert.Equal(2, promo.CurrentUsage);
        }

        [Fact]
        public async Task Release_DoesNotFreeAnotherCampaignOrANoShow_AndCannotUnderflow()
        {
            var (_, _, _, db, _, _, room) = CreateSeededFixture();
            var (booking, promo, _) = SeedCancellationVoucher(db, room, 72);
            var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
            var now = DateTime.UtcNow;
            snapshot.PromoTerms = PromotionUsageService.Snapshot(promo) with { Id = Guid.NewGuid() };
            booking.Notes = ReservationSnapshotHelper.Serialize(snapshot);
            Assert.False(await PromotionUsageService.ReleaseAsync(db, booking, now, default));
            Assert.Equal(2, promo.CurrentUsage);
            Assert.Equal(promo.Id, booking.PromotionId);

            snapshot.PromoTerms = PromotionUsageService.Snapshot(promo);
            booking.Notes = ReservationSnapshotHelper.Serialize(snapshot);
            booking.Status = ReservationStatus.NoShow;
            Assert.False(await PromotionUsageService.ReleaseAsync(db, booking, now, default));
            Assert.Equal(2, promo.CurrentUsage);
            Assert.Equal(promo.Id, booking.PromotionId);

            booking.Status = ReservationStatus.Cancelled;
            promo.CurrentUsage = 0;
            Assert.True(await PromotionUsageService.ReleaseAsync(db, booking, now, default));
            Assert.Null(booking.PromotionId);
            Assert.Equal(0, promo.CurrentUsage);
            Assert.False(await PromotionUsageService.ReleaseAsync(db, booking, now, default));
        }
    }
}
