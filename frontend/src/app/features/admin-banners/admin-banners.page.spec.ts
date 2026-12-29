import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AlertService } from '../../core/services/alert.service';
import { SystemBannerDto, SystemBannerService } from '../../core/services/system-banner.service';
import { AdminBannersPage } from './admin-banners.page';

describe('AdminBannersPage', () => {
  const banner: SystemBannerDto = {
    id: '1', title: 'Ưu đãi', imageUrl: '/image.png', isActive: true,
    createdAtUtc: '2026-01-01T00:00:00Z', updatedAtUtc: '2026-01-01T00:00:00Z'
  };
  const api = {
    getAllBanners: vi.fn(() => of([banner])),
    createBanner: vi.fn(() => of(banner)),
    updateBanner: vi.fn(() => of({ ...banner, isActive: false })),
    deleteBanner: vi.fn(() => of(void 0))
  };
  const alerts = {
    confirmAction: vi.fn().mockResolvedValue(true), confirmDelete: vi.fn().mockResolvedValue(true),
    success: vi.fn(), error: vi.fn()
  };
  let fixture: ComponentFixture<AdminBannersPage>;
  let page: AdminBannersPage;
  let root: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AdminBannersPage],
      providers: [
        { provide: SystemBannerService, useValue: api },
        { provide: AlertService, useValue: alerts }
      ]
    });
    fixture = TestBed.createComponent(AdminBannersPage);
    root = fixture.nativeElement;
    page = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.clearAllMocks();
  });

  it('creates a banner using real form fields and keeps the editor open during saving and after errors', async () => {
    page.openCreateModal();
    fixture.detectChanges();
    await fixture.whenStable();
    const set = (selector: string, value: string) => {
      const input = root.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    set('#banner-title', '  Mùa đông  ');
    set('#banner-img', '/winter.png');
    const pending = new Subject<SystemBannerDto>();
    api.createBanner.mockReturnValueOnce(pending);
    const save = [...root.querySelectorAll<HTMLButtonElement>('[role=dialog] button')]
      .find(button => button.textContent.includes('Lưu banner'))!;
    save.click();
    save.click();
    fixture.detectChanges();
    expect(root.querySelector('[role="dialog"]')?.getAttribute('aria-busy')).toBe('true');
    page.onEscapeKey();
    expect(page.showModal()).toBe(true);
    expect(api.createBanner).toHaveBeenCalledTimes(1);
    expect(api.createBanner).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Mùa đông', imageUrl: '/winter.png', targetUrl: '/subscriptions'
    }));
    pending.error({ error: { message: 'Không thể lưu' } });
    expect(page.busy()).toBe(false);
    expect(page.formTitle.trim()).toBe('Mùa đông');
    expect(alerts.error).toHaveBeenCalledWith('Không thể lưu');
    page.saveBanner();
    expect(page.showModal()).toBe(false);
    page.saveBanner();
    expect(api.createBanner).toHaveBeenCalledTimes(2);
    expect(api.getAllBanners).toHaveBeenCalledTimes(2);
  });

  it('opens the first banner from the empty list and rejects an empty form', async () => {
    page.banners.set([]);
    fixture.detectChanges();
    const create = root.querySelector<HTMLButtonElement>('app-empty-state button')!;
    expect(create.textContent).toContain('Tạo banner mới');
    create.click();
    fixture.detectChanges();
    expect(root.querySelector('#banner-modal-title')?.textContent?.trim()).toBe('Tạo banner mới');
    page.saveBanner();
    expect(api.createBanner).not.toHaveBeenCalled();
    await page.closeModal();
    expect(page.showModal()).toBe(false);
  });

  it('rejects malformed links and dates and explicitly discards edits', async () => {
    page.openEditModal(banner);
    for (const invalid of ['javascript:test', '//example.org', 'https://', '/\\example.org']) {
      page.formTargetUrl = invalid;
      page.saveBanner();
    }
    page.formTargetUrl = '/subscriptions';
    page.formValidFromLocal = 'invalid';
    page.saveBanner();
    page.formValidFromLocal = '2026-01-02T12:00';
    page.formValidToLocal = '2026-01-01T12:00';
    page.saveBanner();
    expect(api.updateBanner).not.toHaveBeenCalled();
    alerts.confirmDelete.mockResolvedValueOnce(false);
    await page.closeModal();
    expect(page.showModal()).toBe(true);
    await page.closeModal();
    expect(page.showModal()).toBe(false);
    page.openEditModal(banner);
    page.formTitle = 'Đã sửa';
    page.saveBanner();
    expect(api.updateBanner).toHaveBeenCalledWith('1', expect.objectContaining({ title: 'Đã sửa' }));
  });

  it('uses rendered pagination and moves back one page after removing the last item', () => {
    page.list.paging.resize(20);
    page.banners.set(Array.from({ length: 21 }, (_, i) => ({ ...banner, id: String(i) })));
    fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('app-pagination button[aria-label="Trang sau"]')!.click();
    fixture.detectChanges();
    expect(page.list.rows().map(b => b.id)).toEqual(['20']);
    return page.deleteBanner(page.list.rows()[0]).then(() => {
      expect(page.list.paging.current()).toBe(1);
      expect(page.banners()).toHaveLength(20);
    });
  });

  it('leaves data unchanged after cancellation or failure, and stops duplicate deletes', async () => {
    alerts.confirmDelete.mockResolvedValueOnce(false);
    await page.deleteBanner(banner);
    expect(api.deleteBanner).not.toHaveBeenCalled();
    api.deleteBanner.mockReturnValueOnce(throwError(() => ({ error: { detail: 'Đang sử dụng' } })));
    const first = page.deleteBanner(banner);
    await page.deleteBanner(banner);
    await first;
    expect(api.deleteBanner).toHaveBeenCalledTimes(1);
    expect(alerts.error).toHaveBeenCalledWith('Đang sử dụng');
    expect(page.banners()).toEqual([banner]);
    await page.toggleBannerActive(banner);
    expect(page.activeCount()).toBe(0);
  });

  it('does not send a delete after leaving the page during confirmation', async () => {
    const request = page.deleteBanner(banner);
    fixture.destroy();
    await request;
    expect(api.deleteBanner).not.toHaveBeenCalled();
  });

  it('filters the complete catalog by publication flag and URL and clears the filters', () => {
    page.banners.set([banner, { ...banner, id: '2', isActive: false, targetUrl: '/khuyen-mai' }]);
    page.list.search.set('khuyen-mai');
    page.list.status.set('active');
    expect(page.list.rows()).toHaveLength(0);
    page.list.status.set('inactive');
    expect(page.list.rows().map(b => b.id)).toEqual(['2']);
    page.list.reset();
    expect(page.list.rows()).toHaveLength(2);
  });
});

describe('Admin banner list', () => {
  const banner: SystemBannerDto = {
    id: '1', title: 'Đợt bảo trì 10', imageUrl: '/banner.jpg', isActive: true,
    createdAtUtc: '2026-01-01T00:00:00Z', updatedAtUtc: '2026-01-01T00:00:00Z',
    validFromUtc: '2026-01-01T00:00:00Z', targetPlanCode: 'PRO'
  };
  const items = [
    banner,
    { ...banner, id: '2', title: 'Đợt bảo trì 2', validFromUtc: null, validToUtc: '2026-02-01T00:00:00Z', isActive: false },
    { ...banner, id: '3', title: 'Tin mới', targetPlanCode: null, targetUrl: '/promo' }
  ];

  function setup() {
    TestBed.configureTestingModule({
      imports: [AdminBannersPage],
      providers: [
        { provide: SystemBannerService, useValue: { getAllBanners: () => of(items) } },
        { provide: AlertService, useValue: { error: vi.fn() } },
      ]
    });
    const fixture = TestBed.createComponent(AdminBannersPage);
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement, list: fixture.componentInstance.list };
  }

  it('sorts desktop and mobile together by title and both date columns while leaving the source untouched', () => {
    const { fixture, root, list } = setup();
    const buttons = root.querySelectorAll<HTMLButtonElement>('th button');
    expect(buttons).toHaveLength(5);
    buttons[0].click();
    fixture.detectChanges();
    expect(buttons[0].parentElement?.getAttribute('aria-sort')).toBe('ascending');
    expect(root.querySelector('article')?.textContent).toContain(items[1].title);
    expect(root.querySelector('tbody tr')?.textContent).toContain(items[1].title);
    buttons[0].click();
    fixture.detectChanges();
    expect(buttons[0].parentElement?.getAttribute('aria-sort')).toBe('descending');
    expect(list.rows().map(b => b.id)).toEqual(['3', '1', '2']);
    buttons[2].click();
    fixture.detectChanges();
    expect(buttons[0].parentElement?.getAttribute('aria-sort')).toBe('none');
    expect(list.rows()[0].validFromUtc).toBeNull();
    buttons[3].click();
    fixture.detectChanges();
    expect(list.rows()[0].validToUtc).toBeTruthy();
    expect(items.map(b => b.id)).toEqual(['1', '2', '3']);
  });

  it('filters by accent-free title, plan code or link and recovers from no matches', () => {
    const { fixture, root, list } = setup();
    list.search.set('  DOT BAO TRI ');
    expect(list.rows()).toHaveLength(2);
    list.status.set('inactive');
    expect(list.rows()).toEqual([items[1]]);
    list.search.set('PRO');
    expect(list.rows()).toEqual([items[1]]);
    list.search.set('/promo');
    fixture.detectChanges();
    expect(root.querySelector('table')).toBeNull();
    root.querySelector<HTMLButtonElement>('app-empty-state button')!.click();
    fixture.detectChanges();
    expect(list.rows()).toEqual(items);
    list.search.set('/promo');
    expect(list.rows()).toEqual([items[2]]);
  });
});
