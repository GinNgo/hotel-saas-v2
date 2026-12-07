using HotelSaas.Application.SmartLocks;

namespace HotelSaas.Application.Tests.SmartLocks;

public sealed class SmartLockPinMaskerAndValidationTests
{
    [Theory]
    [InlineData("588770", "****70")]
    [InlineData("  123456  ", "****56")]
    [InlineData("98765432", "******32")]
    [InlineData("123456789012", "**********12")]
    public void MaskPin_ValidPin_ExposesOnlyTrailingTwoDigits(string rawPin, string expected)
    {
        var masked = SmartLockPinMasker.MaskPin(rawPin);

        Assert.Equal(expected, masked);
        Assert.False(SmartLockPinMasker.ContainsPlaintextPin(masked, rawPin));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("1234")]
    [InlineData("12")]
    [InlineData("1234567890123")] // Too long (> 12)
    [InlineData("AB1234")]
    [InlineData("12-345")]
    public void MaskPin_EmptyShortTooLongOrMalformed_ReturnsFullyMaskedPlaceholder(string? rawPin)
    {
        Assert.Equal(SmartLockPinMasker.FullyMaskedPlaceholder, SmartLockPinMasker.MaskPin(rawPin));
    }

    [Fact]
    public void ContainsPlaintextPin_AndRedactPinFromMessage_PreventLeaksInLogsAndErrors()
    {
        Assert.False(SmartLockPinMasker.ContainsPlaintextPin("{\"maskedPin\":\"****70\"}", "588770"));
        Assert.True(SmartLockPinMasker.ContainsPlaintextPin("{\"pin\":\"588770\"}", "588770"));

        var redacted = SmartLockPinMasker.RedactPinFromMessage("Lock sync failed for PIN 588770 on RM101", "588770");
        Assert.Equal("Lock sync failed for PIN ****** on RM101", redacted);
        Assert.False(SmartLockPinMasker.ContainsPlaintextPin(redacted, "588770"));
    }

    [Theory]
    [InlineData("TTLOCK-RM101", true)]
    [InlineData("YALE_202_A", true)]
    [InlineData("LK1", true)]
    [InlineData("", false)]
    [InlineData("  ", false)]
    [InlineData("AB", false)]
    [InlineData("-BADCODE", false)]
    [InlineData("BAD CODE WITH SPACE", false)]
    [InlineData("BAD$CHAR", false)]
    public void DeviceValidation_ChecksDeviceCodeFormat(string deviceCode, bool expected)
    {
        Assert.Equal(expected, SmartLockDeviceValidationRules.IsValidDeviceCode(deviceCode));
    }

    [Theory]
    [InlineData(-1, false, false)]
    [InlineData(0, true, true)]
    [InlineData(15, true, true)]
    [InlineData(20, true, true)]
    [InlineData(21, true, false)]
    [InlineData(100, true, false)]
    [InlineData(101, false, false)]
    public void DeviceValidation_ChecksBatteryPercentAndLowBatteryWarning(int battery, bool expectedValid, bool expectedLow)
    {
        Assert.Equal(expectedValid, SmartLockDeviceValidationRules.IsValidBatteryPercent(battery));
        Assert.Equal(expectedLow, SmartLockDeviceValidationRules.IsLowBattery(battery));
    }

    [Theory]
    [InlineData("MockVirtual", true, true)]
    [InlineData("TTLock", true, true)]
    [InlineData("Yale", true, true)]
    [InlineData("GenericWebhook", true, true)]
    [InlineData("SaltoKS", false, true)] // Future Foundation provider allowed by IsValidProviderName
    [InlineData("Bad Provider!", false, false)]
    [InlineData("", false, false)]
    public void DeviceValidation_DistinguishesKnownProvidersFromValidFlexibleProviderNames(
        string provider,
        bool expectedKnown,
        bool expectedValidName)
    {
        Assert.Equal(expectedKnown, SmartLockDeviceValidationRules.IsKnownProvider(provider));
        Assert.Equal(expectedValidName, SmartLockDeviceValidationRules.IsValidProviderName(provider));
    }
}
