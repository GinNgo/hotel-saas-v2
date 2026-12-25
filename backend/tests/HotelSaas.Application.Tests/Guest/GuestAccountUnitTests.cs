using System;
using FluentValidation.TestHelper;
using HotelSaas.Application.Guest.Commands.UpdateGuestProfile;
using HotelSaas.Application.Guest.Queries.GetGuestBookings;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace HotelSaas.Application.Tests.Guest;

public sealed class GuestAccountUnitTests
{
    private readonly UpdateGuestProfileCommandValidator _profileValidator = new();
    private readonly GetGuestBookingsQueryValidator _bookingsValidator = new();

    [Fact]
    public void AccountTotals_TranslateForPostgres_WithoutLoadingAllBookingDetails()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>().UseNpgsql().Options;
        using var db = new ApplicationDbContext(options, new CurrentTenantService());
        var owner = Guid.NewGuid();
        var query = db.Reservations.IgnoreQueryFilters().AsNoTracking().Where(r => r.GuestUserId == owner);
        var sql = GetGuestBookingsQueryHandler.AccountTotals(query).ToQueryString();

        Assert.Contains("GuestUserId", sql);
        Assert.Contains("sum(", sql, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("REFUND-COMPLETED-", sql);
        Assert.DoesNotContain("GuestEmail", sql);
        Assert.DoesNotContain("Notes", sql);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("http://example.org/avatar.jpg")]
    [InlineData("https://example.org/avatar?sz=128&crop=true")]
    public void ProfileValidator_Avatar_PermitsNoChangeRemovalAndImageLinks(string? avatar)
    {
        _profileValidator.TestValidate(new UpdateGuestProfileCommand("An", avatar))
            .ShouldNotHaveAnyValidationErrors();
    }

    [Theory]
    [InlineData("khong-phai-url")]
    [InlineData("https://")]
    [InlineData("//example.org/avatar")]
    [InlineData("data:image/png;base64,foo")]
    [InlineData("javascript:alert(1)")]
    [InlineData("https://example.org/has a space")]
    [InlineData("https://name@example.org/avatar")]
    public void ProfileValidator_Avatar_RejectsMalformedOrUnsupportedLinks(string avatar)
    {
        _profileValidator.TestValidate(new UpdateGuestProfileCommand("An", avatar))
            .ShouldHaveValidationErrorFor(x => x.AvatarUrl);
    }

    [Fact]
    public void ProfileValidator_EmptyFullName_HasValidationError()
    {
        var command = new UpdateGuestProfileCommand("");
        var result = _profileValidator.TestValidate(command);
        result.ShouldHaveValidationErrorFor(x => x.FullName);
    }

    [Fact]
    public void ProfileValidator_TooShortFullName_HasValidationError()
    {
        var command = new UpdateGuestProfileCommand("A");
        var result = _profileValidator.TestValidate(command);
        result.ShouldHaveValidationErrorFor(x => x.FullName);
    }

    [Fact]
    public void ProfileValidator_TooLongFullName_HasValidationError()
    {
        var command = new UpdateGuestProfileCommand(new string('A', 101));
        var result = _profileValidator.TestValidate(command);
        result.ShouldHaveValidationErrorFor(x => x.FullName);
    }

    [Fact]
    public void ProfileValidator_ValidFullName_PassesValidation()
    {
        var command = new UpdateGuestProfileCommand("Nguyễn Văn An");
        var result = _profileValidator.TestValidate(command);
        result.ShouldNotHaveValidationErrorFor(x => x.FullName);
    }

    [Fact]
    public void ProfileValidator_ValidAvatarUrl_PassesValidation()
    {
        var command = new UpdateGuestProfileCommand("Nguyễn Văn An", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150");
        var result = _profileValidator.TestValidate(command);
        result.ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void ProfileValidator_TooLongAvatarUrl_HasValidationError()
    {
        var command = new UpdateGuestProfileCommand("Nguyễn Văn An", "https://example.com/" + new string('a', 1001));
        var result = _profileValidator.TestValidate(command);
        result.ShouldHaveValidationErrorFor(x => x.AvatarUrl);
    }

    [Theory]
    [InlineData(0, 10)]
    [InlineData(-1, 10)]
    public void BookingsValidator_InvalidPage_HasValidationError(int page, int pageSize)
    {
        var query = new GetGuestBookingsQuery(page, pageSize);
        var result = _bookingsValidator.TestValidate(query);
        result.ShouldHaveValidationErrorFor(x => x.Page);
    }

    [Theory]
    [InlineData(1, 0)]
    [InlineData(1, -5)]
    [InlineData(1, 51)]
    [InlineData(1, 100)]
    public void BookingsValidator_InvalidPageSize_HasValidationError(int page, int pageSize)
    {
        var query = new GetGuestBookingsQuery(page, pageSize);
        var result = _bookingsValidator.TestValidate(query);
        result.ShouldHaveValidationErrorFor(x => x.PageSize);
    }

    [Theory]
    [InlineData(1, 10)]
    [InlineData(2, 20)]
    [InlineData(5, 50)]
    public void BookingsValidator_ValidPageAndPageSize_PassesValidation(int page, int pageSize)
    {
        var query = new GetGuestBookingsQuery(page, pageSize);
        var result = _bookingsValidator.TestValidate(query);
        result.ShouldNotHaveAnyValidationErrors();
    }
}
