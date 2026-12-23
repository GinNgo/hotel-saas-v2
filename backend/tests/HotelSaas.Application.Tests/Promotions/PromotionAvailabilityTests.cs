using HotelSaas.Application.Promotions.Commands.CreatePromotion;
using HotelSaas.Application.Promotions.Commands.UpdatePromotion;
using HotelSaas.Application.Promotions.DTOs;
using HotelSaas.Application.Promotions.Queries;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Tests.Promotions;

public sealed class PromotionAvailabilityTests
{
    [Theory]
    [InlineData(null, null, null, true)]
    [InlineData(10, 10, 1, true)]
    [InlineData(10, 12, 2, true)]
    [InlineData(10, null, 1, false)]
    [InlineData(null, 10, 1, false)]
    [InlineData(12, 10, 1, false)]
    [InlineData(null, null, 0, false)]
    [InlineData(null, null, -1, false)]
    public void CreateAndUpdate_RequirePairedInclusiveDatesAndPositiveAccountLimit(
        int? first, int? last, int? accountLimit, bool valid)
    {
        DateOnly? start = first.HasValue ? new DateOnly(2027, 8, first.Value) : null;
        DateOnly? end = last.HasValue ? new DateOnly(2027, 8, last.Value) : null;
        var opens = new DateTime(2027, 5, 1, 0, 0, 0, DateTimeKind.Utc);
        var closes = opens.AddMonths(2);
        var create = new CreatePromotionCommand("HE", "Hè", null, PromotionType.PercentDiscount,
            10m, 1, 20, opens, closes, true, accountLimit, start, end);
        var update = new UpdatePromotionCommand(Guid.NewGuid(), create.Code, create.Name, create.Description,
            create.Type, create.Value, create.MinNights, create.MaxUsage, opens, closes, true, accountLimit, start, end);

        Assert.Equal(valid, new CreatePromotionCommandValidator().Validate(create).IsValid);
        Assert.Equal(valid, new UpdatePromotionCommandValidator().Validate(update).IsValid);
    }

    [Fact]
    public void Availability_DistinguishesHeldFromConsumedAndCountsByBookingAccount()
    {
        var account = Guid.NewGuid();
        var offer = new Promotion
        {
            Id = Guid.NewGuid(),
            TenantId = Guid.NewGuid(),
            MaxUsage = 10,
            MaxUsagePerUser = 3,
            CurrentUsage = 3,
            StayStartsOn = new DateOnly(2027, 6, 1),
            StayEndsOn = new DateOnly(2027, 8, 31)
        };
        Reservation Booking(ReservationStatus status) => new()
        {
            TenantId = offer.TenantId, PropertyId = Guid.NewGuid(), GuestUserId = account,
            PromotionId = offer.Id, Status = status
        };
        var mine = Booking(ReservationStatus.PendingPayment);
        var used = Booking(ReservationStatus.Confirmed);
        var other = Booking(ReservationStatus.PendingPayment);
        other.GuestUserId = Guid.NewGuid();
        var otherTenant = Booking(ReservationStatus.PendingPayment);
        otherTenant.TenantId = Guid.NewGuid();
        var otherOffer = Booking(ReservationStatus.PendingPayment);
        otherOffer.PromotionId = Guid.NewGuid();
        var returned = Booking(ReservationStatus.Cancelled);
        returned.PromotionId = null;
        var reservations = new[] { mine, used, other, otherTenant, otherOffer, returned }.AsQueryable();
        var offers = new[] { offer }.AsQueryable();

        var counts = offers.WithAvailability(reservations, account).Single();
        var admin = PromotionMapper.ToDto(offer, counts.HeldUsage);
        var deal = PromotionMapper.ToPublicDealDto(offer, "", null, [], counts.HeldUsage, counts.UsageForUser);
        Assert.Equal(2, admin.HeldUsage);
        Assert.Equal(1, admin.CurrentUsage - admin.HeldUsage);
        Assert.Equal(2, deal.HeldUsage);
        Assert.Equal(1, deal.RemainingUsageForUser);
        Assert.Equal(offer.StayStartsOn, admin.StayStartsOn);
        Assert.Equal(offer.StayEndsOn, deal.StayEndsOn);
        Assert.Equal(offer.MaxUsagePerUser, admin.MaxUsagePerUser);
        Assert.Equal(offer.MaxUsagePerUser, deal.MaxUsagePerUser);

        Assert.Null(offers.WithAvailability(reservations).Single().UsageForUser);
        Assert.Null(offers.WithAvailability(reservations, Guid.Empty).Single().UsageForUser);
        mine.PromotionId = null;
        var afterReturn = offers.WithAvailability(reservations, account).Single();
        Assert.Equal(1, afterReturn.HeldUsage);
        Assert.Equal(1, afterReturn.UsageForUser);
        offer.MaxUsagePerUser = null;
        Assert.Null(offers.WithAvailability(reservations, account).Single().UsageForUser);
    }

    [Fact]
    public void PublicLimit_IsUnknownForVisitorsAndNeverNegative()
    {
        var promotion = new Promotion { MaxUsagePerUser = 2 };
        PublicPromotionDealDto Deal(int? used) =>
            PromotionMapper.ToPublicDealDto(promotion, "", null, [], 0, used);

        Assert.Null(Deal(null).RemainingUsageForUser);
        Assert.Equal(2, Deal(0).RemainingUsageForUser);
        Assert.Equal(0, Deal(3).RemainingUsageForUser);
        promotion.MaxUsagePerUser = null;
        Assert.Null(Deal(1).RemainingUsageForUser);
    }

    [Fact]
    public void Availability_TranslatesForPostgresWithoutLoadingBookingDetails()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>().UseNpgsql().Options;
        using var context = new ApplicationDbContext(options, new CurrentTenantService());
        var query = context.Promotions.IgnoreQueryFilters().AsNoTracking()
            .Where(p => p.IsActive)
            .WithAvailability(context.Reservations, Guid.NewGuid());

        var sql = query.ToQueryString();
        Assert.Contains("count(", sql, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("GuestEmail", sql, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("GuestPhone", sql, StringComparison.OrdinalIgnoreCase);
    }
}
