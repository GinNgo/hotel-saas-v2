namespace HotelSaas.Application.Common.Interfaces;

public sealed record ReviewPhotoUpload(long Length, Func<Stream> OpenRead)
{
    public const int MaxCount = 5;
    public const int MaxBytes = 4 * 1024 * 1024;
}

public sealed record ReviewPhotoBytes(byte[] Image, byte[] Thumbnail);

public interface IReviewPhotoProcessor
{
    Task<ReviewPhotoBytes> ProcessAsync(ReviewPhotoUpload upload, CancellationToken cancellationToken);
}
