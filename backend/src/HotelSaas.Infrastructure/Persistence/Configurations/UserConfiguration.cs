using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

/// <summary>
/// Configures unique user lookup indexes and persisted password lockout state.
/// </summary>
public class UserConfiguration : IEntityTypeConfiguration<User>
{
    /// <summary>
    /// Initializes new accounts with no failures and detects competing lockout updates.
    /// </summary>
    /// <param name="builder">The EF Core builder for the user entity.</param>
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("Users");

        builder.HasKey(u => u.Id);

        builder.Property(u => u.FailedLoginCount)
            .HasDefaultValue(0)
            .IsConcurrencyToken();

        builder.Property(u => u.LockoutEndUtc)
            .IsConcurrencyToken();

        builder.HasIndex(u => u.Email)
            .IsUnique()
            .HasDatabaseName("UX_User_Email");

        builder.HasIndex(u => u.Username)
            .IsUnique()
            .HasDatabaseName("UX_User_Username");
    }
}
