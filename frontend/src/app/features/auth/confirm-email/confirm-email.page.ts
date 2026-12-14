import { Component, DestroyRef, ElementRef, OnInit, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiResponse } from '../../../core/models/api-response.model';

export type VerificationState = 'loading' | 'success' | 'error';

/**
 * Trang Xác thực Email đăng ký tài khoản (Confirm Email Page).
 * Đọc token bảo mật HMAC-SHA256 từ query params (?token=...) và kích hoạt tài khoản người dùng.
 */
@Component({
  selector: 'app-confirm-email',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host input::placeholder {
      color: var(--text-muted);
      opacity: 1;
    }
  `],
  template: `
    <div class="w-full text-center">
      <!-- 1. TRẠNG THÁI: ĐANG XỬ LÝ (LOADING) -->
      @if (state() === 'loading') {
        <div class="py-6 space-y-4 animate-fade-in" role="status">
          <div
            class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[var(--surface-subtle)] text-[var(--brand-primary)]"
            aria-hidden="true"
          >
            <i class="pi pi-spin pi-spinner text-2xl" aria-hidden="true"></i>
          </div>
          <div class="space-y-1.5">
            <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance">
              Đang kích hoạt tài khoản
            </h1>
            <p class="text-xs text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed text-pretty">
              Hệ thống đang kiểm tra chữ ký số và mã kích hoạt bảo mật của bạn. Vui lòng đợi trong&nbsp;giây&nbsp;lát.
            </p>
          </div>
        </div>
      }

      <!-- 2. TRẠNG THÁI: THÀNH CÔNG (SUCCESS) -->
      @if (state() === 'success') {
        <div class="space-y-5 animate-fade-in">
          <div class="space-y-1.5">
            <div
              class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[var(--status-success-bg)] text-[var(--status-success-fg)] mb-1"
              aria-hidden="true"
            >
              <i class="pi pi-check-circle text-2xl" aria-hidden="true"></i>
            </div>
            <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance">
              Kích hoạt tài khoản thành công
            </h1>
            <p class="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed text-pretty">
              @if (confirmedEmail()) {
                Địa chỉ email <strong class="text-[var(--text-primary)] font-semibold">{{ confirmedEmail() }}</strong> đã được chứng thực.
              }
              {{ successMessage() }}
            </p>
          </div>

          <div
            role="status"
            class="px-4 py-3.5 rounded-xl bg-[var(--surface-subtle)] text-left text-xs text-[var(--text-secondary)] space-y-1.5"
          >
            <div class="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <i class="pi pi-info-circle text-[var(--brand-primary)] text-sm shrink-0" aria-hidden="true"></i>
              <span>Quyền lợi tài khoản đã mở khóa:</span>
            </div>
            <ul class="list-disc list-inside space-y-1 pl-1 text-xs text-[var(--text-secondary)] leading-relaxed">
              <li>Đặt phòng trực tuyến nhanh chóng và tích điểm thưởng sau mỗi kỳ lưu trú</li>
              <li>Nhận phiếu xác nhận đặt phòng và Hóa đơn lưu trú PDF qua email</li>
              <li>Bảo mật thông tin đặt chỗ và quản lý lịch sử lưu trú</li>
            </ul>
          </div>

          <div class="pt-1">
            <a
              routerLink="/auth/login"
              [queryParams]="loginQueryParams()"
              class="w-full min-h-11 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] shadow-xs transition-colors cursor-pointer"
            >
              <i class="pi pi-sign-in text-sm" aria-hidden="true"></i>
              <span>Đăng nhập ngay</span>
            </a>
          </div>
        </div>
      }

      <!-- 3. TRẠNG THÁI: LỖI HOẶC HẾT HẠN (ERROR) -->
      @if (state() === 'error') {
        <div class="space-y-5 animate-fade-in">
          <div class="space-y-1.5">
            <div
              class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] mb-1"
              aria-hidden="true"
            >
              <i class="pi pi-exclamation-triangle text-2xl" aria-hidden="true"></i>
            </div>
            <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance">
              Không thể xác thực email
            </h1>
            <p role="alert" class="text-xs text-[var(--status-danger-fg)] font-medium max-w-sm mx-auto leading-relaxed text-pretty">
              {{ errorMessage() }}
            </p>
          </div>

          <div class="px-4 py-3 rounded-xl bg-[var(--surface-subtle)] text-left text-xs text-[var(--text-secondary)] space-y-1 leading-relaxed">
            <div class="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <i class="pi pi-info-circle text-[var(--brand-primary)] text-sm shrink-0" aria-hidden="true"></i>
              <span>Nguyên nhân phổ biến:</span>
            </div>
            <p class="text-xs text-[var(--text-secondary)] leading-relaxed text-pretty">
              Mã kích hoạt có hiệu lực tối đa 30 phút vì an toàn bảo mật, hoặc liên kết này đã được sử dụng&nbsp;trước&nbsp;đó.
            </p>
          </div>

          <div class="pt-4 border-t border-[var(--border-subtle)] text-left space-y-2.5">
            <div>
              <label for="confirm-resend-email" class="app-field-label">
                Gửi lại liên kết kích hoạt email
              </label>
              <p id="confirm-resend-hint" class="text-xs text-[var(--text-secondary)] text-pretty">
                Nhập email đăng ký để nhận thư kích hoạt&nbsp;mới.
              </p>
            </div>
            <div class="flex flex-col sm:flex-row gap-2.5">
              <input
                id="confirm-resend-email"
                type="email"
                autocomplete="email"
                [attr.aria-invalid]="resendEmailError() ? 'true' : null"
                [attr.aria-describedby]="resendEmailError() ? 'confirm-resend-hint confirm-resend-email-error' : 'confirm-resend-hint'"
                [ngModel]="resendEmail()"
                (ngModelChange)="onResendEmailInput($event)"
                placeholder="ten@vidu.vn"
                class="app-form-control flex-1 min-h-11 text-sm placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                [class.!border-[var(--control-invalid)]]="!!resendEmailError()"
              />
              <button
                type="button"
                (click)="onResendConfirmation()"
                [disabled]="resending()"
                class="min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed shrink-0"
              >
                {{ resending() ? 'Đang gửi...' : 'Gửi lại email' }}
              </button>
            </div>
            @if (resendEmailError()) {
              <p id="confirm-resend-email-error" role="alert" class="app-field-error">{{ resendEmailError() }}</p>
            }
            @if (resendStatus()) {
              <p role="status" class="text-xs font-medium text-[var(--status-success-fg)] text-pretty">{{ resendStatus() }}</p>
            }
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <a
              routerLink="/auth/register"
              [queryParams]="loginQueryParams()"
              class="w-full min-h-11 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold text-[var(--text-primary)] bg-[var(--surface-card)] border border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              <i class="pi pi-user-plus text-xs" aria-hidden="true"></i>
              <span>Đăng ký lại</span>
            </a>
            <a
              routerLink="/auth/login"
              [queryParams]="loginQueryParams()"
              class="w-full min-h-11 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold text-[var(--text-primary)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <i class="pi pi-sign-in text-xs" aria-hidden="true"></i>
              <span>Về Đăng nhập</span>
            </a>
          </div>
        </div>
      }
    </div>
  `
})
export class ConfirmEmailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef: ElementRef<HTMLElement> = inject(ElementRef);

  state = signal<VerificationState>('loading');
  confirmedEmail = signal<string | null>(null);
  successMessage = signal<string>('Tài khoản của bạn đã được kích hoạt thành công.');
  errorMessage = signal<string>('Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.');
  resendEmail = signal<string>('');
  resendEmailError = signal<string | null>(null);
  resending = signal<boolean>(false);
  resendStatus = signal<string | null>(null);

  readonly portalParam = signal<string | null>(null);
  readonly returnUrl = signal<string | null>(null);
  readonly loginQueryParams = computed<Record<string, string>>(() => {
    const params: Record<string, string> = {};
    const p = this.portalParam();
    const ret = this.returnUrl();
    if (p) params['portal'] = p;
    if (ret) params['returnUrl'] = ret;
    return params;
  });

  ngOnInit(): void {
    const snap = this.route.snapshot?.queryParamMap;
    const prefillEmail = snap?.get('email');
    if (prefillEmail) {
      this.resendEmail.set(prefillEmail);
    }
    this.portalParam.set(snap?.get('portal') ?? null);
    this.returnUrl.set(snap?.get('returnUrl') ?? null);

    this.route.queryParamMap?.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.portalParam.set(params.get('portal'));
      this.returnUrl.set(params.get('returnUrl'));
    });

    const token = snap?.get('token');

    if (!token || !token.trim()) {
      this.state.set('error');
      this.errorMessage.set('Thiếu mã xác thực. Vui lòng kiểm tra lại liên kết trong email của bạn.');
      return;
    }

    this.authService.confirmEmail(token.trim()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        const data = response.data;
        this.confirmedEmail.set(data?.email || null);
        this.successMessage.set(data?.message || 'Tài khoản của bạn đã được kích hoạt thành công. Bạn có thể đăng nhập ngay.');
        this.state.set('success');
        this.notification.success('Kích hoạt tài khoản thành công!');
      },
      error: (err: HttpErrorResponse) => {
        this.state.set('error');
        const body = err.error as ApiResponse<unknown>;
        const message = body?.message || err.error?.detail || 'Mã xác thực không hợp lệ hoặc đã hết hạn sau 30 phút.';
        this.errorMessage.set(message);
      }
    });
  }

  onResendEmailInput(value: string): void {
    this.resendEmail.set(value);
    if (this.resendEmailError()) {
      this.resendEmailError.set(null);
    }
  }

  onResendConfirmation(): void {
    const email = this.resendEmail().trim().toLowerCase();
    if (!email) {
      this.resendEmailError.set('Vui lòng nhập địa chỉ email đăng ký.');
      this.elementRef.nativeElement.querySelector<HTMLInputElement>('#confirm-resend-email')?.focus();
      return;
    }
    if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) {
      this.resendEmailError.set('Địa chỉ email không đúng định dạng.');
      this.elementRef.nativeElement.querySelector<HTMLInputElement>('#confirm-resend-email')?.focus();
      return;
    }

    this.resendEmailError.set(null);
    this.resending.set(true);
    this.resendStatus.set(null);
    this.authService.resendConfirmation({ email }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.resending.set(false);
        const msg = res.message || 'Nếu tài khoản tồn tại và chưa xác thực, email kích hoạt mới đã được gửi.';
        this.resendStatus.set(msg);
        this.notification.success(msg);
      },
      error: (err: HttpErrorResponse) => {
        this.resending.set(false);
        const body = err.error as ApiResponse<unknown> | undefined;
        this.notification.error(body?.message || 'Không thể gửi lại email xác thực.');
      }
    });
  }
}
