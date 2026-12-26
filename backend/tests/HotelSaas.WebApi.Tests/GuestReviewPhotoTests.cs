using System.Net;
using System.Net.Http.Json;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reviews.Commands.ToggleReviewVisibility;
using HotelSaas.Application.Reviews.DTOs;
using HotelSaas.Application.Reviews.Queries.GetReviewPhoto;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SkiaSharp;

namespace HotelSaas.WebApi.Tests;

public sealed partial class P5_GuestBookingHttpPipelineTests
{
    [Fact]
    public async Task GuestReviewPhotoRoundTrip()
    {
        var connection = GetConnectionString();
        ValidateTestDatabaseTarget(connection);
        var schema = $"guest_photos_{Guid.NewGuid():N}";
        await using var db = new NpgsqlConnection(connection);
        await db.OpenAsync();
        await using var create = new NpgsqlCommand($"CREATE SCHEMA \"{schema}\"", db);
        await create.ExecuteNonQueryAsync();
        try
        {
            var tenant = Guid.NewGuid();
            var branch = Guid.NewGuid();
            var type = Guid.NewGuid();
            var room = Guid.NewGuid();
            var guest = Guid.NewGuid();
            var token = Guid.NewGuid().ToString("N");
            var other = Guid.NewGuid().ToString("N");
            var expired = Guid.NewGuid().ToString("N");
            var slug = $"hotel-{branch:N}";
            await using var ctx = CreateSeedDbContext(connection, schema, tenant);
            await ctx.Database.MigrateAsync();
            ctx.Tenants.Add(new Tenant { Id = tenant, Name = "Hotel", Code = "RV", Slug = "hotel" });
            ctx.Properties.Add(new Property
            {
                Id = branch, TenantId = tenant, Name = "Hotel", Code = "RV", Slug = slug,
                Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true
            });
            ctx.RoomTypes.Add(new RoomType
            {
                Id = type, TenantId = tenant, PropertyId = branch, Name = "Deluxe", Code = "DLX",
                BasePrice = 500000m, MaxOccupancy = 2
            });
            ctx.Rooms.Add(new Room
            {
                Id = room, TenantId = tenant, PropertyId = branch, RoomTypeId = type,
                RoomNumber = "301", Floor = 3, Status = RoomStatus.Clean
            });
            ctx.Users.Add(new User
            {
                Id = guest, Username = "review-guest", FullName = "Guest", Email = "review@example.test",
                PasswordHash = Guid.NewGuid().ToString("N")
            });
            var date = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-10));
            foreach (var key in new[] { token, other, expired })
            {
                ctx.Reservations.Add(new Reservation
                {
                    Id = Guid.NewGuid(), TenantId = tenant, PropertyId = branch, RoomId = room,
                    GuestUserId = guest, GuestName = "Khách lưu trú", GuestEmail = "review@example.test",
                    NumberOfGuests = 1, Status = ReservationStatus.CheckedOut,
                    ConfirmationCode = key[..6], CheckInDate = date, CheckOutDate = date.AddDays(1),
                    TotalAmount = 500000m,
                    Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
                    {
                        LookupToken = key, TokenExpiresAtUtc = DateTime.UtcNow.AddDays(key == expired ? -1 : 7),
                        StartAtUtc = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
                        EndAtUtc = date.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
                        RoomTypeId = type, RoomTypeName = "Deluxe", TotalAmount = 500000m
                    })
                });
                date = date.AddDays(2);
            }
            await ctx.SaveChangesAsync();
            ctx.ChangeTracker.Clear();

            await using var factory = new GuestBookingWebApplicationFactory(connection, schema);
            using var client = factory.CreateClient();
            var path = $"/api/public/bookings/{token}/review";
            const string comment = "Phòng rất thoáng";
            const string photos = "/api/public/reviews/photos/";
            var list = $"/api/public/properties/{slug}/reviews";
            using var image = new SKBitmap(640, 480);
            image.Erase(SKColors.Coral);
            byte[] Encode(SKEncodedImageFormat format)
            {
                using var data = image.Encode(format, 90);
                return data.ToArray();
            }
            var png = Encode(SKEncodedImageFormat.Png);
            async Task<HttpResponseMessage> Upload(string key, params byte[][] files)
            {
                using var body = new MultipartFormDataContent();
                body.Add(new StringContent("5"), "rating");
                body.Add(new StringContent(comment), "comment");
                foreach (var bytes in files)
                    body.Add(new ByteArrayContent(bytes), "photos", "photo.jpg");
                return await client.PostAsync($"/api/public/bookings/{key}/review/with-photos", body);
            }

            Assert.Equal(HttpStatusCode.NotFound, (await Upload(expired, png)).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await Upload(token, png, [1, 2, 3])).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await Upload(token, png, png, png, png, png, png)).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await Upload(token, new byte[4 * 1024 * 1024 + 1])).StatusCode);
            Assert.False(await ctx.GuestReviews.AnyAsync());

            var response = await Upload(token, png, Encode(SKEncodedImageFormat.Jpeg), Encode(SKEncodedImageFormat.Webp));
            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            var review = await response.Content.ReadFromJsonAsync<GuestReviewDto>();
            Assert.NotNull(review);
            Assert.Equal(comment, review.Comment);
            Assert.Equal(3, review.PhotoIds.Length);
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(path, new { rating = 1 })).StatusCode);
            var booking = await client.GetFromJsonAsync<GuestBookingDetailDto>($"/api/public/bookings/{token}");
            Assert.Equal(review.PhotoIds, booking!.ExistingReview!.PhotoIds);

            var url = photos + review.PhotoIds[0];
            using var thumb = await client.GetAsync(url + "?thumbnail=true");
            Assert.Equal("image/jpeg", thumb.Content.Headers.ContentType?.MediaType);
            Assert.True(thumb.Headers.CacheControl?.NoStore);
            using var small = SKBitmap.Decode(await thumb.Content.ReadAsByteArrayAsync());
            Assert.Equal(320, small.Width);
            using var full = SKBitmap.Decode(await client.GetByteArrayAsync(url));
            Assert.Equal(640, full.Width);

            var writers = await Task.WhenAll(Enumerable.Range(0, 2).Select(_ =>
                client.PostAsJsonAsync($"/api/public/bookings/{other}/review", new { rating = 3 })));
            Assert.Single(writers, x => x.StatusCode == HttpStatusCode.Created);
            Assert.Single(writers, x => x.StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.Conflict);
            var results = await client.GetFromJsonAsync<PropertyReviewsSummaryDto>(
                $"{list}?withPhotos=true&rating=5&roomTypeId={type}");
            Assert.Equal(2, results!.TotalReviews);
            Assert.Equal(4, results.AverageRating);
            Assert.Equal(1, results.MatchedReviews);
            Assert.Equal(review.PhotoIds, results.GalleryPhotoIds);
            Assert.Equal(review.PhotoIds, Assert.Single(results.Reviews).PhotoIds);
            Assert.Equal(type, Assert.Single(results.RoomTypes).Id);

            var scope = new MockTenantService { TenantId = tenant };
            var property = new MockPropertyService { PropertyId = branch, IsTenantWide = false };
            var moderator = new ToggleReviewVisibilityCommandHandler(ctx, scope, property);
            var hidden = await moderator.Handle(new ToggleReviewVisibilityCommand(review.Id, false), default);
            Assert.Equal(review.PhotoIds, hidden.PhotoIds);
            Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(url + "?staff=true")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(url + "?thumbnail=true")).StatusCode);
            Assert.Empty((await client.GetFromJsonAsync<PropertyReviewsSummaryDto>(list))!.GalleryPhotoIds);
            Assert.False((await client.GetAsync("/api/reviews/photos/" + review.PhotoIds[0])).IsSuccessStatusCode);
            var handler = new GetReviewPhotoQueryHandler(ctx, scope, property);
            var query = new GetReviewPhotoQuery(review.PhotoIds[0], Thumbnail: true, Staff: true);
            Assert.NotEmpty(await handler.Handle(query, default));
            property.PropertyId = Guid.NewGuid();
            await Assert.ThrowsAsync<NotFoundException>(() => handler.Handle(query, default));
            property.PropertyId = branch;
            scope.TenantId = Guid.NewGuid();
            await Assert.ThrowsAsync<NotFoundException>(() => handler.Handle(query, default));
        }
        finally
        {
            await using var cleanup = new NpgsqlCommand($"DROP SCHEMA IF EXISTS \"{schema}\" CASCADE", db);
            await cleanup.ExecuteNonQueryAsync();
        }
    }
}
