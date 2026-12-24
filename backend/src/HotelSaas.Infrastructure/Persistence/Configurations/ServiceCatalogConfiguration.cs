using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

public sealed class ServiceCatalogConfiguration : IEntityTypeConfiguration<ServiceCatalogItem>
{
    public void Configure(EntityTypeBuilder<ServiceCatalogItem> builder)
    {
        builder.ToTable("ServiceCatalogItems", table =>
        {
            table.HasCheckConstraint("CK_ServiceCatalogItems_Price", """
                "UnitPrice" >= 0 AND ("UnitCost" IS NULL OR "UnitCost" >= 0)
                """);
            table.HasCheckConstraint("CK_ServiceCatalogItems_Stock", """
                "StockQuantity" >= 0 AND ("TrackStock" OR "StockQuantity" = 0)
                """);
        });
        builder.Property(x => x.Code).HasMaxLength(64);
        builder.Property(x => x.Name).HasMaxLength(250);
        builder.Property(x => x.Unit).HasMaxLength(50);
        builder.Property(x => x.Category).HasMaxLength(50);
        builder.Property(x => x.ImageUrl).HasMaxLength(2048);
        builder.Property(x => x.UnitPrice).HasPrecision(18, 2);
        builder.Property(x => x.UnitCost).HasPrecision(18, 2);
        builder.Property(x => x.StockQuantity).HasPrecision(18, 3);
        builder.Property(x => x.Version).IsConcurrencyToken();
        builder.HasIndex(x => new { x.TenantId, x.PropertyId, x.Code })
            .IsUnique().HasDatabaseName("UX_ServiceCatalogItems_Property_Code");
        builder.HasOne<Property>().WithMany().HasForeignKey(x => x.PropertyId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class ServiceStockMovementConfiguration : IEntityTypeConfiguration<ServiceStockMovement>
{
    public void Configure(EntityTypeBuilder<ServiceStockMovement> builder)
    {
        builder.ToTable("ServiceStockMovements", table =>
            table.HasCheckConstraint("CK_ServiceStockMovements_Quantity", """
                "QuantityDelta" <> 0 AND "BalanceAfter" >= 0
                """));
        builder.Property(x => x.Reason).HasMaxLength(500);
        builder.Property(x => x.QuantityDelta).HasPrecision(18, 3);
        builder.Property(x => x.BalanceAfter).HasPrecision(18, 3);
        builder.HasOne<ServiceCatalogItem>().WithMany()
            .HasForeignKey(x => new { x.TenantId, x.PropertyId, x.ServiceCatalogItemId })
            .HasPrincipalKey(x => new { x.TenantId, x.PropertyId, x.Id })
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(x => new { x.TenantId, x.PropertyId, x.ServiceCatalogItemId, x.CreatedAtUtc });
    }
}
