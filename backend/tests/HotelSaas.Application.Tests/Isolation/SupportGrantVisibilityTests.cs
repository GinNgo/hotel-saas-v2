using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.SupportGrants.Commands.CreateSupportGrant;
using HotelSaas.Application.SupportGrants.Commands.LogSupportDiagnosticAccess;
using HotelSaas.Application.SupportGrants.Commands.RevokeSupportGrant;
using HotelSaas.Application.SupportGrants.Queries.GetPlatformSupportGrants;
using HotelSaas.Application.SupportGrants.Queries.GetTenantSupportGrants;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

public sealed partial class PlatformAndGovernanceWave3Tests
{
    public sealed class SupportGrantVisibilityTests
    {
        private readonly Guid _tenantId = Guid.NewGuid();
        private readonly Guid _otherId = Guid.NewGuid();
        private readonly DateTime _now = DateTime.UtcNow;
        private readonly TestHarness _h = new();
        private readonly User _owner = new()
        {
            Id = Guid.NewGuid(), Email = "owner@example.test", GlobalRole = GlobalUserRole.TenantStaff, IsActive = true
        };
        private readonly User _support = new()
        {
            Id = Guid.NewGuid(), Email = "agent@example.test", FullName = "Agent",
            GlobalRole = GlobalUserRole.SuperAdmin, IsActive = true
        };

        public SupportGrantVisibilityTests()
        {
            _h.TenantService.TenantId = _tenantId;
            _h.CurrentUser.SetUser(_owner.Id, _owner.Email, _owner.GlobalRole);
            _h.CurrentUser.SetMembershipContext(_tenantId, TenantStatus.Active, null, null, StaffRole.Owner,
                Guid.NewGuid(), true);
            _h.Db.Users.AddRange(_support, _owner);
            _h.Db.Tenants.Add(new Tenant { Id = _tenantId, Name = "Hotel A" });
        }

        private void AsSupport()
        {
            _h.TenantService.TenantId = null;
            _h.CurrentUser.SetUser(_support.Id, _support.Email, _support.GlobalRole);
            _h.CurrentUser.TenantId = null;
            _h.CurrentUser.StaffRole = null;
        }

        private SupportAccessGrant Grant(Guid tenant, int ageMinutes)
        {
            var grant = new SupportAccessGrant
            {
                Id = Guid.NewGuid(), TenantId = tenant, GrantedByUserId = _owner.Id, TargetSupportUserId = _support.Id,
                CreatedAtUtc = _now.AddMinutes(-ageMinutes), ExpiresAtUtc = _now.AddHours(1), Scope = "DIAGNOSTIC"
            };
            _h.Db.SupportAccessGrants.Add(grant);
            return grant;
        }

        [Fact]
        public async Task OwnerHistory_SeparatesTenants_AndKeepsRevokedAndExpiredRecords()
        {
            var active = Grant(_tenantId, 60);
            var expired = Grant(_tenantId, 50);
            expired.ExpiresAtUtc = _now.AddMinutes(-1);
            expired.GrantedByUserId = expired.TargetSupportUserId = Guid.NewGuid();
            var revoked = Grant(_tenantId, 40);
            revoked.RevokedAtUtc = _now.AddMinutes(-20);
            revoked.ExpiresAtUtc = _now.AddMinutes(-1);
            Grant(_otherId, 1);

            var history = await _h.Mediator.Send(new GetTenantSupportGrantsQuery());

            Assert.All(history, row =>
            {
                Assert.Equal(_tenantId, row.TenantId);
                Assert.Equal("Hotel A", row.TenantName);
                Assert.Equal(row.Id == active.Id, row.IsCurrentlyActive);
            });
            Assert.Collection(history,
                row =>
                {
                    Assert.Equal(revoked.Id, row.Id);
                    Assert.Equal("REVOKED", row.Status);
                },
                row =>
                {
                    Assert.Equal(expired.Id, row.Id);
                    Assert.Equal("EXPIRED", row.Status);
                    Assert.Equal(string.Empty, row.GrantedByEmail);
                    Assert.Equal(string.Empty, row.TargetSupportEmail);
                    Assert.Equal("Platform Support", row.TargetSupportName);
                },
                row =>
                {
                    Assert.Equal(active.Id, row.Id);
                    Assert.Equal("ACTIVE", row.Status);
                    Assert.Equal(_owner.Email, row.GrantedByEmail);
                    Assert.Equal(_support.Email, row.TargetSupportEmail);
                    Assert.Equal(_support.FullName, row.TargetSupportName);
                });
        }

        [Fact]
        public async Task PlatformHistory_TenantAndActivityFiltersCompose_AndMissingDirectoryEntriesDoNotHideHistory()
        {
            AsSupport();
            var active = Grant(_tenantId, 10);
            Grant(_tenantId, 20).ExpiresAtUtc = _now.AddMinutes(-1);
            Grant(_tenantId, 30).RevokedAtUtc = _now.AddMinutes(-10);
            var foreign = Grant(_otherId, 1);
            foreign.GrantedByUserId = foreign.TargetSupportUserId = Guid.NewGuid();

            var all = await _h.Mediator.Send(new GetPlatformSupportGrantsQuery());
            var enabled = await _h.Mediator.Send(new GetPlatformSupportGrantsQuery(Guid.Empty, OnlyActive: true));
            var filtered = await _h.Mediator.Send(new GetPlatformSupportGrantsQuery(_tenantId, OnlyActive: true));

            Assert.Equal(4, all.Count);
            Assert.Equal([foreign.Id, active.Id], enabled.Select(row => row.Id));
            Assert.Equal("Unknown Tenant", enabled[0].TenantName);
            Assert.Equal("Platform Support", enabled[0].TargetSupportName);
            Assert.Empty(enabled[0].TargetSupportEmail);
            Assert.Empty(enabled[0].GrantedByEmail);
            var row = Assert.Single(filtered);
            Assert.Equal(active.Id, row.Id);
            Assert.Equal("Hotel A", row.TenantName);
            Assert.Equal(_owner.Email, row.GrantedByEmail);
            Assert.Equal(_support.Email, row.TargetSupportEmail);
            Assert.Equal(_support.FullName, row.TargetSupportName);
        }

        [Theory]
        [InlineData(StaffRole.Manager)]
        [InlineData(StaffRole.Housekeeper)]
        [InlineData(StaffRole.Receptionist)]
        public async Task NonOwners_CannotReadOrManageSupportAccess(StaffRole role)
        {
            var grant = Grant(_tenantId, 1);
            _h.CurrentUser.StaffRole = role;
            Func<Task>[] requests =
            [
                () => _h.Mediator.Send(new GetTenantSupportGrantsQuery()),
                () => _h.Mediator.Send(new GetTenantSupportAuditLogsQuery()),
                () => _h.Mediator.Send(new GetAvailableSupportUsersQuery()),
                () => _h.Mediator.Send(new RevokeSupportGrantCommand(grant.Id))
            ];
            foreach (var request in requests)
            {
                var denied = await Assert.ThrowsAsync<ForbiddenException>(request);
                Assert.Equal("ERR_OWNER_REQUIRED", denied.ErrorCode);
            }

            Assert.Null(grant.RevokedAtUtc);
            Assert.Empty(_h.Db.SupportAuditLogList);
        }

        [Fact]
        public async Task TenantOwner_CannotQueryPlatformOrActAsSupport()
        {
            var grant = Grant(_tenantId, 5);
            var denied = await Assert.ThrowsAsync<ForbiddenException>(() =>
                _h.Mediator.Send(new GetPlatformSupportGrantsQuery(_tenantId)));
            Assert.Equal("ERR_FORBIDDEN", denied.ErrorCode);
            denied = await Assert.ThrowsAsync<ForbiddenException>(() =>
                _h.Mediator.Send(new LogSupportDiagnosticAccessCommand(grant.Id)));
            Assert.Equal("ERR_FORBIDDEN", denied.ErrorCode);
            Assert.Empty(_h.Db.SupportAuditLogList);
        }

        [Theory]
        [InlineData(true)]
        [InlineData(false)]
        public async Task MissingTenant_DeniesHistoryEvenToOwner(bool empty)
        {
            _h.TenantService.TenantId = null;
            _h.CurrentUser.TenantId = empty ? Guid.Empty : null;

            var denied = await Assert.ThrowsAsync<ForbiddenException>(() =>
                _h.Mediator.Send(new GetTenantSupportGrantsQuery()));
            Assert.Equal("ERR_TENANT_REQUIRED", denied.ErrorCode);
        }

        [Fact]
        public async Task Owner_CanOnlySelectAndGrantToActiveSupportUsers()
        {
            var disabled = new User { Id = Guid.NewGuid(), GlobalRole = GlobalUserRole.SuperAdmin, IsActive = false };
            _h.Db.Users.Add(disabled);
            var available = await _h.Mediator.Send(new GetAvailableSupportUsersQuery());
            Assert.Equal(_support.Id, Assert.Single(available).UserId);

            var expires = _now.AddHours(1).ToLocalTime();
            var command = new CreateSupportGrantCommand(_support.Id, " read_only ", "  Inspect folio  ", expires);
            foreach (var id in new[] { disabled.Id, _owner.Id, Guid.NewGuid() })
            {
                var error = await Assert.ThrowsAsync<BadRequestException>(() =>
                    _h.Mediator.Send(command with { TargetSupportUserId = id }));
                Assert.Equal("ERR_INVALID_SUPPORT_USER", error.ErrorCode);
            }
            Assert.Empty(_h.Db.SupportAccessGrantList);
            Assert.Empty(_h.Db.SupportAuditLogList);

            var grant = await _h.Mediator.Send(command);
            Assert.Equal("READ_ONLY", grant.Scope);
            Assert.Equal("Inspect folio", grant.Reason);
            Assert.Equal(expires.ToUniversalTime(), grant.ExpiresAtUtc);
            Assert.Equal(DateTimeKind.Utc, grant.ExpiresAtUtc.Kind);
            Assert.Equal(grant.Id, Assert.Single(_h.Db.SupportAuditLogList).SupportAccessGrantId);
        }

        [Fact]
        public async Task Revocation_RejectsForeignGrant_AndRecordsLocalRevocationOnlyOnce()
        {
            var foreign = Grant(_otherId, 10);
            var local = Grant(_tenantId, 5);
            local.GrantedByUserId = local.TargetSupportUserId = Guid.NewGuid();
            await Assert.ThrowsAsync<NotFoundException>(() => _h.Mediator.Send(new RevokeSupportGrantCommand(foreign.Id)));

            var first = await _h.Mediator.Send(new RevokeSupportGrantCommand(local.Id));
            var retry = await _h.Mediator.Send(new RevokeSupportGrantCommand(local.Id, "Repeated request"));

            Assert.Null(foreign.RevokedAtUtc);
            Assert.Equal("REVOKED", first.Status);
            Assert.Equal(_owner.Id, first.RevokedByUserId);
            Assert.Equal(first.RevokedAtUtc, retry.RevokedAtUtc);
            Assert.Equal(_owner.Email, retry.GrantedByEmail);
            Assert.Empty(retry.TargetSupportEmail);
            var log = Assert.Single(_h.Db.SupportAuditLogList);
            Assert.Equal(local.Id, log.SupportAccessGrantId);
            Assert.Equal("GRANT_REVOKED", log.Action);
            Assert.Contains("Revoked by tenant owner", log.DetailsJson);
        }

        [Fact]
        public async Task AuditHistory_FiltersBeforeLimitingToLatestHundred_AndResolvesActors()
        {
            var first = Grant(_tenantId, 500);
            var second = Grant(_tenantId, 400);
            var foreign = Grant(_otherId, 300);
            void Record(SupportAccessGrant grant, Guid actor, int age)
            {
                _h.Db.SupportAuditLogs.Add(new SupportAuditLog
                {
                    Id = Guid.NewGuid(), TenantId = grant.TenantId, SupportAccessGrantId = grant.Id,
                    ActorUserId = actor, Action = "VIEW_DIAGNOSTICS", CreatedAtUtc = _now.AddMinutes(-age)
                });
            }

            Record(second, Guid.NewGuid(), 200);
            for (var i = 1; i <= 101; i++)
            {
                Record(first, _support.Id, i);
            }
            Record(foreign, _support.Id, 0);

            var history = await _h.Mediator.Send(new GetTenantSupportAuditLogsQuery());
            var older = await _h.Mediator.Send(new GetTenantSupportAuditLogsQuery(second.Id));
            var outside = await _h.Mediator.Send(new GetTenantSupportAuditLogsQuery(foreign.Id));

            Assert.Equal(Enumerable.Range(1, 100).Select(i => _now.AddMinutes(-i)), history.Select(r => r.CreatedAtUtc));
            Assert.All(history, row =>
            {
                Assert.Equal(first.Id, row.SupportAccessGrantId);
                Assert.Equal(_support.Email, row.ActorEmail);
            });
            Assert.Empty(Assert.Single(older).ActorEmail);
            Assert.Empty(outside);
        }

        [Fact]
        public async Task Diagnostics_CountsCurrentGuestsAndDistinctActiveStaffOnlyInGrantedTenant()
        {
            var grant = Grant(_tenantId, 5);
            AsSupport();
            var busy = Guid.NewGuid();
            var empty = Guid.NewGuid();
            _h.Db.Properties.AddRange(
                new Property { Id = busy, Name = "A", TenantId = _tenantId },
                new Property { Id = empty, Name = "B", TenantId = _tenantId },
                new Property { Id = Guid.NewGuid(), Name = "C", TenantId = _otherId });
            _h.Db.Rooms.AddRange(
                new Room { TenantId = _tenantId, PropertyId = busy },
                new Room { TenantId = _otherId, PropertyId = Guid.NewGuid() });
            foreach (var status in new[] { ReservationStatus.CheckedIn, ReservationStatus.CheckedOut,
                         ReservationStatus.Cancelled, ReservationStatus.NoShow })
            {
                _h.Db.Reservations.Add(new Reservation { TenantId = _tenantId, PropertyId = busy, Status = status });
            }
            _h.Db.TenantStaffMembers.AddRange(
                new TenantStaff { TenantId = _tenantId, UserId = _owner.Id, PropertyId = busy },
                new TenantStaff { TenantId = _tenantId, UserId = _owner.Id, PropertyId = empty },
                new TenantStaff { TenantId = _tenantId, UserId = Guid.NewGuid(), IsActive = false },
                new TenantStaff { TenantId = _otherId, UserId = Guid.NewGuid() });

            var snapshot = await _h.Mediator.Send(new LogSupportDiagnosticAccessCommand(grant.Id));

            Assert.Equal(1, snapshot.TotalRooms);
            Assert.Equal(1, snapshot.ActiveStaffCount);
            Assert.Equal([(busy, 1, 1), (empty, 0, 0)],
                snapshot.Branches.Select(b => (b.PropertyId, b.RoomCount, b.ActiveReservationsCount)));
            var entry = Assert.Single(_h.Db.SupportAuditLogList);
            Assert.Equal(_support.Id, entry.ActorUserId);
            Assert.Equal($"/api/platform/support-grants/{grant.Id}/diagnostics", entry.ResourcePath);
        }
    }
}
