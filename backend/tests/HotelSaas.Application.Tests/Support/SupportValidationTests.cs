using HotelSaas.Application.Support;

namespace HotelSaas.Application.Tests.Support;

public sealed class SupportValidationTests
{
    [Fact]
    public void Creation_requires_plain_storable_content_and_an_idempotency_key()
    {
        var validator = new CreateSupportTicketValidator();
        var valid = new CreateSupportTicket(new string('A', 150), new string('B', 2000), Guid.NewGuid());
        Assert.True(validator.Validate(valid).IsValid);
        Assert.False(validator.Validate(valid with { Subject = valid.Subject + "A" }).IsValid);
        Assert.False(validator.Validate(valid with { Subject = "  " }).IsValid);
        Assert.False(validator.Validate(valid with { Content = valid.Content + "B" }).IsValid);
        Assert.False(validator.Validate(valid with { Content = "a\0b" }).IsValid);
        Assert.False(validator.Validate(valid with { ClientMessageId = Guid.Empty }).IsValid);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("a\0b")]
    public void Posts_reject_unsupported_content(string content)
    {
        var request = new PostSupportMessage(Guid.NewGuid(), content, Guid.NewGuid());
        Assert.False(new PostSupportMessageValidator().Validate(request).IsValid);
    }

    [Theory]
    [InlineData(SupportAction.Answer)]
    [InlineData(SupportAction.Busy)]
    [InlineData(SupportAction.Cancel)]
    [InlineData(SupportAction.Hangup)]
    [InlineData(SupportAction.Timeout)]
    public void Call_transitions_require_device_call_and_version(SupportAction action)
    {
        var validator = new ChangeSupportTicketValidator();
        var valid = new ChangeSupportTicket(Guid.NewGuid(), 1, action, DeviceId: Guid.NewGuid(), CallId: Guid.NewGuid());
        Assert.True(validator.Validate(valid).IsValid);
        Assert.False(validator.Validate(valid with { ExpectedVersion = 0 }).IsValid);
        Assert.False(validator.Validate(valid with { DeviceId = null }).IsValid);
        Assert.False(validator.Validate(valid with { DeviceId = Guid.Empty }).IsValid);
        Assert.False(validator.Validate(valid with { CallId = null }).IsValid);
        Assert.False(validator.Validate(valid with { CallId = Guid.Empty }).IsValid);
    }

    [Fact]
    public void A_handover_requires_an_explicit_staff_account()
    {
        var validator = new ChangeSupportTicketValidator();
        var request = new ChangeSupportTicket(Guid.NewGuid(), 1, SupportAction.Handover);
        Assert.False(validator.Validate(request).IsValid);
        Assert.False(validator.Validate(request with { ToStaffId = Guid.Empty }).IsValid);
        Assert.True(validator.Validate(request with { ToStaffId = Guid.NewGuid() }).IsValid);
    }
}
