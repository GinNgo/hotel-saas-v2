using HotelSaas.Domain.Common;

namespace HotelSaas.Domain.Entities;

public sealed class ServiceCatalogItem : BaseEntity, IPropertyScopedEntity
{
    public ServiceCatalogItem() => Id = Guid.NewGuid();

    public Guid TenantId { get; set; }
    public Guid PropertyId { get; set; }
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Unit { get; set; } = "";
    public string Category { get; set; } = "";
    public decimal UnitPrice { get; set; }
    public decimal? UnitCost { get; set; }
    public string? ImageUrl { get; set; }
    public bool IsActive { get; set; } = true;
    public bool TrackStock { get; set; }
    public decimal StockQuantity { get; private set; }
    public Guid Version { get; set; } = Guid.NewGuid();

    public ServiceStockMovement AdjustStock(decimal delta, string reason, Guid? userId, Guid? reservationId)
    {
        if (!TrackStock)
            throw new InvalidOperationException("Dịch vụ chưa bật theo dõi tồn kho.");
        if (delta == 0 || decimal.Round(delta, 3) != delta)
            throw new InvalidOperationException("Số lượng thay đổi phải khác 0 và có tối đa 3 chữ số thập phân.");
        if (string.IsNullOrWhiteSpace(reason) || reason.Trim().Length > 500)
            throw new InvalidOperationException("Lý do điều chỉnh tồn kho phải có từ 1 đến 500 ký tự.");
        if (delta < -StockQuantity || delta > 999999999999999.999m - StockQuantity)
            throw new InvalidOperationException("Số lượng tồn kho không đủ hoặc vượt giới hạn.");

        StockQuantity += delta;
        Version = Guid.NewGuid();
        UpdatedAtUtc = DateTime.UtcNow;
        return new ServiceStockMovement
        {
            Id = Guid.NewGuid(), TenantId = TenantId, PropertyId = PropertyId,
            ServiceCatalogItemId = Id, QuantityDelta = delta, BalanceAfter = StockQuantity,
            Reason = reason.Trim(), ReservationId = reservationId,
            CreatedByUserId = userId, CreatedAtUtc = UpdatedAtUtc
        };
    }

    public static IReadOnlyList<ServiceCatalogItem> Defaults(Guid tenantId, Guid propertyId)
    {
        ServiceCatalogItem Create(string code, string name, string unit, string category, decimal price) =>
            new() { TenantId = tenantId, PropertyId = propertyId, Code = code, Name = name,
                    Unit = unit, Category = category, UnitPrice = price };

        return
        [
            Create("MINI-AQUA", "Nước khoáng Aquafina 500ml", "chai", "Minibar", 15000),
            Create("MINI-COCA", "Coca Cola / Pepsi lon", "lon", "Minibar", 20000),
            Create("MINI-REDBULL", "Nước tăng lực Redbull (Bò Húc)", "lon", "Minibar", 25000),
            Create("MINI-BEER", "Bia Heineken / Tiger lon", "lon", "Minibar", 30000),
            Create("MINI-NOODLE", "Mì ly Handy Hảo Hảo", "ly", "Minibar", 20000),
            Create("SVC-LAUNDRY", "Dịch vụ Giặt sấy lấy liền (1 kg)", "kg", "Service", 35000),
            Create("SVC-MOTO", "Thuê xe máy theo ngày (AirBlade)", "ngày", "Service", 150000),
            Create("FB-BUFFET", "Suất Buffet sáng tại nhà hàng", "suất", "FoodBeverage", 120000),
            Create("SURCHARGE-LATE", "Phụ thu trả muộn", "lần", "Surcharge", 200000),
        ];
    }
}

public sealed class ServiceStockMovement : BaseEntity, IPropertyScopedEntity
{
    public Guid TenantId { get; set; }
    public Guid PropertyId { get; set; }
    public Guid ServiceCatalogItemId { get; init; }
    public decimal QuantityDelta { get; init; }
    public decimal BalanceAfter { get; init; }
    public string Reason { get; init; } = "";
    public Guid? ReservationId { get; init; }
    public Guid? CreatedByUserId { get; init; }
}
