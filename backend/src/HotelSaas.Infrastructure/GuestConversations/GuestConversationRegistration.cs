using HotelSaas.Application.Guest.Conversations;
using HotelSaas.Infrastructure.GuestConversations;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace HotelSaas.Infrastructure;

public static class GuestConversationRegistration
{
    public static IServiceCollection AddGuestConversations(this IServiceCollection services)
    {
        services.TryAddSingleton(TimeProvider.System);
        services.AddScoped<IGuestConversationStore, GuestConversationStore>();
        services.AddHostedService<GuestConversationCleanup>();
        return services;
    }
}
