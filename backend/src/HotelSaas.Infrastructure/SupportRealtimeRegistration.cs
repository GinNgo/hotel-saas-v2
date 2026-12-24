using HotelSaas.Application.Support;
using HotelSaas.Infrastructure.Hubs;
using Microsoft.Extensions.DependencyInjection;

namespace HotelSaas.Infrastructure;

public static class SupportRealtimeRegistration
{
    public static IServiceCollection AddSupportRealtime(this IServiceCollection services)
    {
        services.AddOptions<SupportIceOptions>().BindConfiguration("SupportIce");
        services.AddScoped<ISupportNotifier, SupportNotifier>();
        services.AddSignalR().AddHubOptions<SupportHub>(options =>
        {
            options.MaximumReceiveMessageSize = 32 * 1024;
            options.EnableDetailedErrors = false;
        });
        return services;
    }
}
