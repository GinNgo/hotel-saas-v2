using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.RoomTypes.Commands.CreateRoomType;
using HotelSaas.Application.RoomTypes.Commands.UpdateRoomType;
using System.Linq.Expressions;
using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;

namespace HotelSaas.Application.Tests.RoomTypes;

public sealed class RoomTypeCodeTests
{
    [Theory]
    [InlineData(" dlx ", true)]
    [InlineData("dlx", true)]
    [InlineData(" 0123456789abcd_12345 ", true)]
    [InlineData(" 0123456789abcd_123456 ", false)]
    [InlineData("   ", false)]
    [InlineData(null, false)]
    [InlineData("DL X", false)]
    [InlineData("D-LX", true)]
    [InlineData(" dlx-q1 ", true)]
    [InlineData("D/LX", false)]
    public void CreateAndUpdate_ValidateCanonicalCode(string? code, bool valid)
    {
        var create = new CreateRoomTypeCommand("Deluxe", code!, null, 100m, 2, null, null, null);
        var update = new UpdateRoomTypeCommand(Guid.NewGuid(), "Deluxe", code!, null, 100m, 2, null, null, null);
        var results = new[]
        {
            new CreateRoomTypeCommandValidator().Validate(create),
            new UpdateRoomTypeCommandValidator().Validate(update)
        };

        Assert.All(results, result =>
        {
            Assert.Equal(valid, result.IsValid);
            Assert.All(result.Errors, error => Assert.Equal("Code", error.PropertyName));
        });
    }

    [Fact]
    public async Task CanonicalCode_ConflictsOnlyWithAnotherRoomTypeInSameBranch()
    {
        var property = new Property { Id = Guid.NewGuid(), TenantId = Guid.NewGuid(), Status = PropertyStatus.Active };
        var original = new RoomType { Id = Guid.NewGuid(), TenantId = property.TenantId, PropertyId = property.Id, Code = "DLX" };
        var other = new RoomType { Id = Guid.NewGuid(), TenantId = property.TenantId, PropertyId = property.Id, Code = "SUP" };
        var remote = new RoomType { Id = Guid.NewGuid(), TenantId = property.TenantId, PropertyId = Guid.NewGuid(), Code = "STD" };
        var db = DispatchProxy.Create<IApplicationDbContext, Inventory>();
        var inventory = (Inventory)(object)db;
        inventory.Properties = new QuerySet<Property>([property]);
        inventory.RoomTypes = new QuerySet<RoomType>([original, other, remote]);
        var tenant = new CurrentTenantService { TenantId = property.TenantId };
        var branch = new CurrentPropertyService { PropertyId = property.Id, HeaderPropertyId = property.Id };
        var user = new CurrentUserContext(tenant, branch) { UserId = Guid.NewGuid() };
        var membership = new Membership();
        var create = new CreateRoomTypeCommandHandler(db, tenant, branch, user, membership);
        var update = new UpdateRoomTypeCommandHandler(db, tenant, branch, user, membership);
        var duplicate = new CreateRoomTypeCommand("Deluxe", "dlx", null, 100m, 2, null, null, null);
        var edit = new UpdateRoomTypeCommand(other.Id, "Superior", " dlx ", null, 100m, 2, null, null, null);

        await Assert.ThrowsAsync<ConflictException>(() => create.Handle(duplicate, default));
        await Assert.ThrowsAsync<ConflictException>(() => update.Handle(edit, default));
        Assert.Equal("SUP", other.Code);
        var same = await update.Handle(edit with { Code = " sup " }, default);
        Assert.Equal("SUP", same.Code);
        var separate = await update.Handle(edit with { Code = " std " }, default);
        Assert.Equal("STD", separate.Code);
        Assert.Equal("STD", other.Code);
    }

    public class Inventory : DispatchProxy
    {
        public DbSet<Property> Properties { get; set; } = null!;
        public DbSet<RoomType> RoomTypes { get; set; } = null!;
        protected override object? Invoke(MethodInfo? method, object?[]? args) => method?.Name switch
        {
            "get_Properties" => Properties,
            "get_RoomTypes" => RoomTypes,
            "get_Rooms" => new QuerySet<Room>([]),
            "SaveChangesAsync" => Task.FromResult(1),
            _ => throw new NotSupportedException(method?.Name)
        };
    }

    private sealed class QuerySet<T>(List<T> rows) : DbSet<T>, IQueryable<T> where T : class
    {
        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => null!;

        private readonly IQueryable<T> _source = rows.AsQueryable();
        Type IQueryable.ElementType => typeof(T);
        Expression IQueryable.Expression => _source.Expression;
        IQueryProvider IQueryable.Provider => new ScalarProvider(_source.Provider);
        IEnumerator<T> IEnumerable<T>.GetEnumerator() => _source.GetEnumerator();
        System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => _source.GetEnumerator();
    }

    private sealed class ScalarProvider(IQueryProvider source) : IAsyncQueryProvider
    {
        public IQueryable CreateQuery(Expression expression) => source.CreateQuery(expression);
        public IQueryable<T> CreateQuery<T>(Expression expression) => source.CreateQuery<T>(expression);
        public object? Execute(Expression expression) => source.Execute(expression);
        public TResult Execute<TResult>(Expression expression) => source.Execute<TResult>(expression);
        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                .MakeGenericMethod(expression.Type).Invoke(null, [source.Execute(expression)])!;
        }
    }

    private sealed class Membership : IMembershipLookupService
    {
        public Task<MembershipLookupResult> ResolveMembershipAsync(
            Guid tenantId, Guid userId, Guid? targetPropertyId, CancellationToken cancellationToken = default)
            => Task.FromResult(new MembershipLookupResult { Status = MembershipLookupStatus.Success });
    }
}
