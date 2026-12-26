using System.Collections;
using System.Linq.Expressions;
using System.Reflection;
using System.Text.Json.Nodes;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Guests;
using HotelSaas.Application.Guests.Commands.UpdateGuestNotes;
using HotelSaas.Application.Guests.Queries.GetGuestDirectory;
using HotelSaas.Application.Guests.Queries.GetGuestHistory;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Common;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Query;

namespace HotelSaas.Application.Tests.Guest;

public sealed class GuestDirectoryAndNotesTests
{
    private sealed class EfExpressionRewriter : ExpressionVisitor
    {
        private readonly IQueryable _effectiveRoot;

        private EfExpressionRewriter(IQueryable effectiveRoot)
        {
            _effectiveRoot = effectiveRoot;
        }

        public static Expression Rewrite(Expression expression, IQueryable effectiveRoot)
            => new EfExpressionRewriter(effectiveRoot).Visit(expression);

        public static bool HasIgnoreQueryFilters(Expression expression)
        {
            var finder = new MethodFinder("IgnoreQueryFilters");
            finder.Visit(expression);
            return finder.Found;
        }

        protected override Expression VisitMethodCall(MethodCallExpression node)
        {
            if (node.Method.Name is "IgnoreQueryFilters" or "AsNoTracking" or "Include" or "ThenInclude" or "AsSplitQuery")
            {
                return Visit(node.Arguments[0]);
            }

            return base.VisitMethodCall(node);
        }

        protected override Expression VisitConstant(ConstantExpression node)
        {
            if (node.Value != null && node.Value.GetType().IsGenericType)
            {
                var genDef = node.Value.GetType().GetGenericTypeDefinition();
                if (genDef == typeof(InMemoryAsyncDbSet<>) || genDef == typeof(InMemoryAsyncQueryable<>))
                {
                    return _effectiveRoot.Expression;
                }
            }

            return base.VisitConstant(node);
        }

        private sealed class MethodFinder : ExpressionVisitor
        {
            private readonly string _methodName;
            public bool Found { get; private set; }

            public MethodFinder(string methodName) => _methodName = methodName;

            protected override Expression VisitMethodCall(MethodCallExpression node)
            {
                if (node.Method.Name == _methodName)
                {
                    Found = true;
                }
                return base.VisitMethodCall(node);
            }
        }
    }

    private sealed class InMemoryAsyncEnumerator<T> : IAsyncEnumerator<T>
    {
        private readonly IEnumerator<T> _inner;
        public InMemoryAsyncEnumerator(IEnumerator<T> inner) => _inner = inner;
        public T Current => _inner.Current;
        public ValueTask<bool> MoveNextAsync() => ValueTask.FromResult(_inner.MoveNext());
        public ValueTask DisposeAsync()
        {
            _inner.Dispose();
            return ValueTask.CompletedTask;
        }
    }

    private sealed class InMemoryAsyncQueryProvider<TEntity> : IAsyncQueryProvider where TEntity : class
    {
        private readonly List<TEntity> _backingData;
        private readonly ICurrentTenantService _tenantService;

        public InMemoryAsyncQueryProvider(List<TEntity> backingData, ICurrentTenantService tenantService)
        {
            _backingData = backingData;
            _tenantService = tenantService;
        }

        public IQueryable<TEntity> ResolveEffectiveQueryable(Expression expression)
        {
            var isScoped = typeof(ITenantScopedEntity).IsAssignableFrom(typeof(TEntity)) ||
                           typeof(IPropertyScopedEntity).IsAssignableFrom(typeof(TEntity));

            if (!isScoped || EfExpressionRewriter.HasIgnoreQueryFilters(expression))
            {
                return _backingData.AsQueryable();
            }

            if (!_tenantService.TenantId.HasValue)
            {
                return Array.Empty<TEntity>().AsQueryable();
            }

            var tenantId = _tenantService.TenantId.Value;
            return _backingData
                .Where(e => ((ITenantScopedEntity)e).TenantId == tenantId)
                .AsQueryable();
        }

        public IQueryable CreateQuery(Expression expression)
        {
            var elementType = expression.Type.GetGenericArguments().First();
            return (IQueryable)Activator.CreateInstance(
                typeof(InMemoryAsyncQueryable<>).MakeGenericType(elementType),
                expression, this)!;
        }

        public IQueryable<TElement> CreateQuery<TElement>(Expression expression)
            => new InMemoryAsyncQueryable<TElement>(expression, this);

        public object? Execute(Expression expression)
        {
            var effective = ResolveEffectiveQueryable(expression);
            var rewritten = EfExpressionRewriter.Rewrite(expression, effective);
            return effective.Provider.Execute(rewritten);
        }

        public TResult Execute<TResult>(Expression expression)
        {
            var effective = ResolveEffectiveQueryable(expression);
            var rewritten = EfExpressionRewriter.Rewrite(expression, effective);
            return effective.Provider.Execute<TResult>(rewritten);
        }

        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            var expectedResultType = typeof(TResult).GetGenericArguments()[0];
            var effective = ResolveEffectiveQueryable(expression);
            var rewritten = EfExpressionRewriter.Rewrite(expression, effective);
            var executionResult = typeof(IQueryProvider)
                .GetMethod(nameof(IQueryProvider.Execute), 1, new[] { typeof(Expression) })!
                .MakeGenericMethod(expectedResultType)
                .Invoke(effective.Provider, new object[] { rewritten });

            return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                .MakeGenericMethod(expectedResultType)
                .Invoke(null, new[] { executionResult })!;
        }
    }

    private sealed class InMemoryAsyncQueryable<TElement> : IOrderedQueryable<TElement>, IAsyncEnumerable<TElement>
    {
        private readonly Expression _expression;
        private readonly IAsyncQueryProvider _provider;

        public InMemoryAsyncQueryable(Expression expression, IAsyncQueryProvider provider)
        {
            _expression = expression;
            _provider = provider;
        }

        Type IQueryable.ElementType => typeof(TElement);
        Expression IQueryable.Expression => _expression;
        IQueryProvider IQueryable.Provider => _provider;

        public IEnumerator<TElement> GetEnumerator()
            => _provider.Execute<IEnumerable<TElement>>(_expression).GetEnumerator();

        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

        public IAsyncEnumerator<TElement> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => new InMemoryAsyncEnumerator<TElement>(GetEnumerator());
    }

    private sealed class InMemoryAsyncDbSet<TEntity> : DbSet<TEntity>, IQueryable<TEntity>, IAsyncEnumerable<TEntity>
        where TEntity : class
    {
        private readonly List<TEntity> _backingData;
        private readonly InMemoryAsyncQueryProvider<TEntity> _provider;
        private readonly Expression _expression;

        public InMemoryAsyncDbSet(List<TEntity> backingData, ICurrentTenantService tenantService)
        {
            _backingData = backingData;
            _provider = new InMemoryAsyncQueryProvider<TEntity>(backingData, tenantService);
            _expression = Expression.Constant(this);
        }

        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => null!;
        Type IQueryable.ElementType => typeof(TEntity);
        Expression IQueryable.Expression => _expression;
        IQueryProvider IQueryable.Provider => _provider;

        public IEnumerator<TEntity> GetEnumerator()
            => _provider.ResolveEffectiveQueryable(_expression).GetEnumerator();

        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

        public override IAsyncEnumerator<TEntity> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => new InMemoryAsyncEnumerator<TEntity>(GetEnumerator());

        public override EntityEntry<TEntity> Add(TEntity entity)
        {
            _backingData.Add(entity);
            return null!;
        }

        public override void AddRange(IEnumerable<TEntity> entities) => _backingData.AddRange(entities);
        public override void AddRange(params TEntity[] entities) => _backingData.AddRange(entities);

        public override EntityEntry<TEntity> Remove(TEntity entity)
        {
            _backingData.Remove(entity);
            return null!;
        }

        public override void RemoveRange(IEnumerable<TEntity> entities)
        {
            foreach (var entity in entities.ToList())
            {
                _backingData.Remove(entity);
            }
        }
    }


    public class ContextProxy : DispatchProxy
    {
        public DbSet<Reservation> Reservations { get; set; } = null!;
        public DbSet<GuestLoyaltyMembership> Memberships { get; set; } = null!;
        public DbSet<GuestProfile> GuestProfiles { get; set; } = null!;
        protected override object? Invoke(MethodInfo? method, object?[]? args) => method?.Name switch
        {
            "get_Reservations" => Reservations,
            "get_GuestLoyaltyMemberships" => Memberships,
            "get_GuestProfiles" => GuestProfiles,
            "SaveChangesAsync" => Task.FromResult(1),
            _ => throw new NotSupportedException(method?.Name)
        };
    }

    private static (IApplicationDbContext Db, CurrentTenantService Tenant, List<GuestProfile> Profiles) ContextWithProfiles(List<Reservation> bookings, Guid tenantId)
    {
        var tenant = new CurrentTenantService { TenantId = tenantId };
        var profiles = new List<GuestProfile>();
        var db = DispatchProxy.Create<IApplicationDbContext, ContextProxy>();
        var proxy = (ContextProxy)(object)db;
        proxy.Reservations = new InMemoryAsyncDbSet<Reservation>(bookings, tenant);
        proxy.Memberships = new InMemoryAsyncDbSet<GuestLoyaltyMembership>([], tenant);
        proxy.GuestProfiles = new InMemoryAsyncDbSet<GuestProfile>(profiles, tenant);
        return (db, tenant, profiles);
    }

    private static (IApplicationDbContext Db, CurrentTenantService Tenant) Context(List<Reservation> bookings, Guid tenantId)
    {
        var (db, tenant, _) = ContextWithProfiles(bookings, tenantId);
        return (db, tenant);
    }

    private static Reservation Booking(Guid tenant, string? phone = null, string? email = null) => new()
    {
        Id = Guid.NewGuid(), TenantId = tenant, GuestName = "Khách thử nghiệm", GuestPhone = phone ?? string.Empty, GuestEmail = email ?? string.Empty,
        CheckInDate = new DateOnly(2026, 12, 1), CheckOutDate = new DateOnly(2026, 12, 2),
        Status = ReservationStatus.CheckedOut, TotalAmount = 1_000_000,
        Property = new Property { CheckInTime = new TimeOnly(14, 0), CheckOutTime = new TimeOnly(12, 0), BufferMinutes = 30 },
        CreatedAtUtc = DateTime.UtcNow
    };

    [Fact]
    public async Task CurrentFlags_MatchNewStayByPhoneOrEmail_AndIgnoreOtherTenants()
    {
        var tenant = Guid.NewGuid();
        var returning = Booking(tenant, "0901 234 567");
        var byMail = Booking(tenant, email: " GUEST@example.test ");
        var other = Booking(tenant, email: "other@example.test");
        var differentPhone = Booking(tenant, "0902222222", "guest@example.test");
        var (db, _, profiles) = ContextWithProfiles([], tenant);
        profiles.Add(new GuestProfile { TenantId = tenant, NormalizedPhone = "0901234567", IsBlacklisted = true });
        profiles.Add(new GuestProfile { TenantId = tenant, NormalizedEmail = "guest@example.test", IsBlacklisted = false });
        profiles.Add(new GuestProfile { TenantId = Guid.NewGuid(), NormalizedEmail = "other@example.test", IsBlacklisted = true });
        var flags = await ReservationGuestFlags.LoadAsync(db, tenant, [returning, byMail, other, differentPhone], default);
        Assert.True(flags[returning.Id]);
        Assert.False(flags[byMail.Id]);
        Assert.DoesNotContain(other.Id, flags.Keys);
        Assert.DoesNotContain(differentPhone.Id, flags.Keys);
    }

    [Theory]
    [InlineData("fullName", "asc", "phone:0901111111", "phone:0902222222")]
    [InlineData("loyaltyTier", "desc", "phone:0901111111", "phone:0902222222")]
    [InlineData("completedStays", "desc", "phone:0901111111", "phone:0902222222")]
    [InlineData("totalSpent", "asc", "phone:0902222222", "phone:0903333333")]
    public async Task GuestDirectorySort_OrdersResolvedFieldsBeforePagingWithStableTies(
        string field, string direction, string expectedFirst, string expectedSecond)
    {
        var tenant = Guid.NewGuid();
        var (db, scope, profiles) = ContextWithProfiles([
            Booking(tenant, "0903333333"), Booking(tenant, "0902222222"),
            Booking(tenant, "0901111111"), Booking(tenant, "0901111111"), Booking(Guid.NewGuid(), "0900000000")
        ], tenant);
        profiles.Add(new GuestProfile { TenantId = tenant, NormalizedPhone = "0901111111", FullName = "An" });
        var handler = new GetGuestDirectoryQueryHandler(db, scope);
        var request = new GetGuestDirectoryQuery { SortBy = field, SortDirection = direction, PageSize = 1 };
        var first = await handler.Handle(request, default);
        var second = await handler.Handle(request with { Page = 2 }, default);
        Assert.Equal(3, first.TotalCount);
        Assert.Equal(3, second.TotalCount);
        Assert.Equal(expectedFirst, Assert.Single(first.Items).GuestKey);
        Assert.Equal(expectedSecond, Assert.Single(second.Items).GuestKey);
        var standard = await handler.Handle(request with { LoyaltyTier = "Standard" }, default);
        Assert.Equal(2, standard.TotalCount);
        Assert.Equal("phone:0902222222", Assert.Single(standard.Items).GuestKey);
    }

    [Fact]
    public async Task GuestDirectorySort_SearchMatchesOneStayButAggregatesAllStaysAndPreservesTier()
    {
        var tenant = Guid.NewGuid();
        var previous = Booking(tenant, email: "a@example.test");
        previous.GuestName = "First Name";
        var (db, scope, profiles) = ContextWithProfiles([
            previous, Booking(tenant, email: "a@example.test"), Booking(tenant, "0900000001")
        ], tenant);
        profiles.Add(new GuestProfile { TenantId = tenant, NormalizedEmail = "a@example.test", FullName = "New Name" });
        var handler = new GetGuestDirectoryQueryHandler(db, scope);
        foreach (var search in new[] { "First Name", "New Name" })
        {
            var result = await handler.Handle(new GetGuestDirectoryQuery
                { Search = search, LoyaltyTier = "silver", SortBy = "totalSpent" }, default);
            Assert.Equal(1, result.TotalCount);
            var guest = Assert.Single(result.Items);
            Assert.Equal("New Name", guest.FullName);
            Assert.Equal(2, guest.CompletedStays);
            Assert.Equal(2_000_000, guest.TotalSpent);
        }
    }

    [Fact]
    public async Task Directory_IncludesPhoneLessGuests_NormalizesEmail_AndNeverMergesAnonymousNames()
    {
        var tenant = Guid.NewGuid();
        var bookings = new List<Reservation> { Booking(tenant, email: " Guest@Example.test "), Booking(tenant, email: "guest@example.test"),
            Booking(tenant), Booking(tenant), Booking(Guid.NewGuid(), email: "guest@example.test") };
        var (db, scope) = Context(bookings, tenant);
        var result = await new GetGuestDirectoryQueryHandler(db, scope).Handle(new(), default);
        Assert.Equal(3, result.TotalCount);
        var emailGuest = Assert.Single(result.Items, x => x.GuestKey == "email:guest@example.test");
        Assert.Equal(2, emailGuest.TotalBookings);
        var history = await new GetGuestHistoryQueryHandler(db, scope).Handle(new() { GuestKey = emailGuest.GuestKey }, default);
        Assert.Equal(2, history.Bookings.Count);
        var second = await new GetGuestDirectoryQueryHandler(db, scope).Handle(new(), default);
        Assert.Equal(result.Items.Select(x => x.Id), second.Items.Select(x => x.Id));
    }

    [Fact]
    public async Task Update_PersistsFalseVipOverrideAndBlacklist_PreservesSnapshotAndOtherTenant()
    {
        var tenant = Guid.NewGuid();
        var booking = Booking(tenant, email: "vip@example.test");
        booking.TotalAmount = 9_000_000;
        booking.Notes = "{\"LookupToken\":\"fixture-token\",\"StartAtUtc\":\"2026-12-01T07:00:00Z\",\"EndAtUtc\":\"2026-12-02T05:00:00Z\",\"FutureField\":{\"preserve\":true}}";
        var other = Booking(Guid.NewGuid(), email: "vip@example.test");
        var (db, scope) = Context([booking, other], tenant);
        Assert.True(await new UpdateGuestNotesCommandHandler(db, scope).Handle(new()
        { GuestKey = "email:vip@example.test", Notes = "  ưu tiên phòng yên tĩnh  ", IsVip = false, IsBlacklisted = true }, default));
        var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        Assert.False(snapshot.IsVip);
        Assert.True(snapshot.IsBlacklisted);
        Assert.Equal("fixture-token", snapshot.LookupToken);
        Assert.True(JsonNode.Parse(booking.Notes!)!["FutureField"]!["preserve"]!.GetValue<bool>());
        Assert.Null(other.Notes);
        var detail = await new GetGuestHistoryQueryHandler(db, scope).Handle(new() { GuestKey = "email:vip@example.test" }, default);
        Assert.False(detail.Profile.IsVip);
        Assert.True(detail.Profile.IsBlacklisted);
        Assert.Equal("ưu tiên phòng yên tĩnh", detail.Profile.Notes);
        await new UpdateGuestNotesCommandHandler(db, scope).Handle(new() { GuestKey = "email:vip@example.test", IsVip = null, IsBlacklisted = false }, default);
        var directory = await new GetGuestDirectoryQueryHandler(db, scope).Handle(new(), default);
        Assert.True(Assert.Single(directory.Items).IsVip);
        Assert.False(Assert.Single(directory.Items).IsBlacklisted);
    }

    [Fact]
    public async Task LegacyNotes_ConvertWithoutLosingStayTimes_AndUpdateAllMatchingBookings()
    {
        var tenant = Guid.NewGuid();
        var bookings = Enumerable.Range(0, 7).Select(_ => Booking(tenant, "0900000000")).ToList();
        var (db, scope) = Context(bookings, tenant);
        await new UpdateGuestNotesCommandHandler(db, scope).Handle(new() { PhoneNumber = "0900000000", Notes = "new", IsVip = true }, default);
        Assert.All(bookings, b =>
        {
            var snapshot = ReservationSnapshotHelper.TryDeserialize(b.Notes)!;
            Assert.True(snapshot.IsVip);
            Assert.Equal(new DateTime(2026, 12, 1, 7, 0, 0, DateTimeKind.Utc), snapshot.StartAtUtc);
        });
    }

    [Fact]
    public void Validator_RequiresIdentity_ButAcceptsPhoneLessKey()
    {
        var validator = new UpdateGuestNotesCommandValidator();
        Assert.False(validator.Validate(new UpdateGuestNotesCommand()).IsValid);
        Assert.True(validator.Validate(new UpdateGuestNotesCommand { GuestKey = "email:guest@example.test" }).IsValid);
    }

    [Fact]
    public async Task Update_PreservesHoldExpiredAndAllBookingMetadata_AndSeparatesDistinctUsers()
    {
        var tenant = Guid.NewGuid();
        var userA = Guid.NewGuid();
        var userB = Guid.NewGuid();

        var bookingWithHoldMeta = Booking(tenant, email: "holdmeta@example.test");
        bookingWithHoldMeta.Notes =
            "{\"RentalType\":2,\"StartAtUtc\":\"2026-12-10T07:00:00Z\",\"EndAtUtc\":\"2026-12-11T05:00:00Z\"," +
            "\"BufferMinutes\":30,\"RoomTypeName\":\"Deluxe Double\",\"TotalAmount\":1500000,\"Currency\":\"VND\"," +
            "\"LookupToken\":\"tok-keep-123\",\"IsOnlineHold\":true,\"DepositRequired\":450000," +
            "\"HoldExpiresAtUtc\":\"2026-12-01T10:15:00Z\",\"HoldExpiredNotifiedAtUtc\":\"2026-12-01T10:16:00Z\"," +
            "\"HoldExtensionCount\":1,\"IsPhoneVerified\":true,\"PaymentMethodPreference\":2}";

        var userABooking = Booking(tenant);
        userABooking.GuestUserId = userA;
        userABooking.GuestName = "Nguyen Van A";
        var userBBooking = Booking(tenant);
        userBBooking.GuestUserId = userB;
        userBBooking.GuestName = "Nguyen Van A";

        var (db, scope) = Context([bookingWithHoldMeta, userABooking, userBBooking], tenant);

        Assert.True(await new UpdateGuestNotesCommandHandler(db, scope).Handle(new()
        {
            GuestKey = "email:holdmeta@example.test",
            Notes = "Giữ metadata",
            IsVip = true,
            IsBlacklisted = true
        }, default));

        var snapshot = ReservationSnapshotHelper.TryDeserialize(bookingWithHoldMeta.Notes)!;
        Assert.True(snapshot.IsVip);
        Assert.True(snapshot.IsBlacklisted);
        Assert.Equal("Giữ metadata", snapshot.CustomerNotes);
        Assert.Equal("tok-keep-123", snapshot.LookupToken);
        Assert.Equal("Deluxe Double", snapshot.RoomTypeName);
        Assert.True(snapshot.IsOnlineHold);
        Assert.Equal(450000m, snapshot.DepositRequired);
        Assert.Equal(new DateTime(2026, 12, 1, 10, 15, 0, DateTimeKind.Utc), snapshot.HoldExpiresAtUtc);
        Assert.Equal(new DateTime(2026, 12, 1, 10, 16, 0, DateTimeKind.Utc), snapshot.HoldExpiredNotifiedAtUtc);
        Assert.Equal(1, snapshot.HoldExtensionCount);
        Assert.True(snapshot.IsPhoneVerified);
        Assert.Equal(PaymentMethodPreference.VietQR, snapshot.PaymentMethodPreference);

        // Two distinct GuestUserIds sharing the exact same GuestName must NEVER merge
        var directory = await new GetGuestDirectoryQueryHandler(db, scope).Handle(new(), default);
        Assert.Equal(3, directory.TotalCount);
        Assert.Contains(directory.Items, g => g.GuestKey == $"user:{userA}:nguyen van a");
        Assert.Contains(directory.Items, g => g.GuestKey == $"user:{userB}:nguyen van a");
    }

    [Fact]
    public async Task UpdateGuestProfile_UpsertsGuestProfileRow_MasksIdInDirectory_AndReturnsFullInDetail()
    {
        var tenant = Guid.NewGuid();
        var booking = Booking(tenant, phone: "0909123456", email: "crm@example.test");
        booking.GuestName = "Nguyễn Văn CRM";
        booking.TotalAmount = 3_500_000m;

        var (db, scope, profiles) = ContextWithProfiles([booking], tenant);

        var updated = await new UpdateGuestNotesCommandHandler(db, scope).Handle(new UpdateGuestNotesCommand
        {
            PhoneNumber = "0909123456",
            FullName = "Nguyễn Văn CRM Updated",
            Email = "crm@example.test",
            IdType = "CCCD",
            IdNumber = "079200012345",
            Nationality = "Việt Nam",
            DateOfBirth = new DateOnly(1995, 5, 15),
            IsVip = true,
            IsBlacklisted = true,
            Notes = "Cảnh báo lễ tân: khách cần đặt cọc 100%"
        }, default);

        Assert.True(updated);
        var savedProfile = Assert.Single(profiles);
        Assert.Equal("079200012345", savedProfile.IdNumber);
        Assert.Equal("CCCD", savedProfile.IdType);
        Assert.Equal("Việt Nam", savedProfile.Nationality);
        Assert.Equal(new DateOnly(1995, 5, 15), savedProfile.DateOfBirth);
        Assert.True(savedProfile.IsVip);
        Assert.True(savedProfile.IsBlacklisted);

        var directory = await new GetGuestDirectoryQueryHandler(db, scope).Handle(new(), default);
        var dirItem = Assert.Single(directory.Items);
        Assert.Equal("********2345", dirItem.IdCardNumber);
        Assert.Equal("CCCD", dirItem.IdType);
        Assert.Equal("Việt Nam", dirItem.Nationality);
        Assert.True(dirItem.IsBlacklisted);
        Assert.True(dirItem.IsVip);

        var detail = await new GetGuestHistoryQueryHandler(db, scope).Handle(new() { PhoneNumber = "0909123456" }, default);
        Assert.Equal("079200012345", detail.Profile.IdNumber);
        Assert.Equal("********2345", detail.Profile.IdCardNumber);
        Assert.Equal(new DateOnly(1995, 5, 15), detail.Profile.DateOfBirth);
        Assert.True(detail.Profile.IsBlacklisted);
    }
}
