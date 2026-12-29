import { actionError, closeEditor, confirmedAction } from '../../shared/confirmed-action';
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
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { BusinessDateTimePipe } from '../../shared/pipes/business-date.pipe';
import {
  SaveSystemBannerRequest,
  SystemBannerDto,
  SystemBannerService
} from '../../core/services/system-banner.service';
import { AlertService } from '../../core/services/alert.service';
import { I18nService, TranslatePipe } from '../../core/i18n';
import { AdminList, AdminListControlsComponent } from '../admin-list-controls';

@Component({
  selector: 'app-admin-banners-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
    PageHeaderComponent,
    StatCardComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    BusinessDateTimePipe,
    AdminListControlsComponent,
    TranslatePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-12">
      <app-page-header
        [title]="'adminBanners.title' | t"
        [subtitle]="'adminBanners.subtitle' | t"
      >
        <button
          type="button"
          (click)="loadBanners()" [disabled]="busy()"
          class="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
        >
          <i class="pi pi-refresh" [class.animate-spin]="isLoading()" aria-hidden="true"></i>
          <span>{{ 'common.refresh' | t }}</span>
        </button>
        <button
          type="button"
          (click)="openCreateModal()" [disabled]="busy()"
          class="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs cursor-pointer"
        >
          <i class="pi pi-plus" aria-hidden="true"></i>
          <span>{{ 'adminBanners.createBanner' | t }}</span>
        </button>
      </app-page-header>

      @if (!isLoading() && !loadFailed()) {
        <div class="grid grid-cols-3 gap-2 sm:gap-4">
          <app-stat-card class="adaptive [overflow-wrap:anywhere]" [title]="'adminBanners.totalBanners' | t" [value]="banners().length" variant="indigo">
            <i icon class="pi pi-megaphone text-lg" aria-hidden="true"></i>
          </app-stat-card>
          <app-stat-card class="adaptive [overflow-wrap:anywhere]" [title]="'adminBanners.activeBanners' | t" [value]="activeCount()" variant="emerald">
            <i icon class="pi pi-check-circle text-lg" aria-hidden="true"></i>
          </app-stat-card>
          <app-stat-card class="adaptive [overflow-wrap:anywhere]" [title]="'adminBanners.targetedBanners' | t" [value]="targetedCount()" variant="amber">
            <i icon class="pi pi-bullseye text-lg" aria-hidden="true"></i>
          </app-stat-card>
        </div>
      }

      @if (isLoading()) {
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-12 text-center text-slate-500 dark:text-slate-400">
          <i class="pi pi-spin pi-spinner text-2xl text-indigo-600 mb-2" aria-hidden="true"></i>
          <p role="status" class="text-sm">{{ 'common.loading' | t }}</p>
        </div>
      } @else if (loadFailed()) {
        <div role="alert" class="flex items-center justify-between gap-4 p-4 border rounded-xl">
          <span>{{ 'adminBanners.title' | t }} · {{ 'common.error' | t }}</span>
          <button type="button" class="min-h-11 px-4 font-semibold" (click)="loadBanners()">{{ 'common.retry' | t }}</button>
        </div>
      } @else if (banners().length === 0) {
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700">
          <app-empty-state
            iconClass="pi pi-megaphone"
            [title]="'adminBanners.emptyTitle' | t"
            [description]="vi() ? 'Tạo banner đầu tiên để thông báo bảo trì hệ thống hoặc giới thiệu gói dịch vụ.' : 'Create a banner to announce system maintenance or promote a subscription plan.'"
            [actionLabel]="'adminBanners.createBanner' | t"
            actionIcon="pi pi-plus"
            (actionClick)="openCreateModal()"
          />
        </div>
      } @else {
        <app-admin-list-controls [controls]="list"
          [placeholder]="vi() ? 'Tiêu đề, gói, liên kết' : 'Search title, plan code, link'" />
        @if (list.rows().length === 0) {
          <app-empty-state [title]="'common.noResults' | t" description=""
            [actionLabel]="'common.clear' | t" (actionClick)="list.reset()" />
        } @else {
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/80 overflow-hidden shadow-2xs">
          <!-- Cards for narrow layouts -->
          <div class="xl:hidden divide-y divide-slate-100 dark:divide-slate-800">
            @for (b of list.rows(); track b.id) {
              <article class="p-4 space-y-3 text-xs">
                <div class="flex items-start gap-3">
                  <img
                    [src]="b.imageUrl"
                    [alt]="b.title"
                    width="48"
                    height="48"
                    loading="lazy"
                    class="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                  />
                  <div class="min-w-0 flex-1">
                    <div class="font-bold text-sm text-slate-900 dark:text-slate-100">{{ b.title }}</div>
                    <div class="text-indigo-600 dark:text-indigo-400 truncate">{{ b.targetPlanCode || 'TẤT CẢ' }}</div>
                  </div>
                  <app-status-badge [status]="b.isActive" type="boolean" />
                </div>
                <div class="text-slate-500 dark:text-slate-400 tabular-nums">
                  Từ: {{ b.validFromUtc ? (b.validFromUtc | businessDateTime) : 'Ngay lập tức' }}
                  &bull; Đến: {{ b.validToUtc ? (b.validToUtc | businessDateTime) : 'Không giới hạn' }}
                </div>
                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    (click)="toggleBannerActive(b)" [disabled]="busy()"
                    class="min-h-11 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {{ b.isActive ? 'Tạm ẩn' : 'Bật lại' }}
                  </button>
                  <button
                    type="button"
                    (click)="openEditModal(b)" [disabled]="busy()"
                    [attr.aria-label]="'Chỉnh sửa banner ' + b.title"
                    class="min-h-11 min-w-11 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer"
                  >
                    <i class="pi pi-pencil" aria-hidden="true"></i>
                  </button>
                  <button
                    type="button"
                    (click)="deleteBanner(b)" [disabled]="busy()"
                    [attr.aria-label]="'Xóa banner ' + b.title"
                    class="min-h-11 min-w-11 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                  >
                    <i class="pi pi-trash" aria-hidden="true"></i>
                  </button>
                </div>
              </article>
            }
          </div>

          <!-- Desktop table -->
          <div class="hidden xl:block overflow-x-auto">
            <table class="w-full table-fixed [overflow-wrap:anywhere] text-left text-sm text-slate-600 dark:text-slate-300">
              <colgroup>
                <col class="w-[25%]" />
                <col class="w-[13%]" />
                <col class="w-[14%]" />
                <col class="w-[14%]" />
                <col class="w-[14%]" />
                <col class="w-[20%]" />
              </colgroup>
              <thead class="bg-slate-50 dark:bg-slate-800 text-xs font-bold uppercase text-slate-500 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  @for (field of list.fields; track field.key) {
                    <th scope="col" class="px-2 py-1" [attr.aria-sort]="list.ariaSort(field.key)">
                      <button type="button" class="inline-flex items-center gap-2 min-h-11 text-left uppercase cursor-pointer"
                        (click)="list.sortBy(field.key)">
                        {{ field.label | t }}
                        <i aria-hidden="true" [class]="list.sortKey() !== field.key ? 'pi pi-sort-alt'
                          : list.descending() ? 'pi pi-sort-amount-down' : 'pi pi-sort-amount-up-alt'"></i>
                      </button>
                    </th>
                  }
                  <th scope="col" class="py-3.5 px-2 text-right">{{ 'common.actions' | t }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (b of list.rows(); track b.id) {
                  <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td class="py-3.5 px-2">
                      <div class="flex items-center gap-3">
                        <img
                          [src]="b.imageUrl"
                          [alt]="b.title"
                          width="48"
                          height="48"
                          loading="lazy"
                          class="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                        />
                        <div class="min-w-0">
                          <div class="font-bold text-slate-900 dark:text-slate-100 truncate">{{ b.title }}</div>
                          @if (b.targetUrl) {
                            <div class="text-xs text-indigo-600 dark:text-indigo-400 truncate">{{ b.targetUrl }}</div>
                          }
                        </div>
                      </div>
                    </td>
                    <td class="py-3.5 px-2">
                      <span class="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800">
                        {{ b.targetPlanCode || 'TẤT CẢ' }}
                      </span>
                    </td>
                    <td class="py-3.5 px-2 text-xs tabular-nums">
                      {{ b.validFromUtc ? (b.validFromUtc | businessDateTime) : (vi() ? 'Ngay lập tức' : 'Immediately') }}
                    </td>
                    <td class="py-3.5 px-2 text-xs tabular-nums">
                      {{ b.validToUtc ? (b.validToUtc | businessDateTime) : (vi() ? 'Không giới hạn' : 'No end date') }}
                    </td>
                    <td class="py-3.5 px-2">
                      <app-status-badge [status]="b.isActive" type="boolean" />
                    </td>
                    <td class="py-3.5 px-2 text-right">
                      <div class="inline-flex flex-wrap justify-end items-center gap-2">
                        <button
                          type="button"
                          (click)="toggleBannerActive(b)" [disabled]="busy()"
                          class="min-h-11 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {{ b.isActive ? 'Tạm ẩn' : 'Bật lại' }}
                        </button>
                        <button
                          type="button"
                          (click)="openEditModal(b)" [disabled]="busy()"
                          [attr.aria-label]="'Chỉnh sửa banner ' + b.title"
                          class="min-h-11 min-w-11 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 text-xs font-semibold cursor-pointer"
                        >
                          <i class="pi pi-pencil" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          (click)="deleteBanner(b)" [disabled]="busy()"
                          [attr.aria-label]="'Xóa banner ' + b.title"
                          class="min-h-11 min-w-11 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-semibold cursor-pointer"
                        >
                          <i class="pi pi-trash" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
        }
      }
    </div>

    @if (showModal()) {
      <div
        role="dialog"
        aria-modal="true"
        [attr.aria-busy]="isSaving()"
        aria-labelledby="banner-modal-title"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (click)="closeModal()"
        class="fixed inset-0 z-[65] !m-0 flex flex-col items-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto overscroll-contain"
      >
        <div
          (click)="$event.stopPropagation()" [attr.inert]="isSaving() ? '' : null"
          class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-xl shrink-0 overflow-hidden my-auto"
        >
          <div class="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <h2 id="banner-modal-title" class="text-base font-bold text-slate-900 dark:text-slate-100">
              {{ (editingId() ? 'adminBanners.editBanner' : 'adminBanners.createBanner') | t }}
            </h2>
            <button
              type="button"
              aria-label="Đóng cửa sổ banner"
              (click)="closeModal()" [disabled]="busy()"
              class="min-w-11 min-h-11 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <i class="pi pi-times" aria-hidden="true"></i>
            </button>
          </div>

          <div class="p-6 space-y-4">
            <div>
              <label for="banner-title" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tiêu đề thông báo *</label>
              <input
                id="banner-title"
                type="text"
                [(ngModel)]="formTitle"
                placeholder="Ví dụ thông báo lịch bảo trì"
                class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label for="banner-img" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">URL hình ảnh (HTTP/HTTPS hoặc /assets/...) *</label>
              <input
                id="banner-img"
                type="url"
                [(ngModel)]="formImageUrl"
                placeholder="https://cdn.example.com/banner.png"
                class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="banner-target-url" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Đường dẫn đích (tùy chọn)</label>
                <input
                  id="banner-target-url"
                  type="text"
                  [(ngModel)]="formTargetUrl"
                  placeholder="/subscriptions"
                  class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label for="banner-plan" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Nhắm gói mục tiêu</label>
                <select
                  id="banner-plan"
                  [(ngModel)]="formTargetPlanCode"
                  class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="">Tất cả gói (Global)</option>
                  <option value="STARTER">STARTER (Upsell)</option>
                  <option value="PRO">PRO</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="banner-from" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Hiệu lực từ (giờ địa phương)</label>
                <input
                  id="banner-from"
                  type="datetime-local"
                  [(ngModel)]="formValidFromLocal"
                  class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label for="banner-to" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Đến hết (giờ địa phương)</label>
                <input
                  id="banner-to"
                  type="datetime-local"
                  [(ngModel)]="formValidToLocal"
                  class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <label class="inline-flex items-center gap-2 min-h-11 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" [(ngModel)]="formIsActive" class="w-4 h-4 accent-indigo-600 rounded" />
              <span>Kích hoạt hiển thị ngay</span>
            </label>
          </div>

          <div class="px-6 py-4 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
            <button
              type="button"
              (click)="closeModal()" [disabled]="busy()"
              class="min-h-11 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              (click)="saveBanner()"
              [disabled]="busy()"
              class="min-h-11 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {{ isSaving() ? 'Đang lưu...' : 'Lưu banner' }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class AdminBannersPage implements OnInit {
  private readonly bannerService = inject(SystemBannerService);
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly banners = signal<SystemBannerDto[]>([]);
  readonly vi = inject(I18nService).isVietnamese;
  readonly list = new AdminList<SystemBannerDto>(this.banners, [
    { key: 'title', label: 'adminBanners.bannerTitle', value: b => b.title },
    { key: 'targetPlanCode', label: 'adminBanners.targetScope', value: b => b.targetPlanCode || '' },
    { key: 'validFromUtc', label: 'adminBanners.startAt', value: b => b.validFromUtc ? Date.parse(b.validFromUtc) : -Infinity },
    { key: 'validToUtc', label: 'adminBanners.endAt', value: b => b.validToUtc ? Date.parse(b.validToUtc) : Infinity },
    { key: 'isActive', label: 'common.status', value: b => b.isActive ? 0 : 1 },
  ], b => [b.title, b.targetPlanCode, b.targetUrl].join(' '));

  readonly isLoading = signal(false);
  readonly loadFailed = signal(false);
  readonly isSaving = signal(false);
  readonly confirming = signal(false);
  readonly busy = computed(() => this.isSaving() || this.confirming() || this.isLoading());
  readonly showModal = signal(false);
  readonly editingId = signal<string | null>(null);

  formTitle = '';
  formImageUrl = '';
  formTargetUrl = '';
  formTargetPlanCode = '';
  formValidFromLocal = '';
  formValidToLocal = '';
  formIsActive = true;

  readonly activeCount = computed(() => this.banners().filter(b => b.isActive).length);
  readonly targetedCount = computed(() => this.banners().filter(b => !!b.targetPlanCode).length);

  @HostListener('document:keydown.escape', ['$event'])
  onEscapeKey(event?: Event): void {
    if (!event?.defaultPrevented) void this.closeModal();
  }

  private initialForm = '';

  private snapshot(): string {
    return JSON.stringify([
      this.formTitle, this.formImageUrl, this.formTargetUrl, this.formTargetPlanCode,
      this.formValidFromLocal, this.formValidToLocal, this.formIsActive
    ]);
  }

  hasUnsavedChanges(): boolean {
    return this.showModal() && this.snapshot() !== this.initialForm;
  }

  closeModal(): Promise<void> {
    if (this.isSaving()) return Promise.resolve();
    return closeEditor(this.showModal, this.hasUnsavedChanges(), this.confirming, this.alertService, this.destroyRef);
  }

  ngOnInit(): void {
    this.loadBanners();
  }

  loadBanners(): void {
    if (this.busy() || this.showModal()) return;
    this.loadFailed.set(false);
    this.isLoading.set(true);
    this.bannerService
      .getAllBanners()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: list => {
          this.banners.set(list || []);
          this.isLoading.set(false);
        },
        error: err => {
          this.loadFailed.set(true);
          this.isLoading.set(false);
          this.alertService.error(err?.error?.message || 'Không thể tải danh sách Banner.');
        }
      });
  }

  openCreateModal(): void {
    if (this.busy() || this.showModal()) return;
    this.editingId.set(null);
    this.formTitle = '';
    this.formImageUrl = '';
    this.formTargetUrl = '/subscriptions';
    this.formTargetPlanCode = '';
    this.formValidFromLocal = '';
    this.formValidToLocal = '';
    this.formIsActive = true;
    this.initialForm = this.snapshot();
    this.showModal.set(true);
  }

  openEditModal(banner: SystemBannerDto): void {
    if (this.busy() || this.showModal()) return;
    this.editingId.set(banner.id);
    this.formTitle = banner.title;
    this.formImageUrl = banner.imageUrl;
    this.formTargetUrl = banner.targetUrl ?? '';
    this.formTargetPlanCode = banner.targetPlanCode ?? '';
    this.formValidFromLocal = this.toDateTimeLocalInput(banner.validFromUtc);
    this.formValidToLocal = this.toDateTimeLocalInput(banner.validToUtc);
    this.formIsActive = banner.isActive;
    this.initialForm = this.snapshot();
    this.showModal.set(true);
  }

  saveBanner(): void {
    if (this.busy() || !this.showModal()) return;
    const title = this.formTitle.trim();
    const imageUrl = this.formImageUrl.trim();
    if (!title) {
      this.alertService.error('Vui lòng nhập tiêu đề banner.');
      return;
    }
    if (!imageUrl || !this.isSafeUrl(imageUrl)) {
      this.alertService.error('URL hình ảnh không hợp lệ (chỉ chấp nhận http/https hoặc đường dẫn /).');
      return;
    }
    if (this.formTargetUrl.trim() && !this.isSafeUrl(this.formTargetUrl.trim())) {
      this.alertService.error('URL đích không hợp lệ.');
      return;
    }

    if ([this.formValidFromLocal, this.formValidToLocal].some(value => value && !Number.isFinite(Date.parse(value)))) {
      this.alertService.error('Vui lòng nhập thời gian hiển thị hợp lệ.');
      return;
    }
    const fromIso = this.formValidFromLocal ? new Date(this.formValidFromLocal).toISOString() : null;
    const toIso = this.formValidToLocal ? new Date(this.formValidToLocal).toISOString() : null;
    if (fromIso && toIso && new Date(toIso) < new Date(fromIso)) {
      this.alertService.error('Thời điểm kết thúc phải sau thời điểm bắt đầu.');
      return;
    }

    const req: SaveSystemBannerRequest = {
      title,
      imageUrl,
      targetUrl: this.formTargetUrl.trim() || null,
      targetPlanCode: this.formTargetPlanCode.trim() || null,
      validFromUtc: fromIso,
      validToUtc: toIso,
      isActive: this.formIsActive
    };

    this.isSaving.set(true);
    const id = this.editingId();
    const request$ = id
      ? this.bannerService.updateBanner(id, req)
      : this.bannerService.createBanner(req);

    request$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showModal.set(false);
          this.alertService.success(id ? 'Đã cập nhật banner thành công.' : 'Đã tạo banner mới thành công.');
          this.loadBanners();
        },
        error: err => {
          this.isSaving.set(false);
          this.alertService.error(err?.error?.message || 'Không thể lưu banner.');
        }
      });
  }

  async toggleBannerActive(banner: SystemBannerDto): Promise<void> {
    if (this.busy() || this.showModal()) return;
    const action = banner.isActive ? 'Tạm ẩn' : 'Kích hoạt';
    return confirmedAction(this.confirming, this.destroyRef,
      () => this.alertService.confirmAction({
        title: `${action} banner?`, text: banner.title, confirmButtonText: action
      }),
      () => this.bannerService.updateBanner(banner.id, {
        title: banner.title,
        imageUrl: banner.imageUrl,
        targetUrl: banner.targetUrl,
        targetPlanCode: banner.targetPlanCode,
        validFromUtc: banner.validFromUtc,
        validToUtc: banner.validToUtc,
        isActive: !banner.isActive
      }),
      updated => {
        this.banners.update(list => list.map(b => b.id === updated.id ? updated : b));
        this.alertService.success(updated.isActive ? 'Đã kích hoạt banner.' : 'Đã tạm ẩn banner.');
      },
      err => this.alertService.error(actionError(err, 'Không thể đổi trạng thái banner.'))
    );
  }

  async deleteBanner(banner: SystemBannerDto): Promise<void> {
    if (this.busy() || this.showModal()) return;
    return confirmedAction(this.confirming, this.destroyRef,
      () => this.alertService.confirmDelete({
        title: 'Xóa vĩnh viễn banner?',
        text: `Bạn có chắc chắn muốn xóa vĩnh viễn banner "${banner.title}"?`
      }),
      () => this.bannerService.deleteBanner(banner.id),
      () => {
        this.banners.update(list => list.filter(b => b.id !== banner.id));
        this.alertService.success('Đã xóa banner.');
      },
      err => this.alertService.error(actionError(err, 'Không thể xóa banner.'))
    );
  }

  private isSafeUrl(url: string): boolean {
    if (/[\\\s]/.test(url)) return false;
    if (url.startsWith('/')) return !url.startsWith('//');
    return /^https?:\/\/[^/]/i.test(url) && URL.canParse(url);
  }

  private toDateTimeLocalInput(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
