import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { expect, it, vi } from 'vitest';
import { AuthService } from '../../core/services/auth.service';
import { ServiceCatalogItem, ServiceCatalogService } from '../../core/services/service-catalog.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { ServiceCatalogPage } from './service-catalog.page';

const water: ServiceCatalogItem = {
  id: 'water', code: 'WATER', name: 'Nước', category: 'Minibar', unit: 'chai', unitPrice: 15000,
  unitCost: 8000, trackStock: true, stockQuantity: 2, isActive: true, imageUrl: null,
  version: 'version1', updatedAtUtc: '2026-12-01T00:00:00Z'
};

async function setup(tier: number, property: string | null, items = [water]) {
  const activePropertyId = signal(property);
  const api = {
    sales: vi.fn(() => of([])), list: vi.fn(() => of(items)), history: vi.fn(() => of([])),
    adjust: vi.fn(() => of(water)), save: vi.fn(() => of(water))
  };
  TestBed.configureTestingModule({ providers: [
    { provide: AuthService, useValue: { activePropertyId, activePropertyName: signal('Hotel'), activeRoleName: signal('Owner'), hasPermission: () => true } },
    { provide: ServiceCatalogService, useValue: api },
    { provide: SubscriptionService, useValue: { getFeatures: () => of({ hasInventory: tier >= 2 }) } }
  ] });
  const fixture = TestBed.createComponent(ServiceCatalogPage);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { api, fixture, page: fixture.componentInstance, activePropertyId };
}

it('does not read the service catalog at HQ and resets the editor on branch change', async () => {
  const { api, page, fixture, activePropertyId } = await setup(2, null);
  expect(api.list).not.toHaveBeenCalled();
  activePropertyId.set('A');
  fixture.detectChanges();
  await fixture.whenStable();
  expect(api.list).toHaveBeenCalledWith(true);
  page.edit(water);
  activePropertyId.set('B');
  fixture.detectChanges();
  expect(page.mode()).toBe('list');
  expect(page.selected()).toBeUndefined();
});

it('hides cost and refuses stock actions for Basic', async () => {
  const { api, page, fixture } = await setup(1, 'A');
  page.openStock(water);
  expect(page.mode()).toBe('list');
  page.edit();
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).not.toContain('Giá vốn (₫)');
  expect(api.history).not.toHaveBeenCalled();
});

it('blocks excess issues and submits a negative delta for a valid issue', async () => {
  const { api, page } = await setup(2, 'A');
  page.openStock(water);
  page.stock.setValue({ kind: 'Xuất kho', quantity: 3, reason: 'Hỏng' });
  page.adjust();
  expect(api.adjust).not.toHaveBeenCalled();
  page.stock.patchValue({ quantity: 2 });
  page.adjust();
  expect(api.adjust).toHaveBeenCalledWith(water, -2, 'Xuất kho — Hỏng');
});

it('saves a new service without sending property or stock balance', async () => {
  const { page, api } = await setup(1, 'A');
  page.edit();
  page.form.patchValue({ code: 'TEA', name: 'Trà', unit: 'ly', unitPrice: 12000 });
  page.save();
  expect(api.save).toHaveBeenCalledWith({
    code: 'TEA', name: 'Trà', unit: 'ly', unitPrice: 12000, category: 'Minibar', imageUrl: null,
    unitCost: null, isActive: true, trackStock: false
  }, undefined);
});

it('runs sales only on request for Pro and clears results on a branch switch', async () => {
  const { page, api, fixture, activePropertyId } = await setup(2, 'A');
  expect(api.sales).not.toHaveBeenCalled();
  page.period.setValue({ from: '2026-01-01', to: '2027-01-02' });
  page.showSales();
  expect(page.salesQuery()).toBeUndefined();
  page.period.patchValue({ to: '2026-01-07' });
  page.showSales();
  fixture.detectChanges();
  await fixture.whenStable();
  expect(api.sales).toHaveBeenCalledWith('2026-01-01', '2026-01-07');
  activePropertyId.set('B');
  fixture.detectChanges();
  expect(page.salesQuery()).toBeUndefined();
  expect(api.sales).toHaveBeenCalledTimes(1);
});

it('filters the full catalog before sorting and paging, with separate filters per branch', async () => {
  const items = Array.from({ length: 13 }, (_, i) => ({
    ...water, id: String(i), code: 'W' + i, name: 'Nước ' + i, unitPrice: 13000 - i * 1000,
    stockQuantity: i === 11 ? 0 : 5, isActive: i !== 12, category: i >= 10 ? 'FoodBeverage' : 'Minibar'
  }));
  const { page, fixture, activePropertyId } = await setup(2, 'A', items);
  expect(page.services.rows()).toHaveLength(10);
  page.services.page.set(2);
  expect(page.services.rows()).toHaveLength(3);
  page.services.sort('price');
  expect(page.services.rows()[0].code).toBe('W12');
  page.services.page.set(2);
  page.categoryFilter.set('FoodBeverage');
  expect(page.services.current()).toBe(1);
  expect(page.services.count()).toBe(3);
  page.services.search.set('nuoc');
  page.availability.set('empty');
  expect(page.services.rows().map(row => row.code)).toEqual(['W11']);
  page.availability.set('inactive');
  expect(page.services.rows().map(row => row.code)).toEqual(['W12']);
  page.clearFilters();
  page.services.search.set('an uong');
  expect(page.services.count()).toBe(3);
  activePropertyId.set('B');
  fixture.detectChanges();
  expect(page.services.search()).toBe('');
  expect(page.availability()).toBe('');
  expect(page.categoryFilter()).toBe('');
});
