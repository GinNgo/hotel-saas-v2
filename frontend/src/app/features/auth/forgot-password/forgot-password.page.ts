import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { ActivatedRoute, RouterLink, convertToParamMap } from '@angular/router';
import { isManagementPortal } from '../../../core/auth-portal';
import { HttpErrorResponse } from '@angular/common/http';
import { Password } from 'primeng/password';
import { AuthService } from '../../../core/services/auth.service';
import { ApiResponse } from '../../../core/models/api-response.model';
import { FormControlDirective, FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { PhoneOtpModalComponent, PhoneOtpVerifiedEvent } from '../phone-otp-modal/phone-otp-modal.component';
import { isValidPhoneIdentifier } from '../login/login.page';
import {
  SORTED_PHONE_DIAL_CODES_BY_LENGTH,
  SUPPORTED_PHONE_DIAL_CODES,
  findPhoneDialCodeOption,
  formatLocalPhoneForDisplay
} from '../../../core/constants/phone-dial-codes.constant';

export type ForgotPasswordTab = 'email' | 'phone';
export type PhoneResetStep = 'verify-phone' | 'set-password' | 'completed';

function strongPasswordValidator(control: AbstractControl): ValidationErrors | null {
  const value = typeof control.value === 'string' ? control.value : '';
  if (!value) return null;
  const errors: ValidationErrors = {};
  if (!/[A-Z]/.test(value)) errors['requiresUppercase'] = true;
  if (!/[a-z]/.test(value)) errors['requiresLowercase'] = true;
  if (!/[0-9]/.test(value)) errors['requiresDigit'] = true;
  if (!/[^a-zA-Z0-9]/.test(value)) errors['requiresSpecialChar'] = true;
  return Object.keys(errors).length > 0 ? errors : null;
}

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const newPassword = group.get('newPassword')?.value;
  const confirmControl = group.get('confirmPassword');
  if (!confirmControl) return null;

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
 * Trang Quên mật khẩu phân kênh kép (Dual-Channel Forgot Password Page):
 * - Tab 1: Qua Email (gửi liên kết đặt lại mật khẩu 30 phút).
 * - Tab 2: Qua Số điện thoại (SMS OTP Firebase -> giữ token trong signal memory -> đặt mật khẩu mới ngay).
 */
@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    Password,
    FormFieldComponent,
    FormControlDirective,
    PhoneOtpModalComponent
  ],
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
          <i [class]="activeTab() === 'email' ? 'pi pi-envelope text-xl' : 'pi pi-phone text-xl'" aria-hidden="true"></i>
        </div>
        <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance">Khôi phục mật khẩu</h1>
        <p class="text-xs text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed text-pretty">
          @if (activeTab() === 'email') {
            Nhập địa chỉ email đã đăng ký. Hệ thống sẽ gửi liên kết đặt lại mật khẩu có hiệu lực trong&nbsp;30&nbsp;phút.
          } @else {
            Nhận mã qua SMS để đặt mật khẩu mới.
          }
        </p>
      </div>

      <!-- Dual-Channel Accessible Segmented Switcher -->
      <div
        role="tablist"
        aria-label="Kênh khôi phục mật khẩu"
        class="auth-tabs"
      >
        <button
          #emailTabBtn
          type="button"
          role="tab"
          id="forgot-tab-email"
          data-testid="forgot-tab-email"
          aria-controls="forgot-tabpanel"
          [attr.aria-selected]="activeTab() === 'email'"
          [attr.tabindex]="activeTab() === 'email' ? 0 : -1"
          (click)="setTab('email')"
          (keydown)="onTabKeydown($event)"
          class="flex-1 min-h-11 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs leading-snug transition-colors duration-200 cursor-pointer"
          [ngClass]="activeTab() === 'email'
            ? 'bg-[var(--auth-tab-active-bg)] text-[var(--auth-tab-active-fg)] font-semibold shadow-[var(--shadow-xs)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'"
        >
          <i
            class="pi pi-envelope text-xs shrink-0"
            [ngClass]="activeTab() === 'email' ? 'text-[var(--brand-primary)]' : 'text-[var(--text-muted)]'"
            aria-hidden="true"
          ></i>
          <span>Qua Email</span>
        </button>

        <button
          #phoneTabBtn
          type="button"
          role="tab"
          id="forgot-tab-phone"
          data-testid="forgot-tab-phone"
          aria-controls="forgot-tabpanel"
          [attr.aria-selected]="activeTab() === 'phone'"
          [attr.tabindex]="activeTab() === 'phone' ? 0 : -1"
          (click)="setTab('phone')"
          (keydown)="onTabKeydown($event)"
          class="flex-1 min-h-11 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs leading-snug transition-colors duration-200 cursor-pointer"
          [ngClass]="activeTab() === 'phone'
            ? 'bg-[var(--auth-tab-active-bg)] text-[var(--auth-tab-active-fg)] font-semibold shadow-[var(--shadow-xs)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'"
        >
          <i
            class="pi pi-phone text-xs shrink-0"
            [ngClass]="activeTab() === 'phone' ? 'text-[var(--brand-primary)]' : 'text-[var(--text-muted)]'"
            aria-hidden="true"
          ></i>
          <span>Qua SMS</span>
        </button>
      </div>

      <div
        id="forgot-tabpanel"
        role="tabpanel"
        [attr.aria-labelledby]="activeTab() === 'email' ? 'forgot-tab-email' : 'forgot-tab-phone'"
        class="space-y-4"
      >
        <!-- TAB 1: KHÔI PHỤC QUA EMAIL -->
        @if (activeTab() === 'email') {
          @if (submitted()) {
            <div
              role="status"
              class="px-4 py-3.5 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--status-success-fg)] space-y-1.5 text-xs leading-relaxed"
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
                class="flex-1 min-h-11 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] hover:border-[var(--brand-primary)] text-[var(--text-primary)] text-xs font-bold cursor-pointer transition-colors"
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
                class="px-3.5 py-3 rounded-xl bg-[var(--auth-alert-danger-bg)] border border-[var(--auth-alert-danger-border)] text-[var(--auth-alert-danger-fg)] text-xs flex items-start gap-2 leading-relaxed"
              >
                <i class="pi pi-exclamation-circle text-sm shrink-0 mt-0.5" aria-hidden="true"></i>
                <span class="text-pretty">{{ errorMessage() }}</span>
              </div>
            }

            <form [formGroup]="form" (ngSubmit)="onSubmit()" [attr.aria-busy]="loading()" novalidate class="space-y-4">
              <app-form-field
                #forgotEmailField
                controlId="forgot-email"
                label="Email tài khoản"
                [required]="true"
                [error]="emailError"
              >
                <input
                  [appFormControl]="forgotEmailField"
                  type="email"
                  formControlName="email"
                  placeholder="ten@vidu.vn"
                  autocomplete="email"
                  class="bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                />
              </app-form-field>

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
          }
        }

        <!-- TAB 2: KHÔI PHỤC QUA SỐ ĐIỆN THOẠI (SMS OTP) -->
        @if (activeTab() === 'phone') {
          @if (phoneResetStep() === 'completed') {
            <div
              role="status"
              data-testid="phone-reset-success"
              class="px-4 py-3.5 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--status-success-fg)] space-y-1.5 text-xs leading-relaxed"
            >
              <div class="flex items-center gap-2 font-bold">
                <i class="pi pi-check-circle text-sm shrink-0" aria-hidden="true"></i>
                <span>Đặt lại mật khẩu thành công!</span>
              </div>
              <p class="text-pretty">
                Mật khẩu mới cho số điện thoại <strong class="font-mono">{{ verifiedPhoneNumber() }}</strong> đã được cập nhật và toàn bộ phiên cũ đã được đăng xuất an&nbsp;toàn.
              </p>
            </div>

            <a
              data-testid="phone-reset-login-cta"
              routerLink="/auth/login"
              [queryParams]="phoneLoginQueryParams()"
              class="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-sm font-bold shadow-xs transition-colors"
            >
              <i class="pi pi-sign-in text-sm" aria-hidden="true"></i>
              <span>Đăng nhập ngay</span>
            </a>
          } @else if (phoneResetStep() === 'set-password') {
            @if (errorMessage()) {
              <div
                role="alert"
                class="px-3.5 py-3 rounded-xl bg-[var(--auth-alert-danger-bg)] border border-[var(--auth-alert-danger-border)] text-[var(--auth-alert-danger-fg)] text-xs flex items-start gap-2 leading-relaxed"
              >
                <i class="pi pi-exclamation-circle text-sm shrink-0 mt-0.5" aria-hidden="true"></i>
                <span class="text-pretty">{{ errorMessage() }}</span>
              </div>
            }

            <div class="px-3.5 py-2.5 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--status-success-fg)] text-xs flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <i class="pi pi-verified text-sm shrink-0" aria-hidden="true"></i>
                <span class="truncate">Đã xác thực: <strong class="font-mono">{{ verifiedPhoneNumber() }}</strong></span>
              </div>
              <button
                type="button"
                (click)="restartPhoneReset()"
                class="min-h-11 px-2 text-xs font-bold underline underline-offset-2 shrink-0 cursor-pointer"
              >
                Đổi SĐT
              </button>
            </div>

            <form
              [formGroup]="phonePasswordForm"
              (ngSubmit)="onPhonePasswordSubmit()"
              [attr.aria-busy]="loading()"
              novalidate
              class="space-y-4"
            >
              <app-form-field
                #phoneNewPasswordField
                controlId="phone-new-password"
                label="Mật khẩu mới"
                [required]="true"
                [error]="phoneNewPasswordError"
              >
                <p-password
                  inputId="phone-new-password"
                  formControlName="newPassword"
                  [feedback]="false"
                  [toggleMask]="true"
                  placeholder="Nhập mật khẩu mới"
                  autocomplete="new-password"
                  styleClass="w-full"
                  inputStyleClass="app-form-control bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                  [invalid]="!!phoneNewPasswordError"
                  [pt]="{ pcInputText: { root: { 'aria-describedby': phoneNewPasswordDescribedBy, 'aria-invalid': phoneNewPasswordError ? 'true' : undefined } } }"
                />
              </app-form-field>

              <!-- Live Tokenized 4-Rule Password Checklist -->
              <ul
                id="phone-password-checklist"
                data-testid="phone-password-checklist"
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
                #phoneConfirmPasswordField
                controlId="phone-confirm-password"
                label="Xác nhận mật khẩu mới"
                [required]="true"
                [error]="phoneConfirmPasswordError"
              >
                <p-password
                  inputId="phone-confirm-password"
                  formControlName="confirmPassword"
                  [feedback]="false"
                  [toggleMask]="true"
                  placeholder="Nhập lại mật khẩu mới"
                  autocomplete="new-password"
                  styleClass="w-full"
                  inputStyleClass="app-form-control bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                  [invalid]="!!phoneConfirmPasswordError"
                  [pt]="{ pcInputText: { root: { 'aria-describedby': phoneConfirmPasswordField.descriptionIds() || undefined, 'aria-invalid': phoneConfirmPasswordError ? 'true' : undefined } } }"
                />
              </app-form-field>

              <button
                type="submit"
                data-testid="phone-reset-submit-btn"
                [disabled]="loading()"
                class="w-full min-h-11 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] shadow-xs transition-all duration-200 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
              >
                @if (loading()) {
                  <i class="pi pi-spin pi-spinner text-base" aria-hidden="true"></i>
                  <span>Đang cập nhật mật khẩu...</span>
                } @else {
                  <i class="pi pi-check text-base" aria-hidden="true"></i>
                  <span>Cập nhật mật khẩu mới</span>
                }
              </button>
            </form>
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

            <form (ngSubmit)="startPhoneResetOtp()" novalidate class="space-y-4">
              <div class="app-form-field">
                <label for="forgot-phone-number" class="app-field-label">
                  Số điện thoại tài khoản <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                </label>
                <div class="flex items-center gap-2">
                  <div class="relative shrink-0">
                    <select
                      id="forgot-phone-dial-code"
                      name="forgotPhoneDialCode"
                      [(ngModel)]="selectedDialCode"
                      aria-label="Chọn mã vùng quốc gia"
                      title="Chọn mã vùng quốc gia"
                      class="app-form-control !w-auto min-h-11 h-11 pl-3 pr-8 bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-semibold cursor-pointer appearance-none"
                    >
                      @for (c of countryCodes; track c.code) {
                        <option [value]="c.dialCode" [title]="c.fullNameLabel" [attr.aria-label]="c.fullNameLabel">
                          {{ c.compactLabel }}
                        </option>
                      }
                    </select>
                    <i class="pi pi-chevron-down absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)] pointer-events-none" aria-hidden="true"></i>
                  </div>
                  <div class="flex-1 min-w-0">
                    <input
                      id="forgot-phone-number"
                      name="forgotPhoneNumber"
                      type="tel"
                      autocomplete="tel"
                      [(ngModel)]="rawPhoneNumber"
                      (ngModelChange)="phoneFieldError.set(null)"
                      (blur)="onPhoneBlur()"
                      [placeholder]="phonePlaceholder"
                      class="app-form-control bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                      [attr.aria-invalid]="phoneFieldError() ? 'true' : null"
                      [attr.aria-describedby]="phoneFieldError() ? 'forgot-phone-hint forgot-phone-error' : 'forgot-phone-hint'"
                    />
                  </div>
                </div>
                <p id="forgot-phone-hint" class="app-field-hint">
                  Mã xác thực gồm 6 chữ số sẽ được gửi đến số điện thoại đã đăng ký.
                </p>
                @if (phoneFieldError()) {
                  <p id="forgot-phone-error" role="alert" class="app-field-error">{{ phoneFieldError() }}</p>
                }
              </div>

              <button
                type="submit"
                data-testid="forgot-phone-send-otp-btn"
                [disabled]="loading()"
                class="w-full min-h-11 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] shadow-xs transition-all duration-200 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
              >
                <i class="pi pi-send text-base" aria-hidden="true"></i>
                <span>Nhận mã qua SMS</span>
              </button>
            </form>
          }
        }

        @if (!isAdminPortal() && !submitted() && phoneResetStep() !== 'completed') {
          <p
            data-testid="forgot-social-helper-note"
            class="px-3.5 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs leading-relaxed flex items-start gap-2.5"
          >
            <i class="pi pi-info-circle text-[var(--brand-primary)] mt-0.5 shrink-0" aria-hidden="true"></i>
            <span class="text-pretty">
              Tài khoản <strong>Google</strong> có thể đăng nhập trực tiếp bằng Google (hoặc thiết lập mật khẩu qua kênh <strong>Email</strong>). Nếu đã đăng ký bằng <strong>số điện thoại</strong>, bạn có thể nhận mã qua SMS để đặt mật khẩu mới.
            </span>
          </p>
        }
      </div>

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

    <app-phone-otp-modal
      [visible]="showPhoneOtpModal()"
      (visibleChange)="showPhoneOtpModal.set($event)"
      [mode]="'reset-password'"
      [dialCode]="selectedDialCode"
      [initialPhoneNumber]="formattedPhoneForModal"
      [autoSendOnOpen]="true"
      (verified)="onPhoneOtpVerified($event)"
    />
  `
})
export class ForgotPasswordPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef);

  readonly emailTabBtn = viewChild<ElementRef<HTMLButtonElement>>('emailTabBtn');
  readonly phoneTabBtn = viewChild<ElementRef<HTMLButtonElement>>('phoneTabBtn');

  readonly countryCodes = SUPPORTED_PHONE_DIAL_CODES;

  activeTab = signal<ForgotPasswordTab>('email');
  loading = signal(false);
  submitted = signal(false);
  errorMessage = signal<string | null>(null);
  responseMessage = signal('Nếu email tồn tại trên hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi đến hộp thư của bạn.');

  // Phone SMS OTP reset state (token stays strictly in signal memory — NEVER in URL)
  phoneResetStep = signal<PhoneResetStep>('verify-phone');
  phoneFieldError = signal<string | null>(null);
  showPhoneOtpModal = signal(false);
  verifiedPhoneNumber = signal<string>('');
  private readonly verifiedFirebaseToken = signal<string>('');
  private readonly phoneNewPasswordDraft = signal<string>('');

  selectedDialCode: string = '+84';
  rawPhoneNumber: string = '';
  formattedPhoneForModal: string = '';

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

  readonly isAdminPortal = computed(() => isManagementPortal(convertToParamMap(this.loginQueryParams())));

  readonly phoneLoginQueryParams = computed<Record<string, string>>(() => {
    const params = { ...this.loginQueryParams() };
    const phone = this.verifiedPhoneNumber().trim();
    if (phone) {
      params['identifier'] = phone;
    }
    return params;
  });

  readonly passwordRules = computed(() => {
    const val = this.phoneNewPasswordDraft();
    return {
      minLength: val.length >= 8,
      hasUpperAndLower: /[A-Z]/.test(val) && /[a-z]/.test(val),
      hasDigit: /[0-9]/.test(val),
      hasSpecial: /[^a-zA-Z0-9]/.test(val)
    };
  });

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]]
  });

  phonePasswordForm = this.fb.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100), strongPasswordValidator]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: passwordMatchValidator }
  );

  get emailError(): string {
    const control = this.form.controls.email;
    if (!control.touched || control.valid) return '';
    return 'Vui lòng nhập địa chỉ email hợp lệ.';
  }

  get phonePlaceholder(): string {
    const opt = findPhoneDialCodeOption(this.selectedDialCode);
    return opt ? `Ví dụ: ${opt.placeholder}` : 'Ví dụ: 912 345 678';
  }

  get phoneNewPasswordError(): string {
    const control = this.phonePasswordForm.controls.newPassword;
    if (!control.touched) return '';
    if (control.hasError('required')) return 'Vui lòng nhập mật khẩu mới.';
    if (control.hasError('minlength')) return 'Mật khẩu cần ít nhất 8 ký tự.';
    if (control.hasError('requiresUppercase')) return 'Mật khẩu cần ít nhất 1 chữ hoa (A-Z).';
    if (control.hasError('requiresLowercase')) return 'Mật khẩu cần ít nhất 1 chữ thường (a-z).';
    if (control.hasError('requiresDigit')) return 'Mật khẩu cần ít nhất 1 chữ số (0-9).';
    if (control.hasError('requiresSpecialChar')) return 'Mật khẩu cần ít nhất 1 ký tự đặc biệt.';
    return '';
  }

  get phoneNewPasswordDescribedBy(): string {
    return this.phoneNewPasswordError ? 'phone-password-checklist phone-new-password-error' : 'phone-password-checklist';
  }

  get phoneConfirmPasswordError(): string {
    const control = this.phonePasswordForm.controls.confirmPassword;
    if (!control.touched) return '';
    if (control.hasError('required')) return 'Vui lòng xác nhận mật khẩu mới.';
    if (control.hasError('mismatch')) return 'Mật khẩu xác nhận không khớp.';
    return '';
  }

  ngOnInit(): void {
    this.phonePasswordForm.controls.newPassword.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(val => this.phoneNewPasswordDraft.set(val ?? ''));

    const snapIdentifier = (
      this.route.snapshot?.queryParams?.['identifier'] ??
      this.route.snapshot?.queryParamMap?.get('identifier') ??
      this.route.snapshot?.queryParams?.['email'] ??
      this.route.snapshot?.queryParamMap?.get('email') ??
      ''
    ).trim();
    if (snapIdentifier) {
      this.applyPrefillIdentifier(snapIdentifier);
    }

    this.route.queryParams?.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      if (params?.['portal'] !== undefined) {
        this.portalParam.set(params['portal'] || null);
      }
      if (params?.['returnUrl'] !== undefined) {
        this.returnUrl.set(params['returnUrl'] || null);
      }
      const qId = typeof params?.['identifier'] === 'string'
        ? params['identifier'].trim()
        : (typeof params?.['email'] === 'string' ? params['email'].trim() : '');
      if (qId) {
        this.applyPrefillIdentifier(qId);
      }
    });

    this.route.queryParamMap?.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const p = params.get('portal');
      const ret = params.get('returnUrl');
      if (p !== null) this.portalParam.set(p);
      if (ret !== null) this.returnUrl.set(ret);
      const qId = (params.get('identifier') ?? params.get('email') ?? '').trim();
      if (qId) {
        this.applyPrefillIdentifier(qId);
      }
    });
  }

  private applyPrefillIdentifier(raw: string): void {
    if (isValidPhoneIdentifier(raw)) {
      this.activeTab.set('phone');
      const cleaned = raw.replace(/[\s\-\.\(\)]/g, '');
      if (cleaned.startsWith('+')) {
        const matched = SORTED_PHONE_DIAL_CODES_BY_LENGTH.find(c => cleaned.startsWith(c.dialCode));
        if (matched) {
          this.selectedDialCode = matched.dialCode;
          const local = cleaned.slice(matched.dialCode.length);
          this.rawPhoneNumber = formatLocalPhoneForDisplay(local.startsWith('0') ? local.slice(1) : local, matched.dialCode);
          return;
        }
      }
      this.rawPhoneNumber = formatLocalPhoneForDisplay(cleaned, this.selectedDialCode);
      return;
    }

    if (!this.form.controls.email.dirty) {
      this.form.patchValue({ email: raw });
    }
  }

  setTab(tab: ForgotPasswordTab): void {
    this.activeTab.set(tab);
    this.errorMessage.set(null);
    this.phoneFieldError.set(null);
  }

  onTabKeydown(event: KeyboardEvent): void {
    const tabs: readonly ForgotPasswordTab[] = ['email', 'phone'];
    const currentIndex = tabs.indexOf(this.activeTab());
    let nextTab: ForgotPasswordTab | null = null;

    switch (event.key) {
      case 'ArrowRight':
        nextTab = tabs[(currentIndex + 1) % tabs.length];
        break;
      case 'ArrowLeft':
        nextTab = tabs[(currentIndex - 1 + tabs.length) % tabs.length];
        break;
      case 'Home':
        nextTab = tabs[0];
        break;
      case 'End':
        nextTab = tabs[tabs.length - 1];
        break;
      default:
        return;
    }

    event.preventDefault();
    this.setTab(nextTab);
    const targetBtn =
      nextTab === 'email'
        ? (this.emailTabBtn()?.nativeElement ?? this.element.nativeElement.querySelector<HTMLButtonElement>('#forgot-tab-email'))
        : (this.phoneTabBtn()?.nativeElement ?? this.element.nativeElement.querySelector<HTMLButtonElement>('#forgot-tab-phone'));
    targetBtn?.focus();
  }

  onPhoneBlur(): void {
    const trimmed = this.rawPhoneNumber.trim();
    if (!trimmed || trimmed.startsWith('+')) return;
    this.rawPhoneNumber = formatLocalPhoneForDisplay(trimmed, this.selectedDialCode);
  }

  startPhoneResetOtp(): void {
    if (this.loading()) return;
    const raw = this.rawPhoneNumber.trim();
    if (!raw) {
      this.phoneFieldError.set('Vui lòng nhập số điện thoại.');
      this.element.nativeElement.querySelector<HTMLInputElement>('#forgot-phone-number')?.focus();
      return;
    }

    const digits = raw.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) {
      this.phoneFieldError.set('Số điện thoại không hợp lệ (từ 8 đến 15 chữ số).');
      this.element.nativeElement.querySelector<HTMLInputElement>('#forgot-phone-number')?.focus();
      return;
    }

    if (raw.startsWith('+')) {
      const e164 = `+${digits}`;
      const matched = SORTED_PHONE_DIAL_CODES_BY_LENGTH.find(c => e164.startsWith(c.dialCode));
      if (matched) {
        this.selectedDialCode = matched.dialCode;
      }
      this.formattedPhoneForModal = e164;
    } else {
      const stripped = digits.startsWith('0') ? digits.substring(1) : digits;
      this.rawPhoneNumber = formatLocalPhoneForDisplay(raw, this.selectedDialCode);
      this.formattedPhoneForModal = `${this.selectedDialCode}${stripped}`;
    }

    this.errorMessage.set(null);
    this.phoneFieldError.set(null);
    this.showPhoneOtpModal.set(true);
  }

  onPhoneOtpVerified(event: PhoneOtpVerifiedEvent): void {
    if (!event.success || !event.firebaseIdToken) {
      this.errorMessage.set('Không nhận được mã xác thực qua SMS. Vui lòng thử lại.');
      return;
    }
    this.verifiedPhoneNumber.set(event.phoneNumber);
    this.verifiedFirebaseToken.set(event.firebaseIdToken);
    this.errorMessage.set(null);
    this.phonePasswordForm.reset({ newPassword: '', confirmPassword: '' });
    this.phoneNewPasswordDraft.set('');
    this.phoneResetStep.set('set-password');
    this.cdr.markForCheck();
  }

  restartPhoneReset(): void {
    this.verifiedFirebaseToken.set('');
    this.verifiedPhoneNumber.set('');
    this.phonePasswordForm.reset({ newPassword: '', confirmPassword: '' });
    this.phoneNewPasswordDraft.set('');
    this.errorMessage.set(null);
    this.phoneResetStep.set('verify-phone');
  }

  onPhonePasswordSubmit(): void {
    if (this.loading()) return;
    const token = this.verifiedFirebaseToken();
    if (!token) {
      this.errorMessage.set('Phiên xác thực qua SMS đã hết hạn. Vui lòng xác thực lại số điện thoại.');
      this.phoneResetStep.set('verify-phone');
      return;
    }

    if (this.phonePasswordForm.invalid) {
      this.phonePasswordForm.markAllAsTouched();
      this.cdr.markForCheck();
      return;
    }

    const newPassword = this.phonePasswordForm.value.newPassword || '';
    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService
      .resetPasswordByPhone(token, newPassword)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.verifiedFirebaseToken.set('');
          this.phoneResetStep.set('completed');
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          const body = err.error as ApiResponse<unknown> | undefined;
          this.errorMessage.set(
            body?.message || 'Không thể đặt lại mật khẩu lúc này. Vui lòng kiểm tra thông tin hoặc yêu cầu mã SMS mới.'
          );
        }
      });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.cdr.markForCheck();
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
