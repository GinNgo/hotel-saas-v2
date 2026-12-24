using HotelSaas.Domain.Entities;
using HotelSaas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace HotelSaas.Infrastructure.GuestConversations;

/// <summary>Retention continues when history is disabled. Visibility never depends on this worker.</summary>
public sealed class GuestConversationCleanup(
    IServiceScopeFactory scopes, TimeProvider clock, ILogger<GuestConversationCleanup> logger) : BackgroundService
{
    private const int BatchSize = 200;

    public static Task<int> PurgeBatchAsync(ApplicationDbContext db, DateTime cutoff, CancellationToken ct)
    {
        var rows = db.Set<GuestConversation>();
        var page = rows.Where(c => c.ExpiresAt <= cutoff)
            .OrderBy(c => c.ExpiresAt).ThenBy(c => c.Id)
            .Take(BatchSize).Select(c => c.Id);
        // Recheck expiry on the target row after a concurrent writer releases its lock.
        // A single DELETE cascades through messages and their response snapshots.
        return rows.Where(c => c.ExpiresAt <= cutoff && page.Contains(c.Id)).ExecuteDeleteAsync(ct);
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(15), clock);
        do
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                var cutoff = clock.GetUtcNow().UtcDateTime;
                for (var batch = 0; batch < 50; batch++)
                {
                    if (await PurgeBatchAsync(db, cutoff, stoppingToken) < BatchSize) break;
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception error)
            {
                logger.LogWarning("Guest history cleanup failed ({ErrorType}). Will retry on the next pass.", error.GetType().Name);
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
