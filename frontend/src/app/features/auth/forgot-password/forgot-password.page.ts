import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { InputText } from 'primeng/inputtext';
import { AuthService } from '../../../core/services/auth.service';
import { ApiResponse } from '../../../core/models/api-response.model';

/**
 * Trang Quên mật khẩu (Forgot Password Page).
 * Gửi yêu cầu khôi phục mật khẩu an toàn không làm lộ thông tin tồn tại tài khoản.
 */
@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, InputText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host input::placeholder {
      color: var(--text-muted);
      opacity: 1;
    }
  `],
  template: `
    <div class="w-full space-y-5">
      <div class="text-center space-y-1.5">
        <div
          class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[var(--surface-subtle)] text-[var(--brand-primary)] mb-1"
          aria-hidden="true"
        >
          <i class="pi pi-envelope text-xl" aria-hidden="true"></i>
        </div>
        <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance">Khôi phục mật khẩu</h1>
        <p class="text-xs text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed text-pretty">
          Nhập địa chỉ email đã đăng ký. Hệ thống sẽ gửi liên kết đặt lại mật khẩu có hiệu lực trong&nbsp;30&nbsp;phút.
        </p>
      </div>

      @if (submitted()) {
        <div
          role="status"
          class="px-4 py-3.5 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success-fg)] space-y-1.5 text-xs leading-relaxed"
        >
          <div class="flex items-center gap-2 font-bold">
            <i class="pi pi-check-circle text-sm shrink-0" aria-hidden="true"></i>
            <span>Đã tiếp nhận yêu cầu khôi phục</span>
          </div>
          <p class="text-pretty">{{ responseMessage() }}</p>
          <p class="text-xs text-[var(--status-success-fg)] text-pretty">
            Vui lòng kiểm tra cả thư mục Spam / Quảng cáo nếu chưa thấy email trong hộp&nbsp;thư&nbsp;đến.
          </p>
        </div>

        <div class="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            (click)="resetForm()"
            class="flex-1 min-h-11 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-bold cursor-pointer transition-colors"
          >
            Gửi lại với email khác
          </button>
          <a
            routerLink="/auth/login"
            [queryParams]="loginQueryParams()"
            class="flex-1 min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold shadow-xs transition-colors"
          >
            <i class="pi pi-sign-in text-xs" aria-hidden="true"></i>
            <span>Quay lại đăng nhập</span>
          </a>
        </div>
      } @else {
        @if (errorMessage()) {
          <div
            role="alert"
            class="px-3.5 py-3 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs flex items-start gap-2 leading-relaxed"
          >
            <i class="pi pi-exclamation-circle text-sm shrink-0 mt-0.5" aria-hidden="true"></i>
            <span class="text-pretty">{{ errorMessage() }}</span>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" [attr.aria-busy]="loading()" novalidate class="space-y-4">
          <div class="app-form-field">
            <label for="forgot-email" class="app-field-label">
              Email tài khoản <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
            </label>
            <input
              pInputText
              id="forgot-email"
              type="email"
              formControlName="email"
              placeholder="ten@vidu.vn"
              autocomplete="email"
              class="app-form-control w-full min-h-11 text-sm placeholder:text-[var(--text-muted)] placeholder:opacity-100"
              [attr.aria-invalid]="form.get('email')?.invalid && form.get('email')?.touched ? 'true' : null"
              [attr.aria-describedby]="form.get('email')?.invalid && form.get('email')?.touched ? 'forgot-email-error' : null"
            />
            @if (form.get('email')?.invalid && form.get('email')?.touched) {
              <p id="forgot-email-error" role="alert" class="app-field-error">Vui lòng nhập địa chỉ email hợp lệ.</p>
            }
          </div>

          <button
            type="submit"
            [disabled]="loading()"
            class="w-full min-h-11 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] shadow-xs transition-all duration-200 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
          >
            @if (loading()) {
              <i class="pi pi-spin pi-spinner text-base" aria-hidden="true"></i>
              <span>Đang gửi liên kết...</span>
            } @else {
              <i class="pi pi-send text-base" aria-hidden="true"></i>
              <span>Gửi liên kết đặt lại mật khẩu</span>
            }
          </button>
        </form>

        <p
          data-testid="forgot-social-helper-note"
          class="px-3.5 py-3 rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs leading-relaxed flex items-start gap-2.5"
        >
          <i class="pi pi-info-circle text-[var(--brand-primary)] mt-0.5 shrink-0" aria-hidden="true"></i>
          <span class="text-pretty">
            Tài khoản đăng ký bằng <strong>Google</strong> hoặc <strong>Số điện thoại (SMS OTP)</strong> có thể đăng nhập trực tiếp mà không cần mật&nbsp;khẩu.
          </span>
        </p>
      }

      <div class="pt-3 border-t border-[var(--border-subtle)] text-center text-xs text-[var(--text-secondary)]">
        <a
          routerLink="/auth/login"
          [queryParams]="loginQueryParams()"
          class="inline-flex items-center min-h-11 px-2 gap-1.5 text-[var(--text-secondary)] hover:text-[var(--brand-primary)] font-semibold transition-colors"
        >
          <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
          <span>Quay về trang đăng nhập</span>
        </a>
      </div>
    </div>
  `
})
export class ForgotPasswordPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  loading = signal(false);
  submitted = signal(false);
  errorMessage = signal<string | null>(null);
  responseMessage = signal('Nếu email tồn tại trên hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi đến hộp thư của bạn.');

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

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]]
  });

  ngOnInit(): void {
    const prefillEmail = (
      this.route.snapshot?.queryParams?.['email'] ??
      this.route.snapshot?.queryParamMap?.get('email') ??
      ''
    ).trim();
    if (prefillEmail) {
      this.form.patchValue({ email: prefillEmail });
    }

    this.route.queryParams?.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      if (params?.['portal'] !== undefined) {
        this.portalParam.set(params['portal'] || null);
      }
      if (params?.['returnUrl'] !== undefined) {
        this.returnUrl.set(params['returnUrl'] || null);
      }
      const qEmail = typeof params?.['email'] === 'string' ? params['email'].trim() : '';
      if (qEmail && !this.form.controls.email.dirty) {
        this.form.patchValue({ email: qEmail });
      }
    });

    this.route.queryParamMap?.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const p = params.get('portal');
      const ret = params.get('returnUrl');
      if (p !== null) this.portalParam.set(p);
      if (ret !== null) this.returnUrl.set(ret);
      const qEmail = (params.get('email') ?? '').trim();
      if (qEmail && !this.form.controls.email.dirty) {
        this.form.patchValue({ email: qEmail });
      }
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const email = (this.form.value.email || '').trim().toLowerCase();
    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService.forgotPassword({ email }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.responseMessage.set(
          res.message || 'Nếu email tồn tại trên hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi đến hộp thư của bạn.'
        );
        this.submitted.set(true);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const body = err.error as ApiResponse<unknown> | undefined;
        this.errorMessage.set(body?.message || 'Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau.');
      }
    });
  }

  resetForm(): void {
    this.submitted.set(false);
    this.errorMessage.set(null);
  }
}
