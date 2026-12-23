using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Options;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Persistence.Interceptors;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace HotelSaas.Infrastructure;

/// <summary>
/// Registers Infrastructure layer services into the dependency injection container.
/// </summary>
public static class DependencyInjection
{
    /// <summary>
    /// Adds Infrastructure services, EF Core tenant services, and platform contract configuration.
    /// </summary>
    /// <param name="services">The service collection to configure.</param>
    /// <param name="configuration">Application configuration for database connectivity, platform legal details, and Gemini.</param>
    /// <returns>The configured service collection for chaining.</returns>
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.Configure<PlatformLegalOptions>(configuration.GetSection(PlatformLegalOptions.SectionName));
        services.Configure<GeminiOptions>(configuration.GetSection(GeminiOptions.SectionName));
        services.AddSingleton<IGeminiAiClient>(sp => new GeminiAiClient(
            sp.GetRequiredService<IOptions<GeminiOptions>>(),
            logger: sp.GetService<ILogger<GeminiAiClient>>()));
        services.AddScoped<TenantPropertySaveChangesInterceptor>();
        services.AddScoped<AuditSaveChangesInterceptor>();

        var connectionString = DatabaseConnectionResolver.ResolveConnectionString(configuration);
        CloudDatabaseGuard.ValidateCloudConnectionSafety(connectionString, configuration);

        services.AddDbContext<ApplicationDbContext>((sp, options) =>
        {
            options.UseNpgsql(
                connectionString,
                npgsqlOptions => npgsqlOptions.MigrationsAssembly(
                    typeof(ApplicationDbContext).Assembly.FullName));
            options.ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.RelationalEventId.PendingModelChangesWarning));
            options.AddInterceptors(
                sp.GetRequiredService<TenantPropertySaveChangesInterceptor>(),
                sp.GetRequiredService<AuditSaveChangesInterceptor>());
        });

        services.AddScoped<IApplicationDbContext>(sp =>
            sp.GetRequiredService<ApplicationDbContext>());

        services.AddScoped<ICurrentTenantService, CurrentTenantService>();
        services.AddScoped<ICurrentPropertyService, CurrentPropertyService>();
        services.AddScoped<ICurrentUserContext, CurrentUserContext>();
        services.AddScoped<IMembershipLookupService, MembershipLookupService>();
        services.AddScoped<IPasswordHasher, PasswordHasherService>();
        services.AddScoped<IJwtService, JwtService>();
        services.AddSingleton<IReviewPhotoProcessor, ReviewPhotoProcessor>();
        services.AddSingleton<ILocationLookupService, LocationLookupService>();
        services.AddScoped<IVnpayPaymentService, VnpayPaymentService>();
        services.AddScoped<IVietQrService, VietQrService>();
        services.AddScoped<IReportExportService, ReportExportService>();
        services.AddScoped<IEmailService, GmailSmtpEmailService>();
        services.AddSingleton<IFirebaseAuthService, FirebaseAuthService>();
        services.AddSingleton<IGoogleAuthService, GoogleAuthService>();
        services.AddSignalR();
        services.AddScoped<INotificationDispatcher, NotificationDispatcher>();
        services.AddScoped<IAuditLogService, AuditLogService>();
        services.AddScoped<ISubscriptionQuotaGuard, SubscriptionQuotaGuard>();
        services.AddHostedService<ExpiredHoldSweepBackgroundService>();
        services.AddHostedService<NightAuditBackgroundService>();

        return services;
    }
}
