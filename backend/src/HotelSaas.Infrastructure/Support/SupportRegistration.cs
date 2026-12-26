using HotelSaas.Application.Support;
using HotelSaas.Infrastructure.Support;
using MediatR;
using Microsoft.Extensions.DependencyInjection;

namespace HotelSaas.Infrastructure;

public static class SupportRegistration
{
    public static IServiceCollection AddSupportTickets(this IServiceCollection services)
    {
        services.AddScoped<ISupportPeerLookup, SupportAccess>();
        services.AddScoped<SupportAccess>();
        services.AddScoped<IRequestHandler<ListSupportTickets, SupportTicketDto[]>, SupportTickets>();
        services.AddScoped<IRequestHandler<GetSupportAttentionCount, int>, SupportTickets>();
        services.AddScoped<IRequestHandler<GetSupportTicket, SupportTicketDto>, SupportTickets>();
        services.AddScoped<IRequestHandler<GetSupportMessages, SupportMessageDto[]>, SupportTickets>();
        services.AddScoped<IRequestHandler<GetSupportStaff, SupportAgent[]>, SupportTickets>();
        services.AddScoped<IRequestHandler<GetSupportCall, SupportCallDto>, SupportTickets>();
        services.AddScoped<IRequestHandler<CreateSupportTicket, SupportTicketDto>, SupportTickets>();
        services.AddScoped<IRequestHandler<PostSupportMessage, SupportMessageDto>, SupportTickets>();
        services.AddScoped<IRequestHandler<ReadSupportMessages, SupportTicketDto>, SupportTickets>();
        services.AddScoped<IRequestHandler<ChangeSupportTicket, SupportTicketDto>, SupportTickets>();
        return services;
    }
}
