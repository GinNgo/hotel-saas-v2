// @vitest-environment jsdom
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiSmartSearchResponseDto } from '../../../core/models/public-booking.model';
import { AiService } from '../../../core/services/ai.service';
import { AiSmartSearchBarComponent } from './ai-smart-search-bar.component';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

describe('AiSmartSearchBarComponent', () => {
  const smartSearch = vi.fn<AiService['smartSearch']>();
  const searchResponse: AiSmartSearchResponseDto = {
    query: 'Phòng 2 khách dưới 1 triệu ở Đà Lạt',
    summaryMessage: 'Tìm thấy 1 cơ sở phù hợp',
    extractedFilters: {
      destinationName: 'Đà Lạt',
      provinceCode: '68',
      touristZoneSlug: 'da-lat',
      rentalType: 3,
      minGuests: 2,
      minPrice: 300000,
      maxPrice: 1000000,
      checkIn: '2099-10-20',
      checkOut: '2099-10-22',
      propertyTypes: [1, 'Hotel', 8],
    },
    suggestedFilterChips: [{
      id: 'price',
      label: 'Dưới 700 nghìn',
      category: 'price',
      filterKey: 'maxPrice',
      filterValue: 700000,
    }],
    properties: [],
    totalResults: 1,
    modelUsed: 'rule-fallback',
    isFallback: true,
  };

  beforeEach(() => {
    smartSearch.mockReset();
    TestBed.configureTestingModule({
      imports: [AiSmartSearchBarComponent],
      providers: [{ provide: AiService, useValue: { smartSearch } }],
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  function setup() {
    const fixture = TestBed.createComponent(AiSmartSearchBarComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const input = host.querySelector<HTMLInputElement>('input')!;
    const form = host.querySelector<HTMLFormElement>('form')!;
    return {
      fixture,
      host,
      input,
      submit(query: string) {
        input.value = query;
        input.dispatchEvent(new Event('input'));
        form.dispatchEvent(new Event('submit', { cancelable: true }));
        fixture.detectChanges();
      },
    };
  }

  it('shows the summary and criteria from fallback and emits normalized filters on either apply action', () => {
    const response = new Subject<AiSmartSearchResponseDto>();
    smartSearch.mockReturnValue(response);
    const { fixture, host, submit } = setup();
    fixture.componentRef.setInput('userLatitude', 11.94);
    fixture.componentRef.setInput('userLongitude', 108.44);
    const apply = vi.fn();
    fixture.componentInstance.filtersApply.subscribe(apply);

    submit(`  ${searchResponse.query}  `);
    expect(smartSearch).toHaveBeenCalledExactlyOnceWith(searchResponse.query, 11.94, 108.44);
    expect(host.querySelector('[role="status"]')?.textContent).toContain('Đang phân tích');
    response.next(searchResponse);
    response.complete();
    fixture.detectChanges();

    expect(host.querySelector('[role="status"]')?.textContent).toContain(searchResponse.summaryMessage);
    expect(host.querySelector('ul')?.textContent).toContain('Đà Lạt');
    expect(host.querySelector('ul')?.textContent).toContain('Tối đa 1.000.000 ₫');
    expect(host.querySelector('ul')?.textContent).toContain('Nhận phòng 2099-10-20');
    const buttons = host.querySelectorAll<HTMLButtonElement>('button[type="button"]');
    expect(buttons[1].textContent).toContain('Dưới 700 nghìn');
    buttons[0].click();
    expect(apply).toHaveBeenLastCalledWith({
      destinationKeyword: '',
      provinceCode: '68',
      touristZoneSlug: 'da-lat',
      landmarkSlug: null,
      rentalType: 'Daily',
      guests: 2,
      minPrice: 300000,
      maxPrice: 1000000,
      checkInDate: '2099-10-20',
      checkOutDate: '2099-10-22',
      propertyTypes: ['Hotel', 'Homestay'],
    });
    buttons[1].click();
    expect(apply).toHaveBeenLastCalledWith(expect.objectContaining({ minPrice: 300000, maxPrice: 700000 }));
  });

  it('rejects blank queries and lets the guest submit again after an error', () => {
    smartSearch.mockReturnValueOnce(throwError(() => new Error('Offline')));
    smartSearch.mockReturnValueOnce(of({ ...searchResponse, isFallback: false, modelUsed: 'gemini-2.5-flash' }));
    const { host, input, submit } = setup();

    submit('    ');
    expect(smartSearch).not.toHaveBeenCalled();
    expect(input.maxLength).toBe(500);

    submit(searchResponse.query);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Vui lòng thử lại');
    expect(host.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false);

    submit(searchResponse.query);
    expect(smartSearch).toHaveBeenCalledTimes(2);
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.querySelector('[role="status"]')?.textContent).toContain(searchResponse.summaryMessage);
  });
});
