using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.RoomTypes.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SkiaSharp;

namespace HotelSaas.WebApi.Tests;

public sealed partial class P5_GuestBookingHttpPipelineTests
{
    [Fact]
    public async Task RoomTypeGalleryRoundTrip()
    {
        var connection = GetConnectionString();
        ValidateTestDatabaseTarget(connection);
        var schema = $"room_gallery_{Guid.NewGuid():N}";
        await using var db = new NpgsqlConnection(connection);
        await db.OpenAsync();
        await using var create = new NpgsqlCommand($"CREATE SCHEMA \"{schema}\"", db);
        await create.ExecuteNonQueryAsync();
        try
        {
            var tenant = Guid.NewGuid();
            var branch = Guid.NewGuid();
            var slug = $"hotel-{branch:N}";
            await using var ctx = CreateSeedDbContext(connection, schema, tenant);
            await ctx.Database.MigrateAsync();
            var hotel = new Property
            {
                Id = branch, TenantId = tenant, Name = "Hotel", Code = "RV", Slug = slug,
                Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true
            };
            ctx.Tenants.Add(new Tenant { Id = tenant, Name = "Hotel", Code = "GHG", Slug = slug, Status = TenantStatus.Active });
            ctx.Properties.Add(hotel);
            var staffId = Guid.NewGuid();
            var role = Guid.NewGuid();
            var function = Guid.NewGuid();
            var password = "Test_" + Guid.NewGuid().ToString("N") + "!";
            const string staffEmail = "photo@hotel.com";
            ctx.Users.Add(new User
            {
                Id = staffId, Username = "photo_staff", Email = staffEmail, FullName = "Photographer",
                PasswordHash = new PasswordHasherService().Hash(password),
                GlobalRole = GlobalUserRole.Customer, IsActive = true
            });
            ctx.PermissionFunctions.Add(new PermissionFunction
            {
                Id = function, Code = "ROOM_TYPES", Name = "Rooms", ModuleCode = "ROOM_TYPES",
                SupportedActionMask = 127, IsActive = true
            });
            ctx.AccessRoles.Add(new AccessRole { Id = role, TenantId = tenant, Name = "Admin", Code = "ADMIN" });
            ctx.RolePermissions.Add(new RolePermission { RoleId = role, FunctionId = function, ActionMask = 127 });
            ctx.TenantStaffMembers.Add(new TenantStaff
            {
                Id = Guid.NewGuid(), TenantId = tenant, UserId = staffId, RoleId = role,
                PropertyId = branch, StaffRole = StaffRole.Manager, IsActive = true
            });
            var demo = new RoomType
            {
                Id = Guid.NewGuid(), TenantId = tenant, PropertyId = branch, Name = "Demo", Code = "DEMO",
                BasePrice = 500000m, MaxOccupancy = 2, ImageUrl = "/images/dalat-pine-resort.png"
            };
            ctx.RoomTypes.Add(demo);
            await ctx.SaveChangesAsync();
            await SeedCatalogImageBackfill.BackfillMissingImagesAsync(ctx, includeDemoGalleries: true);
            Assert.Equal("/images/dalat-pine-resort.png", demo.ImageUrl);
            Assert.Equal(2, demo.AdditionalImageUrls!.Length);
            var before = demo.AdditionalImageUrls.ToArray();
            await SeedCatalogImageBackfill.BackfillMissingImagesAsync(ctx, includeDemoGalleries: true);
            Assert.Equal(before, demo.AdditionalImageUrls);
            await using var factory = new GuestBookingWebApplicationFactory(connection, schema);
            using var client = factory.CreateClient();
            using var guest = factory.CreateClient();
            var token = await AuthenticateStaffAsync(client, staffEmail, password, branch);
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            client.DefaultRequestHeaders.Add("X-Property-Id", branch.ToString());
            using var image = new SKBitmap(48, 32);
            byte[] Encode(SKColor color)
            {
                image.Erase(color);
                using var data = image.Encode(SKEncodedImageFormat.Png, 90);
                return data.ToArray();
            }
            const string path = "/api/room-types";
            var link = "https://example.test/photo.jpg";
            object Payload(Guid id, params string[] images) => new
            {
                id, name = "Deluxe", code = "DLX", basePrice = 800000, maxOccupancy = 2, images
            };
            async Task<HttpResponseMessage> Upload(Guid id, byte[] second)
            {
                using var body = new MultipartFormDataContent();
                body.Add(new StringContent(JsonSerializer.Serialize(Payload(id, "upload:0", link, "upload:1"))), "room");
                body.Add(new ByteArrayContent(Encode(SKColors.Coral)), "photos", "room.png");
                body.Add(new ByteArrayContent(second), "photos", "bath.png");
                return id == Guid.Empty
                    ? await client.PostAsync(path + "/with-photos", body)
                    : await client.PutAsync($"{path}/{id}/with-photos", body);
            }

            var createRoom = await Upload(Guid.Empty, Encode(SKColors.Blue));
            Assert.Equal(HttpStatusCode.Created, createRoom.StatusCode);
            var room = (await createRoom.Content.ReadFromJsonAsync<RoomTypeDto>())!;
            var first = room.Images![0];
            var last = room.Images[2];
            var uri = $"{path}/{room.Id}";
            Assert.NotEqual(first, last);
            Assert.Equal(first, room.ImageUrl);
            Assert.Equal(link, room.Images[1]);
            var publicUri = $"/api/public/properties/{slug}";
            var catalogue = (await guest.GetFromJsonAsync<PublicRoomTypeDto[]>(publicUri + "/room-types"))!;
            Assert.Equal(room.Images, catalogue.Single(r => r.Id == room.Id).Images);
            var details = (await guest.GetFromJsonAsync<PublicPropertyDto>(publicUri))!;
            Assert.Contains(last, details.GalleryUrls);
            Assert.True(details.HasRoomGallery);
            Assert.Equal("image/jpeg", (await guest.GetAsync(first)).Content.Headers.ContentType?.MediaType);
            Assert.Equal(HttpStatusCode.BadRequest, (await Upload(room.Id, [1, 2, 3])).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(uri, Payload(room.Id, link, link))).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(uri, Payload(room.Id, "javascript:test"))).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(uri, Payload(room.Id,
                Enumerable.Range(1, 6).Select(n => link + n).ToArray()))).StatusCode);
            Assert.Equal(room.Images, (await client.GetFromJsonAsync<RoomTypeDto>(uri))!.Images);
            Assert.Equal(2, await ctx.RoomTypePhotos.CountAsync());
            var reorder = await client.PutAsJsonAsync(uri, Payload(room.Id, last, link));
            reorder.EnsureSuccessStatusCode();
            Assert.Equal(last, (await client.GetFromJsonAsync<RoomTypeDto>(uri))!.ImageUrl);
            Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync(first)).StatusCode);
            Assert.Single(await ctx.RoomTypePhotos.ToListAsync());
            hotel.IsPublished = false;
            await ctx.SaveChangesAsync();
            Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync(last)).StatusCode);
            var staffUrl = path + "/photos/" + last.Split('/').Last();
            Assert.True((await client.GetAsync(staffUrl)).IsSuccessStatusCode);
            Assert.False((await guest.GetAsync(staffUrl)).IsSuccessStatusCode);
            (await client.PutAsJsonAsync(uri, Payload(room.Id))).EnsureSuccessStatusCode();
            Assert.Empty(await ctx.RoomTypePhotos.ToListAsync());
            await SeedCatalogImageBackfill.BackfillMissingImagesAsync(ctx, includeDemoGalleries: true);
            Assert.Null((await client.GetFromJsonAsync<RoomTypeDto>(uri))!.ImageUrl);
        }
        finally
        {
            await using var cleanup = new NpgsqlCommand($"DROP SCHEMA IF EXISTS \"{schema}\" CASCADE", db);
            await cleanup.ExecuteNonQueryAsync();
        }
    }
}
