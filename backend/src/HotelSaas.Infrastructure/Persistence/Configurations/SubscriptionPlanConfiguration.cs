using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

public sealed class SubscriptionPlanConfiguration : IEntityTypeConfiguration<SubscriptionPlan>
{
    public void Configure(EntityTypeBuilder<SubscriptionPlan> builder)
    {
        // Always write explicit zeroes even when existing rows need a nonzero database default.
        builder.Property(p => p.QuarterlyDiscountPercent)
            .HasPrecision(5, 2).HasDefaultValue(5m).ValueGeneratedNever();
        builder.Property(p => p.SemiAnnualDiscountPercent)
            .HasPrecision(5, 2).HasDefaultValue(10m).ValueGeneratedNever();
        builder.Property(p => p.BiennialDiscountPercent)
            .HasPrecision(5, 2).HasDefaultValue(25m).ValueGeneratedNever();
        builder.Property(p => p.TriennialDiscountPercent)
            .HasPrecision(5, 2).HasDefaultValue(30m).ValueGeneratedNever();
    }
}
