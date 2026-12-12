import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it } from 'vitest';
import { BookingDatePickerComponent } from './booking-date-picker.component';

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

describe('BookingDatePickerComponent (F9)', () => {
  afterEach(() => {
    document.body.querySelectorAll('.luxestay-datepicker-panel').forEach((el) => el.remove());
    TestBed.resetTestingModule();
  });

  it('groups check-in and check-out time hints directly next to their labels with baseline start alignment', () => {
    TestBed.configureTestingModule({ imports: [BookingDatePickerComponent] });
    const fixture = TestBed.createComponent(BookingDatePickerComponent);
    fixture.componentRef.setInput('rentalType', 'Daily');
    fixture.componentRef.setInput('compact', true);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const labelRows = Array.from(
      host.querySelectorAll<HTMLDivElement>('div.flex.items-baseline.justify-start.gap-1\\.5')
    );
    expect(labelRows.length).toBe(2);
    expect(host.querySelector('div.flex.items-center.justify-between')).toBeNull();
    expect(labelRows[0].querySelector('label')?.textContent?.trim()).toBe('Nhận phòng');
    expect(labelRows[0].textContent).toContain('·');
    expect(labelRows[0].textContent).toContain('Từ 14:00');
    expect(labelRows[1].querySelector('label')?.textContent?.trim()).toBe('Trả phòng');
    expect(labelRows[1].textContent).toContain('·');
    expect(labelRows[1].textContent).toContain('Trước 12:00');
  });

  it('applies role="dialog" and aria-label="Chọn ngày lưu trú" to floating .luxestay-datepicker-panel elements on show', () => {
    TestBed.configureTestingModule({ imports: [BookingDatePickerComponent] });
    const fixture = TestBed.createComponent(BookingDatePickerComponent);
    fixture.detectChanges();

    const panel = document.createElement('div');
    panel.className = 'p-datepicker-panel luxestay-datepicker-panel';
    const disabledDay = document.createElement('span');
    disabledDay.className = 'p-datepicker-day p-disabled';
    disabledDay.setAttribute('data-p-disabled', 'true');
    panel.appendChild(disabledDay);
    document.body.appendChild(panel);

    fixture.componentInstance.onDatePickerShow(panel);

    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-label')).toBe('Chọn ngày lưu trú');
    expect(disabledDay.getAttribute('aria-disabled')).toBe('true');
  });

  it('uses asymmetric sm:grid-cols-[1.35fr_1fr_1fr] and compact inline padding on input[name="bookingHourlyDate"] in Hourly mode (Run-13 F7)', () => {
    TestBed.configureTestingModule({ imports: [BookingDatePickerComponent] });
    const fixture = TestBed.createComponent(BookingDatePickerComponent);
    fixture.componentRef.setInput('rentalType', 'Hourly');
    fixture.componentRef.setInput('checkInDate', '2026-12-08');
    fixture.componentRef.setInput('compact', true);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const hourlyGrid = host.querySelector('.booking-date-picker-root > div');
    expect(hourlyGrid?.className).toContain('sm:grid-cols-[1.35fr_1fr_1fr]');

    const hourlyInput = host.querySelector<HTMLInputElement>('input[name="bookingHourlyDate"]');
    expect(hourlyInput).not.toBeNull();
    expect(hourlyInput?.className).toContain('pl-9');
    expect(hourlyInput?.className).toContain('pr-2.5');
    expect(hourlyInput?.style.paddingInlineStart).toBe('2.25rem');
    expect(hourlyInput?.style.paddingInlineEnd).toBe('0.625rem');
  });
});
