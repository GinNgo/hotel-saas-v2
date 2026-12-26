using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Public.Commands.CreateGuestHold;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Xunit;

namespace HotelSaas.WebApi.Tests;

public sealed partial class P5_GuestBookingHttpPipelineTests
{
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Voucher_LastUse_AcrossProperties_AllowsOneHold(bool personalLimit)
    {
        var database = GetConnectionString();
        ValidateTestDatabaseTarget(database);
        var schema = $"voucher_{Guid.NewGuid():N}";
        var tenant = Guid.NewGuid();
        var account = Guid.NewGuid();
        var arrival = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(15));
        var departure = arrival.AddDays(2);
        var promo = new Promotion
        {
            Id = Guid.NewGuid(), TenantId = tenant, Name = "Summer", Code = "SUM10",
            StartsAtUtc = DateTime.UtcNow.AddDays(-1), EndsAtUtc = DateTime.UtcNow.AddDays(2),
            StayStartsOn = arrival.AddDays(1), StayEndsOn = departure,
            IsActive = true, Value = 10m, Type = PromotionType.PercentDiscount,
            MinNights = 1, MaxUsage = personalLimit ? 5 : 1, MaxUsagePerUser = personalLimit ? 1 : null
        };
        await using var conn = new NpgsqlConnection(database);
        await conn.OpenAsync();
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = $"CREATE SCHEMA {schema}";
        await cmd.ExecuteNonQueryAsync();
        try
        {
            var holds = new List<CreateGuestHoldCommand>();
            await using (var db = CreateSeedDbContext(database, schema, tenant))
            {
                await db.Database.MigrateAsync();
                db.Add(new Tenant
                {
                    Id = tenant, Name = "Voucher", Code = "VCHR", Slug = "voucher",
                    Address = "Test", City = "Da Nang", Status = TenantStatus.Active
                });
                db.Add(new User
                {
                    Id = account, FullName = "Booker", Username = "booker", Email = "booker@example.com",
                    GlobalRole = GlobalUserRole.Customer, IsActive = true, PhoneNumber = "0901234567",
                    PhoneVerifiedAtUtc = DateTime.UtcNow, PasswordHash = Guid.NewGuid().ToString("N")
                });
                db.Add(promo);
                foreach (var code in new[] { "one", "two" })
                {
                    var property = new Property
                    {
                        Id = Guid.NewGuid(), TenantId = tenant, Name = code, Slug = code,
                        Code = code, Address = code, City = "Da Nang", ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true,
                        Status = PropertyStatus.Active, CheckInTime = new(14, 0), CheckOutTime = new(12, 0)
                    };
                    var type = new RoomType
                    {
                        Id = Guid.NewGuid(), TenantId = tenant, PropertyId = property.Id,
                        Name = code, Code = code, BasePrice = 500_000m, MaxOccupancy = 2
                    };
                    db.AddRange(property, type, new Room
                    {
                        Id = Guid.NewGuid(), TenantId = tenant, PropertyId = property.Id,
                        RoomTypeId = type.Id, RoomNumber = "101", Floor = 1, Status = RoomStatus.Clean
                    }, new RoomTypeRate
                    {
                        Id = Guid.NewGuid(), TenantId = tenant, PropertyId = property.Id,
                        RoomTypeId = type.Id, NightlyPrice = 500_000m, IsActive = true,
                        FirstHours = 2, FirstHoursPrice = 100_000m, AdditionalHourPrice = 50_000m,
                        EffectiveFrom = arrival.AddDays(-1), EffectiveTo = departure.AddDays(5),
                        Currency = "VND", CreatedByUserId = account
                    });
                    var (start, end) = ReservationTimeHelper.GetOvernightUtcInterval(
                        arrival, departure, property.CheckInTime, property.CheckOutTime);
                    holds.Add(new CreateGuestHoldCommand(code, type.Id, RentalType.Overnight,
                        start, end, $"Guest {code}", $"{code}@example.com", "0901234567", 1,
                        arrival, departure, IdempotencyKey: $"voucher-{code}", GuestUserId: account,
                        PromoCode: promo.Code));
                }
                await db.SaveChangesAsync();
            }

            async Task<string> PlaceHoldAsync(CreateGuestHoldCommand request)
            {
                await using var db = CreateSeedDbContext(database, schema, tenant);
                var handler = new CreateGuestHoldCommandHandler(db, new PricingCalculator(db),
                    new MockTenantService { TenantId = tenant }, new MockPropertyService());
                try
                {
                    await handler.Handle(request, default);
                    return "held";
                }
                catch (BadRequestException e)
                {
                    return e.ErrorCode;
                }
            }

            var results = await Task.WhenAll(holds.Select(PlaceHoldAsync));
            Assert.Contains("held", results);
            Assert.Contains(personalLimit ? "ERR_PROMO_USER_LIMIT" : "ERR_INVALID_PROMO_CODE", results);
            await using var verify = CreateSeedDbContext(database, schema, tenant);
            Assert.Equal(1, (await verify.Promotions.SingleAsync()).CurrentUsage);
            var reservation = await verify.Reservations.IgnoreQueryFilters().SingleAsync();
            Assert.Equal(promo.Id, reservation.PromotionId);
            Assert.Equal(account, reservation.GuestUserId);
            Assert.Equal(950_000m, reservation.TotalAmount);
            var snapshot = ReservationSnapshotHelper.TryDeserialize(reservation.Notes);
            Assert.Equal(50_000m, snapshot!.PromoDiscountAmount);
            Assert.Equal(285_000m, snapshot.DepositRequired);
        }
        finally
        {
            cmd.CommandText = $"DROP SCHEMA IF EXISTS {schema} CASCADE";
            await cmd.ExecuteNonQueryAsync();
        }
    }
}
