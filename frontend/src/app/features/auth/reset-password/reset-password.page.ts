import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Password } from 'primeng/password';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ApiResponse } from '../../../core/models/api-response.model';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';

function strongPasswordValidator(control: AbstractControl): ValidationErrors | null {
  const value = typeof control.value === 'string' ? control.value : '';
  if (!value) {
    return null;
  }

  const errors: ValidationErrors = {};
  if (!/[A-Z]/.test(value)) {
    errors['requiresUppercase'] = true;
  }
  if (!/[a-z]/.test(value)) {
    errors['requiresLowercase'] = true;
  }
  if (!/[0-9]/.test(value)) {
    errors['requiresDigit'] = true;
  }
  if (!/[^a-zA-Z0-9]/.test(value)) {
    errors['requiresSpecialChar'] = true;
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const newPassword = group.get('newPassword')?.value;
  const confirmControl = group.get('confirmPassword');
  if (!confirmControl) {
    return null;
  }

  const confirmValue = confirmControl.value;
  if (newPassword && confirmValue && newPassword !== confirmValue) {
    const existingErrors = confirmControl.errors ? { ...confirmControl.errors } : {};
    existingErrors['mismatch'] = true;
    confirmControl.setErrors(existingErrors);
    return { mismatch: true };
  }

  if (confirmControl.hasError('mismatch')) {
    const rest = { ...confirmControl.errors };
    delete rest['mismatch'];
    confirmControl.setErrors(Object.keys(rest).length > 0 ? rest : null);
  }
  return null;
}

/**
 * Trang Đặt lại mật khẩu / Thiết lập mật khẩu nhân sự từ liên kết token an toàn.
 */
@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Password, FormFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host input::placeholder,
    :host ::ng-deep .p-password-input::placeholder {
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
          <i class="pi pi-lock text-xl" aria-hidden="true"></i>
        </div>
        <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance">
          {{ isInviteMode() ? 'Thiết lập mật khẩu tài khoản' : 'Đặt lại mật khẩu mới' }}
        </h1>
        <p class="text-xs text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed text-pretty">
          {{ isInviteMode()
            ? 'Hoàn tất kích hoạt tài khoản nhân sự bằng cách tạo mật khẩu bảo mật cho riêng\u00a0bạn.'
            : 'Vui lòng nhập mật khẩu mới đạt chuẩn bảo mật để tiếp tục sử dụng tài\u00a0khoản.' }}
        </p>
      </div>

      @if (!token()) {
        <div
          role="alert"
          class="px-4 py-3.5 rounded-xl bg-[var(--auth-alert-danger-bg)] border border-[var(--auth-alert-danger-border)] text-[var(--auth-alert-danger-fg)] text-xs space-y-2 leading-relaxed"
        >
          <div class="font-bold flex items-center gap-2">
            <i class="pi pi-exclamation-triangle text-sm shrink-0" aria-hidden="true"></i>
            <span>Thiếu mã xác thực đặt lại mật khẩu</span>
          </div>
          <p class="text-pretty">Liên kết không chứa mã xác thực hợp lệ hoặc đã bị&nbsp;cắt&nbsp;xén.</p>
          <div>
            <a
              routerLink="/auth/forgot-password"
              [queryParams]="loginQueryParams()"
              class="min-h-11 inline-flex items-center gap-1.5 font-bold text-[var(--auth-alert-danger-fg)] underline underline-offset-4 hover:opacity-80 transition-opacity"
            >
              <span>Yêu cầu liên kết mới</span>
              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
            </a>
          </div>
        </div>
      } @else if (completed()) {
        <div
          role="status"
          class="px-4 py-3.5 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--status-success-fg)] space-y-1.5 text-xs leading-relaxed"
        >
          <div class="flex items-center gap-2 font-bold">
            <i class="pi pi-check-circle text-sm shrink-0" aria-hidden="true"></i>
            <span>{{ isInviteMode() ? 'Thiết lập mật khẩu thành công!' : 'Đặt lại mật khẩu thành công!' }}</span>
          </div>
          <p class="text-pretty">
            Tất cả phiên đăng nhập cũ đã được làm mới vì an toàn. Bạn có thể đăng nhập bằng mật khẩu mới ngay&nbsp;bây&nbsp;giờ.
          </p>
        </div>

        <a
          routerLink="/auth/login"
          [queryParams]="loginQueryParams()"
          class="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-sm font-bold shadow-xs transition-colors"
        >
          <i class="pi pi-sign-in text-sm" aria-hidden="true"></i>
          <span>Đăng nhập ngay</span>
        </a>
      } @else {
        @if (errorMessage()) {
          <div
            role="alert"
            class="px-3.5 py-3 rounded-xl bg-[var(--auth-alert-danger-bg)] border border-[var(--auth-alert-danger-border)] text-[var(--auth-alert-danger-fg)] text-xs flex items-start gap-2 leading-relaxed"
          >
            <i class="pi pi-exclamation-circle text-sm shrink-0 mt-0.5" aria-hidden="true"></i>
            <span class="text-pretty">{{ errorMessage() }}</span>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" [attr.aria-busy]="loading()" novalidate class="space-y-4">
          <app-form-field
            #newPasswordField
            controlId="newPassword"
            label="Mật khẩu mới"
            [required]="true"
            [error]="newPasswordError"
          >
            <p-password
              inputId="newPassword"
              formControlName="newPassword"
              [feedback]="true"
              [toggleMask]="true"
              placeholder="Nhập mật khẩu mới"
              promptLabel="Nhập mật khẩu mạnh"
              weakLabel="Yếu"
              mediumLabel="Trung bình"
              strongLabel="Mạnh"
              autocomplete="new-password"
              styleClass="w-full"
              inputStyleClass="app-form-control bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
              [invalid]="!!newPasswordError"
              [pt]="{ pcInputText: { root: { 'aria-describedby': newPasswordDescribedBy, 'aria-invalid': newPasswordError ? 'true' : undefined } } }"
            />
          </app-form-field>

          <!-- Live Tokenized 4-Rule Password Checklist -->
          <ul
            id="reset-password-rules-hint"
            data-testid="reset-password-checklist"
            class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 px-3 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs"
          >
            <li class="flex items-center gap-1.5" [ngClass]="passwordRules().minLength ? 'text-[var(--status-success-fg)] font-semibold' : 'text-[var(--text-muted)]'">
              <i [class]="passwordRules().minLength ? 'pi pi-check-circle text-xs' : 'pi pi-circle text-xs'" aria-hidden="true"></i>
              <span>Tối thiểu 8 ký tự</span>
            </li>
            <li class="flex items-center gap-1.5" [ngClass]="passwordRules().hasUpperAndLower ? 'text-[var(--status-success-fg)] font-semibold' : 'text-[var(--text-muted)]'">
              <i [class]="passwordRules().hasUpperAndLower ? 'pi pi-check-circle text-xs' : 'pi pi-circle text-xs'" aria-hidden="true"></i>
              <span>Chữ hoa (A-Z) &amp; thường (a-z)</span>
            </li>
            <li class="flex items-center gap-1.5" [ngClass]="passwordRules().hasDigit ? 'text-[var(--status-success-fg)] font-semibold' : 'text-[var(--text-muted)]'">
              <i [class]="passwordRules().hasDigit ? 'pi pi-check-circle text-xs' : 'pi pi-circle text-xs'" aria-hidden="true"></i>
              <span>Ít nhất 1 chữ số (0-9)</span>
            </li>
            <li class="flex items-center gap-1.5" [ngClass]="passwordRules().hasSpecial ? 'text-[var(--status-success-fg)] font-semibold' : 'text-[var(--text-muted)]'">
              <i [class]="passwordRules().hasSpecial ? 'pi pi-check-circle text-xs' : 'pi pi-circle text-xs'" aria-hidden="true"></i>
              <span>Ít nhất 1 ký tự đặc biệt</span>
            </li>
          </ul>

          <app-form-field
            #confirmPasswordField
            controlId="confirmNewPassword"
            label="Xác nhận mật khẩu mới"
            [required]="true"
            [error]="confirmPasswordError"
          >
            <p-password
              inputId="confirmNewPassword"
              formControlName="confirmPassword"
              [feedback]="false"
              [toggleMask]="true"
              placeholder="Nhập lại mật khẩu mới"
              autocomplete="new-password"
              styleClass="w-full"
              inputStyleClass="app-form-control bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
              [invalid]="!!confirmPasswordError"
              [pt]="{ pcInputText: { root: { 'aria-describedby': confirmPasswordField.descriptionIds() || undefined, 'aria-invalid': confirmPasswordError ? 'true' : undefined } } }"
            />
          </app-form-field>

          <button
            type="submit"
            [disabled]="loading()"
            class="w-full min-h-11 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] shadow-xs transition-all duration-200 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
          >
            @if (loading()) {
              <i class="pi pi-spin pi-spinner text-base" aria-hidden="true"></i>
              <span>Đang cập nhật mật khẩu...</span>
            } @else {
              <i class="pi pi-check text-base" aria-hidden="true"></i>
              <span>{{ isInviteMode() ? 'Hoàn tất thiết lập mật khẩu' : 'Cập nhật mật khẩu mới' }}</span>
            }
          </button>
        </form>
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
export class ResetPasswordPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  token = signal<string>('');
  isInviteMode = signal(false);
  loading = signal(false);
  completed = signal(false);
  errorMessage = signal<string | null>(null);
  private readonly newPasswordDraft = signal<string>('');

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

  readonly passwordRules = computed(() => {
    const val = this.newPasswordDraft();
    return {
      minLength: val.length >= 8,
      hasUpperAndLower: /[A-Z]/.test(val) && /[a-z]/.test(val),
      hasDigit: /[0-9]/.test(val),
      hasSpecial: /[^a-zA-Z0-9]/.test(val)
    };
  });

  form = this.fb.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100), strongPasswordValidator]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: passwordMatchValidator }
  );

  get newPasswordError(): string {
    const control = this.form.controls.newPassword;
    if (!control.touched) return '';
    if (control.hasError('required')) return 'Vui lòng nhập mật khẩu mới.';
    if (control.hasError('minlength')) return 'Mật khẩu cần ít nhất 8 ký tự.';
    if (control.hasError('requiresUppercase')) return 'Mật khẩu cần ít nhất 1 chữ hoa (A-Z).';
    if (control.hasError('requiresLowercase')) return 'Mật khẩu cần ít nhất 1 chữ thường (a-z).';
    if (control.hasError('requiresDigit')) return 'Mật khẩu cần ít nhất 1 chữ số (0-9).';
    if (control.hasError('requiresSpecialChar')) return 'Mật khẩu cần ít nhất 1 ký tự đặc biệt.';
    return '';
  }

  get newPasswordDescribedBy(): string {
    return this.newPasswordError ? 'reset-password-rules-hint newPassword-error' : 'reset-password-rules-hint';
  }

  get confirmPasswordError(): string {
    const control = this.form.controls.confirmPassword;
    if (!control.touched) return '';
    if (control.hasError('required')) return 'Vui lòng xác nhận mật khẩu mới.';
    if (control.hasError('mismatch')) return 'Mật khẩu xác nhận không khớp.';
    return '';
  }

  ngOnInit(): void {
    this.form.controls.newPassword.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(val => this.newPasswordDraft.set(val ?? ''));

    const snap = this.route.snapshot?.queryParamMap;
    if (snap) {
      this.token.set((snap.get('token') || '').trim());
      this.isInviteMode.set((snap.get('mode') || '').toLowerCase() === 'invite');
      this.portalParam.set(snap.get('portal'));
      this.returnUrl.set(snap.get('returnUrl'));
    }

    this.route.queryParamMap?.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.token.set((params.get('token') || '').trim());
      this.isInviteMode.set((params.get('mode') || '').toLowerCase() === 'invite');
      this.portalParam.set(params.get('portal'));
      this.returnUrl.set(params.get('returnUrl'));
    });
  }

  onSubmit(): void {
    if (!this.token()) {
      this.errorMessage.set('Thiếu mã xác thực đặt lại mật khẩu.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const newPassword = this.form.value.newPassword || '';
    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService.resetPassword({ token: this.token(), newPassword }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.loading.set(false);
        this.completed.set(true);
        this.notification.success(
          this.isInviteMode() ? 'Thiết lập mật khẩu tài khoản thành công!' : 'Đặt lại mật khẩu thành công!'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const body = err.error as ApiResponse<unknown> | undefined;
        this.errorMessage.set(body?.message || 'Liên kết không hợp lệ hoặc đã hết hạn.');
      }
    });
  }
}
