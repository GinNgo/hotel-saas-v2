import { JSDOM } from 'jsdom';

if (typeof document === 'undefined') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost'
  });
  const win = dom.window;
  (globalThis as any).window = win;
  (globalThis as any).document = win.document;
  (globalThis as any).HTMLElement = win.HTMLElement;
  (globalThis as any).customElements = win.customElements;
  (globalThis as any).Node = win.Node;
  (globalThis as any).MutationObserver = win.MutationObserver;
}

import '@angular/compiler';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { of, Subject, throwError } from 'rxjs';
import { AdminContractsPage } from './admin-contracts.page';
import { AdminContractsService } from '../../core/services/admin-contracts.service';
import { AdminPlansService } from '../../core/services/admin-plans.service';
import { AlertService } from '../../core/services/alert.service';
import { PlatformGovernanceService } from '../../core/services/platform-governance.service';
import { Router } from '@angular/router';
import { TenantContractDto, UpdateContractStatusRequest } from '../../core/models/admin-contract.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('AdminContractsPage — Platform Contracts Management Tests', () => {
  let fixture: ComponentFixture<AdminContractsPage>;
  let component: AdminContractsPage;
  let mockContractsService: {
    getAllContracts: ReturnType<typeof vi.fn>;
    createContract: ReturnType<typeof vi.fn>;
    updateContractStatus: ReturnType<typeof vi.fn>;
  };
  let mockPlansService: {
    getAllPlans: ReturnType<typeof vi.fn>;
  };
  let mockAlertService: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    confirmAction: ReturnType<typeof vi.fn>;
    confirmDelete: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };
  let mockRouter: {
    navigate: ReturnType<typeof vi.fn>;
  };

  const sampleContracts: TenantContractDto[] = [
    {
      id: 'contract-1',
      contractNumber: 'HD-2026-0001',
      tenantId: 'tenant-dalat-1',
      tenantName: 'Đà Lạt Pine Resort',
      planCode: 'PRO',
      planName: 'Gói Chuyên Nghiệp (Pro)',
      contractType: 'Standard',
      status: 'Active',
      representativeName: 'Nguyễn Văn Quản Lý',
      representativeEmail: 'manager@dalatpine.vn',
      representativePhone: '0901234567',
      startDate: '2026-01-01',
      endDate: '2027-01-01',
      billingCycle: 'Quarterly',
      contractValue: 6990000,
      slaCommitment: '99.9% High Availability SLA',
      digitalSignatureHash: 'SHA256:abcd1234efgh5678',
      signedAtUtc: '2026-01-01T08:00:00Z',
      createdAtUtc: '2026-01-01T00:00:00Z'
    },
    {
      id: 'contract-2',
      contractNumber: 'HD-2026-0002',
      tenantId: 'tenant-saigon-2',
      tenantName: 'Sài Gòn Riverside Tower',
      planCode: 'ENTERPRISE',
      planName: 'Gói Doanh Nghiệp (Enterprise)',
      contractType: 'Standard',
      status: 'PendingSignature',
      representativeName: 'Trần Thị Giám Đốc',
      representativeEmail: 'director@saigonriverside.vn',
      representativePhone: '0912345678',
      startDate: '2026-02-01',
      endDate: '2027-02-01',
      billingCycle: 'Quarterly',
      contractValue: 15990000,
      slaCommitment: '99.9% High Availability SLA',
      createdAtUtc: '2026-02-01T00:00:00Z'
    }
  ];

  beforeEach(async () => {
    mockContractsService = {
      getAllContracts: vi.fn().mockReturnValue(of(sampleContracts)),
      createContract: vi.fn().mockReturnValue(of({ ...sampleContracts[0], tenantId: 'tenant-guid-1', status: 'Draft' })),
      updateContractStatus: vi.fn().mockImplementation((id: string, req: UpdateContractStatusRequest) =>
        of({
          ...sampleContracts[1],
          id,
          status: req.status,
          notes: req.note,
          hasDigitalSignature: false
        })
      )
    };

    mockPlansService = {
      getAllPlans: vi.fn().mockReturnValue(of([
        { isActive: true, id: 'plan-pro-id', code: 'PRO', name: 'Gói Chuyên Nghiệp (Pro)', monthlyPrice: 699000, yearlyPrice: 6990000 },
        { isActive: true, id: 'plan-ent-id', code: 'ENTERPRISE', name: 'Gói Doanh Nghiệp (Enterprise)', monthlyPrice: 1599000, yearlyPrice: 15990000 }
      ]))
    };

    mockAlertService = {
      success: vi.fn(),
      error: vi.fn(),
      confirmAction: vi.fn().mockResolvedValue(true),
      confirmDelete: vi.fn().mockResolvedValue(true),
      info: vi.fn()
    };

    mockRouter = {
      navigate: vi.fn()
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [AdminContractsPage],
      providers: [
        { provide: AdminContractsService, useValue: mockContractsService },
        { provide: AdminPlansService, useValue: mockPlansService },
        { provide: AlertService, useValue: mockAlertService },
        { provide: PlatformGovernanceService, useValue: {
          getPlatformTenants: () => of([{ id: 'tenant-guid-1', name: 'Đà Lạt', code: 'DL' }])
        } },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminContractsPage);
    component = fixture.componentInstance;
  });

  it('loads the selectable plans while the contracts request is pending and ignores duplicate refreshes', () => {
    const pending = new Subject<TenantContractDto[]>();
    mockContractsService.getAllContracts.mockReturnValueOnce(pending);
    mockContractsService.getAllContracts.mockClear();
    mockPlansService.getAllPlans.mockClear();

    component.reload();
    expect(component.isLoading()).toBe(true);
    expect(mockPlansService.getAllPlans).toHaveBeenCalledTimes(1);
    expect(component.availablePlans().map(plan => plan.code)).toEqual(['PRO', 'ENTERPRISE']);

    component.reload();
    expect(mockContractsService.getAllContracts).toHaveBeenCalledTimes(1);
    expect(mockPlansService.getAllPlans).toHaveBeenCalledTimes(1);
    pending.next(sampleContracts);
    pending.complete();
    expect(component.busy()).toBe(false);
    component.openCreateModal();
    expect(component.showCreateModal()).toBe(true);
    expect(component.newPlanCode).toBe('PRO');
  });

  it('distinguishes a failed initial request from a successful empty list', () => {
    mockContractsService.getAllContracts.mockReturnValueOnce(throwError(() => new Error('offline'))).mockReturnValueOnce(of([]));
    component.loadContracts();
    expect(component.hasLoaded()).toBe(false);
    expect(component.isLoading()).toBe(false);
    expect(component.loadFailed()).toBe(true);

    component.loadContracts();
    expect(component.hasLoaded()).toBe(true);
    expect(component.loadFailed()).toBe(false);
    expect(component.contracts()).toEqual([]);
  });

  it('should initialize and load contracts & plans', () => {
    component.ngOnInit();
    expect(mockContractsService.getAllContracts).toHaveBeenCalled();
    expect(mockPlansService.getAllPlans).toHaveBeenCalled();
    expect(component.contracts().length).toBe(2);
    expect(component.isLoading()).toBe(false);
  });

  it('should compute summary statistics correctly', () => {
    component.ngOnInit();
    expect(component.activeCount()).toBe(1);
    expect(component.pendingCount()).toBe(1);
    expect(component.totalValue()).toBe(6990000);
  });

  it('combines Vietnamese and contact searches with status, then clears both without changing the sort', () => {
    component.ngOnInit();
    component.toggleSort('planName');
    component.searchKeyword.set('  DA    LAT ');
    component.statusFilter.set('Active');
    expect(component.contractList.results()).toEqual([sampleContracts[0]]);
    component.searchKeyword.set('giam doc');
    expect(component.contractList.results()).toEqual([]);
    component.statusFilter.set('ALL');
    expect(component.contractList.results()).toEqual([sampleContracts[1]]);
    component.searchKeyword.set('director@saigon');
    expect(component.contractList.results()).toEqual([sampleContracts[1]]);
    component.searchKeyword.set('chuyen nghiep');
    expect(component.contractList.results()).toEqual([sampleContracts[0]]);
    component.resetFilters();
    expect(component.sortField()).toBe('planName');
    expect(component.contractList.results()).toEqual(sampleContracts);
  });

  it('sorts numbers naturally, amounts numerically and statuses by the visible label', () => {
    const contracts = [
      { ...sampleContracts[0], contractNumber: 'HD-2' },
      { ...sampleContracts[1], contractNumber: 'HD-10' }
    ];
    component.contracts.set(contracts);
    expect(component.contractList.results()[0].contractNumber).toBe('HD-10');
    component.toggleSort('contractNumber');
    expect(component.contractList.results()).toEqual(contracts);
    component.toggleSort('contractValue');
    expect(component.contractList.results()[0].contractValue).toBe(15990000);
    expect(component.getAriaSort('contractValue')).toBe('descending');
    component.toggleSort('contractValue');
    expect(component.contractList.results()).toEqual(contracts);
    component.toggleSort('status');
    expect(component.contractList.results()[0].status).toBe('PendingSignature');
    expect(component.contracts()[0].contractNumber).toBe('HD-2');
  });

  it('should filter contracts by keyword and status', () => {
    component.ngOnInit();

    // Filter by keyword
    component.searchKeyword.set('Đà Lạt');
    expect(component.contractList.filtered().length).toBe(1);
    expect(component.contractList.filtered()[0].contractNumber).toBe('HD-2026-0001');

    // Filter by status
    component.searchKeyword.set('');
    component.statusFilter.set('PendingSignature');
    expect(component.contractList.filtered().length).toBe(1);
    expect(component.contractList.filtered()[0].contractNumber).toBe('HD-2026-0002');
  });

  it('records confirmed effectiveness without claiming an electronic signature', async () => {
    component.ngOnInit();
    const pendingContract = sampleContracts[1];
    await component.activateContract(pendingContract);

    expect(mockContractsService.updateContractStatus).toHaveBeenCalledWith(
      pendingContract.id,
      expect.objectContaining({
        status: 'Active',
        note: expect.any(String)
      })
    );
    const sentPayload = mockContractsService.updateContractStatus.mock.calls[0][1] as Record<string, unknown>;
    expect(sentPayload['digitalSignatureHash']).toBeUndefined();
    const updatedInList = component.contracts().find(c => c.id === pendingContract.id);
    expect(updatedInList?.planName).toBe('Gói Doanh Nghiệp (Enterprise)');
    expect(updatedInList?.contractValue).toBe(15990000);
    expect(updatedInList?.hasDigitalSignature).toBe(false);
    expect(sentPayload['note']).not.toContain('ký số');
    expect(mockAlertService.success).toHaveBeenCalled();
  });

  it('should start create contract form without hardcoded personal defaults and send string billingCycle', async () => {
    component.ngOnInit();
    component.openCreateModal();

    expect(component.newRepName).toBe('');
    expect(component.newRepEmail).toBe('');
    expect(component.newRepPhone).toBe('');

    component.newTenantId = 'tenant-guid-1';
    component.newRepName = 'Lê Thị B';
    component.newRepEmail = 'rep@hotel.vn';
    component.newRepPhone = '0901234567';
    component.newBillingCycle = 'Annual';
    await component.submitCreateContract();

    expect(mockContractsService.createContract).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: 'tenant-guid-1',
        representativeName: 'Lê Thị B',
        representativeEmail: 'rep@hotel.vn',
        billingCycle: 'Annual'
      })
    );
  });

  it('keeps each DatePicker model stable between checks, even after editing other fields', () => {
    component.ngOnInit();
    component.openCreateModal();
    const start = component.newStartDateValue;
    const end = component.newEndDateValue;
    expect(start).toBeInstanceOf(Date);
    expect(end).toBeInstanceOf(Date);
    component.newRepName = 'Nguyễn An';
    expect(component.newStartDateValue).toBe(start);
    expect(component.newEndDateValue).toBe(end);
    component.newStartDateValue = new Date(2028, 1, 29);
    expect(component.newStartDate).toBe('2028-02-29');
    expect(component.newEndDate).toBe('2029-02-28');
    expect(component.newEndDateValue).toBe(component.newEndDateValue);
  });

  it('recalculates only on a changed start or billing cycle and resets on reopening', async () => {
    component.ngOnInit();
    component.openCreateModal();
    component.newStartDateValue = new Date(2028, 0, 31);
    component.newEndDateValue = new Date(2029, 1, 2);
    component.newStartDateValue = new Date(2028, 0, 31, 17);
    expect(component.newEndDate).toBe('2029-02-02');
    component.onBillingCycleChange('Monthly');
    expect(component.newEndDate).toBe('2028-02-29');
    expect(component.newContractValue).toBe(699000);
    component.onEscapeKey();
    await Promise.resolve();
    expect(component.showCreateModal()).toBe(false);
    component.openCreateModal();
    expect(component.newBillingCycle).toBe('Annual');
    expect(component.hasUnsavedChanges()).toBe(false);
    expect(component.newEndDateValue?.getFullYear()).toBe(component.newStartDateValue!.getFullYear() + 1);
  });

  it('rejects empty or reversed dates and sends date-only values after correction', async () => {
    component.ngOnInit();
    component.openCreateModal();
    component.newTenantId = 'tenant-guid-1';
    component.newRepName = 'Nguyễn An';
    component.newRepEmail = 'an@example.test';
    component.newStartDateValue = null;
    await component.submitCreateContract();
    expect(mockContractsService.createContract).not.toHaveBeenCalled();
    component.newStartDateValue = new Date(2028, 2, 1);
    component.newEndDateValue = new Date(2028, 1, 29);
    await component.submitCreateContract();
    expect(mockContractsService.createContract).not.toHaveBeenCalled();
    component.newEndDateValue = new Date(2029, 2, 1);
    await component.submitCreateContract();
    expect(mockContractsService.createContract).toHaveBeenCalledWith(
      expect.objectContaining({ startDate: '2028-03-01', endDate: '2029-03-01' })
    );
  });

  it('quotes each cycle and clamps month ends', () => {
    component.ngOnInit();
    component.openCreateModal();
    component.newPlanCode = 'PRO';
    const prices = component.cycles.map(cycle => {
      component.newBillingCycle = cycle;
      component.onPlanSelected();
      return component.newContractValue;
    });
    expect(prices).toEqual([699000, 1992150, 3774600, 6990000, 12582000, 17614800]);
    component.newBillingCycle = 'Quarterly';
    component.newStartDateValue = new Date(2027, 10, 30);
    expect(component.newEndDate).toBe('2028-02-29');
  });

  it('should validate tenantId before submitting create contract', async () => {
    component.openCreateModal();
    component.newTenantId = '';
    await component.submitCreateContract();

    expect(mockAlertService.error).toHaveBeenCalledWith('Vui lòng chọn đối tác khách sạn.');
    expect(mockContractsService.createContract).not.toHaveBeenCalled();
  });
  it('resets discarded partner details, filters hidden plans and keeps a cancelled contract open', async () => {
    mockPlansService.getAllPlans.mockReturnValueOnce(of([
      { isActive: false, code: 'PRO' },
      { isActive: true, code: 'DEMO', name: 'Gói Demo', monthlyPrice: 5000, yearlyPrice: 50000 }
    ]));
    component.ngOnInit();
    component.openCreateModal();
    expect(component.newTenantId).toBe('');
    expect(component.newPlanCode).toBe('DEMO');
    component.newTenantId = 'tenant-guid-1';
    component.newRepName = 'Nguyễn An';
    component.newRepEmail = 'test@example.com';
    component.newTerms = 'Điều khoản riêng';
    mockAlertService.confirmAction.mockResolvedValueOnce(false);
    await component.submitCreateContract();
    expect(mockAlertService.confirmAction).toHaveBeenCalledWith(expect.objectContaining({
      text: expect.stringContaining('Đà Lạt (DL)')
    }));
    expect(mockContractsService.createContract).not.toHaveBeenCalled();
    expect(component.showCreateModal()).toBe(true);
    await component.closeCreateModal();
    component.openCreateModal();
    expect(component.newTenantId).toBe('');
    expect(component.newTerms).not.toBe('Điều khoản riêng');
  });

  it('guards invalid transitions, cancellation, repeated clicks and failed termination', async () => {
    component.ngOnInit();
    await component.activateContract(sampleContracts[0]);
    await component.terminateContract(sampleContracts[1]);
    mockAlertService.confirmDelete.mockResolvedValueOnce(false);
    await component.terminateContract(sampleContracts[0]);
    expect(mockContractsService.updateContractStatus).not.toHaveBeenCalled();
    const request = new Subject<TenantContractDto>();
    mockContractsService.updateContractStatus.mockReturnValueOnce(request);
    const first = component.terminateContract(sampleContracts[0]);
    await component.terminateContract(sampleContracts[0]);
    await first;
    expect(mockContractsService.updateContractStatus).toHaveBeenCalledTimes(1);
    request.error({ error: { detail: 'Đã hết hạn' } });
    expect(mockAlertService.error).toHaveBeenCalledWith('Đã hết hạn');
    expect(component.busy()).toBe(false);
    expect(component.contracts()[0].status).toBe('Active');
  });

  it('clears stale rows on refresh failure and refuses actions on them', async () => {
    component.ngOnInit();
    mockContractsService.getAllContracts.mockReturnValueOnce(throwError(() => new Error('offline')));
    component.reload();
    expect(component.hasLoaded()).toBe(false);
    expect(component.contracts()).toEqual([]);
    await component.terminateContract(sampleContracts[0]);
    expect(mockContractsService.updateContractStatus).not.toHaveBeenCalled();
  });

  it('submits a draft once, checks the tenant and reloads once on success', async () => {
    component.ngOnInit();
    component.openCreateModal();
    component.newTenantId = 'tenant-guid-1';
    component.newRepName = 'Nguyễn An';
    component.newRepEmail = 'an@example.test';
    const pending = new Subject<TenantContractDto>();
    mockContractsService.createContract.mockReturnValueOnce(pending);
    await Promise.all([component.submitCreateContract(), component.submitCreateContract()]);
    expect(mockContractsService.createContract).toHaveBeenCalledTimes(1);
    pending.next({ ...sampleContracts[0], status: 'Draft' });
    pending.complete();
    expect(component.showCreateModal()).toBe(true);
    expect(mockAlertService.success).not.toHaveBeenCalled();
    expect(mockContractsService.getAllContracts).toHaveBeenCalledTimes(1);
    await component.submitCreateContract();
    expect(component.showCreateModal()).toBe(false);
    expect(mockContractsService.getAllContracts).toHaveBeenCalledTimes(2);
  });

  it('rejects a status response for a different tenant', async () => {
    component.ngOnInit();
    mockContractsService.updateContractStatus.mockReturnValueOnce(of({
      ...sampleContracts[1], tenantId: 'another-tenant', status: 'Active'
    }));
    await component.activateContract(sampleContracts[1]);
    expect(component.contracts()[1].status).toBe('PendingSignature');
    expect(mockAlertService.success).not.toHaveBeenCalled();
    expect(mockAlertService.error).toHaveBeenCalledOnce();
  });

  it('filters all 21 contracts before paging', () => {
    component.contracts.set(Array.from({ length: 21 }, (_, i) => ({
      ...sampleContracts[0], id: String(i), contractNumber: 'HD-' + i
    })));
    expect(component.contractList.rows()).toHaveLength(10);
    component.contractList.resize(20);
    component.contractList.page.set(2);
    expect(component.contractList.rows()).toHaveLength(1);
    component.searchKeyword.set('HD-20');
    expect(component.contractList.current()).toBe(1);
    expect(component.contractList.rows()[0].id).toBe('20');
    component.resetFilters();
    component.contractList.page.set(2);
    component.toggleSort('tenantName');
    expect(component.contractList.current()).toBe(1);
    expect(component.getAriaSort('tenantName')).toBe('ascending');
    component.contractList.page.set(2);
    component.statusFilter.set('Expired');
    expect(component.contractList.current()).toBe(1);
    expect(component.contractList.rows()).toHaveLength(0);
  });

  it('matches accented plan names across all pages and orders numeric contract references naturally', () => {
    component.contracts.set(['HD-10', 'HD-2'].map(contractNumber => ({
      ...sampleContracts[0], contractNumber, planName: 'Nghỉ dưỡng', status: 'Draft'
    })));
    component.statusFilter.set('Draft');
    component.searchKeyword.set('  NGHI   duong ');
    component.toggleSort('contractNumber');
    expect(component.contractList.rows().map(c => c.contractNumber)).toEqual(['HD-2', 'HD-10']);
    component.statusFilter.set('Expired');
    expect(component.contractList.count()).toBe(0);
    component.resetFilters();
    expect(component.contractList.count()).toBe(2);
    expect(component.contractStatuses).toContain('PendingRenewal');
  });
});
