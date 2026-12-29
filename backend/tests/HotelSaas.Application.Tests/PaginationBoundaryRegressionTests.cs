using System.Linq.Expressions;
using System.Reflection;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Notifications.Queries.GetNotifications;
using HotelSaas.Application.Public.Queries.GetPublicProperties;
using HotelSaas.Domain.Entities;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using static HotelSaas.Application.Tests.Public.GetPublicPropertiesSyntheticTests;

namespace HotelSaas.Application.Tests;

/// <summary>Checks pages whose offsets previously wrapped to negative values or zero.</summary>
public sealed class PaginationBoundaryRegressionTests
{
    [Theory]
    [InlineData(int.MaxValue, 10)]
    [InlineData(536870913, 8)]
    public async Task Discovery_ReturnsEmptyPageAndRetainsFilteredTotal(int page, int size)
    {
        var handler = new GetPublicPropertiesQueryHandler(new TestApplicationDbContext(CatalogWithInactive));
        var query = new GetPublicPropertiesQuery(Page: page, PageSize: size);

        var result = Assert.IsType<PagedPropertyList>(await handler.Handle(query, default));

        Assert.Empty(result);
        Assert.Equal(7, result.TotalCount);
        Assert.NotNull(result.Facets);
    }

    [Fact]
    public async Task Notifications_KeepOnlyTheUsersUnreadTotalOnAnEmptyPage()
    {
        var tenantId = Guid.NewGuid();
        var tenant = new CurrentTenantService { TenantId = tenantId };
        var user = new CurrentUserContext(tenant, new CurrentPropertyService()) { UserId = Guid.NewGuid() };
        var db = DispatchProxy.Create<IApplicationDbContext, PageContext>();
        ((PageContext)db).Notifications = new QuerySet<Notification>([
            new() { TenantId = tenantId, UserId = user.UserId },
            new() { TenantId = tenantId, UserId = user.UserId, IsRead = true },
            new() { TenantId = tenantId, UserId = Guid.NewGuid() },
            new() { TenantId = Guid.NewGuid(), UserId = user.UserId }
        ]);
        var handler = new GetNotificationsQueryHandler(db, tenant, user);

        var result = await handler.Handle(new(int.MaxValue, 10, UnreadOnly: true), default);

        Assert.Empty(result.Items);
        Assert.Equal(1, result.TotalCount);
        Assert.Equal(int.MaxValue, result.Page);
        Assert.Equal(10, result.PageSize);
    }

    public class PageContext : DispatchProxy
    {
        public DbSet<Notification>? Notifications { get; set; }

        protected override object? Invoke(MethodInfo? method, object?[]? args) => method?.Name switch
        {
            "get_Notifications" => Notifications,
            _ => throw new NotSupportedException(method?.Name)
        };
    }

    /// <summary>Extends the synthetic query fixture with async Count and FirstOrDefault.</summary>
    private sealed class QuerySet<T>(T[] rows) : DbSet<T>, IQueryable<T>, IAsyncQueryProvider where T : class
    {
        private readonly IQueryable<T> _source = rows.AsQueryable();
        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => throw new NotSupportedException();
        Type IQueryable.ElementType => typeof(T);
        Expression IQueryable.Expression => _source.Expression;
        IQueryProvider IQueryable.Provider => this;
        IQueryable IQueryProvider.CreateQuery(Expression expression) => throw new NotSupportedException();
        IQueryable<TItem> IQueryProvider.CreateQuery<TItem>(Expression expression) => new TestAsyncQueryable<TItem>(expression, this);
        object? IQueryProvider.Execute(Expression expression) => _source.Provider.Execute(expression);
        TResult IQueryProvider.Execute<TResult>(Expression expression) => _source.Provider.Execute<TResult>(expression);

        TResult IAsyncQueryProvider.ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            if (typeof(TResult) == typeof(Task<int>))
                return (TResult)(object)Task.FromResult(_source.Provider.Execute<int>(expression));
            return (TResult)(object)Task.FromResult(_source.Provider.Execute<T>(expression));
        }
    }
}
