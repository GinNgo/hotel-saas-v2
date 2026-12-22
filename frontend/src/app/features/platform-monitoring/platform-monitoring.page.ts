import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, of } from 'rxjs';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import {
  StatusBadgeColor,
  StatusBadgeComponent
} from '../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { BusinessDateTimePipe } from '../../shared/pipes/business-date.pipe';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { AlertService } from '../../core/services/alert.service';
import {
  CleanArchTierTraceDto,
  PlatformMonitoringHealthDto,
  PlatformMonitoringOverviewDto,
  PlatformMonitoringService,
  PlatformMonitoringTraceResultDto,
  PlatformServiceHealthItemDto,
  PlatformTraceSummaryDto
} from '../../core/services/platform-monitoring.service';

interface TierVisualMeta {
  tierNumber: number;
  tierKey: string;
  defaultLabel: string;
  icon: string;
  subtitle: string;
}

const DEFAULT_FOUR_TIERS: readonly TierVisualMeta[] = [
  {
    tierNumber: 1,
    tierKey: 'client',
    defaultLabel: 'Tầng 1 · Client (Angular)',
    icon: 'pi pi-desktop',
    subtitle: 'Browser, ErrorHandler & X-Correlation-Id'
  },
  {
    tierNumber: 2,
    tierKey: 'controller',
    defaultLabel: 'Tầng 2 · Controller / Middleware',
    icon: 'pi pi-shield',
    subtitle: 'Auth, Rate Limit, Tenant Context Gate'
  },
  {
    tierNumber: 3,
    tierKey: 'service',
    defaultLabel: 'Tầng 3 · Service / Nghiệp vụ',
    icon: 'pi pi-cog',
    subtitle: 'CQRS Handlers, Firebase, SMTP, SePay, AI'
  },
  {
    tierNumber: 4,
    tierKey: 'data',
    defaultLabel: 'Tầng 4 · Data (EF Core PostgreSQL)',
    icon: 'pi pi-database',
    subtitle: 'PostgreSQL 17, Global Filter & Cache'
  }
];

const SERVICE_VI_FALLBACKS: Record<string, { name: string; icon: string }> = {
  postgres: { name: 'PostgreSQL 17', icon: 'pi pi-database' },
  cache: { name: 'Bộ nhớ đệm Cache', icon: 'pi pi-bolt' },
  firebase: { name: 'Firebase Admin', icon: 'pi pi-lock' },
  smtp: { name: 'Gmail SMTP', icon: 'pi pi-envelope' },
  sepay: { name: 'SePay Webhook', icon: 'pi pi-qrcode' }
};

@Component({
  selector: 'app-platform-monitoring-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    StatCardComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    BusinessDateTimePipe,
    VndCurrencyPipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6 max-w-7xl mx-auto pb-12 min-w-0">
      <!-- Tiêu đề trang (Single H1 qua app-page-header) -->
      <app-page-header
        title="Trung tâm Giám sát & Truy vết 4 Tầng"
        subtitle="Kiểm tra dịch vụ, tìm lỗi theo mã truy vết và đối soát thanh toán."
      >
        <button
          type="button"
          (click)="refreshAll()"
          [disabled]="busy()"
          data-testid="mon-refresh-all-btn"
          class="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
        >
          <i class="pi pi-refresh" [class.pi-spin]="loadingAll()" aria-hidden="true"></i>
          <span>Làm mới toàn bộ</span>
        </button>

        <a
          routerLink="/ops-readiness"
          data-testid="mon-ops-readiness-link"
          class="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--surface-subtle)] hover:opacity-90 text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
        >
          <i class="pi pi-server text-indigo-700 dark:text-indigo-300" aria-hidden="true"></i>
          <span>Kiểm định SRE</span>
        </a>

        <a
          href="/grafana/"
          target="_blank"
          rel="noopener noreferrer"
          data-testid="mon-open-grafana-link"
          class="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-indigo-700 hover:bg-indigo-800 text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
        >
          <i class="pi pi-chart-bar" aria-hidden="true"></i>
          <span>Mở Grafana</span>
          <i class="pi pi-external-link text-xs" aria-hidden="true"></i>
        </a>
      </app-page-header>

      @if (loadError()) {
        <div
          role="alert"
          data-testid="mon-load-error-alert"
          class="rounded-2xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 px-4 py-3.5 text-sm font-medium text-rose-900 dark:text-rose-200 flex flex-wrap items-center justify-between gap-3"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <i class="pi pi-exclamation-triangle text-rose-700 dark:text-rose-300 shrink-0" aria-hidden="true"></i>
            <span class="break-words">{{ loadError() }}</span>
          </div>
          <button
            type="button"
            (click)="refreshAll()"
            [disabled]="busy()"
            class="min-h-11 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-700 hover:bg-rose-800 text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            Thử lại
          </button>
        </div>
      }

      @if (actionNotice(); as notice) {
        <div
          role="status"
          data-testid="mon-action-notice"
          class="rounded-2xl border px-4 py-3.5 text-sm font-medium flex items-center gap-2.5"
          [ngClass]="
            notice.type === 'success'
              ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
              : 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200'
          "
        >
          <i
            class="pi shrink-0"
            [ngClass]="notice.type === 'success' ? 'pi-check-circle text-emerald-700 dark:text-emerald-300' : 'pi-times-circle text-rose-700 dark:text-rose-300'"
            aria-hidden="true"
          ></i>
          <span>{{ notice.message }}</span>
        </div>
      }

      <!-- KHỐI 1: 5 THẺ SỨC KHỎE HẠ TẦNG REALTIME & PLG STACK -->
      <section
        aria-labelledby="heading-infra-health"
        data-testid="mon-infra-health-section"
        class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 sm:p-5 shadow-2xs space-y-4"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 id="heading-infra-health" class="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              1. Tình trạng dịch vụ
            </h2>
            <p class="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
              Kết quả lần kiểm tra gần nhất. Chọn “Làm mới toàn bộ” để kiểm tra lại.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            @if (loadingAll() && health()) {
              <span role="status" class="text-xs text-[var(--text-muted)]">Đang cập nhật…</span>
            }
            @if (health(); as h) {
              <app-status-badge
                [status]="h.overallStatus"
                [customLabel]="healthStatusLabel(h.overallStatus)"
                [color]="healthStatusColor(h.overallStatus)"
              />
              <span class="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                Cập nhật: {{ h.checkedAtUtc | businessDateTime }}
              </span>
            } @else {
              <span role="status" class="text-xs font-medium text-[var(--text-muted)]">
                {{ loadingAll() ? 'Đang kiểm tra kết nối…' : 'Không có dữ liệu sức khỏe dịch vụ.' }}
              </span>
            }
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3" data-testid="mon-infra-cards-grid">
          @for (svc of health()?.services ?? []; track svc.key) {
            <article
              [attr.data-testid]="'mon-health-card-' + svc.key"
              class="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 flex flex-col justify-between gap-3 min-w-0"
            >
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-9 h-9 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                    <i [class]="serviceIcon(svc.key)" aria-hidden="true"></i>
                  </span>
                  <h3 class="text-sm font-bold text-[var(--text-primary)] leading-snug break-words">
                    {{ serviceDisplayName(svc) }}
                  </h3>
                </div>
              </div>

              <div class="flex items-center justify-between gap-2 flex-wrap">
                <app-status-badge
                  [status]="svc.status"
                  [customLabel]="healthStatusLabel(svc.status)"
                  [color]="healthStatusColor(svc.status)"
                />
                <span class="text-xs font-mono font-bold text-[var(--text-secondary)] tabular-nums">
                  {{ svc.latencyMs }} ms
                </span>
              </div>

              <p class="text-xs text-[var(--text-secondary)] leading-relaxed break-words">
                {{ svc.details }}
              </p>
            </article>
          }
        </div>

        @if (health()?.observabilityStack; as stack) {
          <div
            data-testid="mon-plg-stack-bar"
            class="pt-3 border-t border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
          >
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                PLG Stack:
              </span>
              @if (stack.prometheusScrapeHealth) {
                <app-status-badge
                  [status]="stack.prometheusScrapeHealth"
                  [customLabel]="'Prometheus Scrape: ' + stack.prometheusScrapeHealth.toUpperCase()"
                  [color]="stack.prometheusScrapeHealth === 'up' ? 'emerald' : 'rose'"
                />
              }
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 lg:max-w-2xl">
              @for (obs of stack.services; track obs.name) {
                <div
                  class="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] flex items-center justify-between gap-2 min-w-0"
                  [attr.data-testid]="'mon-plg-' + obs.name.toLowerCase()"
                >
                  <div class="min-w-0">
                    <div class="text-xs font-bold text-[var(--text-primary)] truncate">
                      {{ obs.name }}
                      @if (obs.version) {
                        <span class="font-mono font-normal text-[var(--text-muted)]">v{{ obs.version }}</span>
                      }
                    </div>
                    <div class="text-xs text-[var(--text-muted)] [overflow-wrap:anywhere]">{{ obs.details }}</div>
                  </div>
                  <app-status-badge
                    [status]="obs.status"
                    [customLabel]="plgStatusLabel(obs.status)"
                    [color]="obs.status === 'up' ? 'emerald' : obs.status === 'unconfigured' ? 'slate' : 'rose'"
                  />
                </div>
              }
            </div>
          </div>
        }
      </section>

      <!-- KHỐI 2: BẢNG TRUY VẾT LỖI 4 TẦNG CLEAN ARCHITECTURE THEO CORRELATIONID -->
      <section
        aria-labelledby="heading-four-tier-trace"
        data-testid="mon-traces-section"
        [attr.aria-busy]="loadingTraces() || loadingAll()"
        class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 sm:p-5 shadow-2xs space-y-5"
      >
        <div class="space-y-3">
          <div>
            <h2 id="heading-four-tier-trace" class="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              2. Truy vết lỗi qua 4 tầng
            </h2>
            <p class="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
              Chọn một yêu cầu để xem chẩn đoán, hướng xử lý và sự kiện từ trình duyệt đến cơ sở dữ liệu.
            </p>
          </div>

          @if (isStaging) {
            <details class="rounded-xl border border-[var(--border-subtle)] px-4 py-3 text-sm">
              <summary class="cursor-pointer font-semibold text-[var(--text-primary)]">
                Hướng dẫn và ví dụ trên Staging
              </summary>
              <div class="mt-3 space-y-3 text-[var(--text-secondary)]">
                <p>Gửi một cảnh báo mẫu ở tầng trình duyệt cho trang tra cứu đặt phòng.
                  Hệ thống sẽ tìm mã mới trong 15 phút gần nhất ở tất cả mức độ.
                  Thao tác này chỉ ghi một sự kiện thử và không tạo đơn hay thu tiền.</p>
                <button type="button" data-testid="mon-demo-send" (click)="createDemoTrace()"
                  [disabled]="busy()"
                  class="min-h-11 px-4 py-2 rounded-xl border border-[var(--border-strong)] text-[var(--text-primary)] font-semibold cursor-pointer disabled:opacity-50">
                  {{ sendingDemo() ? 'Đang gửi…' : 'Gửi cảnh báo mẫu' }}
                </button>
                @if (demoNotice()) {
                  <p role="status" data-testid="mon-demo-notice" class="break-all">{{ demoNotice() }}</p>
                }
                <p class="font-semibold">Cách đọc bốn tầng (minh họa)</p>
                <ol class="list-decimal pl-5 space-y-1">
                  <li>Trình duyệt — tìm mã DEMO_BOOKING_LOOKUP của cảnh báo vừa gửi.</li>
                  <li>API — HTTP 403 có thể do tài khoản thiếu quyền truy cập.</li>
                  <li>Nghiệp vụ — ERR_OUTSTANDING_BALANCE khi trả phòng còn dư nợ.</li>
                  <li>Dữ liệu — PostgreSQL 23505 khi vi phạm ràng buộc duy nhất.</li>
                </ol>
                <p>Ba ví dụ cuối chỉ để đối chiếu. Tầng có 0 sự kiện chưa có bằng chứng để kết luận.</p>
              </div>
            </details>
          }
          <form
            (ngSubmit)="searchTraces()"
            class="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-end gap-3 w-full"
          >
            <div class="flex flex-col gap-1 min-w-0 sm:col-span-2 lg:flex-1 lg:min-w-48">
              <label for="trace-correlation-input" class="text-xs font-semibold text-[var(--text-secondary)]">
                Mã CorrelationId
              </label>
              <input
                id="trace-correlation-input"
                name="correlationId"
                type="text"
                [ngModel]="traceCorrelationFilter()"
                (ngModelChange)="traceCorrelationFilter.set($event)"
                placeholder="Ví dụ: req-abc123 hoặc cli-..."
                data-testid="mon-trace-search-input"
                class="min-h-11 w-full px-3 py-2 rounded-xl text-sm border border-[var(--border-strong)] bg-[var(--surface-canvas)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              />
            </div>

            <div class="flex flex-col gap-1">
              <label for="trace-level-select" class="text-xs font-semibold text-[var(--text-secondary)]">
                Mức độ
              </label>
              <select
                id="trace-level-select"
                name="level"
                [ngModel]="traceLevelFilter()"
                (ngModelChange)="traceLevelFilter.set($event)"
                data-testid="mon-trace-level-select"
                class="min-h-11 px-3 py-2 rounded-xl text-sm font-medium border border-[var(--border-strong)] bg-[var(--surface-canvas)] text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <option value="ALL">Tất cả</option>
                <option value="Error">Lỗi</option>
                <option value="Warning">Cảnh báo</option>
              </select>
            </div>

            <div class="flex flex-col gap-1">
              <label for="trace-window-select" class="text-xs font-semibold text-[var(--text-secondary)]">
                Khung thời gian
              </label>
              <select
                id="trace-window-select"
                name="minutes"
                [ngModel]="traceWindowMinutes()"
                (ngModelChange)="traceWindowMinutes.set(+$event)"
                data-testid="mon-trace-window-select"
                class="min-h-11 px-3 py-2 rounded-xl text-sm font-medium border border-[var(--border-strong)] bg-[var(--surface-canvas)] text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <option [ngValue]="15">15p gần đây</option>
                <option [ngValue]="60">1h gần đây</option>
                <option [ngValue]="120">2h gần đây</option>
                <option [ngValue]="1440">24h gần đây</option>
              </select>
            </div>

            <div class="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-1">
              <button
                type="submit"
                [disabled]="busy()"
                data-testid="mon-trace-search-btn"
                class="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <i class="pi pi-search" [class.pi-spin]="loadingTraces()" aria-hidden="true"></i>
                <span>Truy vết</span>
              </button>

              <button
                type="button"
                (click)="resetTraceFilters()"
                [disabled]="busy()"
                data-testid="mon-trace-reset-btn"
                class="min-h-11 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-[var(--surface-subtle)] hover:opacity-90 text-[var(--text-primary)] border border-[var(--border-subtle)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <span>Xóa bộ lọc</span>
              </button>
            </div>
          </form>
        </div>

        @if (loadingTraces() || loadingAll()) {
          <p class="text-sm text-[var(--text-secondary)]" role="status">Đang tải nhật ký…</p>
        } @else if (!traceResult()) {
          <p role="alert" data-testid="mon-trace-error" class="text-sm text-[var(--status-danger-fg)]">
            Không tải được nhật ký. Chọn “Truy vết” để thử lại với bộ lọc hiện tại.
          </p>
        }
        @if (!loadingTraces() && !loadingAll() && traceResult(); as tr) {
          @if (!tr.lokiAvailable) {
            <div
              role="status"
              data-testid="mon-loki-fallback-notice"
              class="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5"
            >
              <i class="pi pi-info-circle text-amber-700 dark:text-amber-300 mt-0.5 shrink-0" aria-hidden="true"></i>
              <span>
                Mất kết nối với Loki. Chỉ hiển thị sự kiện do WebAPI ghi nhận. Nhật ký có thể thiếu dữ liệu.
              </span>
            </div>
          }

          @if (tr.traces.length === 0) {
            <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
              <app-empty-state
                iconClass="pi pi-sitemap"
                [title]="tr.lokiAvailable ? 'Chưa ghi nhận chuỗi truy vết phù hợp' : 'Không có kết quả trong bộ đệm WebAPI'"
                description="Thử mở rộng khung thời gian (ví dụ 24h) hoặc bỏ lọc CorrelationId để xem toàn bộ sự kiện gần đây."
                actionLabel="Xem 24h gần đây"
                actionIcon="pi pi-clock"
                (actionClick)="expandTraceWindow24h()"
              />
            </div>
          } @else {
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <!-- Danh sách Trace bên trái -->
              <div class="lg:col-span-5 min-w-0 space-y-2 max-h-[40vh] lg:max-h-[540px] overflow-y-auto p-1" data-testid="mon-trace-list">
                <div role="status" class="text-xs font-semibold text-[var(--text-muted)] px-1">
                  Hiển thị {{ tr.traces.length }} / {{ tr.totalTraces }} chuỗi truy vết ({{ tr.windowMinutes }} phút)
                </div>

                @for (trace of tr.traces; track trace.correlationId) {
                  <button
                    type="button"
                    (click)="selectTrace(trace.correlationId)"
                    aria-controls="mon-trace-detail"
                    [attr.aria-pressed]="selectedTrace()?.correlationId === trace.correlationId"
                    [attr.data-testid]="'mon-trace-item-' + trace.correlationId"
                    class="w-full min-h-11 text-left rounded-xl border p-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                    [ngClass]="
                      selectedTrace()?.correlationId === trace.correlationId
                        ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40 shadow-xs'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)] hover:border-[var(--border-strong)]'
                    "
                  >
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                      <span class="font-mono text-xs font-bold text-indigo-800 dark:text-indigo-300 break-all">
                        {{ trace.correlationId }}
                      </span>
                      <app-status-badge
                        [status]="trace.highestLevel"
                        [customLabel]="traceLevelLabel(trace.highestLevel)"
                        [color]="traceLevelColor(trace.highestLevel)"
                      />
                    </div>

                    <div class="mt-1.5 text-xs font-semibold text-[var(--text-primary)] break-all">
                      <span class="font-mono uppercase mr-1.5 text-[var(--text-secondary)]">{{ trace.httpMethod }}</span>
                      <span>{{ trace.path }}</span>
                    </div>

                    <div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                      <span class="tabular-nums">
                        {{ trace.statusCode ? 'HTTP ' + trace.statusCode : 'Client Event' }}
                        @if (trace.elapsedMs != null) {
                          · {{ trace.elapsedMs }} ms
                        }
                      </span>
                      <span class="tabular-nums">{{ trace.lastEventAtUtc | businessDateTime }}</span>
                    </div>

                    @if (trace.failedTierLabel) {
                      <div class="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700">
                        <i class="pi pi-exclamation-circle text-xs" aria-hidden="true"></i>
                        <span>{{ trace.failedTierLabel }}</span>
                      </div>
                    }
                  </button>
                }
              </div>

              <!-- Chuỗi trực quan 4 Tầng Clean Architecture bên phải -->
              @if (selectedTrace(); as active) {
                <div
                  id="mon-trace-detail"
                  role="region"
                  aria-labelledby="mon-trace-heading"
                  data-testid="mon-trace-detail-panel"
                  class="lg:col-span-7 [overflow-wrap:anywhere] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 space-y-4 min-w-0"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                    <div class="min-w-0">
                      <div class="text-xs font-semibold text-[var(--text-muted)]">Chi tiết chuỗi xử lý 4 tầng</div>
                      <h3 id="mon-trace-heading" aria-live="polite" class="font-mono text-sm font-bold text-[var(--text-primary)] break-all">
                        {{ active.correlationId }}
                      </h3>
                    </div>
                    <app-status-badge
                      [status]="active.highestLevel"
                      [customLabel]="active.failedTierLabel || traceLevelLabel(active.highestLevel)"
                      [color]="active.failedTier ? 'rose' : traceLevelColor(active.highestLevel)"
                    />
                  </div>

                  <!-- Chẩn đoán & Gợi ý xử lý tiếng Việt -->
                  <div
                    data-testid="mon-trace-diagnosis-box"
                    class="rounded-xl border border-indigo-200 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 p-4 space-y-2"
                  >
                    <div class="text-xs font-extrabold uppercase tracking-wider text-indigo-800 dark:text-indigo-200">
                      Chẩn đoán và hướng xử lý
                    </div>
                    <p class="text-sm font-semibold text-[var(--text-primary)] leading-relaxed">
                      {{ active.vietnameseDiagnosis }}
                    </p>
                    <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                      <strong>Khuyến nghị:</strong> {{ active.suggestedAction }}
                    </p>
                  </div>

                  <!-- Pipeline 4 tầng: Tầng 1 Client -> Tầng 2 Controller -> Tầng 3 Service -> Tầng 4 Data -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid="mon-four-tier-pipeline">
                    @for (tier of normalizedTiers(active); track tier.tierNumber) {
                      <div
                        [attr.data-testid]="'mon-tier-card-' + tier.tierNumber"
                        class="rounded-xl border p-3.5 space-y-2.5 min-w-0 transition-colors"
                        [ngClass]="tierCardClasses(tier, active.failedTier)"
                      >
                        <div class="flex flex-wrap items-start justify-between gap-2">
                          <div class="flex items-center gap-2 min-w-0">
                            <span
                              class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
                              [ngClass]="tierIconClasses(tier, active.failedTier)"
                            >
                              <i [class]="tierIcon(tier.tierNumber)" aria-hidden="true"></i>
                            </span>
                            <div class="min-w-0">
                              <div class="text-xs font-extrabold text-[var(--text-primary)] break-words">
                                {{ tier.tierLabel }}
                              </div>
                              <div class="text-xs text-[var(--text-muted)]">
                                {{ tier.eventCount }} sự kiện
                              </div>
                            </div>
                          </div>

                          <app-status-badge
                            [status]="tier.status"
                            [customLabel]="tierStatusLabel(tier, active.failedTier)"
                            [color]="tierStatusColor(tier, active.failedTier)"
                          />
                        </div>

                        @if (tier.events.length > 0) {
                          <div class="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                            @for (ev of tier.events; track $index) {
                              <div class="rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] p-2.5 text-xs space-y-1">
                                <div class="flex flex-wrap items-center justify-between gap-1.5 font-mono">
                                  <span class="font-bold text-[var(--text-primary)]">{{ ev.source }}</span>
                                  <span class="text-[var(--text-muted)] tabular-nums">
                                    {{ ev.timestampUtc | businessDateTime }}
                                  </span>
                                </div>
                                <div class="text-[var(--text-secondary)] break-words">{{ ev.message }}</div>
                                @if (ev.errorCode || ev.statusCode != null || ev.elapsedMs != null) {
                                  <div class="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
                                    @if (ev.errorCode) {
                                      <span class="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 font-bold">
                                        {{ ev.errorCode }}
                                      </span>
                                    }
                                    @if (ev.statusCode != null) {
                                      <span>HTTP {{ ev.statusCode }}</span>
                                    }
                                    @if (ev.elapsedMs != null) {
                                      <span>{{ ev.elapsedMs }} ms</span>
                                    }
                                  </div>
                                }
                              </div>
                            }
                          </div>
                        } @else {
                          <p class="text-xs text-[var(--text-muted)] italic">
                            Chưa có chi tiết sự kiện ở tầng này.
                          </p>
                        }
                      </div>
                    }
                  </div>
                </div>
              }
            </div>
          }
        }
      </section>

      <!-- KHỐI 3: LƯU LƯỢNG HTTP, ĐỐI SOÁT SEPAY 24H & HẠN MỨC GEMINI AI -->
      <section
        aria-labelledby="heading-traffic-sepay-ai"
        data-testid="mon-overview-section"
        class="space-y-4"
      >
        <div>
          <h2 id="heading-traffic-sepay-ai" class="text-base sm:text-lg font-bold text-[var(--text-primary)]">
            3. Lưu lượng HTTP, Đối soát SePay 24h &amp; Hạn mức Gemini AI
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
            Tổng hợp độ trễ P95/P99, mã phản hồi HTTP, giao dịch SePay VietQR và hạn mức gọi mô hình Gemini AI.
          </p>
        </div>

        @if (overview(); as ov) {
          <!-- 4 KPI Stat Cards dùng app-stat-card -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <app-stat-card
              title="Tổng yêu cầu HTTP"
              [value]="ov.httpSummary.totalRequests"
              [subtitle]="'2xx: ' + ov.httpSummary.count2xx + ' · TB ' + ov.httpSummary.avgLatencyMs + ' ms'"
              variant="indigo"
            >
              <i icon class="pi pi-globe text-lg" aria-hidden="true"></i>
            </app-stat-card>

            <app-stat-card
              title="Độ trễ P95 / P99"
              [value]="ov.httpSummary.p95LatencyMs + ' / ' + ov.httpSummary.p99LatencyMs"
              unit="ms"
              [subtitle]="'Cửa sổ ' + ov.windowMinutes + ' phút gần nhất'"
              variant="sky"
            >
              <i icon class="pi pi-stopwatch text-lg" aria-hidden="true"></i>
            </app-stat-card>

            <app-stat-card
              title="Lỗi 4xx / 429 / 5xx"
              [value]="ov.httpSummary.count4xx + ' / ' + ov.httpSummary.count429 + ' / ' + ov.httpSummary.count5xx"
              [subtitle]="ov.httpSummary.count5xx > 0 ? 'Cần kiểm tra lỗi 5xx ngay' : 'Không ghi nhận lỗi 5xx'"
              [variant]="ov.httpSummary.count5xx > 0 ? 'rose' : 'amber'"
            >
              <i icon class="pi pi-exclamation-triangle text-lg" aria-hidden="true"></i>
            </app-stat-card>

            <app-stat-card
              title="Đối soát SePay 24h"
              [value]="ov.sepaySummary.totalAmount24hVnd | vndCurrency"
              [subtitle]="ov.sepaySummary.recent24hCount + ' giao dịch đã khớp'"
              variant="emerald"
            >
              <i icon class="pi pi-qrcode text-lg" aria-hidden="true"></i>
            </app-stat-card>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <!-- Bảng Đối soát SePay 24h -->
            <div
              data-testid="mon-sepay-panel"
              class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 sm:p-5 shadow-2xs space-y-3 min-w-0"
            >
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <h3 class="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  Giao dịch SePay 24h gần nhất
                </h3>
                <span class="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  {{ ov.sepaySummary.recent24hCount }} giao dịch
                </span>
              </div>

              @if (ov.sepaySummary.recentTransactions.length === 0) {
                <app-empty-state
                  iconClass="pi pi-qrcode"
                  title="Chưa có giao dịch SePay trong 24h"
                  description="Các giao dịch chuyển khoản VietQR khớp webhook tự động sẽ hiển thị tại đây."
                />
              } @else {
                <div class="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2" role="region" tabindex="0" aria-label="Giao dịch SePay gần đây">
                  <table class="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr class="border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)]">
                        <th class="py-2.5 pr-3">Mã đặt phòng</th>
                        <th class="py-2.5 pr-3">Số tiền</th>
                        <th class="py-2.5 pr-3">Tham chiếu</th>
                        <th class="py-2.5">Thời điểm</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-[var(--border-subtle)]">
                      @for (tx of ov.sepaySummary.recentTransactions; track tx.paymentId) {
                        <tr>
                          <td class="py-2.5 pr-3 font-mono font-bold text-[var(--text-primary)] whitespace-nowrap">
                            {{ tx.confirmationCode }}
                          </td>
                          <td class="py-2.5 pr-3 font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums whitespace-nowrap">
                            {{ tx.amountVnd | vndCurrency }}
                          </td>
                          <td class="py-2.5 pr-3 font-mono text-xs text-[var(--text-secondary)] break-all">
                            {{ tx.maskedReference }}
                          </td>
                          <td class="py-2.5 text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                            {{ tx.paidAtUtc | businessDateTime }}
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>

            <!-- Bảng Hạn mức Gemini AI -->
            <div
              data-testid="mon-ai-quota-panel"
              class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 sm:p-5 shadow-2xs space-y-3 min-w-0"
            >
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <h3 class="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  Hạn mức Gemini AI (24h)
                </h3>
                <span class="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700">
                  {{ ov.aiSummary.modelName }}
                </span>
              </div>

              <div class="grid grid-cols-3 gap-2.5">
                <div class="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                  <div class="text-xs font-semibold text-[var(--text-muted)]">Calls (24h)</div>
                  <div class="mt-1 text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
                    {{ ov.aiSummary.calls24h }}
                  </div>
                </div>
                <div class="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                  <div class="text-xs font-semibold text-[var(--text-muted)]">Tokens (24h)</div>
                  <div class="mt-1 text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
                    {{ ov.aiSummary.totalTokens24h | number }}
                  </div>
                </div>
                <div class="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                  <div class="text-xs font-semibold text-[var(--text-muted)]">Fallback</div>
                  <div
                    class="mt-1 text-lg font-extrabold tabular-nums"
                    [ngClass]="ov.aiSummary.fallbackCount24h > 0 ? 'text-amber-800 dark:text-amber-300' : 'text-emerald-800 dark:text-emerald-300'"
                  >
                    {{ ov.aiSummary.fallbackCount24h }}
                  </div>
                </div>
              </div>

              @if (ov.aiSummary.recentLogs.length === 0) {
                <p class="text-xs text-[var(--text-muted)] py-2">
                  Chưa có lượt gọi Gemini AI nào được ghi nhận trong 24 giờ qua.
                </p>
              } @else {
                <div class="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2" role="region" tabindex="0" aria-label="Lượt gọi Gemini gần đây">
                  <table class="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr class="border-b border-[var(--border-subtle)] font-bold text-[var(--text-secondary)]">
                        <th class="py-2 pr-2">Tính năng</th>
                        <th class="py-2 pr-2">Tokens</th>
                        <th class="py-2 pr-2">Độ trễ</th>
                        <th class="py-2">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-[var(--border-subtle)]">
                      @for (aiLog of ov.aiSummary.recentLogs; track aiLog.id) {
                        <tr>
                          <td class="py-2 pr-2 font-semibold text-[var(--text-primary)]">{{ aiLog.feature }}</td>
                          <td class="py-2 pr-2 font-mono tabular-nums text-[var(--text-secondary)]">{{ aiLog.tokens | number }}</td>
                          <td class="py-2 pr-2 font-mono tabular-nums text-[var(--text-secondary)]">{{ aiLog.durationMs }} ms</td>
                          <td class="py-2">
                            <app-status-badge
                              [status]="aiLog.isFallback ? 'Fallback' : 'Gemini'"
                              [customLabel]="aiLog.isFallback ? 'Fallback' : 'Chính xác'"
                              [color]="aiLog.isFallback ? 'amber' : 'emerald'"
                            />
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </div>

          @if (ov.recentSecurityAuditLogs.length > 0) {
            <div
              data-testid="mon-security-audit-strip"
              class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-2xs space-y-2.5"
            >
              <h3 class="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                Sự kiện Bảo mật &amp; Kiểm toán Nền tảng gần đây
              </h3>
              <div class="flex flex-wrap gap-2">
                @for (audit of ov.recentSecurityAuditLogs; track audit.id) {
                  <span class="inline-flex flex-wrap min-w-0 [overflow-wrap:anywhere] items-center gap-2 px-3 py-1.5 rounded-xl text-xs bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                    <strong class="font-mono">{{ audit.action }}</strong>
                    <span class="text-[var(--text-secondary)]">{{ audit.entityName }}</span>
                    <span class="text-[var(--text-muted)] tabular-nums">{{ audit.createdAtUtc | businessDateTime }}</span>
                  </span>
                }
              </div>
            </div>
          }
        }
      </section>

      <!-- KHỐI 4: BẢNG DUYỆT NHANH GÓI SAAS PENDING 1 CHẠM -->
      <section
        aria-labelledby="heading-pending-subscriptions"
        data-testid="mon-pending-subscriptions-section"
        class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 sm:p-5 shadow-2xs space-y-4"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 id="heading-pending-subscriptions" class="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              4. Gói SaaS chờ duyệt
            </h2>
            <p class="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
              Đối chiếu số tiền và mã tham chiếu trước khi duyệt kích hoạt gói.
            </p>
          </div>
          <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 self-start sm:self-auto">
            {{ overview() ? pendingPayments().length + ' giao dịch chờ duyệt' : loadingAll() ? 'Đang tải…' : 'Chưa có dữ liệu' }}
          </span>
        </div>

        @if (!overview()) {
          <p class="text-sm text-[var(--text-secondary)]" data-testid="mon-pending-unavailable">
            {{ loadingAll() ? 'Đang tải danh sách…' : 'Không thể kiểm tra giao dịch chờ duyệt.' }}
          </p>
        } @else if (pendingPayments().length === 0) {
          <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
            <app-empty-state
              iconClass="pi pi-check-circle"
              title="Không có giao dịch gói SaaS đang chờ duyệt"
              description="Mọi yêu cầu nâng cấp gói của đối tác đều đã được kích hoạt hoặc đối soát xong."
            />
          </div>
        } @else {
          <div class="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2" role="region" tabindex="0" aria-label="Thanh toán nâng cấp gói đang chờ">
            <table class="w-full text-left border-collapse text-xs sm:text-sm" data-testid="mon-pending-payments-table">
              <thead>
                <tr class="border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)]">
                  <th class="py-3 pr-3">Đối tác (Tenant)</th>
                  <th class="py-3 pr-3">Gói nâng cấp</th>
                  <th class="py-3 pr-3">Số tiền</th>
                  <th class="py-3 pr-3">Mã tham chiếu</th>
                  <th class="py-3 pr-3">Trạng thái</th>
                  <th class="py-3 pr-3">Tạo lúc</th>
                  <th class="py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                @for (item of pendingPayments(); track item.paymentId) {
                  <tr [attr.data-testid]="'mon-pending-payment-row-' + item.paymentId">
                    <td class="py-3 pr-3 font-bold text-[var(--text-primary)]">
                      {{ item.tenantName }}
                    </td>
                    <td class="py-3 pr-3">
                      <span class="px-2 py-0.5 rounded-md text-xs font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700">
                        {{ item.targetTierName }}
                      </span>
                    </td>
                    <td class="py-3 pr-3 font-bold text-emerald-800 dark:text-emerald-300 tabular-nums whitespace-nowrap">
                      {{ item.amountVnd | vndCurrency }}
                    </td>
                    <td class="py-3 pr-3 font-mono text-xs text-[var(--text-secondary)] break-all">
                      {{ item.referenceCode }}
                    </td>
                    <td class="py-3 pr-3">
                      <app-status-badge [status]="item.status" type="payment" />
                    </td>
                    <td class="py-3 pr-3 text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                      {{ item.createdAtUtc | businessDateTime }}
                    </td>
                    <td class="py-3 text-right">
                      <button
                        type="button"
                        (click)="confirmPendingPayment(item)"
                        [disabled]="busy()"
                        [attr.data-testid]="'mon-confirm-payment-btn-' + item.paymentId"
                        class="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-2xs transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
                      >
                        <i
                          class="pi"
                          [ngClass]="confirmingPaymentId() === item.paymentId ? 'pi-spin pi-spinner' : 'pi-check'"
                          aria-hidden="true"
                        ></i>
                        <span>
                          {{ confirmingPaymentId() === item.paymentId ? 'Đang kích hoạt...' : 'Duyệt kích hoạt' }}
                        </span>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>
  `
})
export class PlatformMonitoringPage implements OnInit {
  private readonly monitoringService = inject(PlatformMonitoringService);
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loadingAll = signal<boolean>(false);
  readonly loadingTraces = signal<boolean>(false);
  readonly confirmingPaymentId = signal<string | null>(null);
  readonly actionNotice = signal<{ type: 'success' | 'error'; message: string } | null>(null);

  readonly health = signal<PlatformMonitoringHealthDto | null>(null);
  readonly traceResult = signal<PlatformMonitoringTraceResultDto | null>(null);
  readonly overview = signal<PlatformMonitoringOverviewDto | null>(null);

  readonly traceCorrelationFilter = signal<string>('');
  readonly traceLevelFilter = signal<'ALL' | 'Error' | 'Warning'>('ALL');
  readonly traceWindowMinutes = signal<number>(120);
  readonly selectedCorrelationId = signal<string | null>(null);

  readonly isStaging = inject(DOCUMENT).location?.hostname === 'luxustay.duckdns.org';
  readonly sendingDemo = signal(false);
  readonly demoNotice = signal('');
  readonly busy = computed(() => this.sendingDemo() || this.loadingAll() || this.loadingTraces() || !!this.confirmingPaymentId());

  readonly loadError = computed(() => {
    if (this.loadingAll()) return null;
    if (!this.health() && !this.traceResult() && !this.overview() && !this.loadingTraces()) {
      return 'Không thể tải dữ liệu từ Trung tâm Giám sát 4 Tầng. Vui lòng kiểm tra kết nối và quyền SuperAdmin.';
    }
    const unavailable: string[] = [];
    if (!this.health()) unavailable.push('tình trạng dịch vụ');
    if (!this.overview()) unavailable.push('số liệu tổng hợp và giao dịch chờ duyệt');
    return unavailable.length ? 'Không tải được ' + unavailable.join(', ') + '.' : null;
  });

  readonly selectedTrace = computed<PlatformTraceSummaryDto | null>(() => {
    const traces = this.traceResult()?.traces ?? [];
    if (traces.length === 0) {
      return null;
    }
    const chosenId = this.selectedCorrelationId();
    if (chosenId) {
      const found = traces.find(t => t.correlationId === chosenId);
      if (found) {
        return found;
      }
    }
    return traces[0];
  });

  readonly pendingPayments = computed(() => this.overview()?.pendingSubscriptionPayments ?? []);

  ngOnInit(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    if (this.busy()) return;
    this.loadingAll.set(true);

    const overviewWindow = Math.min(1440, Math.max(15, this.traceWindowMinutes()));

    forkJoin({
      health: this.monitoringService.getHealth().pipe(catchError(() => of(null))),
      traces: this.queryTraces(),
      overview: this.monitoringService.getOverview(overviewWindow).pipe(catchError(() => of(null)))
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(result => {
        this.loadingAll.set(false);
        this.health.set(result.health);
        this.traceResult.set(result.traces);
        this.syncSelectedTrace(result.traces?.traces ?? []);
        this.overview.set(result.overview);
      });
  }

  createDemoTrace(): void {
    if (!this.isStaging || this.busy()) return;
    this.sendingDemo.set(true);
    this.demoNotice.set('');
    this.monitoringService.sendDemoEvent()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          this.sendingDemo.set(false);
          if (!result?.accepted || !result.correlationId?.trim()) {
            this.demoNotice.set('Chưa nhận được mã truy vết. Vui lòng thử lại.');
            return;
          }
          const id = result.correlationId.trim();
          this.traceWindowMinutes.set(15);
          this.traceLevelFilter.set('ALL');
          this.traceCorrelationFilter.set(id);
          this.selectedCorrelationId.set(id);
          this.demoNotice.set('Đã tiếp nhận ' + id + '. Nếu chưa có kết quả, chờ vài giây rồi chọn “Truy vết”.');
          this.searchTraces();
        },
        error: () => {
          this.sendingDemo.set(false);
          this.demoNotice.set('Không gửi được sự kiện. Kiểm tra phiên đăng nhập hoặc chờ rồi thử lại.');
        }
      });
  }

  private queryTraces() {
    return this.monitoringService.getTraces({
      correlationId: this.traceCorrelationFilter(),
      level: this.traceLevelFilter(),
      minutes: this.traceWindowMinutes(),
      limit: 50
    }).pipe(catchError(() => of(null)));
  }

  searchTraces(): void {
    if (this.busy()) return;
    this.loadingTraces.set(true);
    this.queryTraces()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(res => {
        this.loadingTraces.set(false);
        this.traceResult.set(res);
        this.syncSelectedTrace(res?.traces ?? []);
      });
  }

  resetTraceFilters(): void {
    if (this.busy()) return;
    this.traceCorrelationFilter.set('');
    this.traceLevelFilter.set('ALL');
    this.traceWindowMinutes.set(120);
    this.selectedCorrelationId.set(null);
    this.searchTraces();
  }

  expandTraceWindow24h(): void {
    if (this.busy()) return;
    this.traceCorrelationFilter.set('');
    this.traceLevelFilter.set('ALL');
    this.traceWindowMinutes.set(1440);
    this.searchTraces();
  }

  selectTrace(correlationId: string): void {
    this.selectedCorrelationId.set(correlationId);
  }

  confirmPendingPayment(item: { paymentId: string; tenantName: string; targetTierName: string; referenceCode: string }): void {
    if (this.busy()) {
      return;
    }
    this.confirmingPaymentId.set(item.paymentId);
    this.actionNotice.set(null);

    this.monitoringService
      .confirmPendingSubscriptionPayment(item.paymentId, item.referenceCode || null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          this.confirmingPaymentId.set(null);
          const msg =
            res.message ||
            `Đã duyệt kích hoạt gói ${res.newTierName || item.targetTierName} cho đối tác ${item.tenantName}.`;
          this.actionNotice.set({ type: 'success', message: msg });
          this.alertService.toastSuccess(msg, 'Kích hoạt gói SaaS thành công');
          this.refreshAll();
        },
        error: () => {
          this.confirmingPaymentId.set(null);
          const msg = `Không thể duyệt thanh toán cho ${item.tenantName}. Vui lòng kiểm tra trạng thái đơn hàng.`;
          this.actionNotice.set({ type: 'error', message: msg });
          this.alertService.toastError(msg, 'Duyệt gói thất bại');
        }
      });
  }

  normalizedTiers(trace: PlatformTraceSummaryDto): CleanArchTierTraceDto[] {
    const existingByNumber = new Map<number, CleanArchTierTraceDto>();
    for (const tier of trace.tiers ?? []) {
      existingByNumber.set(tier.tierNumber, tier);
    }
    return DEFAULT_FOUR_TIERS.map(meta => {
      const found = existingByNumber.get(meta.tierNumber);
      if (found) {
        return found;
      }
      return {
        tierNumber: meta.tierNumber,
        tierKey: meta.tierKey,
        tierLabel: meta.defaultLabel,
        status: 'idle',
        eventCount: 0,
        events: []
      };
    });
  }

  serviceDisplayName(svc: PlatformServiceHealthItemDto): string {
    return SERVICE_VI_FALLBACKS[svc.key]?.name || svc.name;
  }

  serviceIcon(key: string): string {
    return SERVICE_VI_FALLBACKS[key]?.icon || 'pi pi-server';
  }

  healthStatusLabel(status: string): string {
    switch (status.toLowerCase()) {
      case 'healthy':
      case 'up':
        return 'Ổn định';
      case 'degraded':
        return 'Suy giảm';
      case 'down':
        return 'Gián đoạn';
      case 'unconfigured':
        return 'Chưa cấu hình';
      default:
        return status;
    }
  }

  healthStatusColor(status: string): StatusBadgeColor {
    switch (status.toLowerCase()) {
      case 'healthy':
      case 'up':
        return 'emerald';
      case 'degraded':
        return 'amber';
      case 'down':
        return 'rose';
      default:
        return 'slate';
    }
  }

  plgStatusLabel(status: string): string {
    switch (status.toLowerCase()) {
      case 'up':
        return 'Hoạt động';
      case 'unconfigured':
        return 'Chưa bật';
      default:
        return 'Lỗi kết nối';
    }
  }

  traceLevelLabel(level: string): string {
    switch (level.toLowerCase()) {
      case 'error':
      case 'fatal':
        return 'Lỗi (Error)';
      case 'warning':
      case 'warn':
        return 'Cảnh báo';
      default:
        return 'Bình thường';
    }
  }

  traceLevelColor(level: string): StatusBadgeColor {
    switch (level.toLowerCase()) {
      case 'error':
      case 'fatal':
        return 'rose';
      case 'warning':
      case 'warn':
        return 'amber';
      default:
        return 'emerald';
    }
  }

  tierIcon(tierNumber: number): string {
    return DEFAULT_FOUR_TIERS.find(t => t.tierNumber === tierNumber)?.icon || 'pi pi-layers';
  }

  tierStatusLabel(tier: CleanArchTierTraceDto, failedTier?: number | null): string {
    if (failedTier === tier.tierNumber || tier.status === 'error') {
      return 'Phát sinh lỗi';
    }
    if (tier.status === 'warn') {
      return 'Cảnh báo';
    }
    if (tier.status === 'ok' || tier.eventCount > 0) {
      return 'Thông suốt';
    }
    return 'Chưa có dữ liệu';
  }

  tierStatusColor(tier: CleanArchTierTraceDto, failedTier?: number | null): StatusBadgeColor {
    if (failedTier === tier.tierNumber || tier.status === 'error') {
      return 'rose';
    }
    if (tier.status === 'warn') {
      return 'amber';
    }
    if (tier.status === 'ok') {
      return 'emerald';
    }
    return 'slate';
  }

  tierCardClasses(tier: CleanArchTierTraceDto, failedTier?: number | null): string {
    if (failedTier === tier.tierNumber || tier.status === 'error') {
      return 'border-rose-400 dark:border-rose-600 bg-rose-50/70 dark:bg-rose-950/35 ring-1 ring-rose-300 dark:ring-rose-700';
    }
    if (tier.status === 'warn') {
      return 'border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/30';
    }
    if (tier.status === 'ok') {
      return 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/25';
    }
    return 'border-[var(--border-subtle)] bg-[var(--surface-card)]';
  }

  tierIconClasses(tier: CleanArchTierTraceDto, failedTier?: number | null): string {
    if (failedTier === tier.tierNumber || tier.status === 'error') {
      return 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-700';
    }
    if (tier.status === 'warn') {
      return 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700';
    }
    if (tier.status === 'ok') {
      return 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700';
    }
    return 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]';
  }

  private syncSelectedTrace(traces: PlatformTraceSummaryDto[]): void {
    const current = this.selectedCorrelationId();
    if (current && traces.some(t => t.correlationId === current)) {
      return;
    }
    this.selectedCorrelationId.set(traces[0]?.correlationId ?? null);
  }
}
