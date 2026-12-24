using HotelSaas.Domain.Entities;

namespace HotelSaas.Domain.Tests;

public sealed class ServiceCatalogTests
{
    [Fact]
    public void Defaults_AreIndependentPerProperty()
    {
        var tenant = Guid.NewGuid();
        var property = Guid.NewGuid();
        var first = ServiceCatalogItem.Defaults(tenant, property);
        var second = ServiceCatalogItem.Defaults(tenant, Guid.NewGuid());
        Assert.Equal(9, first.Select(i => i.Code).Distinct().Count());
        Assert.All(first, i =>
        {
            Assert.Equal(tenant, i.TenantId);
            Assert.Equal(property, i.PropertyId);
            Assert.True(i.IsActive);
            Assert.False(i.TrackStock);
            Assert.DoesNotContain(second, other => other.Id == i.Id);
        });
        Assert.Contains(first, i => i.Code == "SVC-LAUNDRY" && i.UnitPrice == 35000 && i.Category == "Service");
        Assert.Contains(first, i => i.Code == "SURCHARGE-LATE" && i.UnitPrice == 200000);
    }

    [Fact]
    public void Adjustment_RecordsScopedMovementAndAllowsSellingLastUnit()
    {
        var item = ServiceCatalogItem.Defaults(Guid.NewGuid(), Guid.NewGuid())[0];
        var user = Guid.NewGuid();
        var reservation = Guid.NewGuid();
        Assert.Throws<InvalidOperationException>(() => item.AdjustStock(1, "Import", user, null));
        item.TrackStock = true;
        var receipt = item.AdjustStock(1.5m, "Import", user, null);
        var version = item.Version;
        var sale = item.AdjustStock(-1.5m, "Folio", user, reservation);
        Assert.Equal(1.5m, receipt.BalanceAfter);
        Assert.Equal(0m, sale.BalanceAfter);
        Assert.Equal(0m, item.StockQuantity);
        Assert.Equal(-1.5m, sale.QuantityDelta);
        Assert.Equal(item.Id, sale.ServiceCatalogItemId);
        Assert.Equal(item.TenantId, sale.TenantId);
        Assert.Equal(item.PropertyId, sale.PropertyId);
        Assert.Equal(user, sale.CreatedByUserId);
        Assert.Equal(reservation, sale.ReservationId);
        Assert.NotEqual(version, item.Version);
    }

    [Fact]
    public void InvalidAdjustment_DoesNotChangeQuantityOrVersion()
    {
        var item = new ServiceCatalogItem { TrackStock = true };
        var version = item.Version;
        foreach (var delta in new[] { -1m, 0m, .0001m, decimal.MaxValue })
            Assert.Throws<InvalidOperationException>(() => item.AdjustStock(delta, "Test", null, null));
        Assert.Throws<InvalidOperationException>(() => item.AdjustStock(1, " ", null, null));
        Assert.Equal(version, item.Version);
        Assert.Equal(0m, item.StockQuantity);
    }
}
