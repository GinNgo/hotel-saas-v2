using HotelSaas.Application.Ai.Common;
using HotelSaas.Application.Ai.DTOs;
using HotelSaas.Application.Ai.Queries.ProcessAiChat;
using HotelSaas.Application.Ai.Queries.ProcessAiConcierge;
using HotelSaas.Application.Common.Models;
using HotelSaas.Infrastructure.Services;
using MediatR;

namespace HotelSaas.Application.Tests.Ai;

public sealed partial class AiGroundingAndSmartSearchTests
{
    private static readonly LocationLookupService TravelLocations = new();

    private static ProcessAiChatQueryHandler TravelChat(bool images = true, bool chat = true)
    {
        var options = Microsoft.Extensions.Options.Options.Create(new ExperienceOptions { Chat = chat, Images = images });
        var concierge = new ProcessAiConciergeQueryHandler(
            new ConciergeTestDbContext(), CreateConciergeUser(), locationService: TravelLocations, features: options);
        return new ProcessAiChatQueryHandler(new ConciergeSender(concierge), TravelLocations, options);
    }

    [Theory]
    [InlineData("Lần trước mình ở đâu?")]
    [InlineData("Mình đã đặt chỗ nào sắp tới?")]
    [InlineData("Tôi đã hỏi gì về Hội An?")]
    public async Task PublicChatRequiresSignInForAccountQuestions(string question)
    {
        var reply = await TravelChat().Handle(new(question), default);
        Assert.Equal("sign-in-required", reply.ModelUsed);
        Assert.Contains("đăng nhập", reply.Text);
        Assert.Empty(reply.RecommendedRooms);
        Assert.Empty(reply.GroundingChunks);
        Assert.Empty(reply.DestinationImages);
        var disabled = await TravelChat(chat: false).Handle(new(question), default);
        Assert.Equal("account-help", disabled.ModelUsed);
        Assert.DoesNotContain("đăng nhập", disabled.Text);
    }

    [Theory]
    [InlineData("Chào bạn! 👋")]
    [InlineData("Bạn là ai?")]
    [InlineData("ban la ai vay")]
    [InlineData("Chào, bạn là ai nhỉ?")]
    [InlineData("Bạn tên gì?")]
    [InlineData("Bạn làm được gì?")]
    [InlineData("XIN CHAO")]
    [InlineData("Hello LuxeStay!")]
    [InlineData("Cảm ơn bạn")]
    public async Task SmallTalkDoesNotEmitRoomsMapsImagesOrLocation(string message)
    {
        var response = await TravelChat().Handle(new(message,
            [SearchTurn("user", "Tìm phòng ở Mỹ Khê")],
            new AiChatLocation { Latitude = 16.06, Longitude = 108.24 }), default);
        Assert.Equal("local-catalog", response.ModelUsed);
        Assert.False(response.IsFallback);
        Assert.InRange(response.Text.Length, 1, 80);
        Assert.Empty(response.RecommendedRooms);
        Assert.Empty(response.GroundingChunks);
        Assert.Empty(response.DestinationImages);
        Assert.Null(response.ExtractedFilters.ProvinceCode);
    }

    [Fact]
    public async Task IdentityAnswersAreShortAndDoNotInterceptBookingQuestions()
    {
        var reply = await TravelChat().Handle(new("Bạn là ai?"), default);
        Assert.Contains("trợ lý AI của LuxeStay", reply.Text);
        Assert.False(DestinationAdvice.IsSmallTalk("Chào bạn, tìm phòng ở Đà Nẵng"));
        Assert.False(DestinationAdvice.IsSmallTalk("Bạn là ai? Tôi muốn tìm phòng cho hai người."));
    }

    [Theory]
    [InlineData("Ở Đà Nẵng nên đi biển nào?")]
    [InlineData("o da nang nen di bien nao?")]
    [InlineData("Cho mình xem ảnh Mỹ Khê nhé")]
    public async Task SightseeingUsesCatalogMapAndIllustrationAndRetainsNearbyLandmark(string question)
    {
        var handler = TravelChat();
        var response = await handler.Handle(new(question), default);
        Assert.Contains("Mỹ Khê", response.Text);
        Assert.Empty(response.RecommendedRooms);
        var image = Assert.Single(response.DestinationImages);
        Assert.Equal("bai-bien-my-khe", image.Slug);
        Assert.Equal("/images/danang-ocean-suites.webp", image.Url);
        Assert.True(image.Illustrative);
        Assert.Contains("Mỹ Khê", image.Alt);
        Assert.Equal("LuxeStay", image.Source);
        Assert.Equal("https://www.google.com/maps/search/?api=1&query=16.0601,108.2464",
            Assert.Single(response.GroundingChunks).Maps!.Uri);

        AiChatHistoryMessage[] history = [SearchTurn("user", question), SearchTurn("assistant", "Tìm khách sạn ở Hà Nội")];
        var nearby = await handler.Handle(new("Có phòng nào gần đó?", history), default);
        Assert.Equal(image.Slug, nearby.ExtractedFilters.LandmarkSlug);
        Assert.Equal(3000, nearby.ExtractedFilters.MaxDistanceMeters);
        Assert.Empty(nearby.DestinationImages);
        Assert.True(nearby.IsFallback);
        var changed = await handler.Handle(new("Còn phòng tại Hội An thì sao?", history), default);
        Assert.Equal("pho-co-hoi-an", changed.ExtractedFilters.LandmarkSlug);
        Assert.Empty(changed.DestinationImages);
    }

    [Fact]
    public async Task FollowUpReturnsNearbyVerifiedRoomsAndKeepsTheLandmarkForTheBudgetTurn()
    {
        var nearby = CreateProperty("my-khe-nearby");
        nearby.City = "Đà Nẵng";
        nearby.Latitude = 16.061;
        nearby.Longitude = 108.247;
        var distant = CreateProperty("far-away");
        distant.City = nearby.City;
        distant.Latitude = 16.05;
        distant.Longitude = 108.11;
        var types = new[] { CreateRoomType(nearby), CreateRoomType(distant) };
        var handler = new ProcessAiConciergeQueryHandler(
            new ConciergeTestDbContext([nearby, distant], types, types.Select(CreateRoom)),
            CreateConciergeUser(), locationService: TravelLocations);
        var history = new List<AiChatHistoryMessage>
        {
            SearchTurn("user", "Đà Nẵng có biển nào đẹp?"),
            SearchTurn("assistant", "Bạn thử ghé Mỹ Khê.")
        };
        const string query = "Có phòng nào gần đó cho 2 người?";
        var response = await handler.Handle(new(query, History: history), default);
        var room = Assert.Single(response.RecommendedRooms);
        Assert.Equal(nearby.Id, room.PropertyId);
        Assert.Equal(types[0].ImageUrl, room.ImageUrl);
        history.Add(SearchTurn("user", query));
        var budget = await handler.Handle(new("Dưới 350 nghìn", History: history), default);
        Assert.Empty(budget.RecommendedRooms);
        Assert.Equal("bai-bien-my-khe", budget.ExtractedFilters.LandmarkSlug);
        Assert.Equal(2, budget.ExtractedFilters.MinGuests);
    }

    [Fact]
    public async Task MixedRequestsDoNotShortCircuitBookingOrPolicyQueries()
    {
        var chat = TravelChat();
        var rooms = await chat.Handle(new("Chào bạn, tìm phòng ở Huế"), default);
        Assert.Equal("46", rooms.ExtractedFilters.ProvinceCode);
        Assert.True(rooms.IsFallback);
        Assert.Empty(rooms.DestinationImages);
        var policy = await chat.Handle(new("Chào bạn, chính sách trả phòng ở Mỹ Khê thế nào?"), default);
        Assert.Contains("trả phòng", policy.Text);
        Assert.Empty(policy.DestinationImages);
    }

    [Fact]
    public async Task OptionalImagesNeverSubstituteAnUnrelatedCityOrProviderUrl()
    {
        var chat = TravelChat();
        var missing = await chat.Handle(new("Hội An có gì để tham quan? https://example.org/photo.jpg"), default);
        Assert.Contains("Hội An", missing.Text);
        Assert.DoesNotContain("example.org", missing.Text);
        Assert.Empty(missing.DestinationImages);
        var disabled = await TravelChat(images: false).Handle(new("Cho mình xem ảnh Mỹ Khê"), default);
        Assert.Empty(disabled.DestinationImages);
        Assert.Single(disabled.GroundingChunks);
        var legacy = await TravelChat(chat: false).Handle(new("Chào bạn"), default);
        Assert.Equal("rule-fallback", legacy.ModelUsed);
    }

    private sealed class ConciergeSender(ProcessAiConciergeQueryHandler handler) : ISender
    {
        public async Task<TResponse> Send<TResponse>(IRequest<TResponse> request, CancellationToken cancellationToken = default) =>
            (TResponse)(object)await handler.Handle(Assert.IsType<ProcessAiConciergeQuery>(request), cancellationToken);

        public Task Send<TRequest>(TRequest request, CancellationToken cancellationToken = default) where TRequest : IRequest =>
            throw new NotSupportedException();
        public Task<object?> Send(object request, CancellationToken cancellationToken = default) => throw new NotSupportedException();
        public IAsyncEnumerable<TResponse> CreateStream<TResponse>(IStreamRequest<TResponse> request, CancellationToken cancellationToken = default) =>
            throw new NotSupportedException();
        public IAsyncEnumerable<object?> CreateStream(object request, CancellationToken cancellationToken = default) =>
            throw new NotSupportedException();
    }
}
