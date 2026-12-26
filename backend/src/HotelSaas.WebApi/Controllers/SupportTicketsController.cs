using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Support;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelSaas.WebApi.Controllers;

/// <summary>Authenticated operational support. These endpoints never create diagnostic support grants.</summary>
[ApiController]
[Authorize]
[Route("api/support/tickets")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class SupportTicketsController(ISender sender) : ControllerBase
{
    public sealed record VersionBody(int ExpectedVersion);
    public sealed record TransferBody(int ExpectedVersion, Guid ToStaffId);
    public sealed record ScheduleBody(int ExpectedVersion, DateTimeOffset StartsAt, DateTimeOffset EndsAt);
    public sealed record MessageBody(string Content, Guid ClientMessageId);
    public sealed record ReadBody(Guid MessageId);
    public sealed record CallBody(int ExpectedVersion, Guid DeviceId, Guid? CallbackId);

    private async Task<ApiResponse<T>> Send<T>(IRequest<T> request, CancellationToken ct)
        => ApiResponse.Ok(await sender.Send(request, ct));

    [HttpGet]
    public Task<ApiResponse<SupportTicketDto[]>> List(CancellationToken ct) => Send(new ListSupportTickets(), ct);

    [HttpGet("attention-count")]
    public Task<ApiResponse<int>> AttentionCount(CancellationToken ct) => Send(new GetSupportAttentionCount(), ct);

    [HttpGet("{id:guid}")]
    public Task<ApiResponse<SupportTicketDto>> Get(Guid id, CancellationToken ct) => Send(new GetSupportTicket(id), ct);

    [HttpPost]
    public Task<ApiResponse<SupportTicketDto>> Create(CreateSupportTicket body, CancellationToken ct) => Send(body, ct);

    [HttpPost("{id:guid}/claim")]
    public Task<ApiResponse<SupportTicketDto>> Claim(Guid id, VersionBody body, CancellationToken ct)
        => Send(new ChangeSupportTicket(id, body.ExpectedVersion, SupportAction.Claim), ct);

    [HttpGet("{id:guid}/staff")]
    public Task<ApiResponse<SupportAgent[]>> Staff(Guid id, CancellationToken ct) => Send(new GetSupportStaff(id), ct);

    [HttpPost("{id:guid}/handover")]
    public Task<ApiResponse<SupportTicketDto>> Handover(Guid id, TransferBody body, CancellationToken ct)
        => Send(new ChangeSupportTicket(id, body.ExpectedVersion, SupportAction.Handover, ToStaffId: body.ToStaffId), ct);

    [HttpGet("{id:guid}/messages")]
    public Task<ApiResponse<SupportMessageDto[]>> Messages(Guid id, [FromQuery] Guid? afterId, CancellationToken ct)
        => Send(new GetSupportMessages(id, afterId), ct);

    [HttpPost("{id:guid}/messages")]
    public Task<ApiResponse<SupportMessageDto>> Post(Guid id, MessageBody body, CancellationToken ct)
        => Send(new PostSupportMessage(id, body.Content, body.ClientMessageId), ct);

    [HttpPost("{id:guid}/read")]
    public Task<ApiResponse<SupportTicketDto>> Read(Guid id, ReadBody body, CancellationToken ct)
        => Send(new ReadSupportMessages(id, body.MessageId), ct);

    [HttpPost("{id:guid}/callback")]
    public Task<ApiResponse<SupportTicketDto>> Schedule(Guid id, ScheduleBody body, CancellationToken ct)
        => Send(new ChangeSupportTicket(id, body.ExpectedVersion, SupportAction.Schedule,
            StartsAt: body.StartsAt, EndsAt: body.EndsAt), ct);

    [HttpPost("{id:guid}/callback/confirm")]
    public Task<ApiResponse<SupportTicketDto>> Confirm(Guid id, VersionBody body, CancellationToken ct)
        => Send(new ChangeSupportTicket(id, body.ExpectedVersion, SupportAction.Confirm), ct);

    [HttpPost("{id:guid}/callback/cancel")]
    public Task<ApiResponse<SupportTicketDto>> Cancel(Guid id, VersionBody body, CancellationToken ct)
        => Send(new ChangeSupportTicket(id, body.ExpectedVersion, SupportAction.CancelCallback), ct);

    [HttpPost("{id:guid}/calls")]
    public Task<ApiResponse<SupportTicketDto>> Dial(Guid id, CallBody body, CancellationToken ct)
        => Send(new ChangeSupportTicket(id, body.ExpectedVersion, SupportAction.Dial,
            DeviceId: body.DeviceId, CallbackId: body.CallbackId), ct);

    [HttpGet("{id:guid}/calls/{callId:guid}")]
    public Task<ApiResponse<SupportCallDto>> Call(Guid id, Guid callId, CancellationToken ct)
        => Send(new GetSupportCall(id, callId), ct);

    [HttpPost("{id:guid}/calls/{callId:guid}/{operation}")]
    public Task<ApiResponse<SupportTicketDto>> Transition(Guid id, Guid callId, string operation,
        CallBody body, CancellationToken ct)
    {
        var action = operation switch
        {
            "answer" => SupportAction.Answer,
            "busy" => SupportAction.Busy,
            "cancel" => SupportAction.Cancel,
            "hangup" => SupportAction.Hangup,
            "timeout" => SupportAction.Timeout,
            _ => throw new NotFoundException()
        };
        return Send(new ChangeSupportTicket(id, body.ExpectedVersion, action,
            DeviceId: body.DeviceId, CallId: callId), ct);
    }
}
