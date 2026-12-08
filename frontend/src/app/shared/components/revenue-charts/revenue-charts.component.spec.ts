import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RevenueChartsComponent } from './revenue-charts.component';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, {
    window: browser.window,
    document: browser.window.document,
    HTMLElement: browser.window.HTMLElement,
    HTMLCanvasElement: browser.window.HTMLCanvasElement,
    Node: browser.window.Node,
  });
}
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

describe('RevenueChartsComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [RevenueChartsComponent] }));
  afterEach(() => TestBed.resetTestingModule());

  it('renders accessible performance, payment, and source charts with matching tables', () => {
    const fixture = TestBed.createComponent(RevenueChartsComponent);
    fixture.componentRef.setInput('performanceLabels', ['Chi nhánh A', 'Chi nhánh B']);
    fixture.componentRef.setInput('performanceRevenue', [1200000, 2300000]);
    fixture.componentRef.setInput('performanceOccupancy', [65, 82]);
    fixture.componentRef.setInput('paymentLabels', ['Tiền mặt', 'Chuyển khoản']);
    fixture.componentRef.setInput('paymentValues', [500000, 3000000]);
    fixture.componentRef.setInput('sourceLabels', ['Website', 'Lễ tân']);
    fixture.componentRef.setInput('sourceValues', [12, 8]);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('[data-testid="revenue-occupancy-chart"] canvas')?.getAttribute('aria-label'))
      .toContain('doanh thu và tỷ lệ lấp đầy');
    expect(element.querySelector('[data-testid="payment-doughnut"] canvas')?.getAttribute('aria-label'))
      .toBe('Biểu đồ cơ cấu thanh toán');
    expect(element.querySelector('[data-testid="source-doughnut"] canvas')?.getAttribute('aria-label'))
      .toBe('Biểu đồ cơ cấu nguồn đặt phòng');
    expect(element.querySelector('[data-testid="performance-data-table"]')?.textContent).toContain('Chi nhánh A');
    expect(element.querySelector('[data-testid="payment-data-table"]')?.textContent).toContain('Chuyển khoản');
    expect(element.querySelector('[data-testid="source-data-table"]')?.textContent).toContain('Website');
    expect(element.querySelectorAll('details summary')).toHaveLength(3);
  });

  it('shows a loading status and hides charts while data is loading', () => {
    const fixture = TestBed.createComponent(RevenueChartsComponent);
    fixture.componentRef.setInput('loading', true);
    fixture.componentRef.setInput('performanceLabels', ['Chi nhánh A']);
    fixture.componentRef.setInput('performanceRevenue', [1200000]);
    fixture.componentRef.setInput('performanceOccupancy', [65]);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('[role="status"]')?.getAttribute('aria-busy')).toBe('true');
    expect(element.querySelector('canvas')).toBeNull();
  });
});
