using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Staff.Commands.CreateRole;
using HotelSaas.Application.Staff.Commands.DeleteRole;
using HotelSaas.Application.Staff.Commands.DeleteStaffMember;
using HotelSaas.Application.Staff.Commands.UpdateRole;
using HotelSaas.Application.Staff.Commands.UpdateStaffMember;
using HotelSaas.Application.Staff.DTOs;
using HotelSaas.Application.Staff.Queries.GetPermissionFunctions;
using HotelSaas.Application.Staff.Queries.GetRolesWithPermissions;
using HotelSaas.Application.Staff.Queries.GetStaffRoles;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

public sealed partial class PlatformAndGovernanceWave3Tests
{
    public sealed class StaffRoleBoundaryTests
    {
        private readonly TestHarness _h = new();
        private readonly Guid _tenant = Guid.NewGuid();
        private readonly Guid _other = Guid.NewGuid();
        private readonly AccessRole _local;
        private readonly AccessRole _foreign;
        private readonly AccessRole _manager;
        private readonly AccessRole _admin;
        private readonly PermissionFunction _function = new()
        {
            Id = Guid.NewGuid(), Code = "FOLIO", Name = "Folio", ModuleCode = "PAYMENTS"
        };

        public StaffRoleBoundaryTests()
        {
            _h.TenantService.TenantId = _tenant;
            _h.CurrentUser.SetUser(Guid.NewGuid(), "owner@example.test", GlobalUserRole.TenantStaff);
            _h.CurrentUser.SetMembershipContext(_tenant, TenantStatus.Active, null, null, StaffRole.Owner,
                Guid.NewGuid(), true);
            _local = Role("CASHIER", _tenant);
            _foreign = Role("NIGHT_SHIFT", _other);
            _manager = Role("MANAGER", null);
            _admin = Role("SUPER_ADMIN", null);
            _h.Db.PermissionFunctions.Add(_function);
        }

        private AccessRole Role(string code, Guid? tenant)
        {
            var role = new AccessRole
            {
                Id = Guid.NewGuid(), TenantId = tenant, Code = code, Name = code, IsSystemRole = tenant is null
            };
            _h.Db.AccessRoles.Add(role);
            return role;
        }

        private TenantStaff Assign(Guid tenant, AccessRole role, StaffRole job = StaffRole.Receptionist)
        {
            var member = new TenantStaff
            {
                Id = Guid.NewGuid(), TenantId = tenant, Role = role, RoleId = role.Id, StaffRole = job,
                UserId = Guid.NewGuid(), IsActive = true
            };
            _h.Db.TenantStaffMembers.Add(member);
            return member;
        }

        private void AllowRead()
        {
            var permission = new RolePermission
            {
                Id = Guid.NewGuid(), FunctionId = _function.Id, Function = _function, RoleId = _local.Id, ActionMask = 1
            };
            _h.Db.RolePermissions.Add(permission);
            _local.Permissions.Add(permission);
        }

        [Fact]
        public async Task SelectionAndMatrix_ExcludePlatformAndOtherTenantRoles_AndCountLocalStaffOnly()
        {
            AllowRead();
            Assign(_tenant, _local);
            Assign(_other, _manager, StaffRole.Manager);
            _h.Db.PermissionFunctions.Add(new PermissionFunction { Id = Guid.NewGuid(), IsActive = false });

            var choices = await _h.Mediator.Send(new GetStaffRolesQuery());
            var roles = await _h.Mediator.Send(new GetRolesWithPermissionsQuery());
            var functions = await _h.Mediator.Send(new GetPermissionFunctionsQuery());

            Assert.Equal([_manager.Id, _local.Id], choices.Select(r => r.Id));
            Assert.Equal(choices.Select(r => r.Id), roles.Select(r => r.Id));
            Assert.Equal(0, roles[0].StaffCount);
            Assert.Equal(1, roles[1].StaffCount);
            var read = Assert.Single(roles[1].Permissions);
            Assert.Equal(Assert.Single(functions).Id, read.FunctionId);
            Assert.True(read.CanRead);
            Assert.False(read.CanDelete);
            Assert.False(read.CanApprove);
        }

        [Fact]
        public async Task CreateRole_ReservesSystemAndLocalCodes_AllowsReuseAcrossTenants()
        {
            var request = new CreateRoleCommand { Code = _manager.Code, Name = "Night audit" };
            await Assert.ThrowsAsync<InvalidOperationException>(() => _h.Mediator.Send(request));
            await Assert.ThrowsAsync<InvalidOperationException>(() => _h.Mediator.Send(request with { Code = _local.Code }));
            var created = await _h.Mediator.Send(request with
            {
                Code = _foreign.Code, Description = "  Night shift  ",
                Permissions =
                [
                    new RolePermissionInput { FunctionId = Guid.NewGuid(), CanRead = true },
                    new RolePermissionInput { FunctionId = _function.Id },
                    new RolePermissionInput
                    {
                        FunctionId = _function.Id, CanRead = true, CanCreate = true, CanUpdate = true,
                        CanDelete = true, CanApprove = true, CanExport = true
                    }
                ]
            });

            Assert.Equal(_tenant, created.TenantId);
            Assert.False(created.IsSystemRole);
            Assert.NotEqual(_foreign.Id, created.Id);
            Assert.Equal("Night shift", created.Description);
            var permission = Assert.Single(created.Permissions);
            Assert.Equal(63, permission.ActionMask);
            Assert.Equal(_function.Id, permission.FunctionId);
            Assert.Equal(created.Id, Assert.Single(_h.Db.RolePermissionList).RoleId);
        }

        [Fact]
        public async Task UpdateAndDelete_DenySystemForeignAndMissingRolesWithoutSaving()
        {
            var saves = 0;
            _h.Db.OnSaving = _ => saves++;
            Task Update(Guid id) => _h.Mediator.Send(new UpdateRoleCommand { Id = id, Name = "Replacement" });
            Task Delete(Guid id) => _h.Mediator.Send(new DeleteRoleCommand(id));

            foreach (var action in new Func<Guid, Task>[] { Update, Delete })
            {
                var denied = await Assert.ThrowsAsync<BadRequestException>(() => action(_manager.Id));
                Assert.Equal("ERR_SYSTEM_ROLE_IMMUTABLE", denied.ErrorCode);
                await Assert.ThrowsAsync<UnauthorizedAccessException>(() => action(_foreign.Id));
                await Assert.ThrowsAsync<NotFoundException>(() => action(Guid.NewGuid()));
            }
            Assert.Equal(0, saves);
            Assert.Empty(_h.Db.AuditLogList);
        }

        [Fact]
        public async Task UpdateRole_UnchangedPermissionDoesNotCreateAuditEvent()
        {
            AllowRead();
            var read = new RolePermissionInput { FunctionId = _function.Id, CanRead = true };
            var request = new UpdateRoleCommand { Id = _local.Id, Name = _local.Name, Permissions = [read] };
            await _h.Mediator.Send(request);
            Assert.Empty(_h.Db.AuditLogList);
            Assert.Equal(1, Assert.Single(_h.Db.RolePermissionList).ActionMask);
        }

        [Fact]
        public async Task UpdateRole_AuditsPermissionChange_AndReplacesOldMask()
        {
            AllowRead();
            Assign(_tenant, _local);
            var read = new RolePermissionInput { FunctionId = _function.Id, CanRead = true };
            var updated = await _h.Mediator.Send(new UpdateRoleCommand
            {
                Id = _local.Id, Name = _local.Name,
                Permissions = [read with { CanExport = true }, read with { FunctionId = Guid.NewGuid() },
                    new RolePermissionInput { FunctionId = _function.Id }]
            });

            Assert.Equal(1, updated.StaffCount);
            Assert.Equal(33, Assert.Single(updated.Permissions).ActionMask);
            Assert.Equal(33, Assert.Single(_h.Db.RolePermissionList).ActionMask);
            var audit = Assert.Single(_h.Db.AuditLogList);
            Assert.Equal(_tenant, audit.TenantId);
            Assert.Equal(_local.Id, audit.EntityId);
            Assert.Equal(_h.CurrentUser.UserId, audit.UserId);
            Assert.Contains("FOLIO:1", audit.OldValues);
            Assert.Contains("FOLIO:33", audit.NewValues);
        }

        [Fact]
        public async Task DeleteRole_InUseBlocksDeletion_UntilStaffReassigned()
        {
            AllowRead();
            var staff = Assign(_tenant, _local);
            var command = new DeleteRoleCommand(_local.Id);
            var conflict = await Assert.ThrowsAsync<ConflictException>(() => _h.Mediator.Send(command));
            Assert.Equal("ERR_ROLE_IN_USE", conflict.ErrorCode);
            Assert.Single(_h.Db.RolePermissionList);

            var saved = await _h.Mediator.Send(new UpdateStaffMemberCommand { Id = staff.Id, RoleId = _manager.Id });
            Assert.Equal(StaffRole.Manager, saved.StaffRole);
            Assert.True(await _h.Mediator.Send(command));
            Assert.DoesNotContain(_local, _h.Db.AccessRoleList);
            Assert.Empty(_h.Db.RolePermissionList);
        }

        [Fact]
        public async Task StaffMember_RejectsForeignBranchForeignRoleAndPlatformRole()
        {
            var member = Assign(_tenant, _local);
            var foreignBranch = new Property { Id = Guid.NewGuid(), TenantId = _other };
            _h.Db.Properties.Add(foreignBranch);
            var request = new UpdateStaffMemberCommand { Id = member.Id, IsActive = false };
            await Assert.ThrowsAsync<NotFoundException>(() =>
                _h.Mediator.Send(request with { PropertyId = foreignBranch.Id }));
            await Assert.ThrowsAsync<NotFoundException>(() =>
                _h.Mediator.Send(request with { RoleId = _foreign.Id }));
            await Assert.ThrowsAsync<ForbiddenException>(() =>
                _h.Mediator.Send(request with { RoleId = _admin.Id }));
            Assert.Equal(_local.Id, member.RoleId);
            Assert.True(member.IsActive);
            Assert.True(member.IsTenantWide);
        }

        [Fact]
        public async Task StaffMember_AssignsAndClearsBranch_WithoutDroppingOccupation()
        {
            var member = Assign(_tenant, _manager, StaffRole.Manager);
            member.User = new User { Id = member.UserId, FullName = "Night clerk", Email = "clerk@example.test" };
            var branch = new Property { Id = Guid.NewGuid(), TenantId = _tenant, Name = "Airport" };
            _h.Db.Properties.Add(branch);
            var saved = await _h.Mediator.Send(new UpdateStaffMemberCommand
            {
                Id = member.Id, RoleId = _local.Id, PropertyId = branch.Id,
                StaffRole = StaffRole.Receptionist, IsActive = false
            });

            Assert.Equal(_local.Code, saved.RoleCode);
            Assert.Equal(member.User.Email, saved.Email);
            Assert.Equal(StaffRole.Receptionist, saved.StaffRole);
            Assert.False(saved.IsTenantWide);
            Assert.False(saved.IsActive);
            Assert.Equal(branch.Name, saved.PropertyName);

            var cleared = await _h.Mediator.Send(new UpdateStaffMemberCommand { Id = member.Id, PropertyId = Guid.Empty });
            Assert.True(cleared.IsTenantWide);
            Assert.Null(cleared.PropertyName);
            Assert.Equal(StaffRole.Receptionist, cleared.StaffRole);
        }

        [Theory]
        [InlineData(false)]
        [InlineData(true)]
        public async Task MissingTenant_RejectsStaffChanges(bool empty)
        {
            var staff = Assign(_tenant, _local);
            _h.TenantService.TenantId = empty ? Guid.Empty : null;
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                _h.Mediator.Send(new UpdateStaffMemberCommand { Id = staff.Id, IsActive = false }));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                _h.Mediator.Send(new DeleteStaffMemberCommand(staff.Id)));
            Assert.True(Assert.Single(_h.Db.TenantStaffList).IsActive);
        }

        [Fact]
        public async Task DeleteStaff_LastOwnerNeedsAnotherActiveOwnerInSameTenant()
        {
            var ownerRole = Role("OWNER", null);
            var owner = Assign(_tenant, ownerRole, StaffRole.Owner);
            var otherOwner = Assign(_other, ownerRole, StaffRole.Owner);
            var backup = Assign(_tenant, ownerRole, StaffRole.Owner);
            backup.IsActive = false;

            await Assert.ThrowsAsync<NotFoundException>(() => _h.Mediator.Send(new DeleteStaffMemberCommand(otherOwner.Id)));
            await Assert.ThrowsAsync<InvalidOperationException>(() => _h.Mediator.Send(new DeleteStaffMemberCommand(owner.Id)));
            Assert.Contains(owner, _h.Db.TenantStaffList);

            backup.IsActive = true;
            Assert.True(await _h.Mediator.Send(new DeleteStaffMemberCommand(owner.Id)));
            Assert.DoesNotContain(owner, _h.Db.TenantStaffList);
            Assert.Contains(backup, _h.Db.TenantStaffList);
            Assert.Contains(otherOwner, _h.Db.TenantStaffList);
        }
    }
}
