import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { CashierShiftPanelComponent } from './cashier-shift-panel.component';
import { CashierShiftDto, CloseCashierShiftRequest, OpenCashierShiftRequest } from '../../../../core/models/cashier-shift.model';

const ACTIVE_SHIFT_FIXTURE: CashierShiftDto = {
  id: 'shift-01',
  tenantId: 'tenant-01',
  propertyId: 'prop-01',
  propertyName: 'Grand Hotel Sài Gòn',
  cashierUserId: 'user-01',
  cashierName: 'Thu ngân Ca Sáng',
  shiftCode: 'CS-20261205-01',
  status: 'Open',
  openedAtUtc: '2026-12-05T01:00:00Z',
  openingFloatVnd: 2000000,
  cashRevenueVnd: 1500000,
  transferRevenueVnd: 3200000,
  refundPayoutVnd: 400000,
  cashRefundPayoutVnd: 400000,
  expectedCashVnd: 3100000
};

describe('CashierShiftPanelComponent (UI Prototype — Presentational)', () => {
  const createComponent = async (): Promise<ComponentFixture<CashierShiftPanelComponent>> => {
    await TestBed.configureTestingModule({
      imports: [CashierShiftPanelComponent]
    }).compileComponents();
    return TestBed.createComponent(CashierShiftPanelComponent);
  };

  it('flags ambiguous receipts only when they require manual reconciliation', async () => {
    const fixture = await createComponent();
    fixture.componentRef.setInput('activeShift', { ...ACTIVE_SHIFT_FIXTURE, unattributedCashExcludedCount: 2 });
    fixture.detectChanges();
    const warning = () => fixture.nativeElement.querySelector('[data-testid="ambiguous-cash"]');
    expect(warning().textContent).toContain('2 chứng từ');
    fixture.componentRef.setInput('activeShift', ACTIVE_SHIFT_FIXTURE);
    fixture.detectChanges();
    expect(warning()).toBeNull();
  });

  it('shows prototype banner, validates negative opening float, and emits valid openShiftRequested', async () => {
    const fixture = await createComponent();
    const emitted: OpenCashierShiftRequest[] = [];
    fixture.componentInstance.openShiftRequested.subscribe((req) => emitted.push(req));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="cashier-shift-prototype-banner"]')).not.toBeNull();

    fixture.componentInstance.onOpeningFloatChange(-50000);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="open-validation-error"]')).not.toBeNull();
    fixture.componentInstance.submitOpenShift();
    expect(emitted.length).toBe(0);

    fixture.componentInstance.onOpeningFloatChange(2000000);
    fixture.componentInstance.openNotes.set('Nhận quỹ ca sáng');
    fixture.detectChanges();
    fixture.componentInstance.submitOpenShift();

    expect(emitted).toEqual([{ openingFloatVnd: 2000000, handoverNotes: 'Nhận quỹ ca sáng' }]);
  });

  it('renders active shift summary, opens close reconciliation modal, computes shortage variance, and emits closeShiftRequested', async () => {
    const fixture = await createComponent();
    const closed: CloseCashierShiftRequest[] = [];
    fixture.componentInstance.closeShiftRequested.subscribe((req) => closed.push(req));

    fixture.componentRef.setInput('activeShift', ACTIVE_SHIFT_FIXTURE);
    fixture.componentRef.setInput('history', [
      {
        ...ACTIVE_SHIFT_FIXTURE,
        id: 'shift-00',
        shiftCode: 'CS-20261204-02',
        status: 'Closed',
        actualCountedCashVnd: 3100000,
        varianceVnd: 0
      }
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="shift-status-badge"]').textContent).toContain('CS-20261205-01');

    const history = fixture.nativeElement.querySelector('details') as HTMLDetailsElement;
    expect(history.open).toBe(false);
    history.querySelector('summary')!.click();
    expect(history.open).toBe(true);
    expect(history.textContent).toContain('Đã đóng');
    fixture.componentInstance.openCloseModal();
    fixture.componentInstance.onActualCashChange(3000000);
    fixture.detectChanges();

    expect(fixture.componentInstance.computedVarianceVnd()).toBe(-100000);
    expect(fixture.nativeElement.querySelector('[data-testid="close-shift-modal"]')).not.toBeNull();

    fixture.componentInstance.submitCloseShift();
    expect(closed).toEqual([{ actualCountedCashVnd: 3000000, handoverNotes: null }]);
  });

  it('discards an old count before another close when the drawer changes', async () => {
    const fixture = await createComponent();
    const panel = fixture.componentInstance;
    const closed = vi.fn();
    panel.closeShiftRequested.subscribe(closed);
    fixture.componentRef.setInput('activeShift', ACTIVE_SHIFT_FIXTURE);
    fixture.detectChanges();
    panel.openCloseModal();
    panel.onActualCashChange(3000000);
    expect(panel.closeModalOpen()).toBe(true);
    fixture.componentRef.setInput('activeShift', { ...ACTIVE_SHIFT_FIXTURE, expectedCashVnd: 3600000 });
    fixture.detectChanges();
    expect(panel.closeModalOpen()).toBe(false);
    panel.submitCloseShift();
    expect(closed).not.toHaveBeenCalled();
    panel.openCloseModal();
    expect(panel.actualCountedCashVnd()).toBe(3600000);
    expect(panel.computedVarianceVnd()).toBe(0);
  });

  it('disables mutations when canMutate is false and renders error alert cleanly', async () => {
    const fixture = await createComponent();
    const spy = vi.fn();
    fixture.componentInstance.openShiftRequested.subscribe(spy);
    fixture.componentRef.setInput('canMutate', false);
    fixture.componentRef.setInput('errorMessage', 'Không đủ quyền PAYMENTS.');
    fixture.detectChanges();

    fixture.componentInstance.submitOpenShift();
    expect(spy).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[data-testid="shift-error-alert"]').textContent).toContain('PAYMENTS');
  });

  it('prevents double-submit while submitting is true, renders loading state, and resets close modal on cancel', async () => {
    const fixture = await createComponent();
    const openSpy = vi.fn();
    const closeSpy = vi.fn();
    fixture.componentInstance.openShiftRequested.subscribe(openSpy);
    fixture.componentInstance.closeShiftRequested.subscribe(closeSpy);

    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="shift-loading-state"]')).not.toBeNull();

    fixture.componentRef.setInput('loading', false);
    fixture.componentRef.setInput('submitting', true);
    fixture.componentInstance.onOpeningFloatChange(1000000);
    fixture.detectChanges();
    fixture.componentInstance.submitOpenShift();
    expect(openSpy).not.toHaveBeenCalled();

    fixture.componentRef.setInput('submitting', false);
    fixture.componentRef.setInput('activeShift', ACTIVE_SHIFT_FIXTURE);
    fixture.detectChanges();
    fixture.componentInstance.openCloseModal();
    fixture.componentInstance.onActualCashChange(3200000);
    fixture.componentInstance.closeNotes.set('Thừa 100k');
    fixture.detectChanges();
    expect(fixture.componentInstance.computedVarianceVnd()).toBe(100000);

    fixture.componentInstance.cancelCloseModal();
    fixture.detectChanges();
    expect(fixture.componentInstance.closeModalOpen()).toBe(false);
    expect(fixture.componentInstance.closeNotes()).toBe('');
    expect(fixture.componentInstance.actualCountedCashVnd()).toBe(ACTIVE_SHIFT_FIXTURE.expectedCashVnd);
    expect(closeSpy).not.toHaveBeenCalled();
  });
});
