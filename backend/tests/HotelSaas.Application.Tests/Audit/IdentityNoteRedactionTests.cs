using System.Text.Json;
using HotelSaas.Application.AuditLogs.Services;
using HotelSaas.Application.Common;
using Xunit;

namespace HotelSaas.Application.Tests.Audit;

public class IdentityNoteRedactionTests
{
    [Theory]
    [InlineData("[CCCD/Passport: 079123456789 | Quốc tịch: Việt Nam] Phòng yên tĩnh", "[ID: ***| Quốc tịch: Việt Nam] Phòng yên tĩnh")]
    [InlineData("[CCCD / Hộ chiếu: AB123456] Tầng cao", "[ID: ***] Tầng cao")]
    [InlineData("Liên hệ 0912345678", "Liên hệ 0912345678")]
    [InlineData("Đã kiểm tra CCCD", "Đã kiểm tra CCCD")]
    [InlineData(null, null)]
    public void RetainsUnrelatedNotes(string? input, string? expected)
    {
        Assert.Equal(expected, IdentityNoteRedactor.Redact(input));
        Assert.Equal(expected, IdentityNoteRedactor.Redact(expected));
    }

    [Fact]
    public void LegacySnapshotDoesNotLeakIntoAuditDetailOrSummary()
    {
        var snapshot = JsonSerializer.Serialize(new { CustomerNotes = "[CCCD/Passport: AB123456 | Name: Test] Floor 5" });
        var payload = JsonSerializer.Serialize(new { Notes = snapshot });
        var safe = AuditPayloadSanitizer.SanitizeAndSummarize("Update", "Reservation", payload, payload);
        var result = JsonSerializer.Serialize(safe);
        Assert.DoesNotContain("AB123456", result);
        Assert.Contains("Floor 5", result);
        using var sanitized = JsonDocument.Parse(IdentityNoteRedactor.Redact(snapshot));
        Assert.DoesNotContain("AB123456", sanitized.RootElement.GetProperty("CustomerNotes").GetString()!);
    }
}
