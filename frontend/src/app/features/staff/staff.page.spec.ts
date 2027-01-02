import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StaffRole } from '../../core/models/staff.model';
import { StaffService } from '../../core/services/staff.service';
import { GuestService } from '../../core/services/guest.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import { LoadingOverlayService } from '../../core/services/loading-overlay.service';
import { PropertyManagementService } from '../../core/services/property-management.service';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { GuestsPage } from '../guests/guests.page';
import { RolesManagementComponent } from './roles-management.component';
import { StaffPage } from './staff.page';
import { PermissionsMatrixComponent } from './permissions-matrix.component';

const functions = [
  { id: 'f1', code: 'ROOMS', name: 'Phòng', moduleCode: 'PMS', supportedActionMask: 15 },
  { id: 'f2', code: 'STAFF', name: 'Nhân sự', moduleCode: 'PMS', supportedActionMask: 15 }
];
const role = {
  id: 'r1', name: 'Thử', code: 'CUSTOM', isActive: true, isSystemRole: false, staffCount: 0,
  permissions: [{ functionId: 'f1', functionCode: 'ROOMS', functionName: 'Phòng', moduleCode: 'PMS',
    actionMask: 1, canRead: true, canUpdate: false, canDelete: false, canCreate: false,
    canApprove: false, canExport: false }]
};
const staff = {
  getStaffMembers: vi.fn(() => of({ items: [{ id: 's1', fullName: 'An', staffRole: 3, isActive: true }], totalCount: 41 })),
  getRoles: vi.fn(() => of([role])),
  restoreInheritance: vi.fn(() => of(true)),
  updateStaffMember: vi.fn(() => of(true)),
  getPermissionFunctions: vi.fn(() => of(functions)),
  getRolesWithPermissions: vi.fn(() => of([role])),
  createRole: vi.fn(() => of(role)), updateRole: vi.fn(() => of(role)), deleteRole: vi.fn(() => of(true))
};
const auth = { hasPermission: vi.fn((code: string, _action: number) => code !== 'PROPERTIES') };
const guests = { getGuestDirectory: vi.fn(() => of({ items: [{ id: 'g1', fullName: 'An', loyaltyTier: 'Silver', totalSpent: 0, totalStays: 1 }], totalCount: 41 })) };

describe('Admin lists and roles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [StaffPage, GuestsPage, RolesManagementComponent],
      providers: [
        { provide: StaffService, useValue: staff },
        { provide: AuthService, useValue: auth },
        { provide: GuestService, useValue: guests },
        { provide: PropertyManagementService, useValue: {} },
        { provide: AlertService, useValue: { toastSuccess: vi.fn(), toastError: vi.fn() } },
        { provide: LoadingOverlayService, useValue: { begin: vi.fn(), end: vi.fn() } }
      ]
    });
  });

  it('restores a blocked branch only after confirmation and reloads assignments', async () => {
    const fixture = TestBed.createComponent(StaffPage);
    const page = fixture.componentInstance;
    const confirm = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    Object.assign(TestBed.inject(AlertService), { confirmAction: confirm });
    fixture.detectChanges();
    const member = { ...page.staffList()[0], userId: 'desk', propertyId: 'p1', propertyName: 'East',
      canRestoreInheritance: true, isActive: false };
    await page.restoreInheritance(member);
    expect(staff.restoreInheritance).not.toHaveBeenCalled();
    await page.restoreInheritance(member);
    expect(staff.restoreInheritance).toHaveBeenCalledExactlyOnceWith(member.id);
    expect(staff.getStaffMembers).toHaveBeenCalledTimes(2);
  });

  it('retains a custom role occupation and explicitly clears the branch when assigning HQ', () => {
    const fixture = TestBed.createComponent(StaffPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.pageData.update(data => data && { ...data, canAssignTenantWide: true });
    const member = { ...page.staffList()[0], userId: 'desk', propertyId: 'p1', roleId: role.id,
      staffRole: StaffRole.Housekeeper };
    page.openEditModal(member);
    page.editForm.propertyId = null;
    page.submitEdit();
    expect(staff.updateStaffMember).toHaveBeenCalledWith(member.id, expect.objectContaining({
      roleId: role.id, staffRole: StaffRole.Housekeeper, propertyId: '00000000-0000-0000-0000-000000000000'
    }));
  });

  it('limits individual and bulk grants to the actions supported by each function', () => {
    staff.getPermissionFunctions.mockReturnValueOnce(of([{ ...functions[0], supportedActionMask: 1 }]));
    const editor = TestBed.createComponent(RolesManagementComponent);
    editor.detectChanges();
    editor.componentInstance.openCreateRoleModal();
    const fixture = TestBed.createComponent(PermissionsMatrixComponent);
    const matrix = fixture.componentInstance;
    fixture.componentRef.setInput('rows', editor.componentInstance.matrixRows());
    matrix.rowsChange.subscribe(rows => fixture.componentRef.setInput('rows', rows));
    const row = matrix.rows()[0];
    matrix.toggleCell(row, 'canDelete');
    matrix.toggleColumn('canUpdate');
    expect(matrix.rows()[0]).toMatchObject({ canRead: false, canUpdate: false, canDelete: false });
    matrix.applyGlobalScorePreset(15);
    expect(matrix.rows()[0]).toMatchObject({ canRead: true, canCreate: false, canUpdate: false, canDelete: false });
    expect(matrix.globalMasterState()).toBe('all');
    matrix.toggleAllMaster();
    expect(matrix.rows()[0].canRead).toBe(false);
  });

  it('starts both creation paths empty and preserves rights on edit or explicit clone', () => {
    const fixture = TestBed.createComponent(StaffPage);
    fixture.detectChanges();
    expect(staff.getPermissionFunctions).not.toHaveBeenCalled();
    fixture.componentInstance.activeTab.set('roles');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const create = Array.from(root.querySelectorAll('button')).filter(b => b.textContent.includes('Tạo chức vụ mới'));
    expect(create).toHaveLength(1);
    create[0].click();
    fixture.detectChanges();
    const child: RolesManagementComponent = fixture.debugElement.query(By.directive(RolesManagementComponent)).componentInstance;
    expect(child.matrixRows()).toHaveLength(2);
    expect(child.matrixRows().every(r => !r.canRead && !r.canUpdate && !r.canCreate && !r.canDelete && !r.canApprove && !r.canExport)).toBe(true);
    child.openEditRoleModal(role);
    expect(child.matrixRows().map(r => r.canRead)).toEqual([true, false]);
    child.cloneRoleToCustom(role);
    expect(child.matrixRows().map(r => r.canRead)).toEqual([true, false]);
    child.openCreateRoleModal();
    expect(child.matrixRows().some(r => r.canRead)).toBe(false);
  });

  it('does not expose the roles tab without ROLES read permission', () => {
    auth.hasPermission.mockReturnValue(false);
    try {
      const fixture = TestBed.createComponent(StaffPage);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('[role="tab"]')).toHaveLength(1);
      expect(staff.getRolesWithPermissions).not.toHaveBeenCalled();
    } finally {
      auth.hasPermission.mockImplementation(code => code !== 'PROPERTIES');
    }
  });

  it('waits for the function list before building a matrix or enabling creation', () => {
    const pending = new Subject<typeof functions>();
    staff.getPermissionFunctions.mockReturnValueOnce(pending);
    const fixture = TestBed.createComponent(RolesManagementComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    component.openCreateRoleModal();
    expect(component.showRoleModal()).toBe(false);
    expect(component.loading()).toBe(true);
    pending.next(functions);
    pending.complete();
    expect(component.inlineMatrixRows().map(r => r.canRead)).toEqual([true, false]);
    component.openCreateRoleModal();
    expect(component.matrixRows().every(r => !r.canRead)).toBe(true);
  });

  it('blocks write actions for a viewer while keeping the permission detail available', async () => {
    auth.hasPermission.mockImplementation((code, action) => code === 'ROLES' && action === 1);
    try {
      const fixture = TestBed.createComponent(RolesManagementComponent);
      const page = fixture.componentInstance;
      fixture.detectChanges();
      page.openCreateRoleModal();
      page.cloneRoleToCustom(role);
      expect(page.showRoleModal()).toBe(false);
      page.openEditRoleModal(role);
      fixture.detectChanges();
      expect(page.readOnly()).toBe(true);
      expect(fixture.nativeElement.textContent).not.toContain('Tạo chức vụ mới');
      expect(fixture.nativeElement.textContent).not.toContain('Cập nhật chức vụ');
      page.saveInlineMatrixRole();
      page.toggleRoleActiveStatus(role);
      page.submitRole();
      await page.confirmDeleteRole(role);
      expect(staff.updateRole).not.toHaveBeenCalled();
      expect(staff.deleteRole).not.toHaveBeenCalled();
    } finally {
      auth.hasPermission.mockImplementation(code => code !== 'PROPERTIES');
    }
  });

  it('blocks deletion for assigned and built-in roles before confirmation', async () => {
    const page = TestBed.createComponent(RolesManagementComponent).componentInstance;
    await page.confirmDeleteRole({ ...role, staffCount: 1 });
    await page.confirmDeleteRole({ ...role, isSystemRole: true });
    expect(staff.deleteRole).not.toHaveBeenCalled();
  });

  it('sends only the selected read permission and clears the overlay on navigation', () => {
    const pending = new Subject<typeof role>();
    staff.createRole.mockReturnValueOnce(pending);
    const fixture = TestBed.createComponent(RolesManagementComponent);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.openCreateRoleModal();
    page.roleForm.name = 'Điều phối';
    page.roleForm.code = 'DIEUPHOI';
    page.matrixRows.update(rows => rows.map((r, i) => ({ ...r, canRead: i === 1 })));
    page.submitRole();
    page.submitRole();
    expect(staff.createRole).toHaveBeenCalledTimes(1);
    expect(staff.createRole).toHaveBeenCalledWith(expect.objectContaining({
      permissions: [
        expect.objectContaining({ functionId: 'f1', canRead: false, canDelete: false }),
        expect.objectContaining({ functionId: 'f2', canRead: true, canUpdate: false })
      ]
    }));
    fixture.destroy();
    expect(pending.observed).toBe(false);
    expect(TestBed.inject(LoadingOverlayService).end).toHaveBeenCalledTimes(1);
  });

  it('rechecks the last page when its final staff member is removed', () => {
    const fixture = TestBed.createComponent(StaffPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    staff.getStaffMembers.mockReturnValueOnce(of({ items: [], totalCount: 20 }));
    page.onPageChange(3);
    expect(page.currentPage()).toBe(2);
    expect(staff.getStaffMembers).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
  });

  it('respects cancellation and deletes only a confirmed unassigned role', async () => {
    const confirm = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const fixture = TestBed.createComponent(RolesManagementComponent);
    Object.assign(TestBed.inject(AlertService), { confirmDelete: confirm });
    fixture.detectChanges();
    await fixture.componentInstance.confirmDeleteRole(role);
    expect(staff.deleteRole).not.toHaveBeenCalled();
    await fixture.componentInstance.confirmDeleteRole(role);
    expect(staff.deleteRole).toHaveBeenCalledExactlyOnceWith(role.id);
  });

  it('requests the staff sort before paging and keeps the active filters', () => {
    const page = TestBed.createComponent(StaffPage).componentInstance;
    page.currentPage.set(3);
    page.selectedPropertyFilter = 'p1';
    page.searchKeyword = 'an';
    page.toggleSort('propertyName');
    expect(staff.getStaffMembers).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, sortBy: 'propertyName', sortDirection: 'asc', search: 'an', propertyId: 'p1'
    }));
    page.toggleSort('propertyName');
    page.onPageChange(2);
    expect(staff.getStaffMembers).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 2, sortBy: 'propertyName', sortDirection: 'desc', search: 'an', propertyId: 'p1'
    }));
    expect(page.totalCount()).toBe(41);
  });

  it('preserves the guest tier and ordering when the last page disappears', () => {
    const page = TestBed.createComponent(GuestsPage).componentInstance;
    page.currentPage.set(3);
    page.searchKeyword = 'an';
    page.selectedTierFilter = 'Silver';
    page.toggleSort('completedStays');
    expect(guests.getGuestDirectory).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, sortBy: 'completedStays', sortDirection: 'desc', search: 'an', loyaltyTier: 'Silver'
    }));
    page.toggleSort('completedStays');
    guests.getGuestDirectory.mockReturnValueOnce(of({ items: [], totalCount: 20 }));
    page.onPageChange(3);
    expect(guests.getGuestDirectory).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 2, sortBy: 'completedStays', sortDirection: 'asc', search: 'an', loyaltyTier: 'Silver'
    }));
    expect(page.currentPage()).toBe(2);
  });

  it('combines disabled staff with role and scope without sending HQ as a property ID', () => {
    const page = TestBed.createComponent(StaffPage).componentInstance;
    page.currentPage.set(4);
    page.selectedActiveFilter = false;
    page.selectedPropertyFilter = 'hq';
    page.selectedRoleFilter = StaffRole.Manager;
    page.searchKeyword = '  hoang  ';
    page.onFilterChange();
    expect(staff.getStaffMembers).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, pageSize: 10, search: 'hoang', isActive: false, staffRole: StaffRole.Manager,
      tenantWide: true, propertyId: undefined
    }));
    page.selectedPropertyFilter = 'branch-2';
    page.selectedActiveFilter = null;
    page.onFilterChange();
    expect(staff.getStaffMembers).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, propertyId: 'branch-2', tenantWide: undefined, isActive: undefined
    }));
  });

  it('distinguishes non-VIP from all guests, including guests without a membership tier', () => {
    const page = TestBed.createComponent(GuestsPage).componentInstance;
    page.currentPage.set(5);
    page.selectedVipFilter = false;
    page.selectedTierFilter = 'Standard';
    page.onFilterChange();
    expect(guests.getGuestDirectory).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, pageSize: 10, loyaltyTier: 'Standard', isVip: false
    }));
    page.selectedVipFilter = null;
    page.toggleSort('fullName');
    expect(guests.getGuestDirectory).toHaveBeenLastCalledWith(expect.objectContaining({
      isVip: undefined, sortBy: 'fullName', loyaltyTier: 'Standard'
    }));
  });

  it('restricts the matrix to visible roles and prevents saving a filtered-out selection', () => {
    const fixture = TestBed.createComponent(RolesManagementComponent);
    const page = fixture.componentInstance;
    const roles = Array.from({ length: 11 }, (_, i) => ({
      ...role, id: String(i), name: i === 10 ? 'Quản lý đêm' : 'Lễ tân ' + i
    }));
    staff.getRolesWithPermissions.mockReturnValueOnce(of(roles));
    fixture.detectChanges();
    page.switchToInlineMatrixView();
    expect(page.visibleInlineRole()?.id).toBe('0');
    page.roleList.page.set(2);
    expect(page.roleList.rows().map(r => r.id)).toEqual(['10']);
    expect(page.visibleInlineRole()).toBeUndefined();
    page.saveInlineMatrixRole();
    expect(staff.updateRole).not.toHaveBeenCalled();
    page.searchQuery.set('quan ly dem');
    fixture.detectChanges();
    expect(page.roleList.page()).toBe(1);
    expect(page.filteredRoles().map(r => r.id)).toEqual(['10']);
    expect(fixture.nativeElement.textContent).not.toContain('Lễ tân 0');
    page.selectRoleForInlineMatrix(roles[10]);
    expect(page.visibleInlineRole()?.id).toBe('10');
    page.statusFilter.set('ASSIGNED');
    expect(page.filteredRoles()).toHaveLength(0);
    expect(page.visibleInlineRole()).toBeUndefined();
  });

  it('changes the staff page size, keeping the search and property', () => {
    const fixture = TestBed.createComponent(StaffPage);
    const page = fixture.componentInstance;
    page.currentPage.set(2);
    page.searchKeyword = 'an';
    page.selectedPropertyFilter = 'p1';
    fixture.detectChanges();
    const paginator = fixture.debugElement.query(By.directive(PaginationComponent));
    paginator.triggerEventHandler('pageSizeChange', 20);
    expect(staff.getStaffMembers).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, pageSize: 20, search: 'an', propertyId: 'p1'
    }));
  });

  it('changes the guest page size and preserves search', () => {
    const fixture = TestBed.createComponent(GuestsPage);
    const page = fixture.componentInstance;
    page.currentPage.set(2);
    page.searchKeyword = 'an';
    fixture.detectChanges();
    const paginator = fixture.debugElement.query(By.directive(PaginationComponent));
    paginator.triggerEventHandler('pageSizeChange', 20);
    expect(guests.getGuestDirectory).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, pageSize: 20, search: 'an'
    }));
  });
});
