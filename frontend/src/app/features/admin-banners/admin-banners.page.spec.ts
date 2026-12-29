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
      .find(button => button.textContent.includes('Lưu Banner'))!;
    save.click();
    save.click();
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
    expect(api.getAllBanners).toHaveBeenCalledTimes(2);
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
    page.banners.set(Array.from({ length: 11 }, (_, i) => ({ ...banner, id: String(i) })));
    fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('app-pagination button[aria-label="Trang sau"]')!.click();
    fixture.detectChanges();
    expect(page.list.rows().map(b => b.id)).toEqual(['10']);
    return page.deleteBanner(page.list.rows()[0]).then(() => {
      expect(page.list.paging.current()).toBe(1);
      expect(page.banners()).toHaveLength(10);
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
