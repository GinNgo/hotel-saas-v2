using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

/// <summary>
/// EF Core entity configuration for <see cref="CashierShift"/> enforcing property-scoped
/// tenant isolation, VND monetary precision, and shift status lookup indexes.
/// </summary>
public class CashierShiftConfiguration : IEntityTypeConfiguration<CashierShift>
{
    public void Configure(EntityTypeBuilder<CashierShift> builder)
    {
        builder.ToTable("CashierShifts", t =>
        {
            t.HasCheckConstraint("CK_CashierShifts_OpeningFloatVnd", "\"OpeningFloatVnd\" >= 0");
            t.HasCheckConstraint("CK_CashierShifts_CashRevenueVnd", "\"CashRevenueVnd\" >= 0");
            t.HasCheckConstraint("CK_CashierShifts_TransferRevenueVnd", "\"TransferRevenueVnd\" >= 0");
            t.HasCheckConstraint("CK_CashierShifts_RefundPayoutVnd", "\"RefundPayoutVnd\" >= 0");
        });

        builder.HasKey(s => s.Id);

        // Concurrency tokens for partition scope mutation guard
        builder.Property(s => s.TenantId)
            .IsRequired()
            .IsConcurrencyToken();

        builder.Property(s => s.PropertyId)
            .IsRequired()
            .IsConcurrencyToken();

        builder.Property(s => s.CashierUserId)
            .IsRequired();

        builder.Property(s => s.CashierName)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(s => s.ShiftCode)
            .HasMaxLength(64)
            .IsRequired();

        builder.Property(s => s.OpenedAtUtc)
            .IsRequired();

        builder.Property(s => s.OpeningFloatVnd)
            .HasPrecision(18, 2)
            .HasDefaultValue(0m);

        builder.Property(s => s.ExpectedCashVnd)
            .HasPrecision(18, 2)
            .HasDefaultValue(0m);

        builder.Property(s => s.ActualCountedCashVnd)
            .HasPrecision(18, 2);

        builder.Property(s => s.VarianceVnd)
            .HasPrecision(18, 2);

        builder.Property(s => s.CashRevenueVnd)
            .HasPrecision(18, 2)
            .HasDefaultValue(0m);

        builder.Property(s => s.TransferRevenueVnd)
            .HasPrecision(18, 2)
            .HasDefaultValue(0m);

        builder.Property(s => s.RefundPayoutVnd)
            .HasPrecision(18, 2)
            .HasDefaultValue(0m);

        builder.Property(s => s.Status)
            .HasConversion<int>()
            .HasDefaultValue(CashierShiftStatus.Open)
            .HasSentinel((CashierShiftStatus)(-1))
            .IsRequired();

        builder.Property(s => s.HandoverNotes)
            .HasMaxLength(2000);

        // Direct foreign keys: ON DELETE RESTRICT
        builder.HasOne(s => s.Tenant)
            .WithMany()
            .HasForeignKey(s => s.TenantId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_CashierShifts_Tenants_TenantId");

        builder.HasOne(s => s.Property)
            .WithMany()
            .HasForeignKey(s => s.PropertyId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_CashierShifts_Properties_PropertyId");

        builder.HasOne(s => s.CashierUser)
            .WithMany()
            .HasForeignKey(s => s.CashierUserId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_CashierShifts_Users_CashierUserId");

        // Composite cross-scope guard: CashierShift(TenantId, PropertyId) -> Properties(TenantId, Id)
        builder.HasOne<Property>()
            .WithMany()
            .HasForeignKey("TenantId", "PropertyId")
            .HasPrincipalKey("TenantId", "Id")
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_CashierShifts_Properties_Tenant_Property");

        // Operational indexes
        builder.HasIndex(s => new { s.PropertyId, s.Status })
            .HasDatabaseName("IX_CashierShifts_PropertyId_Status");

        builder.HasIndex(s => new { s.PropertyId, s.CashierUserId, s.OpenedAtUtc })
            .HasDatabaseName("IX_CashierShifts_Property_Cashier_OpenedAt");

        builder.HasIndex(s => new { s.PropertyId, s.ShiftCode })
            .HasDatabaseName("UX_CashierShifts_PropertyId_ShiftCode")
            .IsUnique();

        // Guard against a single cashier holding multiple concurrent Open shifts in the same property
        builder.HasIndex(s => new { s.PropertyId, s.CashierUserId })
            .HasDatabaseName("UX_CashierShifts_Property_Cashier_Open")
            .HasFilter("\"Status\" = 1")
            .IsUnique();
    }
}
