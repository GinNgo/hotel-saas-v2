using HotelSaas.Application.Ai.DTOs;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Guest.Conversations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HotelSaas.WebApi.Controllers;

[ApiController]
[Route("api/guest/conversations")]
[Authorize]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class GuestConversationsController : BaseApiController
{
    public sealed record MessageBody(Guid ClientMessageId, string Message, AiChatLocation? Location = null);

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<ConversationSummary>>>> List(CancellationToken ct) =>
        OkResponse(await Mediator.Send(new GetGuestConversationsQuery(), ct));

    [HttpPost]
    [EnableRateLimiting("ai-chat")]
    public async Task<ActionResult<ApiResponse<ConversationSummary>>> Start(
        [FromBody] StartGuestConversationCommand command, CancellationToken ct) =>
        OkResponse(await Mediator.Send(command, ct));

    [HttpGet("{id:guid}/messages")]
    public async Task<ActionResult<ApiResponse<List<ConversationMessage>>>> Read(Guid id, CancellationToken ct) =>
        OkResponse(await Mediator.Send(new GetGuestMessagesQuery(id), ct));

    [HttpPost("{id:guid}/messages")]
    [EnableRateLimiting("ai-chat")]
    [Produces("application/json", "text/event-stream")]
    public async Task<ActionResult<ApiResponse<AiChatResponse>>> Send(Guid id, [FromBody] MessageBody body, CancellationToken ct)
    {
        var reply = await Mediator.Send(new SendGuestMessageCommand(id, body.ClientMessageId, body.Message, body.Location), ct);
        // Saved turns must pass the final ownership and revision checks before any text is released.
        if (ChatEventStream.Requested(HttpContext))
        {
            return await new ChatEventStream(Response, ct).CompleteAsync(reply);
        }
        return OkResponse(reply);
    }

    [HttpDelete("{id:guid}")]
    public async Task<ActionResult<ApiResponse<bool>>> Delete(Guid id, CancellationToken ct) =>
        OkResponse(await Mediator.Send(new DeleteGuestConversationCommand(id), ct));
}
