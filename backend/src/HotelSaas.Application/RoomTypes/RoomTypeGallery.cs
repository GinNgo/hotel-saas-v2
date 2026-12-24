using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;

namespace HotelSaas.Application.RoomTypes;

public static class RoomTypeGallery
{
    public const int Limit = 5;
    public const string PhotoPath = "/api/public/room-photos/";

    public static string[] Read(string? cover, string[]? additional) =>
        new[] { cover }.Concat(additional ?? [])
            .Where(url => !string.IsNullOrWhiteSpace(url))
            .Select(url => url!.Trim()).Distinct(StringComparer.Ordinal).ToArray();

    // Old clients send only ImageUrl. Changing that field keeps all the remaining photos.
    // An explicit images array is authoritative, including an empty array.
    public static async Task ApplyAsync(RoomType room, string? cover, string[]? images,
        IReadOnlyList<ReviewPhotoUpload> files, IReviewPhotoProcessor? processor,
        IApplicationDbContext context, CancellationToken cancellationToken)
    {
        var existing = Read(room.ImageUrl, room.AdditionalImageUrls);
        var requested = images ?? Read(cover, room.AdditionalImageUrls);
        if (requested.Length > Limit || files.Count > Limit)
            throw Invalid("Mỗi hạng phòng có tối đa 5 ảnh.");

        var ordered = new List<string>();
        var uploads = new List<RoomTypePhoto>();
        var usedFiles = new HashSet<int>();
        var unique = new HashSet<string>(StringComparer.Ordinal);
        foreach (var entry in requested)
        {
            var value = entry?.Trim();
            if (string.IsNullOrWhiteSpace(value) || !unique.Add(value))
                throw Invalid("Ảnh không được để trống hoặc trùng nhau.");

            if (value.StartsWith("upload:", StringComparison.Ordinal))
            {
                if (!int.TryParse(value.AsSpan(7), out var index) || index < 0 ||
                    index >= files.Count || !usedFiles.Add(index) || processor == null)
                    throw Invalid("Thiếu tệp ảnh hoặc thứ tự ảnh không hợp lệ.");

                var bytes = await processor.ProcessAsync(files[index], cancellationToken);
                var photo = new RoomTypePhoto
                {
                    Id = Guid.NewGuid(), TenantId = room.TenantId, PropertyId = room.PropertyId,
                    RoomTypeId = room.Id, Image = bytes.Image
                };
                uploads.Add(photo);
                value = PhotoPath + photo.Id;
            }
            else if (!existing.Contains(value, StringComparer.Ordinal) && !IsAllowedUrl(value))
            {
                throw Invalid("Dùng địa chỉ HTTPS, ảnh mẫu hoặc ảnh tải lên của hạng phòng này.");
            }
            ordered.Add(value);
        }

        if (usedFiles.Count != files.Count) throw Invalid("Có tệp không nằm trong bộ ảnh.");
        foreach (var removed in existing.Except(ordered, StringComparer.Ordinal))
        {
            if (removed.StartsWith(PhotoPath, StringComparison.Ordinal) &&
                Guid.TryParse(removed.AsSpan(PhotoPath.Length), out var id))
            {
                // Delete by key and concurrency scope without loading JPEG data.
                context.RoomTypePhotos.Remove(new RoomTypePhoto
                {
                    Id = id, RoomTypeId = room.Id, TenantId = room.TenantId, PropertyId = room.PropertyId
                });
            }
        }

        if (uploads.Count > 0) context.RoomTypePhotos.AddRange(uploads);
        room.ImageUrl = ordered.FirstOrDefault();
        if (images != null || room.AdditionalImageUrls != null)
            room.AdditionalImageUrls = ordered.Skip(1).ToArray();
    }

    private static bool IsAllowedUrl(string url)
    {
        if (url.Length > 2048 || url.Contains('\\') || url.Any(char.IsControl)) return false;
        if (url.StartsWith("/images/", StringComparison.Ordinal) ||
            url.StartsWith("/uploads/", StringComparison.Ordinal))
            return !url.Contains("..") && !url.Contains('%') && !url.Contains('?') && !url.Contains('#');

        return Uri.TryCreate(url, UriKind.Absolute, out var uri) &&
            uri.Scheme == Uri.UriSchemeHttps && uri.UserInfo.Length == 0 && uri.Host.Length > 0;
    }

    private static BadRequestException Invalid(string message) => new("ERR_ROOM_GALLERY", message);
}
