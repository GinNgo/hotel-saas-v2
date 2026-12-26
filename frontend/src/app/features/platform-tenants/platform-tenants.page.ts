import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { A11yModule } from '@angular/cdk/a11y';
import { localPagination } from '../../shared/components/pagination/local-pagination';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { BusinessDateTimePipe } from '../../shared/pipes/business-date.pipe';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import {
  PlatformGovernanceService,
  PlatformTenantBranchDto,
  PlatformTenantDto,
  SupportAccessGrantDto,
  SupportDiagnosticSnapshotDto
} from '../../core/services/platform-governance.service';
import { AlertService } from '../../core/services/alert.service';
import { publicationLabel } from '../../core/models/property-publication.model';
import { TranslatePipe } from '../../core/i18n';

type GrantSortField = 'tenantName' | 'scope' | 'expiresAtUtc' | 'status';

@Component({
  selector: 'app-platform-tenants-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
    PaginationComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    BusinessDateTimePipe,
    VndCurrencyPipe,
    TranslatePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-3 sm:space-y-5 max-w-7xl mx-auto pb-12 [overflow-wrap:anywhere]">
      <app-page-header
        [title]="'platformTenants.title' | t"
        [subtitle]="'platformTenants.subtitle' | t"
      >
        <button
          type="button"
          (click)="loadAll()"
          [disabled]="isLoading() || loadingGrants() || busyId() !== null"
          class="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <i class="pi pi-refresh" [class.animate-spin]="isLoading()" aria-hidden="true"></i>
          <span>{{ 'common.refresh' | t }}</span>
        </button>
      </app-page-header>

      @if (!isLoading() && !tenantLoadFailed()) {
        <dl class="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--border-subtle)]">
          @for (metric of [
            { label: 'platformTenants.pendingBranches' | t, value: pendingPublishCount() },
            { label: 'platformTenants.totalTenants' | t, value: tenants().length },
            { label: 'platformTenants.activeTenants' | t, value: activeCount() },
            { label: 'platformTenants.totalSaasRevenue' | t, value: totalSaasCollected() | vndCurrency }
          ]; track metric.label) {
            <div class="min-w-0 p-3 sm:p-4 bg-[var(--surface-card)]">
              <dt class="text-xs text-[var(--text-secondary)]">{{ metric.label }}</dt>
              <dd class="mt-1 text-base sm:text-lg font-bold tabular-nums text-[var(--text-primary)]">{{ metric.value }}</dd>
            </div>
          }
        </dl>
      }

      <!-- Filters Bar -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/80 p-4 shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div class="relative flex-1 max-w-md">
            <label for="platform-tenant-search" class="sr-only">{{ 'common.search' | t }}</label>
            <i class="pi pi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" aria-hidden="true"></i>
            <input
              id="platform-tenant-search"
              type="search"
              [ngModel]="searchKeyword()"
              (ngModelChange)="searchKeyword.set($event)"
              [attr.aria-label]="'common.search' | t"
              [placeholder]="'platformTenants.searchPlaceholder' | t"
              class="w-full min-h-11 pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
          </div>

          <select
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event)"
            [attr.aria-label]="'platformTenants.filterStatus' | t"
            class="min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <option value="ALL">{{ 'common.all' | t }}</option>
            <option value="Active">{{ 'common.active' | t }}</option>
            <option value="Suspended">{{ 'platformTenants.suspendedTenants' | t }}</option>
            <option value="PendingApproval">{{ 'common.pending' | t }}</option>
          </select>
          <select aria-label="Sắp xếp đối tác" [ngModel]="tenantOrder()" (ngModelChange)="tenantOrder.set($event)"
            class="min-w-0 min-h-11 px-3 py-2 text-sm rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)]">
            <option value="default">Thứ tự mặc định</option>
            <option value="pending">Nhiều chi nhánh chờ duyệt</option>
            <option value="name">Tên đối tác A–Z</option>
          </select>
        </div>

        <label class="inline-flex items-center gap-2 min-h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
          <input
            type="checkbox"
            [ngModel]="onlyPendingPublish()"
            (ngModelChange)="onlyPendingPublish.set($event)"
            class="w-4 h-4 accent-indigo-600 rounded"
          />
          <span>{{ 'platformTenants.onlyPendingPublish' | t }}</span>
        </label>
      </div>

      @if (!isLoading() && !tenantLoadFailed() && tenants().length) {
        <div class="flex items-center justify-between gap-2 text-sm">
          <p role="status" class="text-[var(--text-secondary)] tabular-nums">
            {{ filteredTenants().length }} / {{ tenants().length }} đối tác
          </p>
          @if (filtersActive()) {
            <button type="button" class="min-h-11 px-2 text-[var(--brand-primary)] font-semibold" (click)="resetFilters()">Xóa bộ lọc</button>
          }
        </div>
      }

      <!-- Tenants List -->
      @if (isLoading()) {
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-12 text-center text-slate-500 dark:text-slate-400">
          <i class="pi pi-spin pi-spinner text-2xl text-indigo-600 mb-2" aria-hidden="true"></i>
          <p role="status" class="text-sm">Đang tải danh sách đối tác…</p>
        </div>
      } @else if (tenantLoadFailed()) {
        <div role="alert">
          <app-empty-state iconClass="pi pi-exclamation-circle" title="Không thể tải danh sách đối tác"
            description="Bộ lọc vẫn được giữ khi bạn thử lại." actionLabel="Thử lại" (actionClick)="loadTenants()" />
        </div>
      } @else if (!tenants().length) {
        <app-empty-state iconClass="pi pi-building" title="Chưa có đối tác"
          description="Đối tác sẽ xuất hiện tại đây sau khi đăng ký." />
      } @else if (filteredTenants().length === 0) {
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700">
          <app-empty-state
            iconClass="pi pi-building"
            [title]="'platformTenants.emptyTitle' | t"
            description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái."
          />
        </div>
      } @else {
        <div class="space-y-4">
          @for (t of pagination.items(); track t.id) {
            <article class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xs overflow-hidden">
              <div class="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800">
                <div class="space-y-1.5 min-w-0">
                  <div class="flex items-center gap-2.5 flex-wrap">
                    <span class="px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800">
                      {{ t.code }}
                    </span>
                    <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100">{{ t.name }}</h2>
                    <app-status-badge
                      [status]="t.statusName || 'Unknown'"
                      [customLabel]="t.statusName === 'Active' ? 'Đang hoạt động' : t.statusName === 'Suspended' ? 'Tạm đình chỉ' : (t.statusName || 'Chưa có trạng thái')"
                      [color]="t.statusName === 'Active' ? 'emerald' : t.statusName === 'Suspended' ? 'rose' : 'amber'"
                    />
                  </div>
                  <div class="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3 flex-wrap">
                    <span><i class="pi pi-map-marker mr-1" aria-hidden="true"></i>{{ t.city || 'Chưa cập nhật' }}</span>
                    @if (t.email) {
                      <span><i class="pi pi-envelope mr-1" aria-hidden="true"></i>{{ t.email }}</span>
                    }
                    <span><i class="pi pi-box mr-1 text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i><strong>{{ t.subscriptionTierName || 'Chưa có gói' }}</strong> @if (t.subscriptionStatus) { <span>({{ t.subscriptionStatus === 'Active' ? 'Đang hoạt động' : t.subscriptionStatus }})</span> }</span>
                    <span class="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">Tiền gói đã thu: {{ t.totalSaasPaid | vndCurrency }}</span>
                  </div>
                </div>

                <div class="flex items-center gap-3 flex-wrap">
                  <div class="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-200/70 dark:border-slate-700 tabular-nums">
                    <div>Phòng: <strong>{{ t.roomCount ?? '—' }}</strong> / {{ t.maxRoomsAllowed >= 999 ? 'Không giới hạn' : (t.maxRoomsAllowed ?? '—') }}</div>
                    <div>Nhân sự: <strong>{{ t.staffCount ?? '—' }}</strong> / {{ t.maxStaffAllowed >= 999 ? 'Không giới hạn' : (t.maxStaffAllowed ?? '—') }}</div>
                  </div>

                  <button
                    type="button"
                    (click)="toggleTenantStatus(t)"
                    [disabled]="busyId() !== null || (t.statusName !== 'Active' && t.statusName !== 'Suspended')"
                    class="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50"
                    [ngClass]="t.statusName === 'Active'
                      ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'"
                  >
                    <i [class]="t.statusName === 'Active' ? 'pi pi-ban' : 'pi pi-check'" aria-hidden="true"></i>
                    <span>{{ t.statusName === 'Active' ? 'Tạm đình chỉ' : t.statusName === 'Suspended' ? 'Kích hoạt lại' : 'Chưa rõ trạng thái' }}</span>
                  </button>
                </div>
              </div>

              <!-- Branches / Publish Approval -->
              <div class="p-4 bg-slate-50/50 dark:bg-slate-800/40">
                <div class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5 flex flex-wrap gap-x-4 gap-y-1 items-center justify-between tabular-nums">
                  <span>{{ onlyPendingPublish() ? 'Chờ duyệt' : 'Chi nhánh' }} ({{ t.branches.length }})</span>
                  <span>Toàn chuỗi · {{ t.publishedBranchesCount ?? '—' }} mở bán · {{ t.activeBranchesCount ?? '—' }} hoạt động</span>
                </div>

                @if (t.branches.length === 0) {
                  <p class="text-xs text-slate-500 dark:text-slate-400 py-2">Doanh nghiệp chưa tạo chi nhánh nào.</p>
                } @else {
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    @for (b of t.branches; track b.id) {
                      <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div class="min-w-0">
                          <div class="flex items-center gap-2 flex-wrap">
                            <span class="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">{{ b.code === 'MAIN' ? 'Cơ sở chính' : b.code }}</span>
                            <span class="text-sm font-semibold text-slate-900 dark:text-slate-100">{{ b.name }}</span>
                          </div>
                          <div class="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2 flex-wrap tabular-nums">
                            <span>{{ b.city || '—' }}</span>
                            <span aria-hidden="true">&bull;</span>
                            <span>{{ b.roomCount ?? '—' }} phòng</span>
                            <span aria-hidden="true">&bull;</span>
                            <app-status-badge
                              [status]="publicationLabel(b)" type="custom"
                              [customLabel]="publicationLabel(b)"
                              [color]="b.isPublished ? 'emerald' : 'amber'"
                            />
                          </div>
                          @if (b.reviewNote) {
                            <p class="mt-1 wrap-anywhere text-xs text-amber-800 dark:text-amber-200">{{ b.reviewNote }}</p>
                          }
                        </div>

                        @if (b.reviewStatus === 'Pending' || b.reviewStatus === 'Approved') {
                          <div class="flex flex-wrap gap-2">
                            @if (b.reviewStatus === 'Pending') {
                              <button type="button" (click)="reviewBranch(b, true)"
                                [attr.aria-label]="'Duyệt hồ sơ ' + b.name + ' · ' + t.name"
                                [disabled]="busyId() !== null"
                                class="min-h-11 rounded-xl px-3 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50">
                                Duyệt hồ sơ
                              </button>
                            }
                            <button type="button" (click)="requestReviewNote(b)"
                              [attr.aria-label]="(b.reviewStatus === 'Pending' ? 'Yêu cầu bổ sung ' : 'Thu hồi duyệt ') + b.name + ' · ' + t.name"
                              [disabled]="busyId() !== null"
                              class="min-h-11 rounded-xl px-3 text-xs font-bold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-50">
                              {{ b.reviewStatus === 'Pending' ? 'Yêu cầu bổ sung' : 'Thu hồi duyệt' }}
                            </button>
                          </div>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            </article>
          }
        </div>
        @if (pagination.total() > 10) {
          <app-pagination
            [totalCount]="pagination.total()" [page]="pagination.page()" [pageSize]="pagination.size()"
            (pageChange)="pagination.page.set($event)" (pageSizeChange)="pagination.size.set($event)"
            unitLabel="đối tác" />
        }
      }

      <!-- Active Support Access Grants (SDD-05 D24) -->
      <section class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 shadow-2xs space-y-4">
        <div class="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">Quyền hỗ trợ kỹ thuật tạm thời</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Chủ cơ sở quyết định thời hạn hỗ trợ. Hệ thống ghi lại mỗi lần nhân viên truy cập để chẩn đoán.
            </p>
          </div>
          @if (!loadingGrants() && !grantsLoadFailed()) {
          <span class="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800 tabular-nums">
            {{ activeGrantsCount() }} đang hiệu lực
          </span>
          }
        </div>

        @if (loadingGrants()) {
          <p role="status" class="text-sm">Đang tải quyền hỗ trợ…</p>
        } @else if (grantsLoadFailed()) {
          <div role="alert" class="flex flex-wrap items-center gap-3 text-sm">
            Không thể tải quyền hỗ trợ.
            <button type="button" class="min-h-11 px-3 font-semibold text-[var(--brand-primary)]" (click)="loadGrants()">Thử lại</button>
          </div>
        } @else if (sortedPlatformGrants().length === 0) {
          <p class="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">Hiện chưa có đối tác nào cấp quyền hỗ trợ.</p>
        } @else {
          <!-- Mobile Cards (<768px) -->
          <div class="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            @for (g of grantsPagination.items(); track g.id) {
              <article class="py-3 space-y-2 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-slate-900 dark:text-slate-100">{{ g.tenantName }}</span>
                  <app-status-badge
                    [status]="g.status"
                    [customLabel]="g.status"
                    [color]="g.isCurrentlyActive ? 'emerald' : g.status === 'REVOKED' ? 'rose' : 'slate'"
                  />
                </div>
                <div class="text-slate-600 dark:text-slate-300">{{ g.targetSupportEmail || g.targetSupportName }} &bull; <span class="font-mono font-bold text-indigo-700 dark:text-indigo-300">{{ g.scope }}</span></div>
                <div class="text-slate-500 dark:text-slate-400">{{ g.reason }}</div>
                <div class="flex items-center justify-between pt-1">
                  <span class="font-mono tabular-nums text-slate-500">Hết hạn: {{ g.expiresAtUtc | businessDateTime }}</span>
                  <button
                    type="button"
                    (click)="inspectDiagnostics(g)"
                    [disabled]="!g.isCurrentlyActive || busyId() !== null"
                    class="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <i class="pi pi-search-plus text-xs" aria-hidden="true"></i>
                    <span>Chẩn đoán</span>
                  </button>
                </div>
              </article>
            }
          </div>

          <!-- Desktop Table (>=768px) -->
          <div class="hidden md:block overflow-x-auto">
            <table class="w-full text-left text-xs text-slate-600 dark:text-slate-300">
              <thead class="bg-slate-50 dark:bg-slate-800 text-xs font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th scope="col" class="py-3 px-3" [attr.aria-sort]="getGrantAriaSort('tenantName')">
                    <button type="button" (click)="toggleGrantSort('tenantName')" class="inline-flex items-center gap-1 font-bold uppercase cursor-pointer">
                      <span>Đối tác</span>
                      <i class="pi pi-sort-alt text-xs" aria-hidden="true"></i>
                    </button>
                  </th>
                  <th scope="col" class="py-3 px-3">Nhân sự hỗ trợ</th>
                  <th scope="col" class="py-3 px-3" [attr.aria-sort]="getGrantAriaSort('scope')">
                    <button type="button" (click)="toggleGrantSort('scope')" class="inline-flex items-center gap-1 font-bold uppercase cursor-pointer">
                      <span>Phạm vi</span>
                      <i class="pi pi-sort-alt text-xs" aria-hidden="true"></i>
                    </button>
                  </th>
                  <th scope="col" class="py-3 px-3">Lý do</th>
                  <th scope="col" class="py-3 px-3" [attr.aria-sort]="getGrantAriaSort('expiresAtUtc')">
                    <button type="button" (click)="toggleGrantSort('expiresAtUtc')" class="inline-flex items-center gap-1 font-bold uppercase cursor-pointer">
                      <span>Hết hạn (UTC+7)</span>
                      <i class="pi pi-sort-alt text-xs" aria-hidden="true"></i>
                    </button>
                  </th>
                  <th scope="col" class="py-3 px-3" [attr.aria-sort]="getGrantAriaSort('status')">
                    <button type="button" (click)="toggleGrantSort('status')" class="inline-flex items-center gap-1 font-bold uppercase cursor-pointer">
                      <span>Trạng thái</span>
                      <i class="pi pi-sort-alt text-xs" aria-hidden="true"></i>
                    </button>
                  </th>
                  <th scope="col" class="py-3 px-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (g of grantsPagination.items(); track g.id) {
                  <tr>
                    <td class="py-3 px-3 font-semibold text-slate-900 dark:text-slate-100">{{ g.tenantName }}</td>
                    <td class="py-3 px-3">{{ g.targetSupportEmail || g.targetSupportName }}</td>
                    <td class="py-3 px-3 font-mono font-bold text-indigo-700 dark:text-indigo-300">{{ g.scope }}</td>
                    <td class="py-3 px-3 max-w-xs truncate">{{ g.reason }}</td>
                    <td class="py-3 px-3 whitespace-nowrap font-mono tabular-nums">{{ g.expiresAtUtc | businessDateTime }}</td>
                    <td class="py-3 px-3">
                      <app-status-badge
                        [status]="g.status"
                        [customLabel]="g.status"
                        [color]="g.isCurrentlyActive ? 'emerald' : g.status === 'REVOKED' ? 'rose' : 'slate'"
                      />
                    </td>
                    <td class="py-3 px-3 text-right">
                      <button
                        type="button"
                        (click)="inspectDiagnostics(g)"
                        [disabled]="!g.isCurrentlyActive || busyId() !== null"
                        class="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <i class="pi pi-search-plus text-xs" aria-hidden="true"></i>
                        <span>Chẩn đoán</span>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (grantsPagination.total() > 10) {
            <app-pagination
              [totalCount]="grantsPagination.total()" [page]="grantsPagination.page()" [pageSize]="grantsPagination.size()"
              (pageChange)="grantsPagination.page.set($event)" (pageSizeChange)="grantsPagination.size.set($event)"
            />
          }
        }
      </section>
    </div>

    @if (returningBranch(); as branch) {
      <div class="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-900/60"
        role="dialog" aria-modal="true" aria-labelledby="review-title" cdkTrapFocus [cdkTrapFocusAutoCapture]="true">
        <form class="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-5 space-y-4 shadow-xl"
          (ngSubmit)="reviewBranch(branch, false)">
          <h3 id="review-title" class="font-bold break-words">
            {{ branch.reviewStatus === 'Pending' ? 'Yêu cầu bổ sung' : 'Thu hồi duyệt' }} · {{ branch.name }}
          </h3>
          @if (branch.isPublished) {
            <p class="text-sm">Cơ sở sẽ ngừng nhận đặt phòng trực tuyến. Các đơn đã xác nhận vẫn được giữ.</p>
          }
          <label class="block text-sm">
            Lý do gửi cho đối tác
            <textarea name="reason" [disabled]="busyId() !== null" required maxlength="500" rows="4" [ngModel]="reviewNote()" (ngModelChange)="reviewNote.set($event)"
              class="mt-2 block w-full p-3 text-sm rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)]"></textarea>
          </label>
          <div class="flex gap-2 justify-end">
            <button type="button" class="min-h-11 px-4 rounded-xl text-sm" [disabled]="busyId() !== null" (click)="returningBranch.set(null)">Hủy</button>
            <button type="submit" class="min-h-11 px-4 rounded-xl text-sm font-bold bg-indigo-600 text-white disabled:opacity-50"
              [disabled]="!reviewNote().trim() || busyId() !== null">{{ branch.reviewStatus === 'Pending' ? 'Gửi yêu cầu' : 'Thu hồi duyệt' }}</button>
          </div>
        </form>
      </div>
    }

    <!-- Diagnostic Snapshot Modal -->
    @if (diagnosticSnapshot(); as snap) {
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="diag-modal-title"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="diagnosticSnapshot.set(null)"
        (click)="diagnosticSnapshot.set(null)"
        class="fixed inset-0 z-[65] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      >
        <div
          (click)="$event.stopPropagation()"
          class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-2xl overflow-hidden"
        >
          <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
            <div>
              <h3 id="diag-modal-title" class="text-base font-bold">
                Thông tin chẩn đoán · {{ snap.tenantName }} ({{ snap.tenantCode }})
              </h3>
              <p class="text-xs text-slate-300 mt-0.5 tabular-nums">
                Phạm vi: {{ snap.scope }} &bull; Hết hạn: {{ snap.expiresAtUtc | businessDateTime }}
              </p>
            </div>
            <button
              type="button"
              aria-label="Đóng cửa sổ chẩn đoán"
              (click)="diagnosticSnapshot.set(null)"
              class="min-w-11 min-h-11 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <i class="pi pi-times" aria-hidden="true"></i>
            </button>
          </div>

          <div class="p-6 space-y-4">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center tabular-nums">
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div class="text-xs text-slate-500 dark:text-slate-400">Chi nhánh</div>
                <div class="text-xl font-bold text-slate-900 dark:text-slate-100">{{ snap.propertyCount }}</div>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div class="text-xs text-slate-500 dark:text-slate-400">Tổng phòng</div>
                <div class="text-xl font-bold text-slate-900 dark:text-slate-100">{{ snap.totalRooms }}</div>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div class="text-xs text-slate-500 dark:text-slate-400">Nhân sự Active</div>
                <div class="text-xl font-bold text-slate-900 dark:text-slate-100">{{ snap.activeStaffCount }}</div>
              </div>
              <div class="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800">
                <div class="text-xs text-indigo-700 dark:text-indigo-300">Số bản ghi hoạt động</div>
                <div class="text-xl font-bold text-indigo-900 dark:text-indigo-200">{{ snap.auditEntriesCount }}</div>
              </div>
            </div>

            <div class="space-y-2 max-h-60 overflow-y-auto">
              @for (br of snap.branches; track br.propertyId) {
                <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                  <div>
                    <div class="font-bold text-slate-900 dark:text-slate-100">{{ br.name }} ({{ br.code }})</div>
                    <div class="text-slate-500 dark:text-slate-400">{{ br.isPublished ? 'Đang mở bán' : 'Chưa mở bán' }}</div>
                  </div>
                  <div class="text-right font-mono tabular-nums">
                    <div>{{ br.roomCount }} phòng</div>
                    <div class="text-emerald-700 dark:text-emerald-400">{{ br.activeReservationsCount }} booking active</div>
                  </div>
                </div>
              }
            </div>
          </div>

          <div class="px-6 py-3 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex justify-end">
            <button
              type="button"
              (click)="diagnosticSnapshot.set(null)"
              class="min-h-11 px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class PlatformTenantsPage implements OnInit {
  private readonly governanceService = inject(PlatformGovernanceService);
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly tenants = signal<PlatformTenantDto[]>([]);
  readonly platformGrants = signal<SupportAccessGrantDto[]>([]);
  readonly diagnosticSnapshot = signal<SupportDiagnosticSnapshotDto | null>(null);
  readonly isLoading = signal(false);
  readonly busyId = signal<string | null>(null);

  readonly tenantLoadFailed = signal(false);
  readonly loadingGrants = signal(false);
  readonly grantsLoadFailed = signal(false);
  readonly tenantOrder = signal<'default' | 'pending' | 'name'>('default');
  readonly filtersActive = computed(() =>
    !!this.searchKeyword().trim() || this.statusFilter() !== 'ALL' || this.onlyPendingPublish()
  );

  readonly searchKeyword = signal('');
  readonly statusFilter = signal('ALL');
  readonly onlyPendingPublish = signal(false);

  readonly grantSortField = signal<GrantSortField>('expiresAtUtc');
  readonly grantSortDir = signal<'asc' | 'desc'>('desc');

  readonly activeCount = computed(() =>
    this.tenants().filter(t => t.statusName === 'Active').length
  );

  readonly pendingPublishCount = computed(() =>
    this.tenants().reduce(
      (sum, t) => sum + t.branches.filter(b => b.reviewStatus === 'Pending').length,
      0
    )
  );

  readonly totalSaasCollected = computed(() =>
    this.tenants().reduce((sum, t) => sum + (t.totalSaasPaid || 0), 0)
  );

  readonly activeGrantsCount = computed(() =>
    this.platformGrants().filter(g => g.isCurrentlyActive).length
  );

  readonly filteredTenants = computed(() => {
    const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
    const kw = normalize(this.searchKeyword().trim());
    const status = this.statusFilter();
    const pendingOnly = this.onlyPendingPublish();

    const candidates = pendingOnly
      ? this.tenants().map(t => ({ ...t, branches: t.branches.filter(b => b.reviewStatus === 'Pending') }))
      : this.tenants();
    const matches = candidates.filter(t => {
      if (status !== 'ALL' && t.statusName !== status) return false;
      if (pendingOnly && !t.branches.length) return false;
      if (kw) {
        const fields = [t.name, t.code, t.city, t.email, t.slug];
        if (!fields.some(field => field && normalize(field).includes(kw)) &&
            !t.branches.some(b =>
              [b.name, b.code, b.city].some(field => field && normalize(field).includes(kw)))) return false;
      }
      return true;
    });
    if (this.tenantOrder() === 'name') return matches.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    if (this.tenantOrder() === 'pending') {
      const counts = new Map(matches.map(t => [t.id, t.branches.filter(b => b.reviewStatus === 'Pending').length]));
      return matches.sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0));
    }
    return matches;
  });
  readonly pagination = localPagination(this.filteredTenants, () =>
    JSON.stringify([this.searchKeyword(), this.statusFilter(), this.onlyPendingPublish(), this.tenantOrder()]));

  readonly sortedPlatformGrants = computed(() => {
    const list = [...this.platformGrants()];
    const field = this.grantSortField();
    const dir = this.grantSortDir() === 'asc' ? 1 : -1;
    return list.sort((a, b) => {
      if (field === 'expiresAtUtc') {
        return ((new Date(a.expiresAtUtc).getTime() || 0) - (new Date(b.expiresAtUtc).getTime() || 0)) * dir;
      }
      return String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'vi') * dir;
    });
  });

  readonly grantsPagination = localPagination(this.sortedPlatformGrants, () =>
    JSON.stringify([this.grantSortField(), this.grantSortDir()]));

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.busyId() === null) this.returningBranch.set(null);
    if (this.diagnosticSnapshot()) {
      this.diagnosticSnapshot.set(null);
    }
  }

  toggleGrantSort(field: GrantSortField): void {
    if (this.grantSortField() === field) {
      this.grantSortDir.update(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.grantSortField.set(field);
      this.grantSortDir.set(field === 'expiresAtUtc' ? 'desc' : 'asc');
    }
  }

  getGrantAriaSort(field: GrantSortField): 'ascending' | 'descending' | 'none' {
    if (this.grantSortField() !== field) return 'none';
    return this.grantSortDir() === 'asc' ? 'ascending' : 'descending';
  }

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loadTenants();
    this.loadGrants();
  }

  loadTenants(): void {
    if (this.isLoading() || this.busyId() !== null) return;
    this.tenantLoadFailed.set(false);
    this.isLoading.set(true);
    this.governanceService
      .getPlatformTenants()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: list => {
          this.tenants.set(list || []);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.tenantLoadFailed.set(true);
        }
      });
  }

  loadGrants(): void {
    if (this.loadingGrants()) return;
    this.loadingGrants.set(true);
    this.grantsLoadFailed.set(false);
    this.governanceService
      .getPlatformSupportGrants()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: grants => {
          this.platformGrants.set(grants || []);
          this.loadingGrants.set(false);
        },
        error: () => {
          this.grantsLoadFailed.set(true);
          this.loadingGrants.set(false);
        }
      });
  }

  resetFilters(): void {
    this.searchKeyword.set('');
    this.statusFilter.set('ALL');
    this.onlyPendingPublish.set(false);
  }

  async toggleTenantStatus(tenant: PlatformTenantDto): Promise<void> {
    if (this.busyId() !== null || this.isLoading() || this.tenantLoadFailed() || this.returningBranch()) return;
    if (tenant.statusName !== 'Active' && tenant.statusName !== 'Suspended') return;
    this.busyId.set(tenant.id);
    const nextAction = tenant.statusName === 'Active' ? 'Tạm đình chỉ' : 'Kích hoạt lại';
    const confirmed = await this.alertService.confirmAction({
      title: `${nextAction} doanh nghiệp?`,
      text: `Bạn có chắc chắn muốn ${nextAction.toLowerCase()} doanh nghiệp "${tenant.name}"?`,
      confirmButtonText: nextAction,
      cancelButtonText: 'Hủy',
      icon: 'warning'
    }).catch(() => false);
    if (!confirmed || this.destroyRef.destroyed) {
      this.busyId.set(null);
      return;
    }
    this.governanceService
      .toggleTenantStatus(tenant.id, { reason: `${nextAction} từ Platform Portal` })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          this.tenants.update(list =>
            list.map(t =>
              t.id === tenant.id
                ? { ...t, status: res.status, statusName: res.statusName }
                : t
            )
          );
          this.busyId.set(null);
          this.alertService.success(`Đã cập nhật trạng thái Tenant "${tenant.name}" -> ${res.statusName}`);
        },
        error: err => {
          this.busyId.set(null);
          this.alertService.error(err?.error?.message || 'Không thể cập nhật trạng thái Tenant.');
        }
      });
  }

  readonly publicationLabel = publicationLabel;
  readonly returningBranch = signal<PlatformTenantBranchDto | null>(null);
  readonly reviewNote = signal('');

  requestReviewNote(branch: PlatformTenantBranchDto): void {
    if (this.busyId() !== null || this.isLoading() || this.tenantLoadFailed() || this.returningBranch()) return;
    if (branch.reviewStatus !== 'Pending' && branch.reviewStatus !== 'Approved') return;
    this.reviewNote.set('');
    this.returningBranch.set(branch);
  }

  async reviewBranch(branch: PlatformTenantBranchDto, approve: boolean): Promise<void> {
    if (this.busyId() !== null || this.isLoading() || this.tenantLoadFailed() || (approve && this.returningBranch())) return;
    if (branch.reviewStatus !== 'Pending' && (approve || branch.reviewStatus !== 'Approved')) return;
    const note = approve ? undefined : this.reviewNote().trim();
    if (!approve && (!note || note.length > 500 || this.returningBranch()?.id !== branch.id)) return;
    this.busyId.set(branch.id);
    if (approve) {
      const owner = this.tenants().find(t => t.branches.some(b => b.id === branch.id));
      const confirmed = await this.alertService.confirmAction({
        title: 'Duyệt hồ sơ chi nhánh?',
        text: `${owner?.name ?? ''} · ${branch.name}. Sau khi được duyệt, đối tác có thể tự mở bán. Thao tác này không thu tiền hoặc kích hoạt gói dịch vụ.`,
        confirmButtonText: 'Duyệt hồ sơ'
      }).catch(() => false);
      if (!confirmed || this.destroyRef.destroyed) {
        this.busyId.set(null);
        return;
      }
    }
    this.governanceService
      .approvePropertyPublish(branch.id, approve, note)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.returningBranch.set(null);
          this.busyId.set(null);
          this.loadTenants();
          this.alertService.success(approve
            ? 'Đã duyệt hồ sơ. Đối tác có thể chủ động mở bán.'
            : 'Đã gửi lý do cho đối tác. Cơ sở cần được duyệt lại.');
        },
        error: err => {
          this.busyId.set(null);
          this.alertService.error(err?.error?.detail || err?.error?.message || 'Không thể cập nhật hồ sơ chi nhánh.');
        }
      });
  }

  inspectDiagnostics(grant: SupportAccessGrantDto): void {
    if (!grant.isCurrentlyActive || this.busyId() !== null) return;
    this.busyId.set(grant.id);
    this.governanceService
      .accessSupportDiagnostics(grant.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: snap => {
          this.busyId.set(null);
          this.diagnosticSnapshot.set(snap);
        },
        error: err => {
          this.busyId.set(null);
          this.alertService.error(err?.error?.message || 'Không thể truy cập dữ liệu chẩn đoán.');
        }
      });
  }
}
