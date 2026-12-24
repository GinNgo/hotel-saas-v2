using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

public sealed class RoomTypePhotoConfiguration : IEntityTypeConfiguration<RoomTypePhoto>
{
    public void Configure(EntityTypeBuilder<RoomTypePhoto> builder)
    {
        builder.ToTable("RoomTypePhotos");
        builder.Property(p => p.TenantId).IsConcurrencyToken();
        builder.Property(p => p.PropertyId).IsConcurrencyToken();
    }
}
