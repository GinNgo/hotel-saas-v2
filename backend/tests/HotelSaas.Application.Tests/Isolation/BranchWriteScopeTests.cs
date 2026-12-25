using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Domain.Common;
using HotelSaas.Infrastructure.Persistence.Interceptors;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed class BranchWriteScopeTests
{
    // Run the real change tracker and scope checks, then stop before any database I/O.
    private sealed class NoWrite : SaveChangesInterceptor
    {
        public override InterceptionResult<int> SavingChanges(
            DbContextEventData eventData, InterceptionResult<int> result)
            => InterceptionResult<int>.SuppressWithResult(0);

        public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
            DbContextEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
            => ValueTask.FromResult(InterceptionResult<int>.SuppressWithResult(0));
    }

    private sealed class RoomEntry : BaseEntity, IPropertyScopedEntity
    {
        public Guid TenantId { get; set; }
        public Guid PropertyId { get; set; }
        public string Number { get; set; } = "101";
    }

    private sealed class ScopeContext(DbContextOptions<ScopeContext> options) : DbContext(options)
    {
        protected override void OnModelCreating(ModelBuilder builder) => builder.Entity<RoomEntry>();
    }

    private readonly Guid _tenantId = Guid.NewGuid();
    private readonly Guid _propertyId = Guid.NewGuid();

    private ScopeContext Create(bool tenantWide = false, bool selectProperty = true,
        bool selectTenant = true, Guid? header = null, params Guid[] excluded)
    {
        var scope = new TenantPropertySaveChangesInterceptor(
            new CurrentTenantService { TenantId = selectTenant ? _tenantId : null },
            new CurrentPropertyService
            {
                IsTenantWide = tenantWide,
                PropertyId = selectProperty ? _propertyId : null,
                HeaderPropertyId = header,
                ExcludedPropertyIds = excluded
            });
        return new ScopeContext(new DbContextOptionsBuilder<ScopeContext>()
            .UseNpgsql().AddInterceptors(scope, new NoWrite()).Options);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void NewRoom_InheritsSelectedBranch_WithoutChangingExplicitScope(bool tenantWide)
    {
        using var db = Create(tenantWide, header: _propertyId);
        var blank = new RoomEntry();
        var specified = new RoomEntry { TenantId = _tenantId, PropertyId = _propertyId };
        db.AddRange(blank, specified);

        db.SaveChanges();

        Assert.All(new[] { blank, specified }, room =>
        {
            Assert.Equal(_tenantId, room.TenantId);
            Assert.Equal(_propertyId, room.PropertyId);
        });
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task NewRoom_RequiresSelectedOrPermittedExplicitBranch(bool tenantWide)
    {
        await using var db = Create(tenantWide, selectProperty: false);
        db.Add(new RoomEntry());

        var error = await Assert.ThrowsAsync<ConflictException>(() => db.SaveChangesAsync());

        Assert.Equal("ERR_PROPERTY_REQUIRED", error.ErrorCode);
    }

    [Theory]
    [InlineData("absent", "ERR_TENANT_REQUIRED")]
    [InlineData("tenant", "ERR_CROSS_TENANT_MUTATION")]
    [InlineData("branch", "ERR_CROSS_PROPERTY_MUTATION")]
    [InlineData("revoked", "ERR_MEMBERSHIP_REVOKED")]
    public async Task NewRoom_RejectsUnknownOrUnauthorizedScope(string boundary, string expected)
    {
        var target = Guid.NewGuid();
        await using var db = Create(tenantWide: boundary == "revoked", selectTenant: boundary != "absent",
            excluded: boundary == "revoked" ? [target] : []);
        var room = new RoomEntry
        {
            TenantId = boundary == "tenant" ? Guid.NewGuid() : _tenantId,
            PropertyId = target
        };
        db.Add(room);

        var error = await Assert.ThrowsAsync<ForbiddenException>(() => db.SaveChangesAsync());

        Assert.Equal(expected, error.ErrorCode);
        Assert.Equal(EntityState.Added, db.Entry(room).State);
    }

    [Fact]
    public async Task Owner_CanChooseAnAllowedBranchWithoutActiveSelection()
    {
        await using var db = Create(tenantWide: true, selectProperty: false, excluded: [Guid.NewGuid()]);
        var room = new RoomEntry { PropertyId = _propertyId };
        db.Add(room);

        await db.SaveChangesAsync();

        Assert.Equal(_tenantId, room.TenantId);
        Assert.Equal(_propertyId, room.PropertyId);
    }

    [Theory]
    [InlineData(EntityState.Added)]
    [InlineData(EntityState.Modified)]
    [InlineData(EntityState.Deleted)]
    public async Task ExplicitHeader_PreventsWritesToAnotherBranch_EvenForOwner(EntityState state)
    {
        await using var db = Create(tenantWide: true, header: _propertyId);
        var room = new RoomEntry { Id = Guid.NewGuid(), TenantId = _tenantId, PropertyId = Guid.NewGuid() };
        db.Entry(room).State = state;

        var error = await Assert.ThrowsAsync<BadRequestException>(() => db.SaveChangesAsync());

        Assert.Equal("ERR_CONTEXT_MISMATCH", error.ErrorCode);
    }

    [Theory]
    [InlineData("tenant", "ERR_IMMUTABLE_SCOPE_FIELDS")]
    [InlineData("property", "ERR_IMMUTABLE_SCOPE_FIELDS")]
    [InlineData("revoked", "ERR_MEMBERSHIP_REVOKED")]
    [InlineData("missing", "ERR_TENANT_REQUIRED")]
    public async Task TrackedRoom_RejectsReassignmentOrRemovalAfterAccessLoss(string change, string expected)
    {
        await using var db = Create(tenantWide: true, selectTenant: change != "missing",
            excluded: change == "revoked" ? [_propertyId] : []);
        var room = new RoomEntry { Id = Guid.NewGuid(), TenantId = _tenantId, PropertyId = _propertyId };
        db.Attach(room);
        if (change == "tenant") room.TenantId = Guid.NewGuid();
        else if (change == "property") room.PropertyId = Guid.NewGuid();
        else db.Remove(room);

        var error = await Assert.ThrowsAsync<ForbiddenException>(() => db.SaveChangesAsync());

        Assert.Equal(expected, error.ErrorCode);
    }
}
