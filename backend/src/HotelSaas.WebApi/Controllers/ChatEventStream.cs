using System.Text.Json;
using System.Text.RegularExpressions;
using HotelSaas.Application.Ai.DTOs;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace HotelSaas.WebApi.Controllers;

/// <summary>Streams text only. The final event supplies the authoritative answer and verified cards.</summary>
internal sealed class ChatEventStream(HttpResponse response, CancellationToken cancellationToken)
{
    private readonly JsonSerializerOptions _json = response.HttpContext.RequestServices
        .GetRequiredService<IOptions<JsonOptions>>().Value.JsonSerializerOptions;
    private bool _started;

    internal static bool Requested(HttpContext? context) =>
        context?.Request.GetTypedHeaders().Accept?.Any(value =>
            value.MediaType.Equals("text/event-stream", StringComparison.OrdinalIgnoreCase) && value.Quality != 0) == true;

    internal Task SendDeltaAsync(string delta) => WriteAsync("delta", delta);

    internal async Task<EmptyResult> CompleteAsync(AiChatResponse reply)
    {
        if (!_started)
        {
            // Local answers and committed history have no live provider tokens.
            foreach (Match phrase in Regex.Matches(reply.Text, @"(?:\S+\s*){1,4}"))
            {
                if (_started) await Task.Delay(55, cancellationToken);
                await SendDeltaAsync(phrase.Value);
            }
        }
        await WriteAsync("done", reply);
        return new EmptyResult();
    }

    private async Task WriteAsync(string name, object data)
    {
        if (!_started)
        {
            response.HttpContext.Features.Get<IHttpResponseBodyFeature>()?.DisableBuffering();
            response.ContentType = "text/event-stream";
            response.Headers.CacheControl = "no-store, no-transform";
            response.Headers["X-Accel-Buffering"] = "no";
            _started = true;
        }
        await response.WriteAsync($"event: {name}\ndata: {JsonSerializer.Serialize(data, _json)}\n\n", cancellationToken);
        await response.Body.FlushAsync(cancellationToken);
    }
}
