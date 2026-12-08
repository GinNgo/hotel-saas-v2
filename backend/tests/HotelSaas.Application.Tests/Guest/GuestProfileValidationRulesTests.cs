using HotelSaas.Application.Guests;

namespace HotelSaas.Application.Tests.Guest;

public sealed class GuestProfileValidationRulesTests
{
    [Fact]
    public void NormalizeEmail_TrimsAndLowercases()
    {
        Assert.Equal("guest.crm@example.com", GuestProfileValidationRules.NormalizeEmail("  Guest.CRM@Example.COM  "));
        Assert.Null(GuestProfileValidationRules.NormalizeEmail("   "));
    }

    [Fact]
    public void NormalizePhone_PreservesLeadingPlusAndStripsSeparators()
    {
        Assert.Equal("+84909123456", GuestProfileValidationRules.NormalizePhone(" +84 909-123-456 "));
        Assert.Equal("0909123456", GuestProfileValidationRules.NormalizePhone("0909 123 456"));
        Assert.Null(GuestProfileValidationRules.NormalizePhone(""));
    }

    [Fact]
    public void IsValidPhone_AllowsOptionalEmptyForPhonelessGuests()
    {
        Assert.True(GuestProfileValidationRules.IsValidPhone(null));
        Assert.True(GuestProfileValidationRules.IsValidPhone(""));
        Assert.True(GuestProfileValidationRules.IsValidPhone("0901234567"));
        Assert.True(GuestProfileValidationRules.IsValidPhone("+84901234567"));
        Assert.False(GuestProfileValidationRules.IsValidPhone("123"));
    }

    [Theory]
    [InlineData(null, null, true)]
    [InlineData("CCCD", "079095001234", true)]
    [InlineData("CCCD", "079095", false)]
    [InlineData("CCCD", "07909500ABCD", false)]
    [InlineData("Passport", "B1234567", true)]
    [InlineData("Passport", "P1234567890", true)]
    [InlineData("Passport", "AB", false)]
    [InlineData("UnknownDoc", "12345678", false)]
    public void IsValidIdDocument_ValidatesCccdAndFlexibleInternationalPassports(string? idType, string? idNumber, bool expected)
    {
        Assert.Equal(expected, GuestProfileValidationRules.IsValidIdDocument(idType, idNumber));
    }

    [Fact]
    public void MaskIdNumber_MasksSensitivePrefixAndNeverExposesFullDocument()
    {
        const string cccd = "079095001234";
        var masked = GuestProfileValidationRules.MaskIdNumber(cccd);

        Assert.Equal("********1234", masked);
        Assert.DoesNotContain(cccd, masked!);

        Assert.Equal("****", GuestProfileValidationRules.MaskIdNumber("A123"));
        Assert.Null(GuestProfileValidationRules.MaskIdNumber(null));
        Assert.True(GuestProfileValidationRules.ContainsPlaintextIdNumber("url=/guests?id=079095001234", cccd));
        Assert.False(GuestProfileValidationRules.ContainsPlaintextIdNumber("masked=********1234", cccd));
    }

    [Fact]
    public void IsValidDateOfBirth_RejectsFutureDatesAndUnreasonableAges()
    {
        var today = new DateOnly(2026, 12, 5);

        Assert.True(GuestProfileValidationRules.IsValidDateOfBirth(null, today));
        Assert.True(GuestProfileValidationRules.IsValidDateOfBirth(new DateOnly(1995, 5, 20), today));
        Assert.True(GuestProfileValidationRules.IsValidDateOfBirth(today, today));
        Assert.False(GuestProfileValidationRules.IsValidDateOfBirth(today.AddDays(1), today));
        Assert.False(GuestProfileValidationRules.IsValidDateOfBirth(new DateOnly(1850, 1, 1), today));
    }

    [Fact]
    public void BuildGuestKey_FollowsWeek8PrecedenceAndAvoidsMergingDistinctGuests()
    {
        var res1 = Guid.NewGuid();
        var res2 = Guid.NewGuid();
        var user1 = Guid.NewGuid();
        var user2 = Guid.NewGuid();

        Assert.Equal("phone:0901234567", GuestProfileValidationRules.BuildGuestKey("0901234567", "a@test.com", user1, "Nguyen A", res1));
        Assert.Equal("email:phoneless@example.test", GuestProfileValidationRules.BuildGuestKey(null, "  PHONELESS@Example.Test ", null, "Guest B", res1));

        var keyUser1 = GuestProfileValidationRules.BuildGuestKey(null, null, user1, "Nguyen Van A", res1);
        var keyUser2 = GuestProfileValidationRules.BuildGuestKey(null, null, user2, "Nguyen Van A", res2);
        Assert.NotEqual(keyUser1, keyUser2);

        var anon1 = GuestProfileValidationRules.BuildGuestKey(null, null, null, "Walk In", res1);
        var anon2 = GuestProfileValidationRules.BuildGuestKey(null, null, null, "Walk In", res2);
        Assert.NotEqual(anon1, anon2);
    }
}
