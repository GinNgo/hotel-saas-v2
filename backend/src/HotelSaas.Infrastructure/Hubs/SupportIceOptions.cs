using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.SignalR;

namespace HotelSaas.Infrastructure.Hubs;

public sealed record SupportIceServer(string[] Urls, string? Username = null, string? Credential = null);
public sealed record SupportIceConfiguration(SupportIceServer[] IceServers, string IceTransportPolicy);

/// <summary>Operator-controlled STUN and coturn REST configuration. SharedSecret stays on the server.</summary>
public sealed class SupportIceOptions
{
    public string[] Urls { get; set; } = [];
    public string? SharedSecret { get; set; }
    public int TtlSeconds { get; set; } = 600;
    public bool RelayOnly { get; set; }

    public SupportIceConfiguration Issue(DateTimeOffset now)
    {
        var servers = new List<SupportIceServer>();
        var stun = Urls.Where(url => Valid(url, "stun:")).ToArray();
        var turn = Urls.Where(url => Valid(url, "turn:") || Valid(url, "turns:")).ToArray();
        if (stun.Length + turn.Length != Urls.Length || RelayOnly && turn.Length == 0)
            throw new HubException("ERR_SUPPORT_ICE_CONFIG");
        if (!RelayOnly && stun.Length > 0) servers.Add(new(stun));
        if (turn.Length > 0)
        {
            if (string.IsNullOrWhiteSpace(SharedSecret) || TtlSeconds is < 60 or > 3600)
                throw new HubException("ERR_SUPPORT_ICE_CONFIG");
            var username = $"{now.AddSeconds(TtlSeconds).ToUnixTimeSeconds()}:{Guid.NewGuid():N}";
            // coturn REST requires HMAC-SHA1 over the temporary username.
            var mac = HMACSHA1.HashData(Encoding.UTF8.GetBytes(SharedSecret), Encoding.UTF8.GetBytes(username));
            servers.Add(new(turn, username, Convert.ToBase64String(mac)));
        }
        return new(servers.ToArray(), RelayOnly ? "relay" : "all");
    }

    private static bool Valid(string url, string scheme) =>
        !string.IsNullOrWhiteSpace(url) && url.StartsWith(scheme, StringComparison.OrdinalIgnoreCase)
        && url.Length > scheme.Length && !url.Contains('@') && !url.Any(char.IsWhiteSpace);
}
