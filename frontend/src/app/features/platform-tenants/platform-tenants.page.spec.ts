import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlatformGovernanceService, PlatformTenantDto, SupportAccessGrantDto } from '../../core/services/platform-governance.service';
import { AlertService } from '../../core/services/alert.service';
import { PlatformTenantsPage } from './platform-tenants.page';

describe('PlatformTenantsPage', () => {
  const tenants = [
    { id: '1', name: 'Biển', branches: [{ id: 'b1', name: 'Đà Nẵng', reviewStatus: 'Approved', isPublished: true }] },
    { id: '2', name: 'An', branches: [{ id: 'b2', name: 'Đà Lạt', reviewStatus: 'Pending', isPublished: false }] },
  ] as PlatformTenantDto[];
  const alerts = { success: vi.fn(), error: vi.fn(), confirmAction: vi.fn().mockResolvedValue(true) };
  const api = {
    toggleTenantStatus: vi.fn(),
    getPlatformTenants: vi.fn(() => of(tenants)),
    getPlatformSupportGrants: vi.fn(() => of([])),
    approvePropertyPublish: vi.fn(),
  };
  let page: PlatformTenantsPage;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: PlatformGovernanceService, useValue: api },
        { provide: AlertService, useValue: alerts },
      ],
    });
    page = TestBed.runInInjectionContext(() => new PlatformTenantsPage());
    page.loadAll();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.clearAllMocks();
  });

  it('can find a partner by a branch slug across the whole catalog', () => {
    const tenant = page.tenants().find(t => t.branches.length)!;
    page.tenants.set([...page.tenants().filter(t => t !== tenant), {
      ...tenant, branches: [{ ...tenant.branches[0], slug: 'ho-tram-west' }]
    }]);
    page.searchKeyword.set('HO-TRAM-west');
    expect(page.tenantList.rows().map(t => t.id)).toEqual([tenant.id]);
  });

  it('matches Vietnamese branch names without accents and sorts without reordering source data', () => {
    page.setTenantOrder('pending');
    expect(page.filteredTenants().map(t => t.id)).toEqual(['2', '1']);
    expect(page.tenants()[0].id).toBe('1');
    page.searchKeyword.set('da nang');
    expect(page.filteredTenants().map(t => t.id)).toEqual(['1']);
    page.onlyPendingPublish.set(true);
    expect(page.filteredTenants()).toHaveLength(0);
    page.searchKeyword.set('da lat');
    expect(page.filteredTenants().map(t => t.id)).toEqual(['2']);
  });

  it('combines tenant status and unaccented plan search while switching revenue order', () => {
    page.tenants.set([
      { ...tenants[0], statusName: 'Active', subscriptionTierName: 'Cơ bản', totalSaasPaid: 900 },
      { ...tenants[1], statusName: 'Suspended', subscriptionTierName: 'Cơ bản', totalSaasPaid: 1000 }
    ]);
    page.searchKeyword.set('co ban');
    page.statusFilter.set('Active');
    page.setTenantOrder('revenueDesc');
    expect(page.filteredTenants().map(t => t.id)).toEqual(['1']);
    page.statusFilter.set('ALL');
    expect(page.filteredTenants().map(t => t.id)).toEqual(['2', '1']);
    page.setTenantOrder('revenueAsc');
    expect(page.filteredTenants().map(t => t.id)).toEqual(['1', '2']);
  });

  it('filters support grants independently and sorts by the displayed support contact and expiry', () => {
    const base: SupportAccessGrantDto = {
      id: 'grant-1', tenantId: '1', tenantName: 'Biển', status: 'ACTIVE', scope: 'READ_ONLY',
      targetSupportUserId: 'user-1', targetSupportEmail: 'z@example.test', targetSupportName: 'An',
      reason: 'Điều tra lỗi', grantedByUserId: 'owner-1', grantedByEmail: 'owner@example.test',
      createdAtUtc: '2026-01-01T00:00:00Z', expiresAtUtc: '2026-02-02T15:00:00Z', isCurrentlyActive: true
    };
    page.platformGrants.set([
      base,
      { ...base, id: 'grant-2', targetSupportEmail: '', targetSupportName: 'Bình',
        scope: 'DIAGNOSTIC', expiresAtUtc: '2026-02-02T16:00:00Z' },
      { ...base, id: 'grant-3', status: 'REVOKED', isCurrentlyActive: false }
    ]);
    page.searchKeyword.set('tenant-only');
    expect(page.sortedPlatformGrants()[0].id).toBe('grant-2');
    page.grantSearch.set('dieu tra');
    page.grantStatus.set('ACTIVE');
    page.grantScope.set('READ_ONLY');
    expect(page.sortedPlatformGrants()).toEqual([base]);
    page.grantSearch.set('binh');
    expect(page.sortedPlatformGrants()).toHaveLength(0);
    page.resetGrantFilters();
    page.toggleGrantSort('support');
    expect(page.sortedPlatformGrants().map(g => g.id)).toEqual(['grant-2', 'grant-1', 'grant-3']);
    page.toggleGrantSort('support');
    expect(page.getGrantAriaSort('support')).toBe('descending');
    expect(page.sortedPlatformGrants()[0].id).toBe('grant-1');
    expect(page.platformGrants()[0]).toEqual(base);
    expect(page.searchKeyword()).toBe('tenant-only');
    page.toggleGrantSort('expiresAtUtc');
    expect(page.getGrantAriaSort('expiresAtUtc')).toBe('descending');
    expect(page.grantList.rows()[0].id).toBe('grant-2');
  });

  it('retries failed tenant and grant loads independently and retains filters', () => {
    page.searchKeyword.set('An');
    api.getPlatformTenants.mockReturnValueOnce(throwError(() => new Error('offline')));
    api.getPlatformSupportGrants.mockReturnValueOnce(throwError(() => new Error('offline')));
    page.loadAll();
    expect(page.tenantLoadFailed()).toBe(true);
    expect(page.grantsLoadFailed()).toBe(true);
    page.loadTenants();
    expect(page.tenantLoadFailed()).toBe(false);
    expect(page.searchKeyword()).toBe('An');
    expect(page.grantsLoadFailed()).toBe(true);
    page.loadGrants();
    expect(page.grantsLoadFailed()).toBe(false);
  });

  it('counts only submitted branches and keeps hidden, approved, and returned branches out of the queue', () => {
    const b = tenants[1].branches[0];
    page.tenants.set([{ ...tenants[1], branches: [
      b,
      { ...b, id: 'b3', reviewStatus: 'Draft' },
      { ...b, id: 'b4', reviewStatus: 'Approved' },
      { ...b, id: 'b5', reviewStatus: 'ChangesRequested' }
    ] }]);
    expect(page.pendingPublishCount()).toBe(1);
    page.onlyPendingPublish.set(true);
    expect(page.filteredTenants()[0].branches).toEqual([b]);
    page.reviewBranch({ ...b, reviewStatus: 'Draft' }, true);
    expect(api.approvePropertyPublish).not.toHaveBeenCalled();
  });

  it('prevents a duplicate approval and reloads approved branches still closed for sale', async () => {
    const response = new Subject<{ isPublished: boolean }>();
    api.approvePropertyPublish.mockReturnValue(response);
    const branch = tenants[1].branches[0];
    api.getPlatformTenants.mockReturnValueOnce(of([{ ...tenants[1], branches: [{ ...branch, reviewStatus: 'Approved' }] }]));
    page.onlyPendingPublish.set(true);
    const approving = page.reviewBranch(branch, true);
    await page.reviewBranch(branch, true);
    await approving;
    expect(api.approvePropertyPublish).toHaveBeenCalledTimes(1);
    expect(api.approvePropertyPublish).toHaveBeenCalledWith('b2', true, undefined);
    expect(page.pendingPublishCount()).toBe(1);
    response.next({ isPublished: false });
    response.complete();
    expect(page.filteredTenants()).toHaveLength(0);
    expect(page.pendingPublishCount()).toBe(0);
    expect(page.tenants()[0].branches[0].isPublished).toBe(false);
    expect(page.busyId()).toBeNull();
  });

  it('requires a reason to return a pending file or revoke approval', () => {
    api.approvePropertyPublish.mockReturnValue(of({ isPublished: false }));
    for (const tenant of tenants) {
      const branch = tenant.branches[0];
      page.requestReviewNote(branch);
      page.reviewNote.set('  ');
      page.reviewBranch(branch, false);
      expect(page.returningBranch()).toBe(branch);
      page.reviewNote.set('  Cần ảnh  ');
      page.reviewBranch(branch, false);
      expect(api.approvePropertyPublish).toHaveBeenCalledWith(branch.id, false, 'Cần ảnh');
      expect(page.returningBranch()).toBeNull();
    }
    expect(api.approvePropertyPublish).toHaveBeenCalledTimes(2);
  });
  it('requires confirmation before approval and prevents unintended tenant activation', async () => {
    alerts.confirmAction.mockResolvedValueOnce(false);
    await page.reviewBranch(tenants[1].branches[0], true);
    expect(alerts.confirmAction).toHaveBeenCalledWith(expect.objectContaining({
      text: expect.stringContaining('An · Đà Lạt')
    }));
    expect(api.approvePropertyPublish).not.toHaveBeenCalled();
    await page.toggleTenantStatus({ ...tenants[0], statusName: 'Pending' });
    expect(api.toggleTenantStatus).not.toHaveBeenCalled();
    expect(page.busyId()).toBeNull();
  });

  it('keeps review notes on errors and blocks a repeated submission', async () => {
    const request = new Subject<void>();
    api.approvePropertyPublish.mockReturnValueOnce(request);
    const branch = tenants[1].branches[0];
    page.requestReviewNote(branch);
    page.reviewNote.set('Thiếu ảnh');
    await page.reviewBranch(branch, false);
    await page.reviewBranch(branch, false);
    page.onEscapeKey();
    request.error({ error: { detail: 'Lỗi duyệt' } });
    expect(api.approvePropertyPublish).toHaveBeenCalledTimes(1);
    expect(alerts.error).toHaveBeenCalledWith('Lỗi duyệt');
    expect(page.returningBranch()).toBe(branch);
    expect(page.reviewNote()).toBe('Thiếu ảnh');
    expect(page.busyId()).toBeNull();
  });

  it('pages tenants and support grants independently after filters and sorts', () => {
    page.tenants.set(Array.from({ length: 21 }, (_, i) => ({ ...tenants[0], id: String(i), name: 'Hotel ' + i })));
    page.platformGrants.set(Array.from({ length: 22 }, (_, i) => ({
      id: String(i), tenantName: 'Hotel ' + i, expiresAtUtc: '2026-10-01'
    } as SupportAccessGrantDto)));
    page.tenantList.resize(20);
    page.grantList.resize(20);
    page.tenantList.page.set(2);
    page.grantList.page.set(2);
    expect(page.tenantList.rows()).toHaveLength(1);
    expect(page.grantList.rows()).toHaveLength(2);
    page.searchKeyword.set('Hotel 20');
    expect(page.tenantList.page()).toBe(1);
    expect(page.grantList.page()).toBe(2);
    page.toggleGrantSort('tenantName');
    expect(page.grantList.page()).toBe(1);
  });

  it('combines support status, scope and accent-insensitive search independently of the partner filter', () => {
    page.platformGrants.set([
      { id: '1', tenantName: 'Đà Lạt', status: 'ACTIVE', scope: 'READ_ONLY', reason: 'Kiểm tra' },
      { id: '2', tenantName: 'Đà Lạt', status: 'EXPIRED', scope: 'READ_ONLY', reason: 'Kiểm tra' },
      { id: '3', tenantName: 'Đà Lạt', status: 'ACTIVE', scope: 'DIAGNOSTIC', reason: 'Kiểm tra' }
    ] as SupportAccessGrantDto[]);
    page.searchKeyword.set('Bien');
    page.grantStatus.set('ACTIVE');
    page.grantScope.set('READ_ONLY');
    page.grantSearch.set(' kiem   tra ');
    expect(page.grantList.rows().map(g => g.id)).toEqual(['1']);
    page.grantSearch.set('khác');
    expect(page.grantList.count()).toBe(0);
    page.resetGrantFilters();
    expect(page.grantList.count()).toBe(3);
    expect(page.tenantList.rows().map(t => t.id)).toEqual(['1']);
  });
});
