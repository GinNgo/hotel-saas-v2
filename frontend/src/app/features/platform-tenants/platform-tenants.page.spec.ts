import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlatformGovernanceService, PlatformTenantDto } from '../../core/services/platform-governance.service';
import { AlertService } from '../../core/services/alert.service';
import { PlatformTenantsPage } from './platform-tenants.page';

describe('PlatformTenantsPage', () => {
  const tenants = [
    { id: '1', name: 'Biển', branches: [{ id: 'b1', name: 'Đà Nẵng', isPublished: true }] },
    { id: '2', name: 'An', branches: [{ id: 'b2', name: 'Đà Lạt', isPublished: false }] },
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

  it('prevents a duplicate approval and waits for the confirmed publication flag', () => {
    const response = new Subject<{ isPublished: boolean }>();
    api.approvePropertyPublish.mockReturnValue(response);
    const branch = tenants[1].branches[0];
    page.onlyPendingPublish.set(true);
    page.toggleBranchPublish(branch);
    page.toggleBranchPublish(branch);
    expect(api.approvePropertyPublish).toHaveBeenCalledTimes(1);
    expect(api.approvePropertyPublish).toHaveBeenCalledWith('b2', true);
    expect(page.pendingPublishCount()).toBe(1);
    response.next({ isPublished: true });
    response.complete();
    expect(page.filteredTenants()).toHaveLength(0);
    expect(page.pendingPublishCount()).toBe(0);
    expect(page.busyId()).toBeNull();
  });
});
