using HotelSaas.Application.RoomTypes.Commands.CreateRoomType;
using HotelSaas.Application.RoomTypes.Commands.UpdateRoomType;

namespace HotelSaas.Application.Tests;

public sealed class RoomTypeValidationRegressionTests
{
    [Theory]
    [InlineData("DLX-Q1", true)]
    [InlineData("STD-Q1", true)]
    [InlineData("QA_1-Q1", true)]
    [InlineData("ABCDEFGHIJKLMNOPQRST", true)]
    [InlineData("ABCDEFGHIJKLMNOPQRSTU", false)]
    [InlineData("QA@TEST", false)]
    [InlineData(" dlx-q1 ", true)]
    [InlineData("QA--TEST", false)]
    [InlineData("-DLX", false)]
    [InlineData("DLX-", false)]
    [InlineData("DL X", false)]
    [InlineData("   ", false)]
    public void CreateAndUpdateApplySameCodeRules(string code, bool valid)
    {
        var create = new CreateRoomTypeCommand("Deluxe", code, null, 800000, 2, null, null, null);
        var update = new UpdateRoomTypeCommand(Guid.NewGuid(), "Deluxe", code, null, 800000, 2, null, null, null);

        Assert.Equal(valid, new CreateRoomTypeCommandValidator().Validate(create).IsValid);
        Assert.Equal(valid, new UpdateRoomTypeCommandValidator().Validate(update).IsValid);
    }
}
