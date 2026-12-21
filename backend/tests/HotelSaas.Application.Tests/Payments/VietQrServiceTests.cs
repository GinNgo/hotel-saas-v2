using System;
using System.Collections.Generic;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Infrastructure.Services;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace HotelSaas.Application.Tests.Payments;

/// <summary>
/// Unit tests for VietQR dynamic payment generation conforming to NAPAS 247 specification (Task A02).
/// </summary>
public sealed class VietQrServiceTests
{
    private readonly IVietQrService _vietQrService = new VietQrService();

    [Fact]
    public void GenerateDynamicQr_ValidPayload_ReturnsCorrectNapasQrUrl()
    {
        // Arrange
        var payload = new VietQrPayload(
            BankBin: "970422",
            AccountNumber: "0987654321",
            AccountName: "KHACH SAN EDENSEE DA LAT",
            Amount: 1850000m,
            Description: "DATPHONG DLE99281",
            ConfirmationCode: "DLE99281"
        );

        // Act
        var result = _vietQrService.GenerateDynamicQr(payload);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("970422", result.BankBin);
        Assert.Contains("MB Bank", result.BankName);
        Assert.Equal("0987654321", result.AccountNumber);
        Assert.Equal(1850000m, result.Amount);
        Assert.Equal(1850000m, result.TargetAmount);
        Assert.False(result.IsDemoOverride);
        Assert.Equal("DATPHONG DLE99281", result.Description);
        Assert.Equal("DLE99281", result.ConfirmationCode);
        Assert.StartsWith("https://img.vietqr.io/image/970422-0987654321-compact2.png", result.QrImageUrl);
        Assert.Contains("amount=1850000", result.QrImageUrl);
        Assert.StartsWith("vietqr://pay", result.QuickPayDeepLink);
    }

    [Fact]
    public void GenerateDynamicQr_VietnameseWithAccents_NormalizesAsciiForBankingStandards()
    {
        // Arrange
        var payload = new VietQrPayload(
            BankBin: "970415",
            AccountNumber: "1020304050",
            AccountName: "Khách Sạn Mường Thanh",
            Amount: 750000m,
            Description: "Đặt phòng Sa Pa #991",
            ConfirmationCode: "SP991"
        );

        // Act
        var result = _vietQrService.GenerateDynamicQr(payload);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("KHACH SAN MUONG THANH", result.AccountName);
        Assert.DoesNotContain("Đ", result.Description);
        Assert.DoesNotContain("à", result.Description);
        Assert.Contains("SP991", result.Description);
    }

    [Fact]
    public void GenerateDynamicQr_NullPayload_ThrowsArgumentNullException()
    {
        Assert.Throws<ArgumentNullException>(() => _vietQrService.GenerateDynamicQr(null!));
    }

    [Fact]
    public void GenerateDynamicQr_WhenUseSepayQrImageEnabled_ProducesSepayQrImageUrl()
    {
        // Arrange
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:Sepay:UseSepayQrImage"] = "true"
            })
            .Build();
        var service = new VietQrService(config);
        var payload = new VietQrPayload(
            BankBin: "970422",
            AccountNumber: "0987654321",
            AccountName: "KHACH SAN SAIGON",
            Amount: 1850000m,
            Description: "DATPHONG DLE-99281",
            ConfirmationCode: "DLE-99281");

        // Act
        var result = service.GenerateDynamicQr(payload);

        // Assert
        Assert.Equal("DATPHONG DLE99281", result.Description);
        Assert.Equal(
            "https://qr.sepay.vn/img?acc=0987654321&bank=MBBank&amount=1850000&des=DATPHONG+DLE99281",
            result.QrImageUrl);
    }

    [Theory]
    [InlineData("970416", "ACB")]
    [InlineData("970436", "Vietcombank")]
    [InlineData("970499", "970499")]
    public void GenerateDynamicQr_WhenUseSepayQrImageEnabled_MapsBankBinToSepayCodeOrFallsBackToRawBin(
        string bankBin,
        string expectedBankParam)
    {
        // Arrange
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:Sepay:UseSepayQrImage"] = "true"
            })
            .Build();
        var service = new VietQrService(config);
        var payload = new VietQrPayload(
            BankBin: bankBin,
            AccountNumber: "33958647",
            AccountName: "HOTEL TEST",
            Amount: 500000m,
            Description: "DATPHONG RES123",
            ConfirmationCode: "RES123");

        // Act
        var result = service.GenerateDynamicQr(payload);

        // Assert
        Assert.Equal(
            $"https://qr.sepay.vn/img?acc=33958647&bank={expectedBankParam}&amount=500000&des=DATPHONG+RES123",
            result.QrImageUrl);
    }

    [Fact]
    public void GenerateDynamicQr_WhenUseSepayQrImageDisabled_ProducesVietQrIoImageUrl()
    {
        // Arrange
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:Sepay:UseSepayQrImage"] = "false"
            })
            .Build();
        var service = new VietQrService(config);
        var payload = new VietQrPayload(
            BankBin: "970422",
            AccountNumber: "0987654321",
            AccountName: "KHACH SAN SAIGON",
            Amount: 500000m,
            Description: "DATPHONG RES123",
            ConfirmationCode: "RES123");

        // Act
        var result = service.GenerateDynamicQr(payload);

        // Assert
        Assert.StartsWith("https://img.vietqr.io/image/970422-0987654321-compact2.png", result.QrImageUrl);
        Assert.Equal(500000L, result.Amount);
    }

    [Theory]
    [InlineData("Production")]
    [InlineData("Unknown")]
    [InlineData(null)]
    public void GenerateDynamicQr_OutsideTestHosts_IgnoresStagingAmount(string? environmentName)
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Payment:Sepay:OverrideAmountVnd"] = "2000"
        }).Build();
        var service = environmentName == null
            ? new VietQrService(config)
            : new VietQrService(config, new SepayWebhookTests.StubHostEnvironment(environmentName));

        var result = service.GenerateDynamicQr(new VietQrPayload(
            "970422", "33958647", "TEST HOTEL", 300_000m, "DATCOC RES-DEMO01", "RES-DEMO01"));

        Assert.False(result.IsDemoOverride);
        Assert.Equal(300_000L, result.Amount);
        Assert.Equal(300_000m, result.TargetAmount);
        Assert.Contains("amount=300000&", result.QrImageUrl);
        Assert.Contains("amount=300000&", result.QuickPayDeepLink);
    }

    [Theory]
    [InlineData("2000", 240000, 2000L, 240000, true)]
    [InlineData("2000", 800000, 2000L, 800000, true)]
    [InlineData("2000", 500000, 2000L, 500000, true)]
    [InlineData("2000", 1500, 1500L, 1500, false)]
    [InlineData("0", 500000, 500000L, 500000, false)]
    [InlineData(null, 500000, 500000L, 500000, false)]
    public void GenerateDynamicQr_WhenOverrideAmountVndConfigured_CapsPositiveAmountAndPopulatesTargetAmountAndIsDemoOverride(
        string? overrideConfigValue,
        decimal payloadAmount,
        long expectedQrAmount,
        decimal expectedTargetAmount,
        bool expectedIsDemoOverride)
    {
        // Arrange
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:Sepay:UseSepayQrImage"] = "true",
                ["Payment:Sepay:OverrideAmountVnd"] = overrideConfigValue
            })
            .Build();
        var service = new VietQrService(config, new SepayWebhookTests.StubHostEnvironment("Staging"));
        var payload = new VietQrPayload(
            BankBin: "970422",
            AccountNumber: "0987654321",
            AccountName: "KHACH SAN SAIGON",
            Amount: payloadAmount,
            Description: "DATPHONG RESOVERRIDE",
            ConfirmationCode: "RES-OVERRIDE");

        // Act
        var result = service.GenerateDynamicQr(payload);

        // Assert
        Assert.Equal(expectedQrAmount, result.Amount);
        Assert.Equal(expectedTargetAmount, result.TargetAmount);
        Assert.Equal(expectedIsDemoOverride, result.IsDemoOverride);
        Assert.Contains($"amount={expectedQrAmount}&", result.QrImageUrl, StringComparison.Ordinal);
        Assert.Contains($"amount={expectedQrAmount}&", result.QuickPayDeepLink, StringComparison.Ordinal);
    }
}
