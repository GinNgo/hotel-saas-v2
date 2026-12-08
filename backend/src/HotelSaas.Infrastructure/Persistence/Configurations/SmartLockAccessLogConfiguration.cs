using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

/// <summary>
/// EF Core entity configuration for <see cref="SmartLockAccessLog"/> enforcing property-scoped
/// tenant isolation, composite cross-scope foreign key guards, safe non-cascading deletes,
/// and masked-PIN-only storage.
/// </summary>
public class SmartLockAccessLogConfiguration : IEntityTypeConfiguration<SmartLockAccessLog>
{
    public void Configure(EntityTypeBuilder<SmartLockAccessLog> builder)
    {
        builder.ToTable("SmartLockAccessLogs");

        builder.HasKey(l => l.Id);

        // Concurrency tokens for partition scope mutation guard
        builder.Property(l => l.TenantId)
            .IsRequired()
            .IsConcurrencyToken();

        builder.Property(l => l.PropertyId)
            .IsRequired()
            .IsConcurrencyToken();

        builder.Property(l => l.RoomId)
            .IsRequired();

        builder.Property(l => l.Action)
            .HasConversion<int>()
            .IsRequired();

        // Masked representation only (e.g., "****34" or "**1234"); never store plaintext PINs
        builder.Property(l => l.MaskedPin)
            .HasMaxLength(16);

        builder.Property(l => l.ActorName)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(l => l.Reason)
            .HasMaxLength(500);

        builder.Property(l => l.CreatedAtUtc)
            .IsRequired();

        // Direct foreign keys with safe non-cascading delete behavior
        builder.HasOne(l => l.Tenant)
            .WithMany()
            .HasForeignKey(l => l.TenantId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockAccessLogs_Tenants_TenantId");

        builder.HasOne(l => l.Property)
            .WithMany()
            .HasForeignKey(l => l.PropertyId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockAccessLogs_Properties_PropertyId");

        builder.HasOne(l => l.Room)
            .WithMany()
            .HasForeignKey(l => l.RoomId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockAccessLogs_Rooms_RoomId");

        builder.HasOne(l => l.SmartLockDevice)
            .WithMany(d => d.AccessLogs)
            .HasForeignKey(l => l.SmartLockDeviceId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockAccessLogs_SmartLockDevices_SmartLockDeviceId");

        builder.HasOne(l => l.Reservation)
            .WithMany()
            .HasForeignKey(l => l.ReservationId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockAccessLogs_Reservations_ReservationId");

        builder.HasOne(l => l.ActorUser)
            .WithMany()
            .HasForeignKey(l => l.ActorUserId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.SetNull)
            .HasConstraintName("FK_SmartLockAccessLogs_Users_ActorUserId");

        // Composite cross-scope guards (PostgreSQL MATCH SIMPLE allows NULL optional keys while rejecting cross-branch IDs)
        builder.HasOne<Property>()
            .WithMany()
            .HasForeignKey("TenantId", "PropertyId")
            .HasPrincipalKey("TenantId", "Id")
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockAccessLogs_Properties_Tenant_Property");

        builder.HasOne<Room>()
            .WithMany()
            .HasForeignKey("PropertyId", "RoomId")
            .HasPrincipalKey("PropertyId", "Id")
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockAccessLogs_Rooms_Property_Room");

        builder.HasOne<SmartLockDevice>()
            .WithMany()
            .HasForeignKey("PropertyId", "SmartLockDeviceId")
            .HasPrincipalKey("PropertyId", "Id")
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockAccessLogs_SmartLockDevices_Property_Device");

        builder.HasOne<Reservation>()
            .WithMany()
            .HasForeignKey("PropertyId", "ReservationId")
            .HasPrincipalKey("PropertyId", "Id")
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_SmartLockAccessLogs_Reservations_Property_Res");

        // Audit timeline query indexes
        builder.HasIndex(l => new { l.PropertyId, l.RoomId, l.CreatedAtUtc })
            .HasDatabaseName("IX_SmartLockAccessLogs_Property_Room_CreatedAt");

        builder.HasIndex(l => new { l.PropertyId, l.SmartLockDeviceId, l.CreatedAtUtc })
            .HasDatabaseName("IX_SmartLockAccessLogs_Property_Device_CreatedAt");

        builder.HasIndex(l => new { l.PropertyId, l.ReservationId, l.CreatedAtUtc })
            .HasDatabaseName("IX_SmartLockAccessLogs_Property_Res_CreatedAt");
    }
}
