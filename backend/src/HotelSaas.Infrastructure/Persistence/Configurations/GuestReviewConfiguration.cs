using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

internal sealed class GuestReviewConfiguration : IEntityTypeConfiguration<GuestReview>
{
    public void Configure(EntityTypeBuilder<GuestReview> builder)
    {
        builder.HasIndex(r => r.ReservationId).IsUnique()
            .HasDatabaseName("UX_GuestReviews_ReservationId");
        builder.HasMany(r => r.Photos).WithOne().HasForeignKey(p => p.GuestReviewId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class GuestReviewPhotoConfiguration : IEntityTypeConfiguration<GuestReviewPhoto>
{
    public void Configure(EntityTypeBuilder<GuestReviewPhoto> builder)
    {
        builder.ToTable("GuestReviewPhotos", table =>
            table.HasCheckConstraint("CK_GuestReviewPhotos_Position", "\"Position\" BETWEEN 0 AND 4"));
        builder.HasIndex(p => new { p.GuestReviewId, p.Position }).IsUnique();
        builder.HasOne(p => p.Content).WithOne()
            .HasForeignKey<GuestReviewPhotoContent>(c => c.Id)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
