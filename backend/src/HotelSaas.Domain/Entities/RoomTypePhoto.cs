using HotelSaas.Domain.Common;

namespace HotelSaas.Domain.Entities;

/// <summary>Processed JPEG data, fetched separately from the room catalogue.</summary>
public sealed class RoomTypePhoto : BaseEntity, IPropertyScopedEntity
{
    public Guid TenantId { get; set; }
    public Guid PropertyId { get; set; }
    public Guid RoomTypeId { get; set; }
    public byte[] Image { get; set; } = [];
}
