using System;
using System.Collections.Generic;
using HotelSaas.Application.Subscriptions.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Subscriptions.Common;

internal static class SubscriptionPricing
{
    internal static IReadOnlyList<SubscriptionTermPriceDto> Quote(SubscriptionPlan plan)
    {
        // Use the configured annual price directly. A rounded 16.67% would change the invoice.
        return [
            Price(BillingCycle.Monthly, 0m),
            Price(BillingCycle.Quarterly, plan.QuarterlyDiscountPercent),
            Price(BillingCycle.SemiAnnual, plan.SemiAnnualDiscountPercent),
            Price(BillingCycle.Annual, 0m),
            Price(BillingCycle.Biennial, plan.BiennialDiscountPercent),
            Price(BillingCycle.Triennial, plan.TriennialDiscountPercent)
        ];

        SubscriptionTermPriceDto Price(BillingCycle cycle, decimal discount)
        {
            var months = cycle.Months();
            var original = plan.MonthlyPrice * months;
            var amount = cycle == BillingCycle.Annual
                ? plan.YearlyPrice > 0m ? plan.YearlyPrice : plan.MonthlyPrice * 10m
                : original * (100m - discount) / 100m;
            amount = decimal.Round(amount, 0, MidpointRounding.AwayFromZero);
            var savings = Math.Max(0m, original - amount);
            var effectiveDiscount = original > 0m
                ? decimal.Round(savings * 100m / original, 2, MidpointRounding.AwayFromZero)
                : 0m;
            return new((int)cycle, months, original, amount, savings, effectiveDiscount,
                decimal.Round(amount / months, 0, MidpointRounding.AwayFromZero));
        }
    }
}
