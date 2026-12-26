using FluentValidation;
using MediatR;

namespace HotelSaas.Application.Support;

public sealed record ListSupportTickets : IRequest<SupportTicketDto[]>;
public sealed record GetSupportAttentionCount : IRequest<int>;
public sealed record GetSupportTicket(Guid Id) : IRequest<SupportTicketDto>;
public sealed record GetSupportStaff(Guid Id) : IRequest<SupportAgent[]>;
public sealed record GetSupportMessages(Guid Id, Guid? AfterId) : IRequest<SupportMessageDto[]>;
public sealed record GetSupportCall(Guid Id, Guid CallId) : IRequest<SupportCallDto>;
public sealed record CreateSupportTicket(string Subject, string Content, Guid ClientMessageId) : IRequest<SupportTicketDto>;
public sealed record PostSupportMessage(Guid Id, string Content, Guid ClientMessageId) : IRequest<SupportMessageDto>;
public sealed record ReadSupportMessages(Guid Id, Guid MessageId) : IRequest<SupportTicketDto>;

public enum SupportAction
{
    Claim, Handover, Schedule, Confirm, CancelCallback, Dial, Answer, Busy, Cancel, Hangup, Timeout
}

public sealed record ChangeSupportTicket(Guid Id, int ExpectedVersion, SupportAction Action,
    Guid? ToStaffId = null, DateTimeOffset? StartsAt = null, DateTimeOffset? EndsAt = null,
    Guid? DeviceId = null, Guid? CallbackId = null, Guid? CallId = null) : IRequest<SupportTicketDto>;

public sealed class CreateSupportTicketValidator : AbstractValidator<CreateSupportTicket>
{
    public CreateSupportTicketValidator()
    {
        RuleFor(x => x.Subject).NotEmpty().MaximumLength(150).Must(x => x?.Contains('\0') != true);
        RuleFor(x => x.Content).NotEmpty().MaximumLength(2000).Must(x => x?.Contains('\0') != true);
        RuleFor(x => x.ClientMessageId).NotEmpty();
    }
}

public sealed class PostSupportMessageValidator : AbstractValidator<PostSupportMessage>
{
    public PostSupportMessageValidator()
    {
        RuleFor(x => x.Content).NotEmpty().MaximumLength(2000).Must(x => x?.Contains('\0') != true);
        RuleFor(x => x.ClientMessageId).NotEmpty();
    }
}

public sealed class ChangeSupportTicketValidator : AbstractValidator<ChangeSupportTicket>
{
    public ChangeSupportTicketValidator()
    {
        RuleFor(x => x.ExpectedVersion).GreaterThan(0);
        RuleFor(x => x.Action).IsInEnum();
        RuleFor(x => x.ToStaffId).NotNull().NotEqual(Guid.Empty).When(x => x.Action == SupportAction.Handover);
        RuleFor(x => x.DeviceId).NotNull().NotEqual(Guid.Empty).When(x => x.Action >= SupportAction.Dial);
        RuleFor(x => x.CallId).NotNull().NotEqual(Guid.Empty).When(x => x.Action > SupportAction.Dial);
        When(x => x.Action == SupportAction.Schedule, () =>
        {
            RuleFor(x => x.StartsAt).NotNull();
            RuleFor(x => x.EndsAt).NotNull();
        });
    }
}
