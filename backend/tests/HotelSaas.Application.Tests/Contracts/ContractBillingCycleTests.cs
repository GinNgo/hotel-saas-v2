using System;
using HotelSaas.Application.Contracts.Commands.CreateAdminContract;
using HotelSaas.Application.Contracts.Common;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests.Contracts;

public sealed class ContractBillingCycleTests
{
    [Theory]
    [InlineData("Monthly", BillingCycle.Monthly)]
    [InlineData("quarterly", BillingCycle.Quarterly)]
    [InlineData("SemiAnnual", BillingCycle.SemiAnnual)]
    [InlineData("Annual", BillingCycle.Annual)]
    [InlineData(" Yearly ", BillingCycle.Annual)]
    [InlineData("Biennial", BillingCycle.Biennial)]
    [InlineData("Triennial", BillingCycle.Triennial)]
    [InlineData("0", BillingCycle.Monthly)]
    [InlineData("1", BillingCycle.Annual)]
    [InlineData("", BillingCycle.Monthly)]
    public void AcceptsSupportedCycles(string value, BillingCycle expected)
    {
        Assert.True(new CreateAdminContractCommandValidator().Validate(Command(value)).IsValid);
        Assert.Equal(expected, AdminContractHelper.ParseBillingCycle(value));
    }

    [Theory]
    [InlineData("99")]
    [InlineData("Monthly,Annual")]
    [InlineData("Weekly")]
    public void RejectsInvalidCycles(string value)
    {
        var result = new CreateAdminContractCommandValidator().Validate(Command(value));
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(CreateAdminContractCommand.BillingCycle));
    }

    private static CreateAdminContractCommand Command(string value) =>
        new(Guid.NewGuid(), null, "PRO", "Pro", "Standard", "Test", "test@example.com", null,
            new DateOnly(2026, 1, 1), new DateOnly(2027, 1, 1), value, 100m, null, null);
}
