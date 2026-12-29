import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { AdminListControlsComponent, ListHeadersComponent, TableList } from '../admin-list-controls';
import { LocalListService, listText } from '../../core/services/list-query.service';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { BusinessDateTimePipe } from '../../shared/pipes/business-date.pipe';
import { I18nService, TranslatePipe } from '../../core/i18n';
import { LoadingOverlayService } from '../../core/services/loading-overlay.service';
import {
  LokiLogQueryResultDto,
  ObservabilityStackStatusDto,
  SystemHealthService,
  SystemReadinessResult
} from '../../core/services/system-health.service';
import {
  IsolationTestResult,
  LoadTestMetricsSummary,
  StructuredLogEntry,
  generateStructuredLogEntries,
  runAllIsolationAssertions,
  simulateLoadTestRun
} from './ops-readiness.utils';

@Component({
  selector: 'app-ops-readiness-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule, PageHeaderComponent, BusinessDateTimePipe, TranslatePipe,
    AdminListControlsComponent, ListHeadersComponent, PaginationComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- 1. PAGE HEADER -->
      <app-page-header
        [title]="'opsReadiness.title' | t"
        [subtitle]="'opsReadiness.subtitle' | t"
      >
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="runAllVerifications()"
            [disabled]="runningSuite()"
            class="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition-all cursor-pointer disabled:opacity-50"
          >
            <i class="pi" [ngClass]="runningSuite() ? 'pi-spin pi-spinner' : 'pi-play'" aria-hidden="true"></i>
            <span>{{ (runningSuite() ? 'opsReadiness.runningSuite' : 'opsReadiness.runSandboxCheck') | t }}</span>
          </button>
        </div>
      </app-page-header>

      <!-- LIVE SYSTEM HEALTH & GRAFANA SHORTCUTS -->
      <section
        aria-label="Trạng thái hệ thống trực tiếp"
        data-testid="live-system-health-card"
        class="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4"
      >
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
                [ngClass]="
                  liveStatus() === 'ready'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : liveStatus() === 'degraded'
                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                "
                data-testid="live-health-status-badge"
                role="status"
              >
                <span
                  class="w-2 h-2 rounded-full"
                  [ngClass]="
                    liveStatus() === 'ready'
                      ? 'bg-emerald-500 animate-pulse motion-reduce:animate-none'
                      : liveStatus() === 'degraded' ? 'bg-rose-500' : 'bg-slate-400'
                  "
                  aria-hidden="true"
                ></span>
                <span>
                  @switch (liveStatus()) {
                    @case ('checking') { {{ i18n.pick('Đang kiểm tra...', 'Checking...') }} }
                    @case ('ready') { {{ i18n.pick('Hệ thống Sẵn sàng (Ready)', 'Ready') }} }
                    @case ('degraded') { {{ i18n.pick('Hệ thống Gián đoạn (Degraded)', 'Degraded') }} }
                    @default { {{ i18n.pick('Chưa xác định trạng thái', 'Status unknown') }} }
                  }
                </span>
              </span>
              <code class="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                GET /health/ready
              </code>
            </div>
            <h2 class="text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              {{ 'opsReadiness.liveHealthHeading' | t }}
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              {{ i18n.pick('Kiểm tra kết nối tới WebAPI và PostgreSQL. Xem thêm trên Grafana và Loki.', 'Check WebAPI and PostgreSQL connectivity. See Grafana and Loki for details.') }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              (click)="refreshLiveHealth()"
              [disabled]="checkingHealth() || loadingObsSettings() || savingObsSettings()"
              data-testid="refresh-live-health-btn"
              class="min-h-11 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <i class="pi pi-refresh text-xs" [class.pi-spin]="checkingHealth()" aria-hidden="true"></i>
              <span>{{ 'opsReadiness.refreshStatus' | t }}</span>
            </button>

            <a
              href="/grafana/"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="ops-grafana-home-link"
              class="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <i class="pi pi-chart-bar text-xs" aria-hidden="true"></i>
              <span>{{ 'opsReadiness.openGrafana' | t }} (/grafana/)</span>
              <i class="pi pi-external-link text-[11px]" aria-hidden="true"></i>
            </a>

            <a
              href="/grafana/d/hotelsaas-ops-logs-vn"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="ops-grafana-logs-link"
              class="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <i class="pi pi-search text-xs" aria-hidden="true"></i>
              <span>{{ 'opsReadiness.openGrafanaLogs' | t }}</span>
              <i class="pi pi-external-link text-[11px]" aria-hidden="true"></i>
            </a>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2">
            <div>
              <div class="text-slate-500 dark:text-slate-400 font-semibold">{{ i18n.pick('Kết nối Cơ sở dữ liệu (PostgreSQL)', 'Database connection (PostgreSQL)') }}</div>
              <div
                class="mt-1 text-sm font-extrabold"
                [ngClass]="
                  liveDatabase() === 'connected'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : liveDatabase() === 'unreachable'
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-slate-700 dark:text-slate-200'
                "
                data-testid="live-health-db-status"
              >
                @switch (liveDatabase()) {
                  @case ('checking') { {{ i18n.pick('Đang kiểm tra...', 'Checking...') }} }
                  @case ('connected') { {{ i18n.pick('Đã kết nối (Connected)', 'Connected') }} }
                  @case ('unreachable') { {{ i18n.pick('Không thể kết nối (Unreachable)', 'Unreachable') }} }
                  @default { {{ i18n.pick('Chưa xác định', 'Unknown') }} }
                }
              </div>
            </div>
            <i
              class="pi text-lg"
              [ngClass]="
                liveDatabase() === 'connected'
                  ? 'pi-database text-emerald-700 dark:text-emerald-400'
                  : liveDatabase() === 'unreachable'
                    ? 'pi-exclamation-triangle text-rose-600 dark:text-rose-400'
                    : 'pi-question-circle text-slate-500 dark:text-slate-400'
              "
              aria-hidden="true"
            ></i>
          </div>

          <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2">
            <div>
              <div class="text-slate-500 dark:text-slate-400 font-semibold">{{ i18n.pick('Độ trễ phản hồi API', 'API latency') }}</div>
              <div class="mt-1 text-sm font-extrabold font-mono text-slate-900 dark:text-slate-100 tabular-nums" data-testid="live-health-latency">
                {{ liveHealth() ? liveHealth()!.latencyMs + ' ms' : '—' }}
              </div>
            </div>
            <i class="pi pi-stopwatch text-lg text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
          </div>

          <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2">
            <div>
              <div class="text-slate-500 dark:text-slate-400 font-semibold">{{ 'opsReadiness.lastChecked' | t }}</div>
              <div class="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                {{ liveHealth()?.timestamp ? (liveHealth()!.timestamp | businessDateTime) : '—' }}
              </div>
            </div>
            <i class="pi pi-clock text-lg text-slate-500 dark:text-slate-400" aria-hidden="true"></i>
          </div>
        </div>

        @if (probeError(); as message) {
          <div role="alert" class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center gap-2">
            <i class="pi pi-exclamation-circle text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true"></i>
            <span>{{ message }}</span>
          </div>
        }

        @if (loadingObsSettings()) {
          <p role="status" class="text-sm">Đang tải cấu hình giám sát…</p>
        } @else if (obsLoadFailed()) {
          <p role="alert" class="text-sm">Không tải được cấu hình giám sát. Vui lòng thử lại.</p>
        } @else if (obsStackStatus(); as obs) {
          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2" data-testid="plg-stack-status-strip">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-bold text-slate-700 dark:text-slate-200">
                Hạ tầng Giám sát PLG (Prometheus · Loki · Grafana)
              </span>
              @if (obs.prometheusScrapeHealth) {
                <span
                  class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                  [ngClass]="
                    obs.prometheusScrapeHealth === 'up'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                  "
                  data-testid="prometheus-scrape-badge"
                >
                  Scrape /metrics: {{ obs.prometheusScrapeHealth | uppercase }}
                </span>
              }
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              @for (svc of obs.services; track svc.name) {
                <div
                  class="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                  [attr.data-testid]="'plg-service-' + svc.name.toLowerCase()"
                >
                  <div class="min-w-0">
                    <div class="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <span>{{ svc.name }}</span>
                      @if (svc.version) {
                        <span class="text-[10px] font-mono text-slate-500 dark:text-slate-400">v{{ svc.version }}</span>
                      }
                    </div>
                    <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">{{ svc.details }}</div>
                  </div>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0"
                    [ngClass]="
                      svc.status === 'up'
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                        : svc.status === 'unconfigured'
                          ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                          : 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                    "
                  >
                    {{ svc.status }}
                  </span>
                </div>
              }
            </div>
          </div>
        }
      </section>

      <!-- SECTION DIVIDER: SANDBOX SIMULATION -->
      <div class="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Khu vực Mô phỏng Kiểm thử Nội bộ (Sandbox Simulation)
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Đối chiếu kịch bản kiến trúc cô lập đa Tenant, k6 Load Test và cấu hình CI/CD IaC.
            </p>
          </div>
          <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <i class="pi pi-exclamation-triangle text-xs" aria-hidden="true"></i>
            <span>Sandbox Simulation</span>
          </span>
        </div>

        <!-- SANDBOX SIMULATION NOTICE -->
        <div
          role="status"
          class="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3.5 flex items-start gap-3 text-amber-900 dark:text-amber-200"
        >
          <i class="pi pi-info-circle text-amber-700 dark:text-amber-400 text-base mt-0.5 shrink-0" aria-hidden="true"></i>
          <div class="text-xs leading-relaxed">
            <p class="font-bold">
              Chế độ Mô phỏng Kiểm thử Nội bộ (Sandbox Simulation — Không phải Telemetry Production)
            </p>
            <p class="text-amber-800 dark:text-amber-300/90 mt-0.5">
              Các chỉ số kiểm thử cô lập, độ trễ Load Test (k6) và luồng Structured Logs hiển thị bên dưới là kịch bản giả lập chuẩn hóa phục vụ đối chiếu kiến trúc và kiểm định hồi quy nội bộ, không phải số đo telemetry trực tiếp từ cụm Production.
            </p>
          </div>
        </div>

      <!-- 2. SUMMARY KPI CARDS -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 shadow-2xs flex items-start justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">Cô lập Đa Tenant & Chi nhánh</div>
            <div class="mt-1 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {{ passedIsolationCount() }}/{{ isolationResults().length }} PASS
            </div>
            <div class="mt-1 text-[11px] text-slate-500 dark:text-slate-400">EF Global Filter + Interceptor + Hub</div>
          </div>
          <span class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <i class="pi pi-shield text-lg" aria-hidden="true"></i>
          </span>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 shadow-2xs flex items-start justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">SignalR Hub Load Test ({{ activeLoadProfile() }})</div>
            <div class="mt-1 text-2xl font-extrabold text-indigo-700 dark:text-indigo-400 tabular-nums">
              p95: {{ loadTestSummary().signalr.p95LatencyMs }}ms
            </div>
            <div class="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
              100% chặn nghe lén chéo chi nhánh
            </div>
          </div>
          <span class="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <i class="pi pi-bolt text-lg" aria-hidden="true"></i>
          </span>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 shadow-2xs flex items-start justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">VNPay IPN Concurrency Storm</div>
            <div class="mt-1 text-2xl font-extrabold text-sky-700 dark:text-sky-400 tabular-nums">
              p95: {{ loadTestSummary().vnpay.p95LatencyMs }}ms
            </div>
            <div class="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
              Idempotency 02 & Checksum 97 đạt 100%
            </div>
          </div>
          <span class="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
            <i class="pi pi-credit-card text-lg" aria-hidden="true"></i>
          </span>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 shadow-2xs flex items-start justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400">CI/CD VPS & Observability (PLG)</div>
            <div class="mt-1 text-2xl font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">4/4 Active</div>
            <div class="mt-1 text-[11px] text-slate-500 dark:text-slate-400">GHCR + Terraform + Prometheus + Loki</div>
          </div>
          <span class="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center">
            <i class="pi pi-server text-lg" aria-hidden="true"></i>
          </span>
        </div>
      </div>

      <!-- 3. PILLAR NAVIGATION TABS -->
      <div class="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-700 pb-3">
        <button
          type="button"
          (click)="activeTab.set('ISOLATION')"
          [attr.aria-pressed]="activeTab() === 'ISOLATION'"
          class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
          [ngClass]="
            activeTab() === 'ISOLATION'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
          "
        >
          1. Cô lập Đa Tenant & Chi nhánh (Automated Tests)
        </button>

        <button
          type="button"
          (click)="activeTab.set('LOAD_TEST')"
          [attr.aria-pressed]="activeTab() === 'LOAD_TEST'"
          class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
          [ngClass]="
            activeTab() === 'LOAD_TEST'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
          "
        >
          2. Load Test SignalR Hub & VNPay IPN (k6)
        </button>

        <button
          type="button"
          (click)="activeTab.set('CICD_IAC')"
          [attr.aria-pressed]="activeTab() === 'CICD_IAC'"
          class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
          [ngClass]="
            activeTab() === 'CICD_IAC'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
          "
        >
          3. Tự động hóa Deploy VPS (CI/CD & Terraform IaC)
        </button>

        <button
          type="button"
          (click)="openObservabilityTab()"
          [attr.aria-pressed]="activeTab() === 'OBSERVABILITY'"
          data-testid="tab-observability-btn"
          class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
          [ngClass]="
            activeTab() === 'OBSERVABILITY'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
          "
        >
          4. Structured Logs & Giám sát Tập trung (Prometheus/Loki)
        </button>
      </div>

      <!-- TAB 1: MULTI-TENANT & CROSS-BRANCH ISOLATION -->
      @if (activeTab() === 'ISOLATION') {
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 shadow-2xs overflow-hidden">
          <div class="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-sm font-bold text-slate-800 dark:text-slate-100">
                Bằng chứng Kiểm thử Tự động Cô lập Đa Tenant & Đa Chi nhánh (Fail-Closed)
              </h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Thực thi đồng bộ tại:
                <code class="text-emerald-700 dark:text-emerald-400 font-mono">backend/tests/HotelSaas.Application.Tests/Isolation/MultiTenantBranchIsolationTests.cs</code>
              </p>
            </div>
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
              [ngClass]="passedIsolationCount() === isolationResults().length ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'">
              {{ passedIsolationCount() }}/{{ isolationResults().length }} {{ i18n.pick('kiểm thử đạt', 'checks passed') }}
            </span>
          </div>

          <app-admin-list-controls [controls]="checks" [placeholder]="'platformList.testSearch' | t" />
          @if (!checks.rows().length) {
            <p class="p-3 text-sm" role="status">{{ 'platformList.noMatch' | t }}</p>
          }

          <!-- Mobile Cards (< md) -->
          <div data-testid="isolation-cards" class="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            @for (item of checks.rows(); track item.id) {
              <div class="p-4 space-y-2 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">{{ item.id }}</span>
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      {{ item.category }}
                    </span>
                  </div>
                  <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums"
                    [ngClass]="item.passed ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'">
                    <i class="pi text-[10px]" [class.pi-check]="item.passed" [class.pi-times]="!item.passed" aria-hidden="true"></i>
                    {{ item.passed ? 'PASS' : 'FAIL' }} ({{ item.durationMs }}ms)
                  </span>
                </div>
                <div class="font-semibold text-slate-800 dark:text-slate-100">{{ item.title }}</div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400">
                  Caller: <span class="font-medium text-slate-700 dark:text-slate-200">{{ item.callerDesc }}</span> → {{ item.targetDesc }}
                </div>
                <div class="text-[11px] text-slate-600 dark:text-slate-300">Mong đợi: {{ item.expectedOutcome }}</div>
                <div class="font-mono text-[11px] text-slate-800 dark:text-slate-200">Thực tế: {{ item.actualOutcome }}</div>
              </div>
            }
          </div>

          <div class="hidden md:block overflow-x-auto" role="region" aria-label="Bằng chứng kiểm thử tự động" tabindex="0">
            <table class="w-full text-left border-collapse tabular-nums">
              <thead>
                <tr [appListHeaders]="checks" class="bg-slate-50/80 dark:bg-slate-800/80 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200/80 dark:border-slate-700"></tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                @for (item of checks.rows(); track item.id) {
                  <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                    <td class="py-3.5 px-4 font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">{{ item.id }}</td>
                    <td class="py-3.5 px-4">
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        {{ item.category }}
                      </span>
                    </td>
                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-slate-800 dark:text-slate-100">{{ item.title }}</div>
                      <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Caller: <span class="font-medium text-slate-700 dark:text-slate-200">{{ item.callerDesc }}</span> → {{ item.targetDesc }}
                      </div>
                    </td>
                    <td class="py-3.5 px-4 text-slate-600 dark:text-slate-300">{{ item.expectedOutcome }}</td>
                    <td class="py-3.5 px-4 font-mono text-[11px] text-slate-800 dark:text-slate-200">{{ item.actualOutcome }}</td>
                    <td class="py-3.5 px-4 text-right">
                      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums"
                        [ngClass]="item.passed ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'">
                        <i class="pi text-[10px]" [class.pi-check]="item.passed" [class.pi-times]="!item.passed" aria-hidden="true"></i>
                        {{ item.passed ? 'PASS' : 'FAIL' }} ({{ item.durationMs }}ms)
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 2: SIGNALR & VNPAY LOAD TESTING -->
      @if (activeTab() === 'LOAD_TEST') {
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700 shadow-2xs">
            <div>
              <h2 class="text-sm font-bold text-slate-800 dark:text-slate-100">Cấu hình Kịch bản Load Test (k6)</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                Scripts: <code class="text-indigo-700 dark:text-indigo-400 font-mono">scripts/load-tests/signalr-hub.k6.js</code> &
                <code class="text-indigo-700 dark:text-indigo-400 font-mono">scripts/load-tests/vnpay-checkout-ipn.k6.js</code>
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              @for (prof of loadProfiles; track prof.id) {
                <button
                  type="button"
                  (click)="selectLoadProfile(prof.id)"
                  [attr.aria-pressed]="activeLoadProfile() === prof.id"
                  class="min-h-11 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  [ngClass]="
                    activeLoadProfile() === prof.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  "
                >
                  {{ prof.label }}
                </button>
              }
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <!-- SignalR Hub Card -->
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-2xs space-y-4">
              <div class="flex items-center justify-between">
                <div>
                  <span class="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded">
                    Realtime WebSocket Hub
                  </span>
                  <h3 class="text-base font-bold text-slate-800 dark:text-slate-100 mt-1">
                    SignalR NotificationHub (/hubs/notifications)
                  </h3>
                </div>
                <span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 tabular-nums">
                  SLA ĐẠT (p95 &lt; 150ms)
                </span>
              </div>

              <div class="grid grid-cols-3 gap-3 text-center bg-slate-50 dark:bg-slate-800/70 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                <div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400">Virtual Users</div>
                  <div class="text-lg font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">{{ loadTestSummary().signalr.virtualUsers }} VUs</div>
                </div>
                <div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400">Độ trễ p95 / p99</div>
                  <div class="text-lg font-extrabold text-indigo-700 dark:text-indigo-400 tabular-nums">
                    {{ loadTestSummary().signalr.p95LatencyMs }}ms / {{ loadTestSummary().signalr.p99LatencyMs }}ms
                  </div>
                </div>
                <div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400">Cross-Branch Block</div>
                  <div class="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">100%</div>
                </div>
              </div>

              <ul class="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                @for (pt of loadTestSummary().signalr.highlights; track pt) {
                  <li class="flex items-start gap-2">
                    <i class="pi pi-check-circle text-emerald-700 dark:text-emerald-400 mt-0.5" aria-hidden="true"></i>
                    <span>{{ pt }}</span>
                  </li>
                }
              </ul>
            </div>

            <!-- VNPay IPN Card -->
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-2xs space-y-4">
              <div class="flex items-center justify-between">
                <div>
                  <span class="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 rounded">
                    Payment Gateway & Webhook
                  </span>
                  <h3 class="text-base font-bold text-slate-800 dark:text-slate-100 mt-1">
                    VNPay Checkout & IPN Concurrency (/api/public/payments/vnpay/ipn)
                  </h3>
                </div>
                <span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 tabular-nums">
                  SLA ĐẠT (p95 &lt; 180ms)
                </span>
              </div>

              <div class="grid grid-cols-3 gap-3 text-center bg-slate-50 dark:bg-slate-800/70 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                <div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400">Thông lượng</div>
                  <div class="text-lg font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">{{ loadTestSummary().vnpay.rps }} req/s</div>
                </div>
                <div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400">Độ trễ p95 / p99</div>
                  <div class="text-lg font-extrabold text-sky-700 dark:text-sky-400 tabular-nums">
                    {{ loadTestSummary().vnpay.p95LatencyMs }}ms / {{ loadTestSummary().vnpay.p99LatencyMs }}ms
                  </div>
                </div>
                <div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400">Tamper Guard (97)</div>
                  <div class="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">100%</div>
                </div>
              </div>

              <ul class="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                @for (pt of loadTestSummary().vnpay.highlights; track pt) {
                  <li class="flex items-start gap-2">
                    <i class="pi pi-check-circle text-emerald-700 dark:text-emerald-400 mt-0.5" aria-hidden="true"></i>
                    <span>{{ pt }}</span>
                  </li>
                }
              </ul>
            </div>
          </div>
        </div>
      }

      <!-- TAB 3: CI/CD & IAC AUTOMATED VPS DEPLOYMENT -->
      @if (activeTab() === 'CICD_IAC') {
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-2xs space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">
                Pipeline CI/CD Triển khai Tự động lên VPS (.github/workflows/cd-vps.yml)
              </h3>
              <span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 shrink-0">
                Zero Manual SSH
              </span>
            </div>

            <div class="space-y-3 text-xs">
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                <div class="font-bold text-slate-800 dark:text-slate-100">Stage 1: Multi-Tenant &amp; Branch Isolation Gate</div>
                <div class="text-slate-600 dark:text-slate-300 mt-1">
                  Chạy tự động <code class="font-mono text-indigo-700 dark:text-indigo-400">MultiTenantBranchIsolationTests</code>,
                  <code class="font-mono text-indigo-700 dark:text-indigo-400">NotificationHubSecurityTests</code> và
                  <code class="font-mono text-indigo-700 dark:text-indigo-400">VnpayIntegrationTests</code> trên PostgreSQL 17 container trước khi cho phép đóng gói image.
                </div>
              </div>

              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                <div class="font-bold text-slate-800 dark:text-slate-100">Stage 2: Build &amp; Push Immutable Images (GHCR)</div>
                <div class="text-slate-600 dark:text-slate-300 mt-1">
                  Đóng gói Docker Image cho Backend (.NET 10) và Frontend (Angular 22 + Nginx) gắn nhãn bất biến
                  <code class="font-mono text-emerald-700 dark:text-emerald-400">sha-&lt;commit&gt;</code> đẩy lên GitHub Container Registry.
                </div>
              </div>

              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                <div class="font-bold text-slate-800 dark:text-slate-100">Stage 3: Rolling Update VPS + Readiness Probe + Auto-Rollback</div>
                <div class="text-slate-600 dark:text-slate-300 mt-1">
                  Tự động đồng bộ manifest Compose lên <code class="font-mono text-slate-800 dark:text-slate-200">/opt/hotel-saas</code>, kiểm tra
                  <code class="font-mono text-emerald-700 dark:text-emerald-400">GET /health/ready</code> &amp;
                  <code class="font-mono text-emerald-700 dark:text-emerald-400">GET /metrics</code>. Tự động rollback về digest cũ nếu probe thất bại.
                </div>
              </div>
            </div>
          </div>

          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-2xs space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">
                Hạ tầng IaC (infra/terraform/main.tf &amp; docker-compose.observability.yml)
              </h3>
              <span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 shrink-0">
                Terraform + Compose
              </span>
            </div>

            <div class="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                <div class="font-bold text-slate-800 dark:text-slate-100">Cloud Firewall &amp; Network Isolation</div>
                <p class="mt-1">
                  Chỉ mở cổng <code class="font-mono text-slate-800 dark:text-slate-200">80/443</code> (Web/Reverse Proxy), <code class="font-mono text-slate-800 dark:text-slate-200">22</code> (SSH Key) và
                  <code class="font-mono text-slate-800 dark:text-slate-200">3001</code> (Grafana giới hạn IP). Cổng PostgreSQL (<code class="font-mono text-slate-800 dark:text-slate-200">5435</code>), Redis (<code class="font-mono text-slate-800 dark:text-slate-200">6381</code>), Prometheus (<code class="font-mono text-slate-800 dark:text-slate-200">9090</code>) và Loki (<code class="font-mono text-slate-800 dark:text-slate-200">3100</code>) hoàn toàn cô lập trong mạng nội bộ Docker.
                </p>
              </div>

              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                <div class="font-bold text-slate-800 dark:text-slate-100">Sysctl Kernel Tuning cho SignalR WebSockets</div>
                <p class="mt-1">
                  Cấu hình tự động thông qua cloud-init trong Terraform:
                  <code class="font-mono text-slate-800 dark:text-slate-200">fs.file-max = 2097152</code>,
                  <code class="font-mono text-slate-800 dark:text-slate-200">net.core.somaxconn = 65535</code>, tối ưu hàng nghìn kết nối WebSocket đồng thời.
                </p>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- TAB 4: RUNTIME OBSERVABILITY CONTROLS & LIVE LOKI EXPLORER -->
      @if (activeTab() === 'OBSERVABILITY') {
        <div class="space-y-4">
          <!-- PANEL 1: CMS RUNTIME CONTROL -->
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-2xs space-y-4" data-testid="obs-runtime-control-panel">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Cấu hình Giám sát &amp; Ghi Log Động (CMS Runtime Control)
                </h3>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Điều chỉnh mức log Serilog và bật/tắt xuất <code class="font-mono text-indigo-700 dark:text-indigo-400">/metrics</code> ngay lập tức không cần khởi động lại API.
                  Container Grafana/Loki chạy cô lập trên mạng Docker để bảo vệ an toàn <code class="font-mono">docker.sock</code>.
                </p>
              </div>
              <button
                type="button"
                (click)="saveObservabilitySettings()"
                [disabled]="obsSettingsLocked()"
                data-testid="save-obs-settings-btn"
                class="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <i class="pi" [ngClass]="savingObsSettings() ? 'pi-spin pi-spinner' : 'pi-save'" aria-hidden="true"></i>
                <span>{{ savingObsSettings() ? 'Đang lưu...' : 'Lưu cấu hình' }}</span>
              </button>
            </div>

            @if (loadingObsSettings()) {
              <p role="status" class="text-sm">Đang tải cấu hình giám sát…</p>
            } @else if (obsLoadFailed()) {
              <div role="alert" class="flex flex-wrap items-center gap-3 text-sm">
                Không tải được cấu hình giám sát.
                <button type="button" class="min-h-11 underline" (click)="loadObservabilitySettings()">Thử lại</button>
              </div>
            }
            <fieldset [disabled]="obsSettingsLocked()" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1.5">
                <label for="obs-min-level" class="block font-bold text-slate-700 dark:text-slate-200">
                  Mức log Serilog tối thiểu
                </label>
                <select
                  id="obs-min-level"
                  [ngModel]="formMinLogLevel()"
                  (ngModelChange)="formMinLogLevel.set($event)"
                  data-testid="obs-log-level-select"
                  class="w-full min-h-11 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                >
                  <option value="Debug">Debug (Chi tiết debug)</option>
                  <option value="Information">Information (Tiêu chuẩn)</option>
                  <option value="Warning">Warning (Chỉ cảnh báo &amp; lỗi)</option>
                  <option value="Error">Error (Chỉ lỗi nghiêm trọng)</option>
                </select>
              </div>

              <label class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <span class="block font-bold text-slate-700 dark:text-slate-200">Xuất Prometheus /metrics</span>
                  <span class="text-[11px] text-slate-500 dark:text-slate-400">Cho phép Prometheus thu thập counter hệ thống</span>
                </div>
                <input
                  type="checkbox"
                  [ngModel]="formMetricsEnabled()"
                  (ngModelChange)="formMetricsEnabled.set($event)"
                  data-testid="obs-metrics-toggle"
                  class="w-5 h-5 rounded text-indigo-600 cursor-pointer shrink-0"
                />
              </label>

              <label class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <span class="block font-bold text-slate-700 dark:text-slate-200">Ghi log Security/5xx Middleware</span>
                  <span class="text-[11px] text-slate-500 dark:text-slate-400">Ghi chi tiết 401/403/5xx kèm CorrelationId</span>
                </div>
                <input
                  type="checkbox"
                  [ngModel]="formStructuredLoggingEnabled()"
                  (ngModelChange)="formStructuredLoggingEnabled.set($event)"
                  data-testid="obs-structured-toggle"
                  class="w-5 h-5 rounded text-indigo-600 cursor-pointer shrink-0"
                />
              </label>

              <label class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3 cursor-pointer">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="font-bold text-slate-700 dark:text-slate-200">Ghi HTTP Request/Response Payload</span>
                    @if (formPayloadLoggingEnabled()) {
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                        ĐANG BẬT DEBUG
                      </span>
                    }
                  </div>
                  <span class="block text-[11px] text-slate-500 dark:text-slate-400">
                    Mặc định TẮT. Chỉ bật tạm khi debug; tự che password/token/OTP (tối đa 2KB).
                  </span>
                </div>
                <input
                  type="checkbox"
                  [ngModel]="formPayloadLoggingEnabled()"
                  (ngModelChange)="formPayloadLoggingEnabled.set($event)"
                  data-testid="obs-payload-toggle"
                  class="w-5 h-5 rounded text-amber-700 cursor-pointer shrink-0"
                />
              </label>
            </fieldset>

            <!-- Hướng dẫn nhanh 3 bước sử dụng -->
            <div
              data-testid="obs-usage-guide"
              class="p-3.5 rounded-xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs text-sky-950 dark:text-sky-100 space-y-1.5"
            >
              <div class="font-bold flex items-center gap-2 text-sky-800 dark:text-sky-300">
                <i class="pi pi-info-circle" aria-hidden="true"></i>
                <span>Hướng dẫn nhanh 3 bước sử dụng</span>
              </div>
              <ol class="list-decimal list-inside space-y-1 text-[11px] text-sky-900 dark:text-sky-200/90">
                <li>
                  <strong>Bước 1 — Chọn chế độ ghi log:</strong> Chọn mức log (<code>Information</code> để ghi mọi API, <code>Warning</code>/<code>Error</code> để chỉ ghi lỗi),
                  tích <strong>Ghi HTTP Request/Response Payload</strong> nếu cần soi JSON gửi/nhận → bấm <strong>Lưu cấu hình</strong>.
                </li>
                <li>
                  <strong>Bước 2 — Tái hiện thao tác cần kiểm tra:</strong> Thực hiện thao tác trên web/API (nếu báo lỗi, copy mã <code>req-...</code> trên thông báo).
                </li>
                <li>
                  <strong>Bước 3 — Tra cứu &amp; tắt debug:</strong> Dán mã <code>req-...</code> hoặc lọc <code>Warning</code>/<code>Error</code> ở khung Loki bên dưới → bấm <strong>Tải log Loki</strong> → bấm <strong>Xem Request / Response Payload</strong> trên dòng log. Nhớ <strong>bỏ tích Ghi HTTP Payload</strong> và bấm <strong>Lưu cấu hình</strong> sau khi xong.
                </li>
              </ol>
            </div>

            @if (obsSaveNotice(); as notice) {
              <div
                role="status"
                data-testid="obs-save-notice"
                class="px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border"
                [ngClass]="
                  notice.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
                "
              >
                <i class="pi" [ngClass]="notice.type === 'success' ? 'pi-check-circle' : 'pi-exclamation-triangle'" aria-hidden="true"></i>
                <span>{{ notice.message }}</span>
              </div>
            }
          </div>

          <!-- PANEL 2: LIVE LOKI EXPLORER -->
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-2xs space-y-4" data-testid="loki-explorer-panel">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Tra cứu Log thật từ Grafana Loki (Live Structured JSON Logs)
                </h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  Middleware: <code class="font-mono text-indigo-700 dark:text-indigo-400">CorrelationAndStructuredLogMiddleware.cs</code> →
                  Promtail → Loki → Grafana
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <select
                  [ngModel]="selectedLogLevel()"
                  (ngModelChange)="selectedLogLevel.set($event); loadLokiLogs()"
                  aria-label="Lọc theo cấp độ Log"
                  data-testid="loki-level-filter"
                  class="min-h-11 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <option value="ALL">Tất cả mức độ</option>
                  <option value="Debug">Debug</option>
                  <option value="Information">Information</option>
                  <option value="Warning">Warning (Security / Replay)</option>
                  <option value="Error">Error (Isolation Block / 5xx)</option>
                </select>

                <select
                  [ngModel]="lokiWindowMinutes()"
                  (ngModelChange)="lokiWindowMinutes.set(+$event); loadLokiLogs()"
                  aria-label="Khoảng thời gian tra cứu Loki"
                  data-testid="loki-window-select"
                  class="min-h-11 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <option [ngValue]="15">15 phút gần đây</option>
                  <option [ngValue]="60">1 giờ gần đây</option>
                  <option [ngValue]="360">6 giờ gần đây</option>
                  <option [ngValue]="1440">24 giờ gần đây</option>
                </select>

                <input
                  type="text"
                  [ngModel]="lokiSearchTerm()"
                  (ngModelChange)="lokiSearchTerm.set($event)"
                  (keyup.enter)="loadLokiLogs()"
                  [placeholder]="i18n.pick('Mã hoặc từ khóa', 'ID or keyword')"
                  [attr.aria-label]="i18n.pick('Tìm nhật ký Loki theo mã yêu cầu, mã đơn vị hoặc từ khóa', 'Search Loki logs by correlation ID, tenant ID or keyword')"
                  data-testid="loki-search-input"
                  class="min-h-11 px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 w-56"
                />

                <button
                  type="button"
                  (click)="loadLokiLogs()"
                  [disabled]="loadingLokiLogs()"
                  data-testid="refresh-loki-logs-btn"
                  class="min-h-11 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white cursor-pointer disabled:opacity-50"
                >
                  <i class="pi pi-refresh" [class.pi-spin]="loadingLokiLogs()" aria-hidden="true"></i>
                  <span>Tải log Loki</span>
                </button>
                <button type="button" class="min-h-11 px-3 text-sm font-semibold text-indigo-700 dark:text-indigo-300"
                  (click)="resetLogFilters()" data-testid="loki-reset">
                  {{ 'common.reset' | t }}
                </button>
              </div>
            </div>

            @if (loadingLokiLogs()) {
              <p class="text-sm" role="status">{{ i18n.pick('Đang tải nhật ký…', 'Loading logs…') }}</p>
            } @else if (lokiResult(); as loki) {
              @if (loki.available) {
                <div class="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                  <span>LogQL: <code class="text-slate-700 dark:text-slate-200">{{ loki.query }}</code></span>
                  <span class="tabular-nums">{{ loki.totalReturned }} dòng trong {{ loki.windowMinutes }} phút (tối đa 50 dòng gần nhất)</span>
                </div>

                @if (loki.entries.length === 0) {
                  <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                    Không có dòng log nào khớp bộ lọc trong {{ loki.windowMinutes }} phút gần đây.
                  </div>
                } @else {
                  <div class="space-y-2.5">
                  @if (liveLogs.count() > 10) {
                    <app-pagination [page]="liveLogs.current()" [pageSize]="liveLogs.pageSize()" [totalCount]="liveLogs.count()"
                      (pageChange)="liveLogs.page.set($event)" (pageSizeChange)="liveLogs.resize($event)" />
                  }
                  @for (log of liveLogs.rows(); track log) {
                      <div class="p-3.5 rounded-xl bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 font-mono text-[11px] space-y-1.5" data-testid="loki-log-row">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                          <div class="flex items-center gap-2">
                            <span
                              class="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                              [ngClass]="{
                                'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40': log.level === 'Information' || log.level === 'Debug',
                                'bg-amber-500/20 text-amber-300 border border-amber-500/40': log.level === 'Warning',
                                'bg-rose-500/20 text-rose-300 border border-rose-500/40': log.level === 'Error' || log.level === 'Fatal'
                              }"
                            >
                              {{ log.level }}
                            </span>
                            <span class="text-slate-400 tabular-nums">{{ log.timestampUtc | businessDateTime }}</span>
                            <span class="text-sky-300">CorrelationId={{ log.correlationId }}</span>
                          </div>
                          @if (log.statusCode != null) {
                            <span class="text-emerald-300 tabular-nums">
                              {{ log.statusCode }}{{ log.elapsedMs != null ? ' (' + log.elapsedMs + 'ms)' : '' }}
                            </span>
                          }
                        </div>
                        <div class="text-slate-200 break-words">{{ log.message }}</div>
                        <div class="text-[10px] text-slate-400 flex flex-wrap gap-3 pt-1 border-t border-slate-800">
                          <span>TenantId: <strong class="text-slate-200">{{ log.tenantId }}</strong></span>
                          <span>PropertyId: <strong class="text-slate-200">{{ log.propertyId }}</strong></span>
                          <span>UserId: <strong class="text-slate-200">{{ log.userId }}</strong></span>
                          @if (log.errorCode) {
                            <span class="text-rose-400">ErrorCode: <strong>{{ log.errorCode }}</strong></span>
                          }
                        </div>
                        @if (log.requestPayload || log.responsePayload) {
                          <details class="pt-1.5 border-t border-slate-800 text-[11px]" data-testid="loki-payload-details">
                            <summary class="cursor-pointer font-bold text-amber-300 hover:text-amber-200 select-none">
                              Xem Request / Response Payload
                            </summary>
                            <div class="mt-2 space-y-2">
                              @if (log.requestPayload) {
                                <div>
                                  <div class="text-[10px] uppercase text-slate-400 font-bold mb-0.5">Request Payload</div>
                                  <pre class="p-2 rounded-lg bg-slate-950 border border-slate-800 text-sky-200 whitespace-pre-wrap break-all">{{ log.requestPayload }}</pre>
                                </div>
                              }
                              @if (log.responsePayload) {
                                <div>
                                  <div class="text-[10px] uppercase text-slate-400 font-bold mb-0.5">Response Payload</div>
                                  <pre class="p-2 rounded-lg bg-slate-950 border border-slate-800 text-emerald-200 whitespace-pre-wrap break-all">{{ log.responsePayload }}</pre>
                                </div>
                              }
                            </div>
                          </details>
                        }
                      </div>
                    }
                  </div>
                }
              } @else {
                <div
                  role="status"
                  data-testid="loki-offline-banner"
                  class="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex flex-wrap items-center justify-between gap-3"
                >
                  <div class="space-y-0.5">
                    <div class="font-bold">{{ loki.errorMessage || 'Loki hiện không khả dụng.' }}</div>
                    <div class="text-[11px] opacity-90">Bạn vẫn có thể bật xem dữ liệu log mẫu Sandbox bên dưới để kiểm tra định dạng.</div>
                  </div>
                  <button
                    type="button"
                    (click)="showSandboxLogsFallback.set(!showSandboxLogsFallback())"
                    class="min-h-11 px-3 py-1.5 rounded-xl bg-amber-200/80 dark:bg-amber-900/70 font-bold cursor-pointer"
                  >
                    {{ showSandboxLogsFallback() ? 'Ẩn log mẫu' : 'Xem log mẫu Sandbox' }}
                  </button>
                </div>
              }
            }

            @if (!loadingLokiLogs() && lokiResult()?.available === false && showSandboxLogsFallback()) {
              <p class="text-xs font-semibold" role="status">
                Dữ liệu mô phỏng · {{ filteredLogs().length }} dòng · Chỉ lọc theo mức độ và từ khóa.
              </p>
              <div class="space-y-2.5">
                @for (log of filteredLogs(); track log.correlationId) {
                  <div class="p-3.5 rounded-xl bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 font-mono text-[11px] space-y-1.5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <div class="flex items-center gap-2">
                        <span
                          class="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                          [ngClass]="{
                            'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40': log.level === 'Information',
                            'bg-amber-500/20 text-amber-300 border border-amber-500/40': log.level === 'Warning',
                            'bg-rose-500/20 text-rose-300 border border-rose-500/40': log.level === 'Error'
                          }"
                        >
                          {{ log.level }}
                        </span>
                        <span class="text-slate-400 tabular-nums">{{ log.timestamp }}</span>
                        <span class="text-sky-300">CorrelationId={{ log.correlationId }}</span>
                      </div>
                      <span class="text-emerald-300 tabular-nums">{{ log.statusCode }} ({{ log.elapsedMs }}ms)</span>
                    </div>
                    <div class="text-slate-200">{{ log.renderedMessage }}</div>
                    <div class="text-[10px] text-slate-400 flex flex-wrap gap-3 pt-1 border-t border-slate-800">
                      <span>TenantId: <strong class="text-slate-200">{{ log.tenantId }}</strong></span>
                      <span>PropertyId: <strong class="text-slate-200">{{ log.propertyId }}</strong></span>
                      <span>UserId: <strong class="text-slate-200">{{ log.userId }}</strong></span>
                      @if (log.errorCode) {
                        <span class="text-rose-400">ErrorCode: <strong>{{ log.errorCode }}</strong></span>
                      }
                    </div>
                  </div>
                } @empty {
                  <p class="text-sm" role="status">{{ 'common.noResults' | t }}</p>
                }
              </div>
            }
          </div>
        </div>
      }
      </div>
    </div>
  `
})
export class OpsReadinessPage implements OnInit {
  private readonly loadingOverlay = inject(LoadingOverlayService);
  private readonly systemHealth = inject(SystemHealthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly i18n = inject(I18nService);
  readonly liveHealth = signal<SystemReadinessResult | null>(null);
  readonly checkingHealth = signal<boolean>(false);
  protected readonly liveStatus = computed(() => this.checkingHealth() ? 'checking' : this.liveHealth()?.status);
  protected readonly liveDatabase = computed(() => this.checkingHealth() ? 'checking' : this.liveHealth()?.database);
  protected readonly probeError = computed(() => {
    if (this.checkingHealth()) return null;
    switch (this.liveHealth()?.issue) {
      case 'database':
        return this.i18n.pick('Cơ sở dữ liệu hiện không thể kết nối.', 'The database is unreachable.');
      case 'invalid-response':
        return this.i18n.pick(
          'Không đọc được trạng thái. Kiểm tra đường dẫn và phản hồi của /health/ready.',
          'Unable to read the status. Check the route and response for /health/ready.'
        );
      case 'unavailable':
        return this.i18n.pick(
          'Không thể kết nối tới điểm kiểm tra /health/ready. Vui lòng thử lại.',
          'Cannot reach /health/ready. Try again.'
        );
      default:
        return null;
    }
  });

  readonly obsStackStatus = signal<ObservabilityStackStatusDto | null>(null);
  readonly formMinLogLevel = signal<string>('Information');
  readonly formMetricsEnabled = signal<boolean>(true);
  readonly formStructuredLoggingEnabled = signal<boolean>(true);
  readonly formPayloadLoggingEnabled = signal<boolean>(false);
  readonly savingObsSettings = signal<boolean>(false);
  readonly loadingObsSettings = signal(false);
  readonly obsLoadFailed = signal(false);
  readonly obsSettingsLocked = computed(() =>
    this.loadingObsSettings() || this.obsLoadFailed() || this.savingObsSettings() || !this.obsStackStatus()
  );
  readonly obsSaveNotice = signal<{ type: 'success' | 'error'; message: string } | null>(null);

  readonly lokiResult = signal<LokiLogQueryResultDto | null>(null);
  readonly loadingLokiLogs = signal<boolean>(false);
  readonly lokiWindowMinutes = signal<number>(60);
  readonly lokiSearchTerm = signal<string>('');
  readonly showSandboxLogsFallback = signal<boolean>(false);
  readonly liveLogs = new LocalListService(
    computed(() => this.lokiResult()?.entries ?? [])
  );

  readonly activeTab = signal<'ISOLATION' | 'LOAD_TEST' | 'CICD_IAC' | 'OBSERVABILITY'>('ISOLATION');
  readonly runningSuite = signal(false);
  readonly isolationResults = signal<IsolationTestResult[]>(runAllIsolationAssertions());
  readonly checks = new TableList<IsolationTestResult>(this.isolationResults, [
    { key: 'id', label: 'platformList.test', value: row => row.id },
    { key: 'category', label: 'platformList.category', value: row => row.category },
    { key: 'title', label: 'platformList.scenario', value: row => row.title },
    { key: 'expectedOutcome', label: 'platformList.expected', value: row => row.expectedOutcome },
    { key: 'actualOutcome', label: 'platformList.actual', value: row => row.actualOutcome },
    { key: 'passed', label: 'common.status', value: row => Number(row.passed) }
  ], row => [row.id, row.category, row.title, row.callerDesc, row.targetDesc, row.expectedOutcome,
    row.actualOutcome, row.errorCode, row.passed ? 'PASS' : 'FAIL'].join(' '), { label: 'platformList.category', value: row => row.category });
  readonly activeLoadProfile = signal<'SMOKE_50VU' | 'LOAD_150VU' | 'STRESS_500VU'>('LOAD_150VU');
  readonly selectedLogLevel = signal<'ALL' | 'Debug' | 'Information' | 'Warning' | 'Error'>('ALL');
  readonly structuredLogs = signal<StructuredLogEntry[]>(generateStructuredLogEntries());

  readonly loadProfiles: Array<{ id: 'SMOKE_50VU' | 'LOAD_150VU' | 'STRESS_500VU'; label: string }> = [
    { id: 'SMOKE_50VU', label: 'Smoke (50 VUs)' },
    { id: 'LOAD_150VU', label: 'Load (150 VUs)' },
    { id: 'STRESS_500VU', label: 'Stress (500 VUs)' }
  ];

  readonly passedIsolationCount = computed(() => this.isolationResults().filter(r => r.passed).length);
  readonly loadTestSummary = computed<{ signalr: LoadTestMetricsSummary; vnpay: LoadTestMetricsSummary }>(() =>
    simulateLoadTestRun(this.activeLoadProfile())
  );

  readonly filteredLogs = computed(() => {
    const lvl = this.selectedLogLevel();
    const term = listText(this.lokiSearchTerm());
    return this.structuredLogs().filter(log =>
      (lvl === 'ALL' || log.level === lvl) && (!term || listText([
        log.correlationId, log.tenantId, log.propertyId, log.userId, log.renderedMessage,
        log.requestPath, log.errorCode, log.statusCode
      ].join(' ')).includes(term))
    );
  });

  ngOnInit(): void {
    this.refreshLiveHealth();
  }

  refreshLiveHealth(): void {
    if (this.checkingHealth() || this.loadingObsSettings() || this.savingObsSettings()) return;
    this.checkingHealth.set(true);
    this.systemHealth
      .checkReadiness()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(result => {
        this.liveHealth.set(result);
        this.checkingHealth.set(false);
      });

    this.loadObservabilitySettings();
  }

  loadObservabilitySettings(): void {
    if (this.loadingObsSettings() || this.savingObsSettings()) return;
    this.loadingObsSettings.set(true);
    this.obsLoadFailed.set(false);
    this.obsSaveNotice.set(null);
    this.systemHealth.getObservabilityStatus()
      .pipe(catchError(() => of(null)), takeUntilDestroyed(this.destroyRef))
      .subscribe(obs => {
        this.loadingObsSettings.set(false);
        if (!obs?.settings) {
          this.obsLoadFailed.set(true);
          return;
        }
        const previous = this.obsStackStatus()?.settings;
        this.obsStackStatus.set(obs);
        if (!previous || this.formMinLogLevel() === previous.minimumLogLevel)
          this.formMinLogLevel.set(obs.settings.minimumLogLevel);
        if (!previous || this.formMetricsEnabled() === previous.metricsExportEnabled)
          this.formMetricsEnabled.set(obs.settings.metricsExportEnabled);
        if (!previous || this.formStructuredLoggingEnabled() === previous.structuredRequestLoggingEnabled)
          this.formStructuredLoggingEnabled.set(obs.settings.structuredRequestLoggingEnabled);
        if (!previous || this.formPayloadLoggingEnabled() === Boolean(previous.payloadLoggingEnabled))
          this.formPayloadLoggingEnabled.set(Boolean(obs.settings.payloadLoggingEnabled));
      });
  }

  openObservabilityTab(): void {
    this.activeTab.set('OBSERVABILITY');
    this.loadLokiLogs();
  }

  saveObservabilitySettings(): void {
    if (this.obsSettingsLocked() || typeof this.systemHealth.updateObservabilitySettings !== 'function') {
      return;
    }

    this.savingObsSettings.set(true);
    this.obsSaveNotice.set(null);
    this.systemHealth
      .updateObservabilitySettings({
        minimumLogLevel: this.formMinLogLevel(),
        metricsExportEnabled: this.formMetricsEnabled(),
        structuredRequestLoggingEnabled: this.formStructuredLoggingEnabled(),
        payloadLoggingEnabled: this.formPayloadLoggingEnabled()
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.savingObsSettings.set(false);
          const current = this.obsStackStatus();
          if (current) {
            this.obsStackStatus.set({ ...current, settings: updated });
          }
          this.obsSaveNotice.set({
            type: 'success',
            message: `Đã áp dụng cấu hình runtime: LogLevel=${updated.minimumLogLevel}, Metrics=${updated.metricsExportEnabled ? 'Bật' : 'Tắt'}, Payload=${updated.payloadLoggingEnabled ? 'Bật (có che nhạy cảm)' : 'Tắt'}.`
          });
        },
        error: () => {
          this.savingObsSettings.set(false);
          this.obsSaveNotice.set({
            type: 'error',
            message: 'Không thể cập nhật cấu hình giám sát. Vui lòng thử lại.'
          });
        }
      });
  }

  resetLogFilters(): void {
    this.selectedLogLevel.set('ALL');
    this.lokiWindowMinutes.set(60);
    this.lokiSearchTerm.set('');
    this.loadLokiLogs();
  }

  loadLokiLogs(): void {
    if (typeof this.systemHealth.queryLokiLogs !== 'function') {
      return;
    }

    this.loadingLokiLogs.set(true);
    this.liveLogs.page.set(1);
    this.liveLogs.latest(this.systemHealth.queryLokiLogs({
        level: this.selectedLogLevel(),
        search: this.lokiSearchTerm().trim(),
        minutes: this.lokiWindowMinutes(),
        limit: 50
      }))
      .pipe(
        catchError(() =>
          of<LokiLogQueryResultDto>({
            available: false,
            errorMessage: 'Không thể kết nối tới API tra cứu log Loki.',
            query: '{container="hotelsaas-backend-api"}',
            windowMinutes: this.lokiWindowMinutes(),
            totalReturned: 0,
            entries: []
          })
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(result => {
        this.lokiResult.set(result);
        this.loadingLokiLogs.set(false);
      });
  }

  selectLoadProfile(profile: 'SMOKE_50VU' | 'LOAD_150VU' | 'STRESS_500VU'): void {
    const taskId = this.loadingOverlay.begin(`Đang mô phỏng kịch bản k6 (${profile})...`);
    setTimeout(() => {
      this.activeLoadProfile.set(profile);
      this.loadingOverlay.end(taskId);
    }, 350);
  }

  runAllVerifications(): void {
    this.runningSuite.set(true);
    const taskId = this.loadingOverlay.begin('Đang chạy bộ kiểm định Multi-Tenant, SignalR & VNPay...');
    setTimeout(() => {
      this.isolationResults.set(runAllIsolationAssertions());
      this.structuredLogs.set(generateStructuredLogEntries());
      this.runningSuite.set(false);
      this.loadingOverlay.end(taskId);
    }, 550);
  }
}
