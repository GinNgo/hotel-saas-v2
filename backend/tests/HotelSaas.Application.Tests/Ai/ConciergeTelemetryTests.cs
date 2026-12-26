using System.Net;
using System.Text;
using System.Text.Json;
using HotelSaas.Application.Ai.Queries.ProcessAiConcierge;
using HotelSaas.Application.Common.Options;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.Extensions.Options;

namespace HotelSaas.Application.Tests.Ai;

/// <summary>Exercises concierge grounding and scoped telemetry through both Gemini stages.</summary>
public sealed class ConciergeTelemetryTests
{
    /// <summary>Verifies fallback model flags and usage totals reflect the stages that actually ran.</summary>
    /// <param name="validIntent">Whether the provider returns a valid structured intent.</param>
    /// <param name="replySucceeds">Whether the provider returns a usable grounded reply.</param>
    /// <param name="inputTokens">Expected combined provider input tokens.</param>
    /// <param name="outputTokens">Expected combined provider output tokens.</param>
    /// <param name="expectedCalls">Expected number of REST calls.</param>
    [Theory]
    [InlineData(true, true, 18, 8, 2)]
    [InlineData(true, false, 11, 5, 2)]
    [InlineData(false, false, 11, 5, 1)]
    public async Task Handle_RecordsActualProviderUsageAndReturnsDatabaseCards(
        bool validIntent,
        bool replySucceeds,
        int inputTokens,
        int outputTokens,
        int expectedCalls)
    {
        var tenant = new Tenant { Id = Guid.NewGuid(), Status = TenantStatus.Active };
        var property = new Property
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            Tenant = tenant,
            Name = "Fixture Hotel",
            Slug = "fixture-hotel",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true
        };
        var roomType = new RoomType
        {
            Id = Guid.NewGuid(),
            PropertyId = property.Id,
            Property = property,
            TenantId = tenant.Id,
            Name = "Fixture Suite",
            MaxOccupancy = 2,
            BasePrice = 750_000m
        };
        var room = new Room
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            Property = property,
            RoomTypeId = roomType.Id,
            RoomType = roomType,
            RoomNumber = "101"
        };
        property.RoomTypes.Add(roomType);
        property.Rooms.Add(room);
        roomType.Rooms.Add(room);

        var db = new ConciergeTestDbContext(
            properties: [property],
            roomTypes: [roomType],
            rooms: [room]);
        var user = new CurrentUserContext(new CurrentTenantService(), new CurrentPropertyService());
        user.SetUser(Guid.NewGuid(), "staff@example.test", GlobalUserRole.TenantStaff);
        user.SetMembershipContext(tenant.Id, TenantStatus.Active, null, null, StaffRole.Owner, null, true);

        const string currentTurn = "Tìm phòng cho 2 khách. Liên hệ +84 912 345 678, test.person@example.test, "
            + "CCCD 079123456789, thẻ 4111 1111 1111 1111.";
        string[] personalData = ["+84 912 345 678", "test.person@example.test", "079123456789", "4111 1111 1111 1111"];
        var callCount = 0;
        string? providerPrompt = null;
        using var httpClient = new HttpClient(new GeminiAiClientTests.StubHandler(async (request, token) =>
        {
            var content = Assert.IsAssignableFrom<HttpContent>(request.Content);
            using var payload = JsonDocument.Parse(await content.ReadAsStringAsync(token));
            var text = payload.RootElement.GetProperty("contents")[0].GetProperty("parts")[0]
                .GetProperty("text").GetString();
            Assert.NotNull(text);
            foreach (var identifier in personalData)
            {
                Assert.DoesNotContain(identifier, text, StringComparison.Ordinal);
            }

            callCount++;
            if (callCount == 1)
            {
                providerPrompt = text;
                Assert.InRange(text.Length, 1, 500);
                return GeminiResponse(validIntent ? """{"intent":"RoomSearch","guests":2}""" : "malformed intent", 11, 5);
            }

            Assert.Equal(2, callCount);
            using var grounding = JsonDocument.Parse(text);
            Assert.False(grounding.RootElement.TryGetProperty("Prompt", out _));
            var groundedRoom = Assert.Single(grounding.RootElement.GetProperty("Rooms").EnumerateArray());
            Assert.Equal(property.Name, groundedRoom.GetProperty("PropertyName").GetString());
            Assert.Equal(roomType.Name, groundedRoom.GetProperty("RoomTypeName").GetString());
            Assert.Equal(roomType.BasePrice, groundedRoom.GetProperty("NightlyPrice").GetDecimal());

            return replySucceeds
                ? GeminiResponse("Dạ, có hạng phòng phù hợp.", 7, 3)
                : new HttpResponseMessage(HttpStatusCode.InternalServerError);
        }));
        var client = new GeminiAiClient(
            Options.Create(new GeminiOptions { ApiKey = "synthetic-test-key" }), httpClient);
        var handler = new ProcessAiConciergeQueryHandler(db, user, client);

        var response = await handler.Handle(
            new ProcessAiConciergeQuery(currentTurn + " " + new string('x', 550), property.Slug),
            CancellationToken.None);

        Assert.Equal(expectedCalls, callCount);
        Assert.Equal(!replySucceeds, response.IsFallback);
        Assert.Equal(replySucceeds ? "gemini-3.5-flash-lite" : "rule-fallback", response.ModelUsed);
        var card = Assert.Single(response.RecommendedRooms);
        Assert.Equal(property.Id, card.PropertyId);
        Assert.Equal(roomType.Id, card.RoomTypeId);
        Assert.Equal(roomType.BasePrice, card.NightlyPrice);

        var log = Assert.IsType<AiUsageLog>(db.UsageLog);
        Assert.Equal(tenant.Id, log.TenantId);
        Assert.Equal(user.UserId, log.UserId);
        Assert.Equal("Concierge", log.Feature);
        Assert.Equal(providerPrompt, log.Prompt);
        Assert.Equal(response.ModelUsed, log.ModelUsed);
        Assert.Equal(replySucceeds, log.IsSuccess);
        Assert.Equal(inputTokens, log.InputTokens);
        Assert.Equal(outputTokens, log.OutputTokens);
        Assert.True(log.DurationMs >= 0);
    }

    /// <summary>Creates a synthetic Gemini candidate with provider-reported usage metadata.</summary>
    /// <param name="text">The candidate text to return.</param>
    /// <param name="inputTokens">The simulated input token count.</param>
    /// <param name="outputTokens">The simulated output token count.</param>
    /// <returns>An HTTP 200 response for the in-process client.</returns>
    private static HttpResponseMessage GeminiResponse(string text, int inputTokens, int outputTokens)
    {
        var payload = JsonSerializer.Serialize(new
        {
            candidates = new[] { new { content = new { parts = new[] { new { text } } } } },
            usageMetadata = new { promptTokenCount = inputTokens, candidatesTokenCount = outputTokens }
        });
        return new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(payload, Encoding.UTF8, "application/json")
        };
    }
}
