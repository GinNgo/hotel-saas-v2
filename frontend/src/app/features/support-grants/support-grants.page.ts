import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { ListControlsComponent, ListSortHeaderComponent } from '../../shared/components/list-controls/list-controls.component';
import { LocalListService } from '../../core/services/list-query.service';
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
import { I18nService } from '../../core/i18n';
import { FormsModule } from '@angular/forms';
import { A11yModule } from '@angular/cdk/a11y';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import {
  SearchableSelectComponent,
  SearchableSelectItem
} from '../../shared/components/searchable-select/searchable-select.component';
import { BusinessDateTimePipe } from '../../shared/pipes/business-date.pipe';
import {
  PlatformGovernanceService,
  SupportAccessGrantDto,
  SupportAuditLogDto,
  SupportUserOptionDto
} from '../../core/services/platform-governance.service';
import { AlertService } from '../../core/services/alert.service';

@Component({
  selector: 'app-support-grants-page',
  standalone: true,
  imports: [
    ListSortHeaderComponent,
    PaginationComponent,
    ListControlsComponent,
    CommonModule,
    FormsModule,
    A11yModule,
    PageHeaderComponent,
    StatCardComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    SearchableSelectComponent,
    BusinessDateTimePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6 max-w-7xl mx-auto pb-12">
      <app-page-header
        [title]="locale() === 'en' ? 'Temporary support access' : 'Quyền hỗ trợ tạm thời'"
        [subtitle]="locale() === 'en' ? 'Grant access for 15 minutes to 72 hours. Review the access log or revoke access at any time.' : 'Cấp quyền cho kỹ thuật viên từ 15 phút đến 72 giờ. Bạn có thể xem nhật ký truy cập và thu hồi quyền bất cứ lúc nào.'"
      >
        <button
          type="button"
          (click)="loadAll()"
          class="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
        >
          <i class="pi pi-refresh" [class.animate-spin]="isLoading()" aria-hidden="true"></i>
          <span>Làm mới</span>
        </button>
        <button
          type="button"
          (click)="openCreateModal()"
          class="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs cursor-pointer"
        >
          <i class="pi pi-key" aria-hidden="true"></i>
          <span>{{ locale() === 'en' ? 'Grant access' : 'Cấp quyền hỗ trợ' }}</span>
        </button>
      </app-page-header>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <app-stat-card title="Quyền đang hiệu lực" [value]="activeCount()" variant="emerald">
          <i icon class="pi pi-shield text-lg" aria-hidden="true"></i>
        </app-stat-card>
        <app-stat-card title="Đã thu hồi / Hết hạn" [value]="inactiveCount()" variant="slate">
          <i icon class="pi pi-history text-lg" aria-hidden="true"></i>
        </app-stat-card>
        <app-stat-card [title]="locale() === 'en' ? 'Log entries' : 'Sự kiện đã ghi nhận'" [value]="auditLogs().length" variant="indigo">
          <i icon class="pi pi-list-check text-lg" aria-hidden="true"></i>
        </app-stat-card>
      </div>

      <!-- Grants List -->
      <section class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/80 overflow-hidden shadow-2xs">
        <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
          <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">{{ locale() === 'en' ? 'Access grants' : 'Danh sách quyền hỗ trợ' }}</h2>
          <span class="text-xs text-slate-500 dark:text-slate-400">{{ locale() === 'en' ? 'Only the owner can grant or revoke access.' : 'Chỉ chủ sở hữu có thể cấp hoặc thu hồi quyền.' }}</span>
        </div>

        @if (isLoading()) {
          <div class="p-10 text-center text-slate-500 dark:text-slate-400">
            <i class="pi pi-spin pi-spinner text-2xl text-emerald-600 mb-2" aria-hidden="true"></i>
            <p class="text-sm">Đang tải danh sách quyền hỗ trợ...</p>
          </div>

        } @else {
          <div class="flex flex-wrap gap-2 px-4 pt-3">
            <select aria-label="Trạng thái quyền hỗ trợ" [ngModel]="grantStatus()" (ngModelChange)="grantStatus.set($event)"
              class="min-h-11 rounded-lg border border-slate-200 bg-transparent px-3 text-sm dark:border-slate-700">
              <option value="">Mọi trạng thái</option>
              <option value="ACTIVE">Đang hiệu lực</option>
              <option value="REVOKED">Đã thu hồi</option>
              <option value="EXPIRED">Đã hết hạn</option>
            </select>
            <select aria-label="Phạm vi quyền hỗ trợ" [ngModel]="grantScope()" (ngModelChange)="grantScope.set($event)"
              class="min-h-11 rounded-lg border border-slate-200 bg-transparent px-3 text-sm dark:border-slate-700">
              <option value="">Mọi phạm vi</option>
              <option value="READ_ONLY">{{ scopeLabel('READ_ONLY') }}</option>
              <option value="DIAGNOSTIC">{{ scopeLabel('DIAGNOSTIC') }}</option>
            </select>
          </div>
          <app-list-controls [list]="grantList" [live]="true" placeholder="Nhân viên, lý do" />
          @if (grants().length && !grantList.count()) {
            <p class="px-4 py-3 text-sm" role="status">Không có quyền hỗ trợ phù hợp.</p>
          } @else if (grants().length === 0) {
          <app-empty-state
            iconClass="pi pi-shield"
            [title]="locale() === 'en' ? 'No access granted yet' : 'Chưa cấp quyền hỗ trợ'"
            [description]="locale() === 'en' ? 'Grant access only when a technician needs to investigate an issue.' : 'Chỉ cấp quyền truy cập khi cần kỹ thuật viên kiểm tra sự cố.'"
            [actionLabel]="locale() === 'en' ? 'Grant access' : 'Cấp quyền hỗ trợ'"
            actionIcon="pi pi-plus"
            (actionClick)="openCreateModal()"
          />
        } @else {
          <div class="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            @for (g of grantList.rows(); track g.id) {
              <article class="p-4 space-y-2 text-xs">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="font-bold text-slate-900 dark:text-slate-100">{{ g.targetSupportName }}</div>
                    <div class="text-slate-500 dark:text-slate-400">{{ g.targetSupportEmail }}</div>
                  </div>
                  <app-status-badge
                    [status]="g.status"
                    [customLabel]="grantLabel(g)"
                    [color]="g.isCurrentlyActive ? 'emerald' : g.status === 'REVOKED' ? 'rose' : 'slate'"
                  />
                </div>
                <div class="font-mono font-bold text-indigo-700 dark:text-indigo-300">{{ scopeLabel(g.scope) }}</div>
                <div class="text-slate-600 dark:text-slate-300">{{ g.reason }}</div>
                <div class="flex items-center justify-between pt-1">
                  <span class="font-mono tabular-nums text-slate-500">{{ g.expiresAtUtc | businessDateTime }}</span>
                  @if (g.isCurrentlyActive) {
                    <button
                      type="button"
                      (click)="revokeGrant(g)"
                      [disabled]="revokingId() === g.id"
                      class="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <i class="pi pi-ban text-xs" aria-hidden="true"></i>
                      <span>Thu hồi ngay</span>
                    </button>
                  }
                </div>
              </article>
            }
          </div>

          <div class="hidden md:block overflow-x-auto">
            <table class="w-full text-left text-sm text-slate-600 dark:text-slate-300">
              <thead class="bg-slate-50 dark:bg-slate-800 text-xs font-bold uppercase text-slate-500 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th [appListSort]="grantList" field="targetSupportEmail" class="py-0 px-4">Nhân sự hỗ trợ</th>
                  <th [appListSort]="grantList" field="scope" class="py-0 px-4">Phạm vi</th>
                  <th scope="col" class="py-3.5 px-4">Lý do cấp phép</th>
                  <th [appListSort]="grantList" field="expiresAtUtc" class="py-0 px-4">Hết hạn (UTC+7)</th>
                  <th [appListSort]="grantList" field="status" class="py-0 px-4">Trạng thái</th>
                  <th scope="col" class="py-3.5 px-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (g of grantList.rows(); track g.id) {
                  <tr>
                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-slate-900 dark:text-slate-100">{{ g.targetSupportName }}</div>
                      <div class="text-xs text-slate-500 dark:text-slate-400">{{ g.targetSupportEmail }}</div>
                    </td>
                    <td class="py-3.5 px-4 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">{{ scopeLabel(g.scope) }}</td>
                    <td class="py-3.5 px-4 text-xs max-w-xs">{{ g.reason }}</td>
                    <td class="py-3.5 px-4 text-xs whitespace-nowrap font-mono tabular-nums">{{ g.expiresAtUtc | businessDateTime }}</td>
                    <td class="py-3.5 px-4">
                      <app-status-badge
                        [status]="g.status"
                        [customLabel]="grantLabel(g)"
                        [color]="g.isCurrentlyActive ? 'emerald' : g.status === 'REVOKED' ? 'rose' : 'slate'"
                      />
                    </td>
                    <td class="py-3.5 px-4 text-right">
                      @if (g.isCurrentlyActive) {
                        <button
                          type="button"
                          (click)="revokeGrant(g)"
                          [disabled]="revokingId() === g.id"
                          class="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          <i class="pi pi-ban text-xs" aria-hidden="true"></i>
                          <span>Thu hồi ngay</span>
                        </button>
                      } @else {
                        <span class="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {{ g.revokedAtUtc ? 'Thu hồi lúc ' + (g.revokedAtUtc | businessDateTime) : 'Hết hiệu lực' }}
                        </span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pagination [page]="grantList.current()" [pageSize]="grantList.pageSize()" [totalCount]="grantList.count()"
          (pageChange)="grantList.page.set($event)" (pageSizeChange)="grantList.resize($event)" />
        }
        }
      </section>

      <!-- Support Audit Log Trail -->
      <section class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/80 overflow-hidden shadow-2xs">
        <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">Nhật ký hoạt động hỗ trợ</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Tìm kiếm trong tối đa 100 hoạt động hỗ trợ gần nhất.</p>
        </div>

        <app-list-controls [list]="auditList" [live]="true" placeholder="Người dùng, thao tác, IP" />
        @if (auditList.count() === 0) {
          <p class="p-8 text-center text-xs text-slate-500 dark:text-slate-400">{{ auditList.search() ? 'Không có kết quả phù hợp.' : 'Chưa có sự kiện nào được ghi nhận.' }}</p>
        } @else {
          <div class="overflow-x-auto" role="region" aria-label="Lịch sử ủy quyền hỗ trợ" tabindex="0">
            <table class="w-full text-left text-xs text-slate-600 dark:text-slate-300">
              <thead class="bg-slate-50 dark:bg-slate-800 text-xs font-bold uppercase text-slate-500 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th [appListSort]="auditList" field="createdAtUtc" class="py-0 px-4">Thời gian (UTC+7)</th>
                  <th [appListSort]="auditList" field="action" class="py-0 px-4">Hành động</th>
                  <th [appListSort]="auditList" field="actorEmail" class="py-0 px-4">Người thực hiện</th>
                  <th scope="col" class="py-3 px-4">{{ locale() === 'en' ? 'Resource path' : 'Đường dẫn truy cập' }}</th>
                  <th scope="col" class="py-3 px-4">{{ locale() === 'en' ? 'IP address' : 'Địa chỉ IP' }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (log of auditList.rows(); track log.id) {
                  <tr>
                    <td class="py-3 px-4 whitespace-nowrap font-mono tabular-nums">{{ log.createdAtUtc | businessDateTime }}</td>
                    <td class="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">{{ log.action }}</td>
                    <td class="py-3 px-4">{{ log.actorEmail || log.actorUserId }}</td>
                    <td class="py-3 px-4 font-mono text-indigo-700 dark:text-indigo-300">{{ log.resourcePath }}</td>
                    <td class="py-3 px-4 font-mono tabular-nums">{{ log.ipAddress || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        <app-pagination [page]="auditList.current()" [pageSize]="auditList.pageSize()" [totalCount]="auditList.count()"
          (pageChange)="auditList.page.set($event)" (pageSizeChange)="auditList.resize($event)" />
      </section>
    </div>

    <!-- Create Grant Modal -->
    @if (showCreateModal()) {
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="grant-modal-title"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="showCreateModal.set(false)"
        (click)="showCreateModal.set(false)"
        class="fixed inset-0 z-[65] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      >
        <div
          (click)="$event.stopPropagation()"
          class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg max-h-full overflow-y-auto overscroll-contain"
        >
          <div class="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <h2 id="grant-modal-title" class="text-base font-bold text-slate-900 dark:text-slate-100">
              {{ locale() === 'en' ? 'Grant temporary access' : 'Cấp quyền hỗ trợ tạm thời' }}
            </h2>
            <button
              type="button"
              aria-label="Đóng cửa sổ cấp quyền hỗ trợ"
              (click)="showCreateModal.set(false)"
              class="min-w-11 min-h-11 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <i class="pi pi-times" aria-hidden="true"></i>
            </button>
          </div>

          <div class="p-6 space-y-4">
            <div>
              <label for="support-user-select" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {{ locale() === 'en' ? 'Technician' : 'Kỹ thuật viên' }} *
              </label>
              <app-searchable-select
                controlId="support-user-select"
                label="Nhân sự hỗ trợ"
                [items]="supportUserItems()"
                [(ngModel)]="selectedSupportUserId"
                placeholder="Chọn kỹ thuật viên hỗ trợ..."
                searchPlaceholder="Tìm theo tên hoặc email..."
              />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="grant-scope" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phạm vi truy cập *</label>
                <select
                  id="grant-scope"
                  [(ngModel)]="selectedScope"
                  class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="READ_ONLY">{{ scopeLabel('READ_ONLY') }}</option>
                  <option value="DIAGNOSTIC">{{ scopeLabel('DIAGNOSTIC') }}</option>
                </select>
              </div>

              <div>
                <label for="grant-duration" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Thời hạn hiệu lực *</label>
                <select
                  id="grant-duration"
                  [(ngModel)]="durationMinutes"
                  class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option [ngValue]="15">{{ locale() === 'en' ? '15 minutes' : '15 phút' }}</option>
                  <option [ngValue]="30">{{ locale() === 'en' ? '30 minutes' : '30 phút' }}</option>
                  <option [ngValue]="120">{{ locale() === 'en' ? '2 hours' : '2 giờ' }}</option>
                  <option [ngValue]="480">{{ locale() === 'en' ? '8 hours' : '8 giờ' }}</option>
                  <option [ngValue]="1440">{{ locale() === 'en' ? '24 hours' : '24 giờ' }}</option>
                  <option [ngValue]="4320">{{ locale() === 'en' ? '72 hours (maximum)' : '72 giờ (tối đa)' }}</option>
                </select>
              </div>
            </div>

            <div>
              <label for="grant-reason" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Lý do cấp phép *</label>
              <textarea
                id="grant-reason"
                rows="3"
                [(ngModel)]="grantReason"
                [placeholder]="locale() === 'en' ? 'Example: Investigate a missing payment at branch 1' : 'Ví dụ: Kiểm tra giao dịch chưa ghi nhận tại chi nhánh 1'"
                class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              ></textarea>
            </div>
          </div>

          <div class="px-6 py-4 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
            <button
              type="button"
              (click)="showCreateModal.set(false)"
              class="min-h-11 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              (click)="submitGrant()"
              [disabled]="isSaving()"
              class="min-h-11 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {{ isSaving() ? 'Đang cấp quyền...' : 'Xác nhận cấp quyền' }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class SupportGrantsPage implements OnInit {
  protected readonly locale = inject(I18nService).locale;
  private readonly governanceService = inject(PlatformGovernanceService);
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly grants = signal<SupportAccessGrantDto[]>([]);
  readonly grantStatus = signal('');
  readonly grantScope = signal('');
  private readonly matchingGrants = computed(() => {
    const status = this.grantStatus();
    const scope = this.grantScope();
    return this.grants().filter(grant =>
      (!scope || grant.scope === scope) && (!status || this.effectiveStatus(grant) === status)
    );
  });

  private effectiveStatus(grant: SupportAccessGrantDto): 'ACTIVE' | 'REVOKED' | 'EXPIRED' {
    return grant.isCurrentlyActive ? 'ACTIVE' : grant.status === 'REVOKED' ? 'REVOKED' : 'EXPIRED';
  }

  grantLabel(grant: SupportAccessGrantDto): string {
    const status = this.effectiveStatus(grant);
    return status === 'ACTIVE' ? 'Đang hiệu lực' : status === 'REVOKED' ? 'Đã thu hồi' : 'Đã hết hạn';
  }

  readonly grantList = new LocalListService(this.matchingGrants, [
    { key: 'targetSupportEmail', label: 'Email hỗ trợ', value: row => row.targetSupportEmail },
    { key: 'scope', label: 'Phạm vi', value: row => row.scope },
    { key: 'status', label: 'Trạng thái', value: row => this.grantLabel(row) },
    { key: 'expiresAtUtc', label: 'Hết hạn', value: row => row.expiresAtUtc },
  ],
    row => [row.targetSupportEmail, row.targetSupportName, row.reason, row.scope, this.scopeLabel(row.scope), this.grantLabel(row)].join(' '),
    () => [this.grantStatus(), this.grantScope()]);
  readonly auditLogs = signal<SupportAuditLogDto[]>([]);
  readonly auditList = new LocalListService(this.auditLogs, [
    { key: 'actorEmail', label: 'Người thực hiện', value: row => row.actorEmail || row.actorUserId },
    { key: 'action', label: 'Thao tác', value: row => row.action },
    { key: 'createdAtUtc', label: 'Thời gian', value: row => row.createdAtUtc },
  ],
    row => [row.actorEmail || row.actorUserId, row.action, row.resourcePath, row.ipAddress].join(' '));
  readonly supportUsers = signal<SupportUserOptionDto[]>([]);

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly revokingId = signal<string | null>(null);
  readonly showCreateModal = signal(false);

  selectedSupportUserId = '';
  selectedScope: 'READ_ONLY' | 'DIAGNOSTIC' = 'DIAGNOSTIC';
  durationMinutes = 120;
  grantReason = '';

  readonly activeCount = computed(() => this.grants().filter(g => g.isCurrentlyActive).length);
  readonly inactiveCount = computed(() => this.grants().filter(g => !g.isCurrentlyActive).length);
  readonly supportUserItems = computed<SearchableSelectItem[]>(() =>
    this.supportUsers().map(u => ({
      value: u.userId,
      label: u.fullName || u.email,
      subLabel: u.email,
      badge: 'Support'
    }))
  );

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.showCreateModal() && !this.isSaving()) {
      this.showCreateModal.set(false);
    }
  }

  protected scopeLabel(scope: string): string {
    if (scope === 'READ_ONLY') return this.locale() === 'en' ? 'View overview only' : 'Chỉ xem tổng quan';
    if (scope === 'DIAGNOSTIC') return this.locale() === 'en' ? 'Technical diagnostics' : 'Chẩn đoán kỹ thuật';
    return scope;
  }

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.isLoading.set(true);
    this.grantList.latest(this.governanceService.getTenantSupportGrants())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: list => {
          this.grants.set(list || []);
          this.isLoading.set(false);
        },
        error: err => {
          this.isLoading.set(false);
          this.alertService.error(err?.error?.message || 'Không thể tải danh sách quyền hỗ trợ.');
        }
      });

    this.auditList.latest(this.governanceService.getTenantSupportAuditLogs())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: logs => this.auditLogs.set(logs || []),
        error: () => {}
      });

    this.governanceService
      .getAvailableSupportUsers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: users => this.supportUsers.set(users || []),
        error: () => {}
      });
  }

  openCreateModal(): void {
    if (!this.selectedSupportUserId && this.supportUsers().length > 0) {
      this.selectedSupportUserId = this.supportUsers()[0].userId;
    }
    this.selectedScope = 'DIAGNOSTIC';
    this.durationMinutes = 120;
    this.grantReason = '';
    this.showCreateModal.set(true);
  }

  submitGrant(): void {
    if (!this.selectedSupportUserId) {
      this.alertService.error('Vui lòng chọn nhân sự hỗ trợ nền tảng.');
      return;
    }
    if (this.grantReason.trim().length < 5) {
      this.alertService.error('Vui lòng nhập lý do tối thiểu 5 ký tự.');
      return;
    }

    const expiresAtUtc = new Date(Date.now() + this.durationMinutes * 60_000).toISOString();
    this.isSaving.set(true);
    this.governanceService
      .createSupportGrant({
        targetSupportUserId: this.selectedSupportUserId,
        scope: this.selectedScope,
        reason: this.grantReason.trim(),
        expiresAtUtc
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showCreateModal.set(false);
          this.alertService.success('Đã cấp quyền hỗ trợ tạm thời và ghi vào nhật ký hoạt động.');
          this.loadAll();
        },
        error: err => {
          this.isSaving.set(false);
          this.alertService.error(err?.error?.message || 'Không thể cấp quyền hỗ trợ.');
        }
      });
  }

  async revokeGrant(grant: SupportAccessGrantDto): Promise<void> {
    const confirmed = await this.alertService.confirmDelete({
      title: 'Thu hồi quyền hỗ trợ?',
      text: `Thu hồi quyền hỗ trợ của "${grant.targetSupportEmail || grant.targetSupportName}" ngay lập tức?`,
      confirmButtonText: 'Thu hồi ngay',
      cancelButtonText: 'Hủy'
    });
    if (!confirmed) {
      return;
    }
    this.revokingId.set(grant.id);
    this.governanceService
      .revokeSupportGrant(grant.id, 'Thu hồi chủ động từ cổng quản trị Owner')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.revokingId.set(null);
          this.alertService.success('Đã thu hồi quyền hỗ trợ kỹ thuật.');
          this.loadAll();
        },
        error: err => {
          this.revokingId.set(null);
          this.alertService.error(err?.error?.message || 'Không thể thu hồi quyền hỗ trợ.');
        }
      });
  }
}
