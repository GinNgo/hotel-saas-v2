import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideRouter, Router } from '@angular/router';
import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nService } from '../../../core/i18n';
import { BreadcrumbComponent } from './breadcrumb.component';
import { PaginationComponent } from '../pagination/pagination.component';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, {
    window: browser.window,
    document: browser.window.document,
    HTMLElement: browser.window.HTMLElement,
    Node: browser.window.Node,
  });
}
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

describe('BreadcrumbComponent (F25)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('updates monitoring navigation on locale changes without navigating again', () => {
    TestBed.configureTestingModule({ imports: [BreadcrumbComponent], providers: [provideRouter([])] });
    vi.spyOn(TestBed.inject(Router), 'url', 'get').mockReturnValue('/platform-monitoring?tab=trace');
    const i18n = TestBed.inject(I18nService);
    const fixture = TestBed.createComponent(BreadcrumbComponent);
    const host: HTMLElement = fixture.nativeElement;
    i18n.setLocale('en');
    fixture.detectChanges();
    expect(host.querySelector('a')?.textContent?.trim()).toBe('Home');
    expect(host.querySelector('[aria-current]')?.textContent?.trim()).toBe('4-tier tracing');
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe('Go back to the previous page');
    i18n.setLocale('vi');
    fixture.detectChanges();
    expect(host.querySelector('a')?.textContent?.trim()).toBe('Trang chủ');
    expect(host.querySelector('[aria-current]')?.textContent?.trim()).toBe('Truy vết 4 tầng');
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe('Quay lại trang trước');
  });

  it('wraps the chevron separator inside each subsequent item container so > wraps together with its item text', () => {
    TestBed.configureTestingModule({
      imports: [BreadcrumbComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(BreadcrumbComponent);
    fixture.componentRef.setInput('customItems', [
      { label: 'Trang chủ', url: '/booking', icon: 'pi pi-home', isLast: false },
      { label: 'Tìm phòng', url: '/booking/explore', isLast: false },
      { label: 'An Lâm Retreats Saigon River', url: '/booking/properties/an-lam', isLast: true },
    ]);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const listItems = Array.from(host.querySelectorAll<HTMLLIElement>('ol > li'));
    expect(listItems.length).toBe(3);

    expect(listItems[0].className).toContain('inline-flex items-center gap-1.5');
    expect(listItems[0].querySelector('.pi-chevron-right')).toBeNull();

    expect(listItems[1].className).toContain('inline-flex items-center gap-1.5');
    expect(listItems[1].firstElementChild?.classList.contains('pi-chevron-right')).toBe(true);
    expect(listItems[1].textContent?.trim()).toBe('Tìm phòng');

    expect(listItems[2].className).toContain('inline-flex items-center gap-1.5');
    expect(listItems[2].firstElementChild?.classList.contains('pi-chevron-right')).toBe(true);
    expect(listItems[2].querySelector('[aria-current="page"]')?.textContent?.trim()).toBe(
      'An Lâm Retreats Saigon River'
    );
  });

  it('preserves queryParams on parent breadcrumb links and navigateBack() (F4)', () => {
    TestBed.configureTestingModule({
      imports: [BreadcrumbComponent],
      providers: [provideRouter([])],
    });
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(BreadcrumbComponent);
    const stayQuery = { rentalType: 'Hourly', hours: 3, checkInTime: '17:00' };
    fixture.componentRef.setInput('customItems', [
      { label: 'Trang chủ', url: '/booking', queryParams: stayQuery, isLast: false },
      { label: 'Tìm phòng', url: '/booking/explore', queryParams: stayQuery, isLast: false },
      { label: 'An Lâm Retreats Saigon River', url: '/booking/properties/an-lam', isLast: true },
    ]);
    fixture.componentRef.setInput('backQueryParams', stayQuery);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const links = Array.from(host.querySelectorAll<HTMLAnchorElement>('ol a'));
    expect(links.length).toBe(2);
    expect(links[1].getAttribute('href')).toContain('/booking/explore?');
    expect(links[1].getAttribute('href')).toContain('rentalType=Hourly');
    expect(links[1].getAttribute('href')).toContain('hours=3');

    const backBtn = host.querySelector<HTMLButtonElement>('[data-testid="breadcrumb-back-btn"]')!;
    backBtn.click();
    expect(navSpy).toHaveBeenCalledWith(['/booking/explore'], { queryParams: stayQuery });

    // Falls back to targetItem.queryParams when backQueryParams is null
    navSpy.mockClear();
    fixture.componentRef.setInput('backQueryParams', null);
    fixture.detectChanges();
    backBtn.click();
    expect(navSpy).toHaveBeenCalledWith(['/booking/explore'], { queryParams: stayQuery });
  });
});

describe('PaginationComponent (F12)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('preserves PMS admin defaults ("bản ghi", "Số dòng:") and supports hospitality labels ("cơ sở lưu trú", "Hiển thị:")', () => {
    TestBed.configureTestingModule({ imports: [PaginationComponent] });
    const fixture = TestBed.createComponent(PaginationComponent);
    fixture.componentRef.setInput('totalCount', 35);
    fixture.componentRef.setInput('page', 1);
    fixture.componentRef.setInput('pageSize', 12);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.textContent).toContain('bản ghi');
    expect(host.textContent).toContain('Số dòng:');

    fixture.componentRef.setInput('unitLabel', 'cơ sở lưu trú');
    fixture.componentRef.setInput('pageSizeLabel', 'Hiển thị:');
    fixture.detectChanges();

    expect(host.textContent).toContain('cơ sở lưu trú');
    expect(host.textContent).toContain('Hiển thị:');
    expect(host.textContent).not.toContain('bản ghi');
    expect(host.textContent).not.toContain('Số dòng:');
    expect(host.querySelector('select')?.getAttribute('aria-label')).toBe(
      'Chọn số cơ sở lưu trú hiển thị mỗi trang'
    );
  });
});
