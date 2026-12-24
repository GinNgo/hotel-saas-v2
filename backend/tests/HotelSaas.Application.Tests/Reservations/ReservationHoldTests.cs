using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests.Reservations;

public sealed class ReservationHoldTests
{
    [Theory]
    [InlineData("2026-12-24T10:00:00Z")]
    [InlineData("2026-12-24T10:00:00+00:00")]
    [InlineData("2026-12-24T17:00:00+07:00")]
    [InlineData("2026-12-24T10:00:00")]
    public void Snapshot_PreservesTheInstantAcrossHoldDeadlineEncodings(string value)
    {
        var snapshot = ReservationSnapshotHelper.TryDeserialize(
            $$"""{"IsOnlineHold":true,"HoldExpiresAtUtc":"{{value}}"}""");
        Assert.Equal(DateTimeKind.Utc, snapshot?.HoldExpiresAtUtc?.Kind);
        Assert.Equal(new DateTime(2026, 12, 24, 10, 0, 0, DateTimeKind.Utc), snapshot!.HoldExpiresAtUtc);
    }

    [Fact]
    public void OnlyPendingOnlineHoldsExpire_AtOrAfterDeadlineOrWithMissingExpiry()
    {
        var now = new DateTime(2026, 12, 24, 10, 0, 0, DateTimeKind.Utc);
        var pending = new ReservationDto { Status = ReservationStatus.PendingPayment };
        Assert.False(pending.IsHoldExpired);
        var online = pending with { HoldEvaluatedAtUtc = now };
        Assert.True(online.IsHoldExpired);
        Assert.True((online with { HoldExpiresAtUtc = now }).IsHoldExpired);
        Assert.True((online with { HoldExpiresAtUtc = now.AddSeconds(-1) }).IsHoldExpired);
        Assert.False((online with { HoldExpiresAtUtc = now.AddSeconds(1) }).IsHoldExpired);
        Assert.False((online with { HoldExpiresAtUtc = now, Status = ReservationStatus.Confirmed }).IsHoldExpired);
    }
}
