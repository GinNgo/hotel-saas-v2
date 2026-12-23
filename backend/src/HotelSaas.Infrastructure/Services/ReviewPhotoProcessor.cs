using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using SkiaSharp;

namespace HotelSaas.Infrastructure.Services;

internal sealed class ReviewPhotoProcessor : IReviewPhotoProcessor
{
    // Bound peak native memory even when several guests upload five photos at once.
    private readonly SemaphoreSlim _decoder = new(1, 1);

    public async Task<ReviewPhotoBytes> ProcessAsync(ReviewPhotoUpload upload, CancellationToken cancellationToken)
    {
        if (upload.Length is < 1 or > ReviewPhotoUpload.MaxBytes) throw InvalidPhoto();
        await _decoder.WaitAsync(cancellationToken);
        try
        {
            var bytes = new byte[(int)upload.Length];
            await using var input = upload.OpenRead();
            await input.ReadExactlyAsync(bytes, cancellationToken);
            using var data = SKData.CreateCopy(bytes);
            using var codec = SKCodec.Create(data);
            if (codec == null ||
                codec.EncodedFormat is not (SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Png or SKEncodedImageFormat.Webp) ||
                codec.Info.Width is < 1 or > 10000 || codec.Info.Height is < 1 or > 10000 ||
                (long)codec.Info.Width * codec.Info.Height > 24_000_000 || codec.FrameCount > 1)
            {
                throw InvalidPhoto();
            }

            var scale = Math.Min(1f, 1600f / Math.Max(codec.Info.Width, codec.Info.Height));
            var size = codec.GetScaledDimensions(scale);
            var info = new SKImageInfo(size.Width, size.Height, SKColorType.Bgra8888, SKAlphaType.Premul);
            using var pixels = new SKBitmap(info);
            if (codec.GetPixels(info, pixels.GetPixels()) != SKCodecResult.Success) throw InvalidPhoto();

            cancellationToken.ThrowIfCancellationRequested();
            return new ReviewPhotoBytes(
                Encode(pixels, codec.EncodedOrigin, 1600, 84),
                Encode(pixels, codec.EncodedOrigin, 320, 77));
        }
        finally
        {
            _decoder.Release();
        }
    }

    // Rendering to a fresh opaque bitmap keeps the orientation and discards EXIF/GPS,
    // file names and original file content. Never serve uploaded files verbatim.
    private static byte[] Encode(SKBitmap source, SKEncodedOrigin origin, int maxSide, int quality)
    {
        var scale = Math.Min(1d, (double)maxSide / Math.Max(source.Width, source.Height));
        int w = Math.Max(1, (int)Math.Round(source.Width * scale));
        int h = Math.Max(1, (int)Math.Round(source.Height * scale));
        var swap = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop
            or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
        using var output = new SKBitmap(swap ? h : w, swap ? w : h, SKColorType.Bgra8888, SKAlphaType.Opaque);
        using var canvas = new SKCanvas(output);
        canvas.Clear(SKColors.White);
        canvas.Translate(output.Width / 2f, output.Height / 2f);
        canvas.RotateDegrees(origin switch
        {
            SKEncodedOrigin.BottomRight or SKEncodedOrigin.BottomLeft => 180,
            SKEncodedOrigin.RightTop or SKEncodedOrigin.RightBottom => 90,
            SKEncodedOrigin.LeftBottom or SKEncodedOrigin.LeftTop => -90,
            _ => 0
        });
        if (origin is SKEncodedOrigin.TopRight or SKEncodedOrigin.BottomLeft
            or SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightBottom)
            canvas.Scale(-1, 1);
        using var image = SKImage.FromBitmap(source);
        canvas.DrawImage(image, new SKRect(-w / 2f, -h / 2f, w / 2f, h / 2f),
            new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.None));
        using var encoded = output.Encode(SKEncodedImageFormat.Jpeg, quality);
        return encoded?.ToArray() ?? throw InvalidPhoto();
    }

    private static BadRequestException InvalidPhoto() =>
        new("ERR_INVALID_REVIEW_PHOTO",
            "Ảnh không hợp lệ. Hãy chọn ảnh tĩnh JPEG, PNG hoặc WebP, tối đa 4 MB và 24 triệu điểm ảnh.");
}
