import '@angular/compiler';
import { JSDOM } from 'jsdom';

if (typeof document === 'undefined') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost',
  });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    HTMLElement: dom.window.HTMLElement,
    Node: dom.window.Node,
  });
}

import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PromotionsPageComponent } from './promotions.page';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { AlertService } from '../../core/services/alert.service';
import { PromotionDealDto } from '../../core/models/public-booking.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

describe('PromotionsPageComponent', () => {
  let mockBookingService: {
    getPromotions: ReturnType<typeof vi.fn>;
  };
  let mockAlertService: {
    toastSuccess: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };
  let queryParams$: BehaviorSubject<Record<string, string>>;

  const sampleDeal: PromotionDealDto = {
    id: 'deal-1',
    code: 'LUXE20',
    title: 'Ưu đãi kỳ nghỉ di sản 20%',
    description: 'Giảm 20% cho đơn đặt phòng từ 2 đêm tại Hội An và Đà Nẵng.',
    discountBadge: 'Giảm 20%',
    discountType: 'Percent',
    discountValue: 20,
    minNights: 2,
    maxUsage: 100,
    currentUsage: 25,
    tenantName: 'An Lâm Retreats',
    rentalType: 'Daily',
    applicableDestinations: ['Hội An', 'Đà Nẵng'],
    expiresAt: '2099-06-30T23:59:59Z',
  };

  beforeEach(async () => {
    TestBed.resetTestingModule();
    queryParams$ = new BehaviorSubject<Record<string, string>>({});
    mockBookingService = {
      getPromotions: vi.fn().mockReturnValue(of([])),
    };
    mockAlertService = {
      toastSuccess: vi.fn(),
      info: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [PromotionsPageComponent],
      providers: [
        provideRouter([]),
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: mockAlertService },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: queryParams$.asObservable(),
            snapshot: { queryParams: {} },
          },
        },
      ],
    }).compileComponents();
  });

  it('hides category filter tabs and renders smart empty state with 3 direct-booking benefits + /booking/brands link when deals are empty', () => {
    mockBookingService.getPromotions.mockReturnValue(of([]));
    const fixture = TestBed.createComponent(PromotionsPageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const h1 = host.querySelector<HTMLHeadingElement>('[data-testid="promotions-editorial-header"] h1');
    expect(h1).not.toBeNull();
    expect(h1?.className).toContain('max-w-3xl');
    expect(h1?.className).toContain('text-balance');
    expect(h1?.textContent).toContain('Khuyến\u00A0Mãi');
    const breadcrumb = host.querySelector('[data-testid="app-breadcrumb"]');
    expect(breadcrumb).not.toBeNull();
    expect(breadcrumb?.querySelector('.pi-home')).not.toBeNull();
    expect(breadcrumb?.querySelector('.pi-globe')).toBeNull();
    expect(breadcrumb?.querySelector('[data-testid="breadcrumb-back-btn"]')).toBeNull();
    expect(host.querySelector('[data-testid="promotions-catalog-header"]')).toBeNull();
    expect(host.querySelector('#promotions-catalog-heading')?.className).toContain('sr-only');
    expect(host.querySelector('[data-testid="promotions-category-tabs"]')).toBeNull();
    expect(host.querySelector('app-empty-state')).not.toBeNull();

    const benefitsStrip = host.querySelector('[data-testid="direct-booking-benefits-strip"]');
    expect(benefitsStrip).not.toBeNull();
    expect(benefitsStrip?.textContent).toContain('Giá niêm yết trực tiếp từ cơ sở');
    expect(benefitsStrip?.textContent).toContain('Linh hoạt Theo giờ · Qua đêm · Theo ngày');
    expect(benefitsStrip?.textContent).toContain('Giữ phòng 15 phút & hủy 0đ trước thanh toán');

    const brandsLink = host.querySelector<HTMLAnchorElement>('[data-testid="promotions-brands-link"]');
    expect(brandsLink).not.toBeNull();
    expect(brandsLink?.getAttribute('href')).toContain('/booking/brands');
  });

  afterEach(() => { vi.unstubAllGlobals(); });

  it('shows category filter tabs when deals exist and navigates with destinationKeyword (not search) in applyAndBook', async () => {
    mockBookingService.getPromotions.mockReturnValue(of([sampleDeal]));
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(PromotionsPageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="promotions-catalog-header"]')).not.toBeNull();
    expect(host.querySelector('#promotions-catalog-heading')?.className).not.toContain('sr-only');
    expect(host.querySelector('#promotions-catalog-heading')?.textContent).toContain('Chương Trình Ưu Đãi');
    const filterGroup = host.querySelector('[data-testid="promotions-category-tabs"]');
    expect(filterGroup).not.toBeNull();
    expect(filterGroup?.getAttribute('role')).toBe('group');
    expect(filterGroup?.querySelectorAll('[role="tab"]').length).toBe(0);
    const filterButtons = filterGroup?.querySelectorAll('button') ?? [];
    expect(filterButtons.length).toBe(4);
    expect(filterButtons[0].getAttribute('aria-pressed')).toBe('true');
    expect(filterButtons[1].getAttribute('aria-pressed')).toBe('false');
    expect(host.textContent).toContain('LUXE20');
    expect(host.textContent).toContain('Còn 75/100 lượt');

    const applyBtn = host.querySelector<HTMLButtonElement>('[data-testid="apply-deal-btn"]');
    expect(applyBtn).not.toBeNull();
    let finishCopy!: () => void;
    const pending = new Promise<void>(resolve => { finishCopy = resolve; });
    const writeText = vi.fn().mockReturnValue(pending);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    applyBtn!.click();

    expect(writeText).toHaveBeenCalledExactlyOnceWith('LUXE20');
    expect(mockAlertService.toastSuccess).not.toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith(['/booking/explore'], {
      queryParams: {
        promoCode: 'LUXE20',
        rentalType: 'Daily',
        destinationKeyword: 'Hội An',
      },
    });
    const passedParams = navigateSpy.mock.calls[0][1]?.queryParams as Record<string, unknown>;
    expect(passedParams['search']).toBeUndefined();
    finishCopy();
    await vi.waitFor(() => expect(mockAlertService.toastSuccess).toHaveBeenCalledTimes(1));
    expect(mockAlertService.info).not.toHaveBeenCalled();
  });

  it.each(['denied', 'unavailable', 'throws'])('retains the promo and offers manual copy when clipboard %s', async state => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const component = TestBed.createComponent(PromotionsPageComponent).componentInstance;
    const writeText = vi.fn(() => {
      if (state === 'throws') throw new Error('Clipboard blocked');
      return Promise.reject(new DOMException('Denied', 'NotAllowedError'));
    });
    vi.stubGlobal('navigator', state === 'unavailable' ? {} : { clipboard: { writeText } });
    component.applyAndBook(sampleDeal);
    expect(navigate).toHaveBeenCalledWith(['/booking/explore'], {
      queryParams: expect.objectContaining({ promoCode: 'LUXE20' }),
    });
    await vi.waitFor(() => expect(mockAlertService.info).toHaveBeenCalledWith(
      expect.stringContaining('sao chép thủ công mã LUXE20'), expect.any(String)
    ));
    expect(mockAlertService.toastSuccess).not.toHaveBeenCalled();
  });

  it('separates booking expiry, eligible local nights and personal availability', () => {
    mockBookingService.getPromotions.mockReturnValue(of([{
      ...sampleDeal, stayStartsOn: '2099-08-01', stayEndsOn: '2099-08-31',
      maxUsagePerUser: 2, remainingUsageForUser: 1, heldUsage: 3,
    }]));
    const fixture = TestBed.createComponent(PromotionsPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('01/08/2099');
    expect(host.textContent).toContain('31/08/2099');
    expect(host.textContent).toContain('Còn 75/100 lượt');
    expect(host.textContent).toContain('Bạn còn 1/2 lượt');
    expect(host.querySelector('[data-testid="apply-deal-btn"]')).not.toBeNull();
  });

  it.each([
    [{ endsAtUtc: '2001-01-01T00:00:00Z', heldUsage: 1 }, 'Đã hết hạn'],
    [{ currentUsage: 100, heldUsage: 1 }, 'Tạm hết lượt'],
    [{ currentUsage: 100, heldUsage: 0 }, 'Đã hết lượt'],
    [{ maxUsagePerUser: 2, remainingUsageForUser: 0 }, 'Bạn đã hết lượt'],
    [{ startsAtUtc: '2099-01-01T00:00:00Z' }, 'Chưa mở đặt phòng'],
  ] as const)('hides unavailable voucher and prevents navigation for %j', (params, reason) => {
    const deal = { ...sampleDeal, ...params };
    mockBookingService.getPromotions.mockReturnValue(of([deal]));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(PromotionsPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain(reason);
    expect(host.querySelector('[data-testid="apply-deal-btn"]')).toBeNull();
    fixture.componentInstance.applyAndBook(deal);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('requires sign in before using an account-limited voucher', () => {
    mockBookingService.getPromotions.mockReturnValue(of([{ ...sampleDeal, maxUsagePerUser: 2 }]));
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(PromotionsPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const button = host.querySelector<HTMLButtonElement>('[data-testid="apply-deal-btn"]');
    expect(button?.textContent).toContain('Đăng nhập');
    button?.click();
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], {
      queryParams: { portal: 'guest', returnUrl: router.url },
    });
    expect(mockAlertService.toastSuccess).not.toHaveBeenCalled();
  });

  it('renders accessible retry alert when getPromotions fails', () => {
    mockBookingService.getPromotions.mockReturnValue(throwError(() => new Error('Network error')));
    const fixture = TestBed.createComponent(PromotionsPageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const alertEl = host.querySelector('[role="alert"]');
    expect(alertEl).not.toBeNull();
    expect(alertEl?.textContent).toContain('Không thể tải danh sách khuyến');

    mockBookingService.getPromotions.mockReturnValue(of([sampleDeal]));
    const retryBtn = alertEl?.querySelector('button');
    retryBtn?.click();
    fixture.detectChanges();

    expect(mockBookingService.getPromotions).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain('LUXE20');
  });
});
