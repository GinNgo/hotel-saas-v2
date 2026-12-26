import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlatformGovernanceService, PlatformTenantDto } from '../../core/services/platform-governance.service';
import { AlertService } from '../../core/services/alert.service';
import { PlatformTenantsPage } from './platform-tenants.page';

describe('PlatformTenantsPage', () => {
  const tenants = [
    { id: '1', name: 'Biển', branches: [{ id: 'b1', name: 'Đà Nẵng', reviewStatus: 'Approved', isPublished: true }] },
    { id: '2', name: 'An', branches: [{ id: 'b2', name: 'Đà Lạt', reviewStatus: 'Pending', isPublished: false }] },
  ] as PlatformTenantDto[];
  const api = {
    getPlatformTenants: vi.fn(() => of(tenants)),
    getPlatformSupportGrants: vi.fn(() => of([])),
    approvePropertyPublish: vi.fn(),
  };
  let page: PlatformTenantsPage;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: PlatformGovernanceService, useValue: api },
        { provide: AlertService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });
    page = TestBed.runInInjectionContext(() => new PlatformTenantsPage());
    page.loadAll();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.clearAllMocks();
  });

  it('matches Vietnamese branch names without accents and sorts without reordering source data', () => {
    page.tenantOrder.set('pending');
    expect(page.filteredTenants().map(t => t.id)).toEqual(['2', '1']);
    expect(page.tenants()[0].id).toBe('1');
    page.searchKeyword.set('da nang');
    expect(page.filteredTenants().map(t => t.id)).toEqual(['1']);
    page.onlyPendingPublish.set(true);
    expect(page.filteredTenants()).toHaveLength(0);
    page.searchKeyword.set('da lat');
    expect(page.filteredTenants().map(t => t.id)).toEqual(['2']);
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

  it('prevents a duplicate approval and reloads approved branches still closed for sale', () => {
    const response = new Subject<{ isPublished: boolean }>();
    api.approvePropertyPublish.mockReturnValue(response);
    const branch = tenants[1].branches[0];
    api.getPlatformTenants.mockReturnValueOnce(of([{ ...tenants[1], branches: [{ ...branch, reviewStatus: 'Approved' }] }]));
    page.onlyPendingPublish.set(true);
    page.reviewBranch(branch, true);
    page.reviewBranch(branch, true);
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
});
