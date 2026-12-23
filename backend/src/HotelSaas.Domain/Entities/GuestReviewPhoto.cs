using HotelSaas.Domain.Common;

namespace HotelSaas.Domain.Entities;

public sealed class GuestReviewPhoto : BaseEntity, ITenantScopedEntity
{
    public Guid TenantId { get; set; }
    public Guid GuestReviewId { get; set; }
    public int Position { get; set; }
    public GuestReviewPhotoContent Content { get; set; } = null!;
}

// Only fetch bytes when serving one image. Listing reviews needs metadata alone.
public sealed class GuestReviewPhotoContent : ITenantScopedEntity
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public required byte[] Image { get; set; }
    public required byte[] Thumbnail { get; set; }
}
