using HotelSaas.Application.Common.Models;
using HotelSaas.WebApi.Middleware;

namespace HotelSaas.WebApi.Tests;

public sealed class ExperienceSafetyTests
{
    [Theory]
    [InlineData("/api/guest/conversations")]
    [InlineData("/API/Guest/Conversations/123/messages")]
    [InlineData("/api/support/tickets/123/messages")]
    [InlineData("/api/support/ice")]
    [InlineData("/api/ai/chat")]
    [InlineData("/api/ai/concierge")]
    [InlineData("/hubs/support")]
    public void Private_assistance_never_participates_in_payload_capture(string path)
    {
        Assert.False(CorrelationAndStructuredLogMiddleware.IsPayloadCaptureEligiblePath(path));
    }

    [Fact]
    public void Rollback_preserves_independent_features()
    {
        var options = new ExperienceOptions { Voice = false, Images = false };
        options.ApplyDependencies();
        Assert.True(options.History && options.Support && options.Handover);
        Assert.False(options.Voice || options.Images);
        options.Chat = options.Support = false;
        options.ApplyDependencies();
        Assert.False(options.History || options.Handover || options.Images || options.Voice);
    }
}
