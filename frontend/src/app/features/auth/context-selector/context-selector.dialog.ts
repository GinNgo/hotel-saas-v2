import { ChangeDetectionStrategy, Component, DestroyRef, EventEmitter, Input, OnChanges, OnInit, Output, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Dialog } from 'primeng/dialog';
import { AuthService } from '../../../core/services/auth.service';
import { SwitchContextResponse, UserMembershipDto } from '../../../core/models/auth.model';
import { NotificationService } from '../../../core/services/notification.service';

interface HttpErrorPayload {
  error?: {
    detail?: string;
    title?: string;
    message?: string;
  };
}

/**
 * Hộp thoại Chọn / Đổi Chi nhánh làm việc (Branch Context Selector).
 * Bắt buộc người dùng đăng nhập bằng Bootstrap Token phải chủ động chọn chi nhánh,
 * không tự ý gán nhánh đầu tiên (tuân thủ nguyên tắc PO & Handoff).
 */
@Component({
  selector: 'app-context-selector-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, Dialog],
  template: `
    <p-dialog
      [(visible)]="visible"
      [modal]="true"
      [closable]="!requireSelection"
      [dismissableMask]="!requireSelection"
      [closeOnEscape]="!requireSelection"
      closeAriaLabel="Đóng hộp thoại chọn chi nhánh"
      header="Chọn chi nhánh làm việc"
      [style]="{ width: '92vw', maxWidth: '560px', maxHeight: '90vh' }"
      [contentStyle]="{ maxHeight: '75vh', overflow: 'auto' }"
      styleClass="p-dialog-modern"
      (onHide)="onClose()"
    >
      <div class="space-y-4 pt-1 text-[var(--text-primary)]">
        <p class="text-sm text-[var(--text-secondary)] leading-relaxed text-pretty">
          Tài khoản của bạn có quyền thao tác trên nhiều chi nhánh. Vui lòng chọn chi nhánh làm việc để hệ thống thiết lập dữ liệu và phân quyền phù&nbsp;hợp:
        </p>

        @if (errorMessage()) {
          <div role="alert" class="p-3 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] text-sm flex items-start gap-2.5">
            <i class="pi pi-exclamation-triangle text-base text-[var(--status-danger-fg)] mt-0.5 shrink-0" aria-hidden="true"></i>
            <span class="text-pretty">{{ errorMessage() }}</span>
          </div>
        }

        <!-- Tùy chọn xem Tổng quan Cơ sở tổng (Toàn chuỗi HQ) cho Owner / Quản lý chuỗi -->
        @if (canViewChainHq()) {
          <button
            type="button"
            (click)="selectChainHqOverview()"
            [disabled]="switchingPropertyId() !== null"
            class="w-full min-h-11 text-left group relative flex items-center justify-between p-3.5 rounded-xl border transition-all duration-200 cursor-pointer shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed"
            [ngClass]="{
              'border-[var(--brand-primary)] bg-[var(--brand-primary-50)] ring-2 ring-[var(--focus-ring)]': isHqActive(),
              'border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:bg-[var(--brand-primary-50)] hover:border-[var(--brand-primary)]': !isHqActive()
            }"
          >
            <div class="flex items-center gap-3.5 min-w-0">
              <div
                class="flex items-center justify-center w-11 h-11 rounded-lg text-xs font-bold shrink-0 shadow-xs transition-colors bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]"
              >
                HQ
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-sm font-bold text-[var(--text-primary)] truncate">
                    Tổng quan Cơ sở tổng (Toàn chuỗi HQ)
                  </span>
                  <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                    Đa chi nhánh
                  </span>
                  @if (isHqActive()) {
                    <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-[var(--status-success-bg)] text-[var(--status-success-fg)]">
                      Đang chọn
                    </span>
                  }
                </div>
                <div class="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                  Xem KPI hợp nhất, doanh thu chuỗi, gói cước SaaS &amp; điều phối các cơ sở
                </div>
              </div>
            </div>
            <div class="shrink-0 pl-3">
              @if (switchingPropertyId() === 'HQ') {
                <i class="pi pi-spin pi-spinner text-[var(--brand-primary)] text-lg" aria-hidden="true"></i>
              } @else if (isHqActive()) {
                <i class="pi pi-check-circle text-[var(--brand-primary)] text-lg" aria-hidden="true"></i>
              } @else {
                <i class="pi pi-chart-bar text-[var(--brand-primary)] group-hover:translate-x-0.5 transition-all text-base" aria-hidden="true"></i>
              }
            </div>
          </button>
        }

        <!-- Danh sách chi nhánh -->
        <div class="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
          @for (m of branchMemberships(); track m.propertyId) {
            <button
              type="button"
              (click)="selectBranch(m)"
              [disabled]="switchingPropertyId() !== null"
              class="w-full min-h-11 text-left group relative flex items-center justify-between p-3.5 rounded-xl border transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              [ngClass]="{
                'border-[var(--brand-primary)] bg-[var(--brand-primary-50)] ring-2 ring-[var(--focus-ring)]': isActive(m.propertyId),
                'border-[var(--border-subtle)] bg-[var(--surface-card)] hover:border-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] hover:shadow-xs': !isActive(m.propertyId)
              }"
            >
              <div class="flex items-center gap-3.5 min-w-0">
                <!-- Icon / Code Badge -->
                <div
                  class="flex items-center justify-center w-11 h-11 rounded-lg text-xs font-bold shrink-0 transition-colors"
                  [ngClass]="{
                    'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] shadow-xs': isActive(m.propertyId),
                    'bg-[var(--surface-subtle)] text-[var(--text-secondary)] group-hover:bg-[var(--brand-primary-50)] group-hover:text-[var(--brand-primary)]': !isActive(m.propertyId)
                  }"
                >
                  {{ m.propertyCode || 'CN' }}
                </div>

                <!-- Text Info -->
                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--brand-primary)] transition-colors">
                      {{ m.propertyName || ('Chi nhánh ' + m.propertyCode) }}
                    </span>
                    @if (isActive(m.propertyId)) {
                      <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--status-success-bg)] text-[var(--status-success-fg)]">
                        Đang chọn
                      </span>
                    }
                  </div>
                  <div class="text-xs text-[var(--text-muted)] mt-0.5 flex items-center gap-2 flex-wrap">
                    <span>Vai trò: <strong class="text-[var(--text-secondary)] font-medium">{{ m.roleName || m.staffRole }}</strong></span>
                    <span aria-hidden="true">&bull;</span>
                    <span>{{ m.tenantName }}</span>
                  </div>
                </div>
              </div>

              <!-- Action Indicator -->
              <div class="shrink-0 pl-3">
                @if (switchingPropertyId() === m.propertyId) {
                  <i class="pi pi-spin pi-spinner text-[var(--brand-primary)] text-lg" aria-hidden="true"></i>
                } @else if (isActive(m.propertyId)) {
                  <i class="pi pi-check-circle text-[var(--brand-primary)] text-lg" aria-hidden="true"></i>
                } @else {
                  <i class="pi pi-arrow-right text-[var(--text-muted)] group-hover:text-[var(--brand-primary)] group-hover:translate-x-0.5 transition-all text-sm" aria-hidden="true"></i>
                }
              </div>
            </button>
          } @empty {
            <div class="py-8 text-center text-[var(--text-muted)]">
              <i class="pi pi-building text-3xl text-[var(--text-muted)] mb-2 block" aria-hidden="true"></i>
              <p class="text-sm">Không tìm thấy chi nhánh nào được gán cho tài khoản này.</p>
            </div>
          }
        </div>

        <div class="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            data-testid="context-selector-switch-account-btn"
            (click)="onSwitchAccountCancel()"
            [disabled]="switchingPropertyId() !== null"
            class="min-h-11 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <i class="pi pi-sign-out text-xs" aria-hidden="true"></i>
            <span>Đăng nhập bằng tài khoản khác</span>
          </button>

          @if (!requireSelection) {
            <button
              type="button"
              (click)="onClose()"
              class="min-h-11 px-4 py-2 rounded-xl bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <i class="pi pi-times text-xs" aria-hidden="true"></i>
              <span>Đóng</span>
            </button>
          }
        </div>
      </div>
    </p-dialog>
  `
})
export class ContextSelectorDialogComponent implements OnInit, OnChanges {
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService, { optional: true });
  private readonly router = inject(Router, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  @Input() visible = false;
  @Input() requireSelection = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() contextSwitched = new EventEmitter<UserMembershipDto>();
  @Output() cancel = new EventEmitter<void>();

  switchingPropertyId = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  /** Lọc các memberships có gắn với một Property cụ thể (bỏ qua tenant-wide không có propertyId) */
  branchMemberships = signal<UserMembershipDto[]>([]);

  isHqActive(): boolean {
    return !this.authService.activePropertyId();
  }

  canViewChainHq(): boolean {
    return (
      this.authService.isTenantWide ||
      this.authService.currentUser?.globalRole === 'Owner'
    );
  }

  selectChainHqOverview(): void {
    if (this.switchingPropertyId() !== null) return;

    this.switchingPropertyId.set('HQ');
    this.errorMessage.set(null);

    this.authService.switchToChainHq().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (payload: SwitchContextResponse) => {
        this.switchingPropertyId.set(null);
        this.notification?.success('Đã chuyển về chế độ Tổng quan Toàn chuỗi (HQ)');

        const hqMembership = this.buildHqMembership(payload);
        this.contextSwitched.emit(hqMembership);
        this.closeDialog();

        if (!this.contextSwitched.observed && this.router) {
          const currentPath = this.router.url.split('?')[0];
          const targetCommands = currentPath === '/dashboard' ? ['/dashboard'] : ['/properties'];
          void this.router.navigate(targetCommands);
        }
      },
      error: (err: HttpErrorPayload) => {
        this.switchingPropertyId.set(null);
        this.errorMessage.set(
          this.extractErrorMessage(
            err,
            'Tài khoản của bạn không có quyền truy cập chế độ Tổng quan Toàn chuỗi (HQ).'
          )
        );
      },
    });
  }

  ngOnInit(): void {
    this.refreshMemberships();
  }

  ngOnChanges(): void {
    this.refreshMemberships();
  }

  refreshMemberships(): void {
    if (!this.visible || !this.authService.isLoggedIn) {
      return;
    }
    const list = this.authService.memberships;
    const validBranches = list.filter(m => !!m.propertyId);
    if (validBranches.length === 0) {
      this.authService.fetchMyMemberships().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (fullList) => {
          this.branchMemberships.set(fullList.filter(m => !!m.propertyId));
        },
        error: () => {
          this.branchMemberships.set([]);
        }
      });
    } else {
      this.branchMemberships.set(validBranches);
    }
  }

  isActive(propertyId: string | null): boolean {
    if (!propertyId) return false;
    return this.authService.activePropertyId()?.toLowerCase() === propertyId.toLowerCase();
  }

  selectBranch(membership: UserMembershipDto): void {
    if (!membership.propertyId) return;

    // Nếu đã là chi nhánh hiện tại và không bị ép buộc chọn, chỉ cần đóng modal
    if (this.isActive(membership.propertyId) && !this.requireSelection) {
      this.closeDialog();
      return;
    }

    this.switchingPropertyId.set(membership.propertyId);
    this.errorMessage.set(null);

    this.authService.switchContext(membership.propertyId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.switchingPropertyId.set(null);
        this.notification?.success(`Đã chuyển sang chi nhánh: ${membership.propertyName || membership.propertyCode}`);
        this.contextSwitched.emit(membership);
        this.closeDialog();
      },
      error: (err: HttpErrorPayload) => {
        this.switchingPropertyId.set(null);
        this.errorMessage.set(
          this.extractErrorMessage(err, 'Không thể chuyển chi nhánh. Vui lòng thử lại.')
        );
      }
    });
  }

  onClose(): void {
    if (this.requireSelection && !this.authService.activePropertyId()) {
      return; // Không cho phép đóng nếu chưa chọn chi nhánh (trừ khi bấm Đăng nhập bằng tài khoản khác)
    }
    this.closeDialog();
  }

  onSwitchAccountCancel(): void {
    this.switchingPropertyId.set(null);
    this.errorMessage.set(null);
    this.closeDialog();
    this.authService.logout?.();
    this.cancel.emit();
  }

  private buildHqMembership(payload?: SwitchContextResponse): UserMembershipDto {
    const tenantWide = this.authService.memberships.find(m => m.isTenantWide || !m.propertyId);
    const fallbackTenant = this.authService.memberships[0];
    const resolvedRole = payload?.currentContext?.roleName || tenantWide?.roleName || fallbackTenant?.roleName || 'Owner';

    if (tenantWide) {
      return {
        ...tenantWide,
        propertyId: null,
        propertyName: null,
        propertyCode: null,
        isTenantWide: true,
        roleName: resolvedRole,
      };
    }

    return {
      id: 'tenant-wide-hq',
      tenantId:
        payload?.currentContext?.tenantId ||
        this.authService.currentUser?.tenantId ||
        fallbackTenant?.tenantId ||
        '',
      tenantName: fallbackTenant?.tenantName || 'HQ Chuỗi',
      tenantCode: fallbackTenant?.tenantCode || 'HQ',
      propertyId: null,
      propertyName: null,
      propertyCode: null,
      staffRole: resolvedRole,
      roleName: resolvedRole,
      isTenantWide: true,
    };
  }

  private extractErrorMessage(err: HttpErrorPayload, fallback: string): string {
    return err?.error?.detail || err?.error?.title || err?.error?.message || fallback;
  }

  private closeDialog(): void {
    this.visible = false;
    this.visibleChange.emit(false);
  }
}
