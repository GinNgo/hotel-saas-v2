import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import Chart, { type ChartConfiguration, type ChartDataset } from 'chart.js/auto';
import { ThemeService } from '../../../core/services/theme.service';

type RevenueChartInstance = Chart<'bar' | 'line', number[], string>;
type DoughnutChartInstance = Chart<'doughnut', number[], string>;

@Component({
  selector: 'app-revenue-charts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-5" [attr.aria-label]="collections() ? 'Biểu đồ tiền thu và công suất phòng' : 'Biểu đồ doanh thu và công suất phòng'">
      @if (loading()) {
        <div role="status" aria-busy="true" class="rounded-xl border border-slate-200 dark:border-slate-700 p-6 text-center text-sm text-slate-600 dark:text-slate-300">
          Đang tải dữ liệu biểu đồ...
        </div>
      }
      @if (!loading() && !hasPerformanceData() && !paymentLabels().length && !sourceLabels().length) {
        <div role="status" class="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-600 dark:text-slate-300">
          Chưa có dữ liệu biểu đồ cho kỳ đã chọn.
        </div>
      }
      @if (!loading() && hasPerformanceData()) {
        <article class="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
          <div class="mb-4">
            <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">{{ collections() ? 'Tiền thu và công suất phòng' : 'Doanh thu và công suất phòng' }}</h2>
            <p class="mt-1 text-xs text-slate-600 dark:text-slate-400">{{ performanceDescription() }}</p>
          </div>
          <div class="relative h-72 min-w-0" data-testid="revenue-occupancy-chart">
            <canvas #performanceCanvas role="img" [attr.aria-label]="collections() ? 'Biểu đồ tiền thu và tỷ lệ lấp đầy' : 'Biểu đồ kết hợp doanh thu và tỷ lệ lấp đầy'"></canvas>
          </div>
          <details class="mt-3 text-xs text-slate-700 dark:text-slate-200">
            <summary class="min-h-11 inline-flex cursor-pointer items-center font-semibold text-indigo-700 dark:text-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">Xem bảng số liệu</summary>
            <div class="overflow-x-auto">
              <table class="w-full border-collapse text-left" data-testid="performance-data-table">
                <caption class="sr-only">{{ collections() ? 'Tiền thu và công suất phòng' : 'Doanh thu và công suất phòng' }}</caption>
                <thead><tr><th scope="col" class="p-2">Chi nhánh</th><th scope="col" class="p-2">{{ collections() ? 'Tiền thu' : 'Doanh thu' }} (₫)</th><th scope="col" class="p-2">Công suất (%)</th></tr></thead>
                <tbody>
                  @for (label of performanceLabels(); track $index) {
                    <tr class="border-t border-slate-200 dark:border-slate-700"><th scope="row" class="p-2">{{ label }}</th><td class="p-2 tabular-nums">{{ performanceRevenue()[$index] }}</td><td class="p-2 tabular-nums">{{ performanceOccupancy()[$index] }}</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </details>
        </article>
      }

      @if (!loading() && (paymentLabels().length || sourceLabels().length)) {
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          @if (paymentLabels().length) {
            <article class="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
              <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">Cơ cấu thanh toán</h2>
              <p class="mt-1 text-xs text-slate-600 dark:text-slate-400">Giá trị giao dịch theo phương thức thanh toán.</p>
              <div class="relative mx-auto mt-3 h-64 max-w-sm" data-testid="payment-doughnut">
                <canvas #paymentCanvas role="img" aria-label="Biểu đồ cơ cấu thanh toán"></canvas>
              </div>
              <details class="mt-3 text-xs text-slate-700 dark:text-slate-200">
                <summary class="min-h-11 inline-flex cursor-pointer items-center font-semibold text-indigo-700 dark:text-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">Xem bảng số liệu</summary>
                <table class="w-full border-collapse text-left" data-testid="payment-data-table">
                  <caption class="sr-only">Cơ cấu thanh toán theo giá trị</caption>
                  <thead><tr><th scope="col" class="p-2">Phương thức</th><th scope="col" class="p-2">Giá trị (₫)</th></tr></thead>
                  <tbody>@for (label of paymentLabels(); track $index) { <tr class="border-t border-slate-200 dark:border-slate-700"><th scope="row" class="p-2">{{ label }}</th><td class="p-2 tabular-nums">{{ paymentValues()[$index] }}</td></tr> }</tbody>
                </table>
              </details>
            </article>
          }
          @if (sourceLabels().length) {
            <article class="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
              <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">Cơ cấu nguồn đặt phòng</h2>
              <p class="mt-1 text-xs text-slate-600 dark:text-slate-400">Số lượt đặt theo kênh bán.</p>
              <div class="relative mx-auto mt-3 h-64 max-w-sm" data-testid="source-doughnut">
                <canvas #sourceCanvas role="img" aria-label="Biểu đồ cơ cấu nguồn đặt phòng"></canvas>
              </div>
              <details class="mt-3 text-xs text-slate-700 dark:text-slate-200">
                <summary class="min-h-11 inline-flex cursor-pointer items-center font-semibold text-indigo-700 dark:text-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">Xem bảng số liệu</summary>
                <table class="w-full border-collapse text-left" data-testid="source-data-table">
                  <caption class="sr-only">Cơ cấu nguồn đặt phòng theo số lượt</caption>
                  <thead><tr><th scope="col" class="p-2">Kênh</th><th scope="col" class="p-2">Số lượt đặt</th></tr></thead>
                  <tbody>@for (label of sourceLabels(); track $index) { <tr class="border-t border-slate-200 dark:border-slate-700"><th scope="row" class="p-2">{{ label }}</th><td class="p-2 tabular-nums">{{ sourceValues()[$index] }}</td></tr> }</tbody>
                </table>
              </details>
            </article>
          }
        </div>
      }
    </section>
  `,
})
export class RevenueChartsComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly themeService = inject(ThemeService, { optional: true });
  private readonly domDarkMode = signal(this.readDomDarkMode());

  readonly collections = input(false);
  readonly performanceLabels = input<readonly string[]>([]);
  readonly performanceDescription = input('So sánh doanh thu (₫) và tỷ lệ lấp đầy (%) theo cùng kỳ báo cáo.');
  readonly performanceRevenue = input<readonly number[]>([]);
  readonly performanceOccupancy = input<readonly number[]>([]);
  readonly paymentLabels = input<readonly string[]>([]);
  readonly paymentValues = input<readonly number[]>([]);
  readonly sourceLabels = input<readonly string[]>([]);
  readonly sourceValues = input<readonly number[]>([]);
  readonly loading = input(false);

  readonly hasPerformanceData = computed(() =>
    this.performanceLabels().length > 0 &&
    this.performanceRevenue().length === this.performanceLabels().length &&
    this.performanceOccupancy().length === this.performanceLabels().length
  );

  private readonly performanceCanvas = viewChild<ElementRef<HTMLCanvasElement>>('performanceCanvas');
  private readonly paymentCanvas = viewChild<ElementRef<HTMLCanvasElement>>('paymentCanvas');
  private readonly sourceCanvas = viewChild<ElementRef<HTMLCanvasElement>>('sourceCanvas');
  private performanceChart: RevenueChartInstance | null = null;
  private paymentChart: DoughnutChartInstance | null = null;
  private sourceChart: DoughnutChartInstance | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.destroyCharts());
    effect(() => {
      const dark = Boolean(this.themeService?.isDark()) || this.domDarkMode();
      const performanceCanvas = this.performanceCanvas()?.nativeElement;
      const paymentCanvas = this.paymentCanvas()?.nativeElement;
      const sourceCanvas = this.sourceCanvas()?.nativeElement;
      const labels = this.performanceLabels();
      const revenue = this.performanceRevenue();
      const occupancy = this.performanceOccupancy();
      const paymentLabels = this.paymentLabels();
      const paymentValues = this.paymentValues();
      const sourceLabels = this.sourceLabels();
      const sourceValues = this.sourceValues();

      this.destroyCharts();
      if (typeof HTMLCanvasElement === 'undefined') return;

      if (performanceCanvas && this.hasPerformanceData()) {
        const context = this.getContext(performanceCanvas);
        if (context) this.performanceChart = this.createPerformanceChart(context, labels, revenue, occupancy, dark);
      }
      if (paymentCanvas && paymentLabels.length && paymentLabels.length === paymentValues.length) {
        const context = this.getContext(paymentCanvas);
        if (context) this.paymentChart = this.createDoughnut(context, paymentLabels, paymentValues, dark, true);
      }
      if (sourceCanvas && sourceLabels.length && sourceLabels.length === sourceValues.length) {
        const context = this.getContext(sourceCanvas);
        if (context) this.sourceChart = this.createDoughnut(context, sourceLabels, sourceValues, dark, false);
      }
    });
  }

  private createPerformanceChart(
    context: CanvasRenderingContext2D,
    labels: readonly string[],
    revenue: readonly number[],
    occupancy: readonly number[],
    dark: boolean
  ): RevenueChartInstance {
    const { textColor, gridColor } = this.themeColors(dark);
    const datasets: ChartDataset<'bar' | 'line', number[]>[] = [
      { type: 'bar', order: 1, label: this.collections() ? 'Tiền thu' : 'Doanh thu', data: [...revenue], yAxisID: 'revenue', backgroundColor: '#059669', borderColor: '#047857', borderWidth: 1, borderRadius: 6 },
      { type: 'line', label: 'Công suất (%)', data: [...occupancy], yAxisID: 'occupancy', borderColor: '#4f46e5', backgroundColor: '#4f46e5', borderWidth: 3, pointRadius: 3, tension: 0.25 },
    ];
    const config: ChartConfiguration<'bar' | 'line', number[], string> = {
      type: 'bar',
      data: { labels: [...labels], datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: textColor } },
          tooltip: { callbacks: { label: context => {
            const value = context.parsed.y;
            if (value === null) {
              return `${context.dataset.label}: —`;
            }

            const formattedValue = context.dataset.yAxisID === 'occupancy'
              ? `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value)}%`
              : `${new Intl.NumberFormat('vi-VN').format(value)} ₫`;
            return `${context.dataset.label}: ${formattedValue}`;
          } } },
        },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          revenue: { type: 'linear', position: 'left', beginAtZero: true, ticks: { color: textColor, callback: value => `${new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(Number(value))}` }, grid: { color: gridColor } },
          occupancy: { type: 'linear', position: 'right', beginAtZero: true, min: 0, max: 100, ticks: { color: textColor, callback: value => `${value}%` }, grid: { drawOnChartArea: false } },
        },
      },
    };
    return new Chart(context, config);
  }

  private createDoughnut(
    context: CanvasRenderingContext2D,
    labels: readonly string[],
    values: readonly number[],
    dark: boolean,
    currency: boolean
  ): DoughnutChartInstance {
    const { textColor, tooltipBackground } = this.themeColors(dark);
    const colors = ['#059669', '#4f46e5', '#d97706', '#0284c7', '#e11d48', '#7c3aed'];
    const config: ChartConfiguration<'doughnut', number[], string> = {
      type: 'doughnut',
      data: { labels: [...labels], datasets: [{ data: [...values], backgroundColor: labels.map((_, i) => colors[i % colors.length]), borderColor: dark ? '#0f172a' : '#ffffff', borderWidth: 2 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: textColor } },
          tooltip: { backgroundColor: tooltipBackground, callbacks: { label: context => {
            const value = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(context.parsed);
            return `${context.label ?? ''}: ${value}${currency ? ' ₫' : ' lượt'}`;
          } } },
        },
      },
    };
    return new Chart(context, config);
  }

  private getContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
    try { return canvas.getContext('2d'); } catch { return null; }
  }

  private themeColors(dark: boolean): { textColor: string; gridColor: string; tooltipBackground: string } {
    return dark
      ? { textColor: '#cbd5e1', gridColor: 'rgba(148,163,184,.2)', tooltipBackground: '#1e293b' }
      : { textColor: '#334155', gridColor: 'rgba(148,163,184,.25)', tooltipBackground: '#0f172a' };
  }

  private destroyCharts(): void {
    this.performanceChart?.destroy();
    this.paymentChart?.destroy();
    this.sourceChart?.destroy();
    this.performanceChart = null;
    this.paymentChart = null;
    this.sourceChart = null;
  }

  private readDomDarkMode(): boolean {
    if (typeof document === 'undefined') return false;
    return document.documentElement.getAttribute('data-theme') === 'dark' || document.body?.getAttribute('data-theme') === 'dark';
  }
}
