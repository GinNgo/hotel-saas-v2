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
import { AdminPlansPage } from './admin-plans.page';
import { AdminPlansService } from '../../core/services/admin-plans.service';
import { AlertService } from '../../core/services/alert.service';
import { AdminSubscriptionPlanDto } from '../../core/models/admin-plan.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('AdminPlansPage — Platform Admin Subscription Plans Tests', () => {
  let fixture: ComponentFixture<AdminPlansPage>;
  let component: AdminPlansPage;
  let mockPlansService: any;
  let mockAlertService: any;

  const samplePlans: AdminSubscriptionPlanDto[] = [
    {
      id: 'plan-1',
      name: 'Gói Cơ Bản (Starter)',
      code: 'STARTER',
      description: 'Dành cho khách sạn mini, homestay quy mô nhỏ',
      monthlyPrice: 299000,
      yearlyPrice: 2990000,
      maxRooms: 15,
      maxProperties: 1,
      maxStaff: 3,
      features: ['Quản lý phòng', 'Thu ngân'],
      isPopular: false,
      hasVnPay: true,
      hasAdvancedReports: false,
      isActive: true,
      sortOrder: 1,
      createdAtUtc: '2026-10-01T00:00:00Z'
    },
    {
      id: 'plan-2',
      name: 'Gói Chuyên Nghiệp (Pro)',
      code: 'PRO',
      description: 'Dành cho khách sạn 2-3 sao, chuỗi boutique',
      monthlyPrice: 699000,
      yearlyPrice: 6990000,
      maxRooms: 50,
      maxProperties: 3,
      maxStaff: 10,
      features: ['Quản lý phòng', 'Thu ngân', 'Báo cáo nâng cao'],
      isPopular: true,
      hasVnPay: true,
      hasAdvancedReports: true,
      isActive: true,
      sortOrder: 2,
      createdAtUtc: '2026-10-01T00:00:00Z'
    },
    {
      id: 'plan-3',
      name: 'Gói Doanh Nghiệp (Enterprise)',
      code: 'ENTERPRISE',
      description: 'Dành cho chuỗi khách sạn quy mô lớn',
      monthlyPrice: 1599000,
      yearlyPrice: 15990000,
      maxRooms: 200,
      maxProperties: 10,
      maxStaff: 50,
      features: ['Tất cả tính năng cao cấp'],
      isPopular: false,
      hasVnPay: true,
      hasAdvancedReports: true,
      isActive: false,
      sortOrder: 3,
      createdAtUtc: '2026-10-01T00:00:00Z'
    }
  ];

  beforeEach(async () => {
    mockPlansService = {
      getAllPlans: vi.fn().mockReturnValue(of(samplePlans)),
      createPlan: vi.fn().mockReturnValue(of(samplePlans[0])),
      updatePlan: vi.fn().mockReturnValue(of(samplePlans[0])),
      toggleActive: vi.fn().mockReturnValue(of({ ...samplePlans[2], isActive: true }))
    };

    mockAlertService = {
      success: vi.fn(),
      error: vi.fn(),
      confirmAction: vi.fn().mockResolvedValue(true),
      confirmDelete: vi.fn().mockResolvedValue(true),
      info: vi.fn()
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [AdminPlansPage],
      providers: [
        { provide: AdminPlansService, useValue: mockPlansService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminPlansPage);
    component = fixture.componentInstance;
  });

  it('combines accent-free search and status, then resets a no-match result from the card grid', () => {
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const search = root.querySelector<HTMLInputElement>('input[type=search]')!;
    search.value = '   BAO CAO   ';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    // Every card includes the shared revenue and occupancy report.
    expect(component.list.rows()).toEqual(samplePlans);
    search.value = '   BAO CAO    NANG CAO   ';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.list.rows()).toEqual([samplePlans[1]]);
    const status = root.querySelector<HTMLSelectElement>('app-admin-list-controls select')!;
    status.value = 'inactive';
    status.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(component.list.rows()).toEqual([]);
    root.querySelector<HTMLButtonElement>('app-empty-state button')!.click();
    fixture.detectChanges();
    expect(component.list.rows()).toEqual(samplePlans);
    expect(root.querySelectorAll('h3')).toHaveLength(3);
    component.list.search.set('enterprise');
    expect(component.list.rows()).toEqual([samplePlans[2]]);
    component.list.search.set('danh cho');
    expect(component.list.rows()).toHaveLength(3);
  });

  it('orders plan cards numerically in both directions and puts missing metrics last', () => {
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const sort = root.querySelectorAll<HTMLSelectElement>('app-admin-list-controls select')[1];
    sort.value = 'monthlyPrice';
    sort.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(component.list.sortKey()).toBe('monthlyPrice');
    expect(component.list.rows().map(p => p.monthlyPrice)).toEqual([299000, 699000, 1599000]);
    root.querySelector<HTMLButtonElement>('app-admin-list-controls button[aria-label]')!.click();
    fixture.detectChanges();
    expect(root.querySelector('h3')?.textContent).toContain(samplePlans[2].name);
    expect(component.plans().map(p => p.code)).toEqual(['STARTER', 'PRO', 'ENTERPRISE']);
    component.plans.set([samplePlans[0], { ...samplePlans[1], activeTenantsCount: 10 }, { ...samplePlans[2], activeTenantsCount: 2 }]);
    component.list.sortBy('activeTenantsCount');
    expect(component.list.rows().map(p => p.activeTenantsCount)).toEqual([2, 10, undefined]);
    component.list.sortBy('activeTenantsCount');
    expect(component.list.rows().map(p => p.activeTenantsCount)).toEqual([10, 2, undefined]);
  });

  it('distinguishes a failed initial request from a successful empty list', () => {
    mockPlansService.getAllPlans.mockReturnValueOnce(throwError(() => new Error('offline'))).mockReturnValueOnce(of([]));
    component.loadPlans();
    expect(component.hasLoaded()).toBe(false);
    expect(component.isLoading()).toBe(false);
    expect(component.loadFailed()).toBe(true);

    component.loadPlans();
    expect(component.hasLoaded()).toBe(true);
    expect(component.loadFailed()).toBe(false);
    expect(component.plans()).toEqual([]);
  });

  it('should initialize and load subscription plans successfully', () => {
    component.ngOnInit();
    expect(mockPlansService.getAllPlans).toHaveBeenCalled();
    expect(component.plans().length).toBe(3);
    expect(component.isLoading()).toBe(false);
  });

  it('should correctly compute activePlansCount and popularPlanName', () => {
    component.ngOnInit();
    expect(component.activePlansCount()).toBe(2);
    expect(component.popularPlanName()).toBe('Gói Chuyên Nghiệp (Pro)');
  });

  it('should open create modal with clean form defaults', () => {
    component.openCreateModal();
    expect(component.showModal()).toBe(true);
    expect(component.formCode).toBe('');
    expect(component.formMonthlyPrice).toBe(299000);
    expect(component.formIsActive).toBe(true);
  });

  it('should validate form and show error if name or code is missing', () => {
    component.openCreateModal();
    component.formName = '';
    component.formCode = '';
    component.savePlan();
    expect(mockAlertService.error).toHaveBeenCalledWith('Vui lòng nhập tên gói dịch vụ');
    expect(mockPlansService.createPlan).not.toHaveBeenCalled();

    component.formName = 'Gói Mới';
    component.formCode = '';
    component.savePlan();
    expect(mockAlertService.error).toHaveBeenCalledWith('Vui lòng nhập mã gói');
  });

  it('should call createPlan and reload plans when form is valid', () => {
    component.openCreateModal();
    component.formName = 'Gói Mới';
    component.formCode = 'NEW_PLAN';
    component.formMonthlyPrice = 500000;
    component.formYearlyPrice = 5000000;
    component.formMaxRooms = 20;
    component.formMaxProperties = 2;
    component.formMaxStaff = 5;

    component.savePlan();
    expect(mockPlansService.createPlan).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Gói Mới',
        code: 'NEW_PLAN',
        quarterlyDiscountPercent: 5, semiAnnualDiscountPercent: 10,
        biennialDiscountPercent: 25, triennialDiscountPercent: 30,
        monthlyPrice: 500000
      })
    );
    expect(mockAlertService.success).toHaveBeenCalledWith('Đã tạo mới gói dịch vụ thành công!');
    expect(component.showModal()).toBe(false);
  });

  it('keeps zero discounts and validates precision before updating', () => {
    component.openEditModal({ ...samplePlans[0], quarterlyDiscountPercent: 0 });
    for (const value of [-1, 100, 12.345]) {
      component.formDiscounts.semiAnnualDiscountPercent = value;
      component.savePlan();
    }
    expect(mockPlansService.updatePlan).not.toHaveBeenCalled();
    component.formDiscounts.semiAnnualDiscountPercent = 99.99;
    component.savePlan();
    expect(mockPlansService.updatePlan).toHaveBeenCalledWith(samplePlans[0].id, expect.objectContaining({
      quarterlyDiscountPercent: 0, semiAnnualDiscountPercent: 99.99
    }));
    expect(component.termPrice(10, 3, 5)).toBe(29);
  });

  it('should toggle active status and update state', async () => {
    component.ngOnInit();
    const inactivePlan = samplePlans[2];
    await component.toggleActive(inactivePlan);
    expect(mockPlansService.toggleActive).toHaveBeenCalledWith(inactivePlan.id);
    expect(mockAlertService.success).toHaveBeenCalled();
  });
  it('checks numeric inputs in the rendered editor and preserves changes after failure', async () => {
    fixture.detectChanges();
    component.openEditModal(samplePlans[0]);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const set = (id: string, value: string) => {
      const input = root.querySelector<HTMLInputElement>(id)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    set('#plan-monthly-price', '');
    component.savePlan();
    set('#plan-monthly-price', '0');
    set('#plan-max-rooms', '0');
    component.savePlan();
    set('#plan-max-rooms', '1.5');
    component.savePlan();
    expect(mockPlansService.updatePlan).not.toHaveBeenCalled();
    set('#plan-max-rooms', '23');
    const req = new Subject<AdminSubscriptionPlanDto>();
    mockPlansService.updatePlan.mockReturnValueOnce(req);
    component.savePlan();
    component.savePlan();
    component.onEscapeKey();
    expect(component.showModal()).toBe(true);
    expect(mockPlansService.updatePlan).toHaveBeenCalledTimes(1);
    expect(mockPlansService.updatePlan).toHaveBeenCalledWith('plan-1', expect.objectContaining({
      maxRooms: 23, monthlyPrice: 0
    }));
    req.error({ error: { detail: 'Chưa lưu được' } });
    expect(component.formMaxRooms).toBe(23);
    expect(component.busy()).toBe(false);
    expect(mockAlertService.error).toHaveBeenCalledWith('Chưa lưu được');
    mockAlertService.confirmDelete.mockResolvedValueOnce(false);
    await component.closeModal();
    expect(component.showModal()).toBe(true);
    await component.closeModal();
    expect(component.showModal()).toBe(false);
  });

  it('locks the list until a confirmed status change completes and honors cancellation', async () => {
    component.ngOnInit();
    mockAlertService.confirmAction.mockResolvedValueOnce(false);
    await component.toggleActive(samplePlans[0]);
    expect(mockPlansService.toggleActive).not.toHaveBeenCalled();
    const req = new Subject<AdminSubscriptionPlanDto>();
    mockPlansService.toggleActive.mockReturnValueOnce(req);
    await component.toggleActive(samplePlans[0]);
    await component.toggleActive(samplePlans[0]);
    expect(mockPlansService.toggleActive).toHaveBeenCalledTimes(1);
    req.error(new Error('offline'));
    expect(component.plans()[0].isActive).toBe(true);
    expect(component.busy()).toBe(false);
  });

  it('keeps all KPIs when displaying the last plan', () => {
    component.plans.set(Array.from({ length: 21 }, (_, i) => ({ ...samplePlans[0], id: String(i) })));
    component.list.paging.resize(20);
    component.list.paging.page.set(2);
    expect(component.list.rows().map(p => p.id)).toEqual(['20']);
    expect(component.activePlansCount()).toBe(21);
  });

  it('searches displayed features, filters active plans and sorts by monthly price', () => {
    component.plans.set([1200, 30, 500].map((monthlyPrice, i) => ({
      ...samplePlans[0], id: String(i), monthlyPrice, isActive: i !== 2, features: ['Đặt trước']
    })));
    component.list.search.set('dat truoc');
    component.list.status.set('active');
    component.list.sortBy('monthlyPrice');
    expect(component.list.rows().map(p => p.monthlyPrice)).toEqual([30, 1200]);
    component.list.search.set('cong suat');
    expect(component.list.paging.count()).toBe(2);
    component.list.reset();
    expect(component.list.rows().map(p => p.monthlyPrice)).toEqual([1200, 30, 500]);
  });
});
