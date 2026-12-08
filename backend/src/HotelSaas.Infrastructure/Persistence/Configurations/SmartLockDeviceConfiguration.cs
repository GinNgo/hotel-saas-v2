using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

/// <summary>
/// EF Core entity configuration for <see cref="SmartLockDevice"/> enforcing property-scoped
/// tenant isolation, composite room ownership validation, and unique room/device pairing.
/// </summary>
public class SmartLockDeviceConfiguration : IEntityTypeConfiguration<SmartLockDevice>
{
    public void Configure(EntityTypeBuilder<SmartLockDevice> builder)
    {
        builder.ToTable("SmartLockDevices", t =>
        {
            t.HasCheckConstraint(
                "CK_SmartLockDevices_BatteryPercent",
                "\"BatteryPercent\" >= 0 AND \"BatteryPercent\" <= 100");
        });

        builder.HasKey(d => d.Id);

        // Concurrency tokens for partition scope mutation guard
        builder.Property(d => d.TenantId)
            .IsRequired()
            .IsConcurrencyToken();

        builder.Property(d => d.PropertyId)
            .IsRequired()
            .IsConcurrencyToken();

        builder.Property(d => d.RoomId)
            .IsRequired();

        builder.Property(d => d.DeviceCode)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(d => d.DeviceName)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(d => d.Provider)
            .HasConversion<int>()
            .HasDefaultValue(SmartLockProvider.MockVirtual)
            .HasSentinel((SmartLockProvider)(-1))
            .IsRequired();

        builder.Property(d => d.BatteryPercent)
            .HasDefaultValue(100)
            .HasSentinel(-1);

        builder.Property(d => d.IsOnline)
            .HasDefaultValue(true)
            .ValueGeneratedNever();

        builder.Property(d => d.FirmwareVersion)
            .HasMaxLength(64);

        // Alternate key for composite cross-scope access log validation
        builder.HasAlternateKey(d => new { d.PropertyId, d.Id })
            .HasName("UX_SmartLockDevices_PropertyId_Id");

        // Direct foreign keys: ON DELETE RESTRICT
        builder.HasOne(d => d.Tenant)
            .WithMany()
            .HasForeignKey(d => d.TenantId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockDevices_Tenants_TenantId");

        builder.HasOne(d => d.Property)
            .WithMany()
            .HasForeignKey(d => d.PropertyId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockDevices_Properties_PropertyId");

        builder.HasOne(d => d.Room)
            .WithMany()
            .HasForeignKey(d => d.RoomId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockDevices_Rooms_RoomId");

        // Composite cross-scope guards
        builder.HasOne<Property>()
            .WithMany()
            .HasForeignKey("TenantId", "PropertyId")
            .HasPrincipalKey("TenantId", "Id")
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockDevices_Properties_Tenant_Property");

        builder.HasOne<Room>()
            .WithMany()
            .HasForeignKey("PropertyId", "RoomId")
            .HasPrincipalKey("PropertyId", "Id")
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockDevices_Rooms_Property_Room");

        // Unique pairing per property (avoids cross-tenant existence leakage on virtual codes)
        builder.HasIndex(d => new { d.PropertyId, d.RoomId })
            .HasDatabaseName("UX_SmartLockDevices_PropertyId_RoomId")
            .IsUnique();

        builder.HasIndex(d => new { d.PropertyId, d.DeviceCode })
            .HasDatabaseName("UX_SmartLockDevices_PropertyId_DeviceCode")
            .IsUnique();
    }
}
