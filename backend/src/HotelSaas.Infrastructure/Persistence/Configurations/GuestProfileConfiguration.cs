using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

/// <summary>
/// EF Core entity configuration for <see cref="GuestProfile"/> enforcing tenant isolation,
/// concurrency-token scope protection, and filtered unique phone lookup per tenant.
/// </summary>
public class GuestProfileConfiguration : IEntityTypeConfiguration<GuestProfile>
{
    public void Configure(EntityTypeBuilder<GuestProfile> builder)
    {
        builder.ToTable("GuestProfiles", t =>
        {
            t.HasCheckConstraint("CK_GuestProfiles_TotalStays", "\"TotalStays\" >= 0");
            t.HasCheckConstraint("CK_GuestProfiles_TotalSpentVnd", "\"TotalSpentVnd\" >= 0");
        });

        builder.HasKey(g => g.Id);

        builder.Property(g => g.TenantId)
            .IsRequired()
            .IsConcurrencyToken();

        builder.Property(g => g.FullName)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(g => g.NormalizedPhone)
            .HasMaxLength(32);

        builder.Property(g => g.NormalizedEmail)
            .HasMaxLength(256);

        builder.Property(g => g.IdNumber)
            .HasMaxLength(64);

        builder.Property(g => g.IdType)
            .HasMaxLength(32);

        builder.Property(g => g.Nationality)
            .HasMaxLength(64);

        builder.Property(g => g.IsVip)
            .HasDefaultValue(false);

        builder.Property(g => g.IsBlacklisted)
            .HasDefaultValue(false);

        builder.Property(g => g.Notes)
            .HasMaxLength(2000);

        builder.Property(g => g.TotalStays)
            .HasDefaultValue(0);

        builder.Property(g => g.TotalSpentVnd)
            .HasPrecision(18, 2)
            .HasDefaultValue(0m);

        // Foreign key to Tenant: ON DELETE RESTRICT
        builder.HasOne(g => g.Tenant)
            .WithMany()
            .HasForeignKey(g => g.TenantId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_GuestProfiles_Tenants_TenantId");

        // Filtered unique index: one profile per normalized phone within a tenant when phone is present
        builder.HasIndex(g => new { g.TenantId, g.NormalizedPhone })
            .HasDatabaseName("UX_GuestProfiles_TenantId_NormalizedPhone")
            .HasFilter("\"NormalizedPhone\" IS NOT NULL")
            .IsUnique();

        // Lookup indexes for email and identity document queries within a tenant
        builder.HasIndex(g => new { g.TenantId, g.NormalizedEmail })
            .HasDatabaseName("IX_GuestProfiles_TenantId_NormalizedEmail")
            .HasFilter("\"NormalizedEmail\" IS NOT NULL");

        builder.HasIndex(g => new { g.TenantId, g.IdNumber })
            .HasDatabaseName("IX_GuestProfiles_TenantId_IdNumber")
            .HasFilter("\"IdNumber\" IS NOT NULL");
    }
}
