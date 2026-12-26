import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PromotionsPageComponent } from './promotions.page';
import { PromotionDto } from '../../core/models/promotion.model';
import { PromotionService } from '../../core/services/promotion.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';

describe('Promotions management', () => {
  const promo: PromotionDto = {
    id: 'p1', code: 'SUMMER', name: 'Mùa hè', tenantId: 'tenant',
    type: 'PercentDiscount', typeName: 'PercentDiscount', value: 15,
    minNights: 1, maxUsage: 100, maxUsagePerUser: 2, currentUsage: 75, heldUsage: 3,
    startsAtUtc: '2020-05-01T00:00:00Z', endsAtUtc: '2099-06-30T16:59:59.999Z',
    stayStartsOn: '2099-07-01', stayEndsOn: '2099-08-31',
    createdAtUtc: '2020-01-01T00:00:00Z', updatedAtUtc: '2020-01-01T00:00:00Z',
    isActive: true,
  };
  const service = {
    getPromotions: vi.fn(() => of([promo])),
    createPromotion: vi.fn(() => of(promo)),
    updatePromotion: vi.fn(() => of(promo)),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [PromotionsPageComponent],
      providers: [
        provideRouter([]),
        { provide: PromotionService, useValue: service },
        { provide: AuthService, useValue: { hasPermission: () => true } },
        { provide: AlertService, useValue: { toastSuccess: vi.fn() } },
      ],
    });
  });

  it('displays used, held, remaining and per-account limits separately', () => {
    const fixture = TestBed.createComponent(PromotionsPageComponent);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const host = fixture.nativeElement as HTMLElement;
    expect(page.totalUsage()).toBe(72);
    expect(host.textContent).toContain('Đang giữ 3');
    expect(host.textContent).toContain('Còn 25 lượt');
    expect(host.textContent).toContain('2 lượt/tài khoản');
    expect(page.availabilityLabel({ ...promo, currentUsage: 100 })).toBe('Tạm hết lượt');
    expect(page.availabilityLabel({ ...promo, currentUsage: 100, heldUsage: 0 })).toBe('Đã hết lượt');
    expect(page.availabilityLabel({ ...promo, endsAtUtc: promo.startsAtUtc })).toContain('Đã hết hạn');
  });

  it('keeps a pending promotion in the dialog and allows cancel after a failed save', () => {
    const response = new Subject<PromotionDto>();
    service.updatePromotion.mockReturnValueOnce(response);
    const fixture = TestBed.createComponent(PromotionsPageComponent);
    const page = fixture.componentInstance;
    page.openEditModal(promo);
    fixture.detectChanges();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[role="dialog"]')!;
    const submit = dialog.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const cancel = dialog.querySelector<HTMLButtonElement>('app-dialog-actions button[type="button"]')!;
    const close = dialog.querySelector<HTMLButtonElement>('button[aria-label="Đóng hộp thoại khuyến mãi"]')!;
    submit.click();
    fixture.detectChanges();
    expect(service.updatePromotion).toHaveBeenCalledTimes(1);
    expect(dialog.querySelector('[role="status"]')?.textContent?.trim()).toBeTruthy();
    for (const button of [submit, cancel, close]) {
      expect(button.disabled).toBe(true);
      button.click();
    }
    dialog.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(page.showModal()).toBe(true);
    expect(service.updatePromotion).toHaveBeenCalledTimes(1);
    response.error({ error: { message: 'Lỗi lưu mã' } });
    fixture.detectChanges();
    expect(dialog.querySelector('[role="alert"]')).not.toBeNull();
    expect(submit.disabled).toBe(false);
    cancel.click();
    expect(page.showModal()).toBe(false);
  });

  it('submits single-night promotions as date-only without shifting the booking window', () => {
    const page = TestBed.createComponent(PromotionsPageComponent).componentInstance;
    page.openCreateModal();
    page.promoForm.patchValue({
      code: 'summer', name: 'Mùa hè', maxUsage: 100, maxUsagePerUser: 2,
      startsAtLocal: '2099-05-01T00:00', endsAtLocal: '2099-06-30T23:59',
      stayStartsOn: '2099-08-31', stayEndsOn: '2099-08-31',
    });
    page.submitForm();
    expect(service.createPromotion).toHaveBeenCalledWith(expect.objectContaining({
      maxUsage: 100, maxUsagePerUser: 2, startsAtUtc: '2099-04-30T17:00:00.000Z',
      endsAtUtc: '2099-06-30T16:59:00.000Z', stayStartsOn: '2099-08-31', stayEndsOn: '2099-08-31',
    }));
  });

  it('populates the edit form and permits clearing optional restrictions', () => {
    const page = TestBed.createComponent(PromotionsPageComponent).componentInstance;
    page.openEditModal(promo);
    expect(page.promoForm.getRawValue()).toMatchObject({
      maxUsagePerUser: 2, stayStartsOn: '2099-07-01', stayEndsOn: '2099-08-31',
    });
    page.promoForm.patchValue({ maxUsagePerUser: null, stayStartsOn: '', stayEndsOn: '' });
    page.submitForm();
    expect(service.updatePromotion).toHaveBeenCalledWith(promo.id, expect.objectContaining({
      maxUsagePerUser: null, stayStartsOn: null, stayEndsOn: null, endsAtUtc: promo.endsAtUtc,
    }));
  });

  it.each([
    { maxUsagePerUser: 0 }, { maxUsagePerUser: 1.3 }, { maxUsage: -1 },
    { stayStartsOn: '2099-02-29' }, { stayStartsOn: '' }, { stayEndsOn: '' }, { stayStartsOn: '2099-09-01' },
  ])('prevents invalid updates %j', (invalid) => {
    const page = TestBed.createComponent(PromotionsPageComponent).componentInstance;
    page.openEditModal(promo);
    page.promoForm.patchValue(invalid);
    page.submitForm();
    expect(page.modalError()).toBeTruthy();
    expect(service.updatePromotion).not.toHaveBeenCalled();
  });
});
