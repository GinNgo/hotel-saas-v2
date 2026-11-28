using System.Collections;
using System.Linq.Expressions;
using System.Security.Cryptography;
using HotelSaas.Application.Auth.Commands.Login;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Tests.Public;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Configuration;

namespace HotelSaas.Application.Tests.Auth;

/// <summary>
/// Verifies the per-account password lockout, independent of optional audit persistence.
/// </summary>
public sealed class LoginLockoutTests
{
    private const string CorrectPassword = "correct-password";
    private const string WrongPassword = "wrong-password";
    private readonly User _user = new() { Id = Guid.NewGuid(), Email = "guest@example.test" };
    private readonly TestPasswordHasher _hasher = new();

    /// <summary>
    /// Confirms each of the first four failures is persisted even when the audit set is unavailable.
    /// </summary>
    /// <returns>A task that completes after checking all four attempts.</returns>
    [Fact]
    public async Task FirstFourWrongPasswordsDoNotLockAccount()
    {
        var context = new Gap02TestDbContext(user: _user);
        var handler = CreateHandler(context);

        for (var attempt = 1; attempt <= 4; attempt++)
        {
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => LoginAsync(handler, WrongPassword));
            Assert.Equal((attempt, (DateTime?)null, 0), context.LastSave);
        }
    }

    /// <summary>
    /// Confirms attempt five starts a fifteen-minute lock and a correct password cannot bypass or extend it.
    /// </summary>
    /// <returns>A task that completes after checking the lock and audit reasons.</returns>
    [Fact]
    public async Task FifthWrongPasswordLocksAccountBeforeSixthPasswordIsVerified()
    {
        var context = new Gap02TestDbContext(user: _user, auditEnabled: true);
        var handler = CreateHandler(context);
        for (var attempt = 1; attempt <= 4; attempt++)
        {
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => LoginAsync(handler, WrongPassword));
        }

        var beforeFifthAttempt = DateTime.UtcNow;
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => LoginAsync(handler, WrongPassword));
        var lockoutEnd = Assert.IsType<DateTime>(_user.LockoutEndUtc);
        Assert.InRange(lockoutEnd, beforeFifthAttempt.AddMinutes(15), DateTime.UtcNow.AddMinutes(15));
        Assert.Equal((5, (DateTime?)lockoutEnd, 0), context.LastSave);
        Assert.Contains("\"Reason\":\"InvalidPassword\"", context.AuditEntries.Last().NewValues);

        var blocked = await Assert.ThrowsAsync<UnauthorizedAccessException>(() => LoginAsync(handler, CorrectPassword));
        Assert.Contains("tạm khóa", blocked.Message);
        Assert.Matches(@"sau (?:[1-9]|1[0-5]) phút", blocked.Message);
        Assert.Equal(5, _hasher.VerificationCount);
        Assert.Equal((5, (DateTime?)lockoutEnd, 0), context.LastSave);
        Assert.Contains("\"Reason\":\"AccountLocked\"", context.AuditEntries.Last().NewValues);
    }

    /// <summary>
    /// Confirms the correct password after expiry clears both lockout fields in the same save as the session.
    /// </summary>
    /// <returns>A task that completes after checking the saved session and cleared state.</returns>
    [Fact]
    public async Task CorrectPasswordAfterExpiryClearsLockoutAndCounter()
    {
        _user.FailedLoginCount = 5;
        _user.LockoutEndUtc = DateTime.UtcNow.AddMinutes(-1);
        var context = new Gap02TestDbContext(user: _user);

        await LoginAsync(CreateHandler(context), CorrectPassword);

        Assert.Equal((0, (DateTime?)null, 1), context.LastSave);
        Assert.Equal(1, _hasher.VerificationCount);
    }

    /// <summary>
    /// Confirms successful authentication resets two prior failures without introducing a lockout.
    /// </summary>
    /// <returns>A task that completes after checking the reset and session save.</returns>
    [Fact]
    public async Task CorrectPasswordAfterTwoFailuresClearsCounter()
    {
        var context = new Gap02TestDbContext(user: _user);
        var handler = CreateHandler(context);
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => LoginAsync(handler, WrongPassword));
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => LoginAsync(handler, WrongPassword));
        Assert.Equal((2, (DateTime?)null, 0), context.LastSave);

        await LoginAsync(handler, CorrectPassword);

        Assert.Equal((0, (DateTime?)null, 1), context.LastSave);
    }

    /// <summary>
    /// Creates the handler with test-only signing material generated in memory.
    /// </summary>
    /// <param name="context">The context that captures the saved lockout state.</param>
    /// <returns>A handler using the observable password verifier.</returns>
    private LoginCommandHandler CreateHandler(Gap02TestDbContext context)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["JwtSettings:SecretKey"] = Convert.ToHexString(RandomNumberGenerator.GetBytes(32))
        }).Build();

        return new LoginCommandHandler(context, _hasher, new JwtService(configuration));
    }

    /// <summary>
    /// Submits a password attempt for the same test account.
    /// </summary>
    /// <param name="handler">The handler under test.</param>
    /// <param name="password">The test password to submit.</param>
    /// <returns>The pending authentication request.</returns>
    private Task LoginAsync(LoginCommandHandler handler, string password) =>
        handler.Handle(new LoginCommand(_user.Email, password), CancellationToken.None);

    /// <summary>
    /// Counts verification calls so a locked request can be proven to skip password hashing.
    /// </summary>
    private sealed class TestPasswordHasher : IPasswordHasher
    {
        /// <summary>
        /// Number of password checks performed by the handler.
        /// </summary>
        public int VerificationCount { get; private set; }

        /// <inheritdoc />
        public string Hash(string password) => throw new NotSupportedException();

        /// <summary>
        /// Records a verification request and accepts the fixture's correct password.
        /// </summary>
        /// <param name="password">The submitted test password.</param>
        /// <param name="hash">The unused hash of the fixture account.</param>
        /// <returns>Whether the submitted password matches the fixture credential.</returns>
        public bool Verify(string password, string hash)
        {
            VerificationCount++;
            return password == CorrectPassword;
        }
    }
}

/// <summary>
/// Database-free context shared by GAP-02 tests, recording saves separately from tracked user mutations.
/// </summary>
internal sealed class Gap02TestDbContext : IApplicationDbContext
{
    private readonly User? _user;
    private readonly bool _auditEnabled;
    private readonly AppendOnlySet<RefreshToken> _refreshTokens = new();
    private readonly AppendOnlySet<AuditLog> _auditLogs = new();

    /// <summary>
    /// Creates the fixture with the account or contract required by the handler under test.
    /// </summary>
    /// <param name="user">The optional tracked login account.</param>
    /// <param name="contract">The optional printable contract.</param>
    /// <param name="auditEnabled">Whether the optional audit set is supported.</param>
    public Gap02TestDbContext(User? user = null, TenantContract? contract = null, bool auditEnabled = false)
    {
        _user = user;
        _auditEnabled = auditEnabled;
        Users = new QuerySet<User>(user is null ? [] : [user]);
        TenantContracts = new QuerySet<TenantContract>(contract is null ? [] : [contract]);
    }

    /// <summary>
    /// Captures the lockout fields and issued sessions at the last save request.
    /// </summary>
    public (int FailedCount, DateTime? LockoutEnd, int SessionCount) LastSave { get; private set; }

    /// <summary>
    /// Audit entries staged by the tested handler.
    /// </summary>
    public IReadOnlyList<AuditLog> AuditEntries => _auditLogs.Items;

    /// <inheritdoc />
    public DbSet<User> Users { get; }
    /// <inheritdoc />
    public DbSet<RefreshToken> RefreshTokens => _refreshTokens;
    /// <inheritdoc />
    public DbSet<TenantContract> TenantContracts { get; }
    /// <inheritdoc />
    public DbSet<TenantStaff> TenantStaffMembers { get; } = new QuerySet<TenantStaff>([]);
    /// <inheritdoc />
    public DbSet<Property> Properties { get; } = new QuerySet<Property>([]);
    /// <inheritdoc />
    public DbSet<Room> Rooms { get; } = new QuerySet<Room>([]);
    /// <inheritdoc />
    public DbSet<AuditLog> AuditLogs => _auditEnabled ? _auditLogs : throw new NotImplementedException();

    /// <summary>
    /// Snapshots the tracked account and session count at the persistence boundary.
    /// </summary>
    /// <param name="cancellationToken">A token to cancel the simulated save.</param>
    /// <returns>The simulated affected-row count.</returns>
    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        LastSave = (_user?.FailedLoginCount ?? 0, _user?.LockoutEndUtc, _refreshTokens.Items.Count);
        return Task.FromResult(1);
    }

    /// <inheritdoc />
    DbSet<Tenant> IApplicationDbContext.Tenants => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<AccessRole> IApplicationDbContext.AccessRoles => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<PermissionFunction> IApplicationDbContext.PermissionFunctions => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<RolePermission> IApplicationDbContext.RolePermissions => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<RoomType> IApplicationDbContext.RoomTypes => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<Reservation> IApplicationDbContext.Reservations => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<Payment> IApplicationDbContext.Payments => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<Subscription> IApplicationDbContext.Subscriptions => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<SubscriptionPlan> IApplicationDbContext.SubscriptionPlans => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<SystemBanner> IApplicationDbContext.SystemBanners => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<PropertySurchargePolicy> IApplicationDbContext.PropertySurchargePolicies => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<RoomTypeRate> IApplicationDbContext.RoomTypeRates => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<RoomTypeRateAudit> IApplicationDbContext.RoomTypeRateAudits => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<Invoice> IApplicationDbContext.Invoices => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<InvoiceItem> IApplicationDbContext.InvoiceItems => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<GuestLoyaltyMembership> IApplicationDbContext.GuestLoyaltyMemberships => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<LoyaltyPointTransaction> IApplicationDbContext.LoyaltyPointTransactions => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<PrintTemplateConfig> IApplicationDbContext.PrintTemplateConfigs => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<SocialIdentity> IApplicationDbContext.SocialIdentities => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<GuestReview> IApplicationDbContext.GuestReviews => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<AiUsageLog> IApplicationDbContext.AiUsageLogs => throw new NotSupportedException();
    /// <inheritdoc />
    Task<IDbContextTransaction> IApplicationDbContext.BeginTransactionAsync(CancellationToken cancellationToken) => throw new NotSupportedException();
    /// <inheritdoc />
    Task IApplicationDbContext.LockUserRowAsync(Guid userId, CancellationToken cancellationToken) => throw new NotSupportedException();
    /// <inheritdoc />
    Task IApplicationDbContext.LockRoomTypeRowAsync(Guid roomTypeId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken) => throw new NotSupportedException();
    /// <inheritdoc />
    Task IApplicationDbContext.LockRoomRowAsync(Guid roomId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken) => throw new NotSupportedException();
    /// <inheritdoc />
    Task IApplicationDbContext.LockReservationRowAsync(Guid reservationId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken) => throw new NotSupportedException();
    /// <inheritdoc />
    Task IApplicationDbContext.LockIdempotencyKeyAsync(Guid propertyId, string idempotencyKey, CancellationToken cancellationToken) => throw new NotSupportedException();
    /// <inheritdoc />
    Task<int> IApplicationDbContext.UpdateRoomStatusAtomicAsync(Guid roomId, Guid tenantId, Guid propertyId, RoomStatus expectedOldStatus, RoomStatus newStatus, DateTime updatedAtUtc, CancellationToken cancellationToken) => throw new NotSupportedException();

    /// <summary>
    /// Exposes fixture data through EF's asynchronous query entry points.
    /// </summary>
    /// <typeparam name="TEntity">The entity being queried.</typeparam>
    /// <param name="items">The rows supplied to LINQ.</param>
    private sealed class QuerySet<TEntity>(IEnumerable<TEntity> items) : DbSet<TEntity>, IQueryable<TEntity> where TEntity : class
    {
        private readonly IQueryable<TEntity> _query = items.AsQueryable();

        /// <inheritdoc />
        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => throw new NotSupportedException();
        /// <inheritdoc />
        Type IQueryable.ElementType => typeof(TEntity);
        /// <inheritdoc />
        Expression IQueryable.Expression => _query.Expression;
        /// <inheritdoc />
        IQueryProvider IQueryable.Provider => new AsyncQueryProvider(_query.Provider);
        /// <inheritdoc />
        IEnumerator<TEntity> IEnumerable<TEntity>.GetEnumerator() => _query.GetEnumerator();
        /// <inheritdoc />
        IEnumerator IEnumerable.GetEnumerator() => _query.GetEnumerator();
        /// <inheritdoc />
        public override IAsyncEnumerator<TEntity> GetAsyncEnumerator(CancellationToken cancellationToken = default) =>
            new GetPublicPropertiesSyntheticTests.TestAsyncEnumerator<TEntity>(_query.GetEnumerator());
    }

    /// <summary>
    /// Adapts LINQ-to-Objects to the asynchronous scalar and sequence shapes used by EF queries.
    /// </summary>
    /// <param name="provider">The provider that evaluates the fixture expressions.</param>
    private sealed class AsyncQueryProvider(IQueryProvider provider) : IAsyncQueryProvider
    {
        /// <inheritdoc />
        public IQueryable CreateQuery(Expression expression) => provider.CreateQuery(expression);
        /// <inheritdoc />
        public IQueryable<TElement> CreateQuery<TElement>(Expression expression) => new AsyncSequence<TElement>(provider.CreateQuery<TElement>(expression));
        /// <inheritdoc />
        public object? Execute(Expression expression) => provider.Execute(expression);
        /// <inheritdoc />
        public TResult Execute<TResult>(Expression expression) => provider.Execute<TResult>(expression);

        /// <summary>
        /// Evaluates a scalar query and wraps the result in the task type requested by EF.
        /// </summary>
        /// <typeparam name="TResult">The task type returned by EF's asynchronous operator.</typeparam>
        /// <param name="expression">The scalar LINQ expression to evaluate.</param>
        /// <param name="cancellationToken">A token to cancel evaluation.</param>
        /// <returns>A completed task containing the scalar value.</returns>
        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var scalarType = typeof(TResult).GetGenericArguments()[0];
            return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                .MakeGenericMethod(scalarType)
                .Invoke(null, [provider.Execute(expression)])!;
        }
    }

    /// <summary>
    /// Supports asynchronous enumeration after applying a LINQ filter to fixture data.
    /// </summary>
    /// <typeparam name="TElement">The result element type.</typeparam>
    /// <param name="query">The composed fixture query.</param>
    private sealed class AsyncSequence<TElement>(IQueryable<TElement> query) : IOrderedQueryable<TElement>, IAsyncEnumerable<TElement>
    {
        /// <inheritdoc />
        public Type ElementType => typeof(TElement);
        /// <inheritdoc />
        public Expression Expression => query.Expression;
        /// <inheritdoc />
        public IQueryProvider Provider => new AsyncQueryProvider(query.Provider);
        /// <inheritdoc />
        public IEnumerator<TElement> GetEnumerator() => query.GetEnumerator();
        /// <inheritdoc />
        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();
        /// <inheritdoc />
        public IAsyncEnumerator<TElement> GetAsyncEnumerator(CancellationToken cancellationToken = default) =>
            new GetPublicPropertiesSyntheticTests.TestAsyncEnumerator<TElement>(GetEnumerator());
    }

    /// <summary>
    /// Captures entities added by a handler without supporting database queries.
    /// </summary>
    /// <typeparam name="TEntity">The entity being captured.</typeparam>
    private sealed class AppendOnlySet<TEntity> : DbSet<TEntity> where TEntity : class
    {
        /// <summary>
        /// Entities added during the request.
        /// </summary>
        public List<TEntity> Items { get; } = [];

        /// <inheritdoc />
        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => throw new NotSupportedException();

        /// <summary>
        /// Captures an entity without creating an EF tracking entry.
        /// </summary>
        /// <param name="entity">The entity staged by the handler.</param>
        /// <returns>No tracking entry; the tested handlers do not use it.</returns>
        public override EntityEntry<TEntity> Add(TEntity entity)
        {
            Items.Add(entity);
            return null!;
        }
    }
}
