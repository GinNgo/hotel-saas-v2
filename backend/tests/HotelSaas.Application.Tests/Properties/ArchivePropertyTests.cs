using System.Linq.Expressions;
using System.Reflection;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Properties.Commands.ArchiveProperty;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using HotelSaas.WebApi.Authorization;
using HotelSaas.WebApi.Controllers;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;
using static HotelSaas.Application.Tests.Public.GetPublicPropertiesSyntheticTests;

namespace HotelSaas.Application.Tests.Properties;

public sealed class ArchivePropertyTests
{
    private readonly Guid tenant = Guid.NewGuid();
    private readonly Guid id = Guid.NewGuid();
    private readonly CurrentPropertyService context = new() { IsTenantWide = true };
    private readonly CurrentUserContext owner;
    private readonly Property branch;
    private readonly Property main;
    private readonly List<Reservation> stays = [];
    private readonly List<Invoice> invoices = [];
    private readonly List<Payment> payments = [];
    private readonly List<CashierShift> shifts = [];
    private readonly List<string> writes = [];

    public ArchivePropertyTests()
    {
        owner = new CurrentUserContext(new CurrentTenantService { TenantId = tenant }, context)
        {
            UserId = Guid.NewGuid(), StaffRole = StaffRole.Owner, GlobalRole = GlobalUserRole.TenantStaff,
            TenantStatus = TenantStatus.Active
        };
        branch = new Property { Id = id, TenantId = tenant, Code = "B02", IsPublished = true, ReviewStatus = PropertyReviewStatus.Approved };
        main = new Property { Id = Guid.NewGuid(), TenantId = tenant, Code = "MAIN" };
    }

    [Fact]
    public void RouteRequiresDeletePermission()
    {
        var method = typeof(PropertyArchiveController).GetMethod(nameof(PropertyArchiveController.Archive))!;
        var permission = method.GetCustomAttribute<RequirePermissionAttribute>()!;
        Assert.Equal("PROPERTIES", permission.FunctionCode);
        Assert.Equal(PermissionAction.Delete, permission.RequiredAction);
    }

    [Theory]
    [InlineData("manager")]
    [InlineData("support")]
    [InlineData("branch")]
    [InlineData("revoked")]
    [InlineData("selected")]
    public async Task RequiresAuthoritativeChainOwner(string scope)
    {
        switch (scope)
        {
            case "manager": owner.StaffRole = StaffRole.Manager; break;
            case "support": owner.GlobalRole = GlobalUserRole.SuperAdmin; break;
            case "branch": context.IsTenantWide = false; break;
            case "revoked": context.ExcludedPropertyIds = [id]; break;
            case "selected": context.PropertyId = main.Id; break;
        }
        await Assert.ThrowsAsync<ForbiddenException>(Run);
        Assert.Empty(writes);
    }

    [Fact]
    public async Task ForeignBranchIsNotVisible()
    {
        branch.TenantId = Guid.NewGuid();
        await Assert.ThrowsAsync<NotFoundException>(Run);
        Assert.Empty(writes);
    }

    [Theory]
    [InlineData("MAIN")]
    [InlineData("LAST")]
    [InlineData("STAYS")]
    [InlineData("HOLDS")]
    [InlineData("PAYMENTS")]
    [InlineData("SHIFT")]
    [InlineData("BALANCE")]
    [InlineData("REFUND")]
    public async Task KeepsBranchUnchangedWhenBlocked(string reason)
    {
        var reservation = new Reservation
        {
            Id = Guid.NewGuid(), TenantId = tenant, PropertyId = id, Status = ReservationStatus.Cancelled,
            CheckInDate = new DateOnly(2030, 1, 1), CheckOutDate = new DateOnly(2030, 1, 2),
            CancelledAtUtc = new DateTime(2029, 11, 1, 0, 0, 0, DateTimeKind.Utc), TotalAmount = 100
        };
        stays.Add(reservation);
        switch (reason)
        {
            case "MAIN": branch.Code = "main"; break;
            case "LAST": main.Status = PropertyStatus.Inactive; break;
            case "STAYS": reservation.Status = ReservationStatus.Confirmed; break;
            case "HOLDS": reservation.Status = ReservationStatus.PendingPayment; break;
            case "PAYMENTS": payments.Add(new Payment { TenantId = tenant, PropertyId = id, Status = PaymentStatus.Pending }); break;
            case "SHIFT": shifts.Add(new CashierShift { TenantId = tenant, PropertyId = id, Status = CashierShiftStatus.Open }); break;
            case "BALANCE": invoices.Add(new Invoice { TenantId = tenant, ReservationId = reservation.Id, Balance = 100 }); break;
            case "REFUND": payments.Add(new Payment { TenantId = tenant, PropertyId = id, ReservationId = reservation.Id,
                Status = PaymentStatus.Completed, Amount = 100 }); break;
        }
        var error = await Assert.ThrowsAsync<ConflictException>(Run);
        Assert.Equal("ERR_ARCHIVE_" + reason, error.ErrorCode);
        Assert.True(branch.IsPublished);
        Assert.Equal(PropertyStatus.Active, branch.Status);
        Assert.Empty(writes);
    }

    [Fact]
    public async Task HidesListingAndRetainsSettledHistoryIgnoringOtherBranchActivity()
    {
        stays.Add(new Reservation { Id = Guid.NewGuid(), TenantId = tenant, PropertyId = main.Id, Status = ReservationStatus.CheckedIn });
        stays.Add(new Reservation { Id = Guid.NewGuid(), TenantId = tenant, PropertyId = id, Status = ReservationStatus.CheckedOut, TotalAmount = 500 });
        payments.Add(new Payment { TenantId = tenant, PropertyId = id, ReservationId = stays[1].Id, Status = PaymentStatus.Completed, Amount = 500 });
        payments.Add(new Payment { TenantId = tenant, PropertyId = main.Id, Status = PaymentStatus.Pending });
        await Run();
        Assert.Equal(new[] { "audit", "save", "commit" }, writes);
        Assert.Equal(PropertyStatus.Inactive, branch.Status);
        Assert.False(branch.IsPublished);
        Assert.Equal(PropertyReviewStatus.Draft, branch.ReviewStatus);
        Assert.Equal(PropertyStatus.Active, main.Status);
        Assert.Equal(2, payments.Count);
        Assert.Equal(2, stays.Count);
    }

    private Task Run()
    {
        var transaction = Stub.For<IDbContextTransaction>(name => name switch
        {
            "CommitAsync" => Record("commit", Task.CompletedTask),
            "DisposeAsync" => ValueTask.CompletedTask,
            _ => throw new NotSupportedException(name)
        });
        var db = Stub.For<IApplicationDbContext>(name => name switch
        {
            "BeginTransactionAsync" => Task.FromResult(transaction),
            "LockIdempotencyKeyAsync" => Task.CompletedTask,
            "get_Properties" => new Set<Property>([branch, main]),
            "get_Rooms" => new Set<Room>([]),
            "get_Reservations" => new Set<Reservation>(stays),
            "get_Invoices" => new Set<Invoice>(invoices),
            "get_CashierShifts" => new Set<CashierShift>(shifts),
            "get_Payments" => new Set<Payment>(payments),
            "SaveChangesAsync" => Record("save", Task.FromResult(1)),
            _ => throw new NotSupportedException(name)
        });
        var audit = Stub.For<IAuditLogService>(_ => Record("audit", Task.FromResult(new AuditLog())));
        return new ArchivePropertyCommandHandler(db, owner, audit, new CancellationPolicyService())
            .Handle(new ArchivePropertyCommand(id), CancellationToken.None);
    }

    private object Record(string action, object result)
    {
        writes.Add(action);
        return result;
    }

    public class Stub : DispatchProxy
    {
        private Func<string, object> resolve = null!;
        public static T For<T>(Func<string, object> resolve) where T : class
        {
            var proxy = Create<T, Stub>();
            ((Stub)(object)proxy).resolve = resolve;
            return proxy;
        }
        protected override object Invoke(MethodInfo? method, object?[]? args) => resolve(method!.Name);
    }

    private sealed class Set<T>(IEnumerable<T> data) : DbSet<T>, IQueryable<T> where T : class
    {
        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => throw new NotSupportedException();
        private readonly IQueryable<T> rows = data.AsQueryable();
        Type IQueryable.ElementType => typeof(T);
        Expression IQueryable.Expression => rows.Expression;
        IQueryProvider IQueryable.Provider => new ScalarProvider(rows.Provider);
    }

    private sealed class ScalarProvider(IQueryProvider source) : IAsyncQueryProvider
    {
        public IQueryable CreateQuery(Expression expression) => source.CreateQuery(expression);
        public IQueryable<T> CreateQuery<T>(Expression expression) => new TestAsyncQueryable<T>(expression, this);
        public object? Execute(Expression expression) => source.Execute(expression);
        public T Execute<T>(Expression expression) => source.Execute<T>(expression);
        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken token = default)
        {
            var result = source.Execute(expression);
            var method = typeof(Task).GetMethod(nameof(Task.FromResult))!.MakeGenericMethod(expression.Type);
            return (TResult)method.Invoke(null, [result])!;
        }
    }
}
