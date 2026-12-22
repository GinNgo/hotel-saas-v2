import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  OnInit,
  computed,
  effect,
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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { Password } from 'primeng/password';
import { I18nService } from '../../../core/i18n/i18n.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ThemeService } from '../../../core/services/theme.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiResponse } from '../../../core/models/api-response.model';
import { LoginResponse, RegisterResponse } from '../../../core/models/auth.model';
import { PhoneOtpModalComponent } from '../phone-otp-modal/phone-otp-modal.component';
import { SocialAuthService } from '../../../core/services/social-auth.service';
import {
  SORTED_PHONE_DIAL_CODES_BY_LENGTH,
  SUPPORTED_PHONE_DIAL_CODES,
  findPhoneDialCodeOption,
  formatLocalPhoneForDisplay,
} from '../../../core/constants/phone-dial-codes.constant';

function passwordComplexityValidator(control: AbstractControl): ValidationErrors | null {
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

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmControl = control.get('confirmPassword');
  const confirmPassword = confirmControl?.value;
  if (!confirmControl) return null;

  if (password && confirmPassword && password !== confirmPassword) {
    const existingErrors = confirmControl.errors ? { ...confirmControl.errors } : {};
    existingErrors['passwordMismatch'] = true;
    confirmControl.setErrors(existingErrors);
    return { passwordMismatch: true };
  }

  if (confirmControl.hasError('passwordMismatch')) {
    const { passwordMismatch: _removed, ...rest } = confirmControl.errors ?? {};
    confirmControl.setErrors(Object.keys(rest).length > 0 ? rest : null);
  }
  return null;
}

export type RegisterTab = 'email' | 'phone';

const GOOGLE_GIS_BUTTON_OPTIONS = {
  text: 'continue_with' as const,
  shape: 'rectangular' as const,
  size: 'large' as const
};

/**
 * Trang Đăng ký tài khoản Hội viên Khách lưu trú (Guest Portal Registration) phân hệ kép:
 * - Tab 1: Đăng ký bằng Email (Tinh gọn: Họ tên, Email, Mật khẩu — không ép nhập SĐT ngay).
 * - Tab 2: Đăng ký bằng Số điện thoại (SMS OTP Firebase — đăng ký 1-chạm không cần nhớ mật khẩu).
 * - Phía dưới: Đăng ký / Đăng nhập 1-chạm qua Google OAuth (Mở popup native).
 */
@Component({
  selector: 'app-register',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    Password,
    PhoneOtpModalComponent
  ],
  styles: [`
    :host input::placeholder,
    :host ::ng-deep .p-password-input::placeholder {
      color: var(--text-muted);
      opacity: 1;
    }
  `],
  template: `
    <div class="w-full">
      <div class="text-center mb-5">
        <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance">{{ i18n.pick('Tạo tài khoản hội viên', 'Create a member account') }}</h1>
        <p class="text-xs text-[var(--text-secondary)] mt-1.5 max-w-xs mx-auto leading-relaxed text-pretty">
          {{ i18n.pick('Đăng ký để tích điểm thưởng sau mỗi kỳ lưu trú, quản lý đặt phòng và nhận phiếu xác nhận nhanh', 'Earn points on every stay, manage bookings and get your confirmations quickly.') }}
        </p>
      </div>

      <!-- 1. BỘ CHUYỂN TAB ĐĂNG KÝ (EMAIL vs SỐ ĐIỆN THOẠI) -->
      <div
        role="tablist"
        [attr.aria-label]="i18n.pick('Phương thức đăng ký', 'Sign-up method')"
        class="auth-tabs mb-5"
      >
        <button
          #emailTabBtn
          type="button"
          role="tab"
          id="register-tab-email"
          aria-controls="register-tabpanel"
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
          <span class="text-balance">{{ i18n.pick('Đăng ký bằng Email', 'Sign up by email') }}</span>
        </button>

        <button
          #phoneTabBtn
          type="button"
          role="tab"
          id="register-tab-phone"
          aria-controls="register-tabpanel"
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
          <span class="text-balance">{{ i18n.pick('Đăng ký bằng Số điện thoại', 'Sign up by phone') }}</span>
        </button>
      </div>

      @if (errorMessage()) {
        <div
          role="alert"
          class="mb-5 p-3.5 rounded-xl bg-[var(--auth-alert-danger-bg)] border border-[var(--auth-alert-danger-border)] text-[var(--auth-alert-danger-fg)] text-sm flex items-start gap-2.5 animate-fade-in"
        >
          <i class="pi pi-exclamation-triangle text-base text-[var(--auth-alert-danger-fg)] mt-0.5 shrink-0" aria-hidden="true"></i>
          <span>{{ registrationErrorText() }}</span>
        </div>
      }

      <div
        id="register-tabpanel"
        role="tabpanel"
        [attr.aria-labelledby]="activeTab() === 'email' ? 'register-tab-email' : 'register-tab-phone'"
      >
      <!-- 2A. TAB 1: FORM ĐĂNG KÝ BẰNG EMAIL (TINH GỌN, KHÔNG ÉP SĐT) -->
      @if (activeTab() === 'email') {
        <form
          [formGroup]="emailRegisterForm"
          (ngSubmit)="onEmailSubmit()"
          [attr.aria-busy]="loading()"
          novalidate
          class="space-y-4"
        >
          <!-- Full Name Field -->
          <div class="app-form-field">
            <label for="fullName" id="fullName-label" class="app-field-label">
              {{ i18n.pick('Họ và tên', 'Full name') }} <span aria-hidden="true">*</span><span class="sr-only"> {{ i18n.pick('(bắt buộc)', '(required)') }}</span>
            </label>
            <input
              id="fullName"
              formControlName="fullName"
              type="text"
              autocomplete="name"
              [placeholder]="i18n.pick('Ví dụ: Nguyễn Văn A', 'Example: Nguyễn Văn A')"
              class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
              [attr.aria-invalid]="fullNameError ? 'true' : null"
              [attr.aria-describedby]="fullNameError ? 'fullName-error' : null"
            />
            @if (fullNameError) {
              <p id="fullName-error" role="alert" class="app-field-error">{{ fullNameError }}</p>
            }
          </div>

          <!-- Email Field -->
          <div class="app-form-field">
            <label for="email" id="email-label" class="app-field-label">
              {{ i18n.pick('Email nhận thông báo & vé phòng', 'Email for notifications and booking confirmations') }} <span aria-hidden="true">*</span><span class="sr-only"> {{ i18n.pick('(bắt buộc)', '(required)') }}</span>
            </label>
            <input
              id="email"
              formControlName="email"
              type="email"
              autocomplete="email"
              [placeholder]="i18n.pick('ten@vidu.vn', 'name@example.com')"
              class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
              [attr.aria-invalid]="emailError ? 'true' : null"
              [attr.aria-describedby]="emailError ? 'email-error' : null"
            />
            @if (emailError) {
              <p id="email-error" role="alert" class="app-field-error">{{ emailError }}</p>
            }
          </div>

          <!-- Password Field -->
          <div class="app-form-field">
            <label for="password" id="password-label" class="app-field-label">
              {{ i18n.pick('Mật khẩu', 'Password') }} <span aria-hidden="true">*</span><span class="sr-only"> {{ i18n.pick('(bắt buộc)', '(required)') }}</span>
            </label>
            <p-password
              inputId="password"
              formControlName="password"
              [feedback]="true"
              [toggleMask]="true"
              [placeholder]="i18n.pick('Nhập mật khẩu của bạn', 'Enter your password')"
              [promptLabel]="i18n.pick('Nhập mật khẩu an toàn', 'Enter a secure password')"
              [weakLabel]="i18n.pick('Yếu', 'Weak')"
              [mediumLabel]="i18n.pick('Trung bình', 'Medium')"
              [strongLabel]="i18n.pick('Mạnh', 'Strong')"
              autocomplete="new-password"
              styleClass="w-full"
              inputStyleClass="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
              [invalid]="!!passwordError"
              [pt]="{ pcInputText: { root: { 'aria-describedby': passwordDescribedBy, 'aria-invalid': passwordError ? 'true' : undefined } } }"
            />
            <p id="password-rules-hint" class="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed text-pretty">
              {{ i18n.pick('Tối thiểu 8 ký tự gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt', 'Use at least 8 characters with uppercase and lowercase letters, a number and a special character.') }}
            </p>
            @if (passwordError) {
              <p id="password-error" role="alert" class="app-field-error">{{ passwordError }}</p>
            }
          </div>

          <!-- Confirm Password Field -->
          <div class="app-form-field">
            <label for="confirmPassword" id="confirmPassword-label" class="app-field-label">
              {{ i18n.pick('Xác nhận mật khẩu', 'Confirm password') }} <span aria-hidden="true">*</span><span class="sr-only"> {{ i18n.pick('(bắt buộc)', '(required)') }}</span>
            </label>
            <p-password
              inputId="confirmPassword"
              formControlName="confirmPassword"
              [feedback]="false"
              [toggleMask]="true"
              [placeholder]="i18n.pick('Nhập lại mật khẩu', 'Re-enter your password')"
              autocomplete="new-password"
              styleClass="w-full"
              inputStyleClass="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
              [invalid]="!!confirmPasswordError"
              [pt]="{ pcInputText: { root: { 'aria-describedby': confirmPasswordError ? 'confirmPassword-error' : undefined, 'aria-invalid': confirmPasswordError ? 'true' : undefined } } }"
            />
            @if (confirmPasswordError) {
              <p id="confirmPassword-error" role="alert" class="app-field-error">{{ confirmPasswordError }}</p>
            }
          </div>

          <!-- Progressive Profiling Notice (flat subtle background without nested card border/shadow) -->
          <p class="px-3 py-2.5 rounded-lg bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs leading-relaxed flex items-start gap-2">
            <i class="pi pi-info-circle text-[var(--brand-primary)] mt-0.5 shrink-0" aria-hidden="true"></i>
            <span class="text-pretty">{{ i18n.pick('Bạn không cần nhập số điện thoại lúc này. Khi đặt giữ phòng, hệ thống sẽ kích hoạt xác thực SMS OTP nhanh gọn.', 'You can add your phone number later. We’ll verify it by SMS when you reserve a room.') }}</span>
          </p>

          <!-- Submit Button -->
          <div class="pt-2">
            <button
              type="submit"
              [disabled]="loading()"
              class="w-full min-h-11 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] shadow-xs transition-all duration-200 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
            >
              @if (loading()) {
                <i class="pi pi-spin pi-spinner text-base" aria-hidden="true"></i>
                <span>{{ i18n.pick('Đang xử lý đăng ký...', 'Creating your account...') }}</span>
              } @else {
                <i class="pi pi-user-plus text-base" aria-hidden="true"></i>
                <span>{{ i18n.pick('Đăng ký bằng Email', 'Sign up by email') }}</span>
              }
            </button>
          </div>
        </form>
      }

      <!-- 2B. TAB 2: FORM ĐĂNG KÝ BẰNG SỐ ĐIỆN THOẠI (SMS OTP FIREBASE) -->
      @if (activeTab() === 'phone') {
        <form
          (ngSubmit)="startPhoneRegistration()"
          novalidate
          class="space-y-4"
        >
          <!-- Full Name Field (Optional) -->
          <div class="app-form-field">
            <label for="phoneFullName" class="app-field-label">
              {{ i18n.pick('Họ và tên hiển thị', 'Display name') }} <span class="text-[var(--text-muted)] font-normal">{{ i18n.pick('(tùy chọn)', '(optional)') }}</span>
            </label>
            <input
              id="phoneFullName"
              name="phoneFullName"
              [(ngModel)]="phoneFullName"
              type="text"
              autocomplete="name"
              [placeholder]="i18n.pick('Ví dụ: Nguyễn Văn A', 'Example: Nguyễn Văn A')"
              class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
            />
          </div>

          <!-- Phone Number with Country Code -->
          <div class="app-form-field">
            <label for="regPhoneNumber" class="app-field-label">
              {{ i18n.pick('Số điện thoại nhận mã OTP', 'Phone number for verification') }} <span aria-hidden="true">*</span><span class="sr-only"> {{ i18n.pick('(bắt buộc)', '(required)') }}</span>
            </label>
            <div class="flex gap-2 items-center">
              <div class="relative shrink-0">
                <select
                  name="selectedDialCode"
                  [(ngModel)]="selectedDialCode"
                  class="app-form-control !w-auto min-h-11 h-11 pl-3 pr-8 bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-semibold cursor-pointer appearance-none"
                  [attr.aria-label]="i18n.pick('Chọn mã vùng quốc gia', 'Choose a country calling code')"
                  [title]="i18n.pick('Chọn mã vùng quốc gia', 'Choose a country calling code')"
                >
                  @for (c of countryCodes; track c.code) {
                    <option [value]="c.dialCode" [title]="countryLabel(c)" [attr.aria-label]="countryLabel(c)">
                      {{ c.compactLabel }}
                    </option>
                  }
                </select>
                <i class="pi pi-chevron-down absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)] pointer-events-none" aria-hidden="true"></i>
              </div>

              <div class="flex-1 min-w-0">
                <input
                  id="regPhoneNumber"
                  name="regPhoneNumber"
                  [(ngModel)]="rawPhoneNumber"
                  (ngModelChange)="phoneError.set(null)"
                  (blur)="onRegPhoneBlur()"
                  type="tel"
                  autocomplete="tel"
                  [placeholder]="regPhonePlaceholder"
                  class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                  [attr.aria-invalid]="phoneError() ? 'true' : null"
                  [attr.aria-describedby]="phoneError() ? 'regPhoneNumber-hint regPhoneNumber-error' : 'regPhoneNumber-hint'"
                />
              </div>
            </div>
            <p id="regPhoneNumber-hint" class="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed text-pretty">
              {{ i18n.pick('Hệ thống sẽ gửi mã SMS OTP 6 chữ số để xác thực tức thì.', 'We’ll text you a six-digit verification code.') }}
            </p>
            @if (phoneError()) {
              <p id="regPhoneNumber-error" role="alert" class="app-field-error">{{ i18n.pick(phoneError() || '', phoneError() === 'Vui lòng nhập số điện thoại.' ? 'Enter your phone number.' : 'Enter a valid phone number with 8 to 15 digits.') }}</p>
            }
          </div>

          <!-- Progressive Profiling Notice (flat subtle background without nested card border/shadow) -->
          <p class="px-3 py-2.5 rounded-lg bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs leading-relaxed flex items-start gap-2">
            <i class="pi pi-bolt text-[var(--brand-primary)] mt-0.5 shrink-0" aria-hidden="true"></i>
            <span class="text-pretty">{{ i18n.pick('Đăng ký 1-chạm không cần mật khẩu! Sau khi đăng nhập, hệ thống sẽ gợi ý thêm Email để nhận vé phòng và Hóa đơn lưu trú PDF.', 'Sign up without a password. After signing in, add an email to receive booking confirmations and PDF invoices.') }}</span>
          </p>

          <!-- Action Button: Open SMS OTP Modal -->
          <div class="pt-2">
            <button
              type="submit"
              [disabled]="loading()"
              class="w-full min-h-11 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] shadow-xs transition-all duration-200 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
            >
              <i class="pi pi-send text-sm" aria-hidden="true"></i>
              <span>{{ i18n.pick('Gửi mã SMS OTP xác thực', 'Send verification code by SMS') }}</span>
            </button>
          </div>
        </form>
      }
      </div>

      <!-- 3. SOCIAL REGISTRATION ONE-TAP BUTTON (GOOGLE OAUTH POPUP - G0-02) -->
      <div class="mt-5 space-y-3">
        <div class="relative flex items-center justify-center py-1">
          <div class="absolute inset-0 flex items-center" aria-hidden="true">
            <div class="w-full border-t border-[var(--border-subtle)]"></div>
          </div>
          <span class="relative z-10 bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">
            {{ i18n.pick('Hoặc tiếp tục với', 'Or continue with') }}
          </span>
        </div>

        <!-- Reserved 44px wrapper so fallback button and async Google GIS iframe share identical geometry -->
        <div class="w-full min-h-11 flex items-center justify-center">
          <div
            #googleBtnContainer
            data-testid="google-gis-button-container"
            class="w-full flex items-center justify-center overflow-hidden"
            [class.hidden]="!googleGisRendered()"
            [class.min-h-11]="googleGisRendered()"
          ></div>

          @if (!googleGisRendered()) {
            <button
              type="button"
              (click)="registerWithGoogle()"
              [disabled]="loading()"
              class="w-full min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] hover:border-[var(--brand-primary)] text-[var(--text-primary)] text-xs font-semibold shadow-2xs transition-colors cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border-[var(--border-subtle)] disabled:cursor-not-allowed"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.261 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{{ i18n.pick('Tiếp tục với Google', 'Continue with Google') }}</span>
            </button>
          }
        </div>
      </div>

      <!-- 4. FOOTER LINKS -->
      <div class="mt-5 pt-4 border-t border-[var(--border-subtle)] text-center text-xs text-[var(--text-secondary)] space-y-0.5">
        <div>
          <span>{{ i18n.pick('Đã có tài khoản? ', 'Already have an account? ') }}</span>
          <a
            routerLink="/auth/login"
            [queryParams]="loginQueryParams()"
            class="inline-flex items-center min-h-11 px-1 font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:underline"
          >
            {{ i18n.pick('Đăng nhập ngay', 'Sign in') }}
          </a>
        </div>
        <div>
          <a
            routerLink="/auth/partner-register"
            class="inline-flex items-center min-h-11 px-2 gap-1.5 text-xs text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] font-semibold hover:underline"
          >
            <i class="pi pi-building text-xs shrink-0" aria-hidden="true"></i>
            <span class="text-pretty">{{ i18n.pick('Bạn là chủ khách sạn? Đăng ký mở khách sạn tại đây', 'Own a hotel? Register your property here') }}</span>
          </a>
        </div>
      </div>
    </div>

    <!-- Modal Xác thực & Đăng ký qua SMS OTP (Firebase Phone Auth) -->
    <app-phone-otp-modal
      [visible]="showPhoneOtpModal()"
      (visibleChange)="showPhoneOtpModal.set($event)"
      [mode]="'register'"
      [dialCode]="selectedDialCode"
      [initialFullName]="phoneFullName"
      [initialPhoneNumber]="formattedPhoneForModal"
      [autoSendOnOpen]="true"
      (verified)="onPhoneRegistered($event)"
    />
  `
})
export class RegisterPage implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly socialAuth = inject(SocialAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);
  private readonly themeService = inject(ThemeService);
  private readonly titleService = inject(Title);
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef);

  readonly emailTabBtn = viewChild<ElementRef<HTMLButtonElement>>('emailTabBtn');
  readonly phoneTabBtn = viewChild<ElementRef<HTMLButtonElement>>('phoneTabBtn');
  readonly googleBtnContainer = viewChild<ElementRef<HTMLElement>>('googleBtnContainer');
  readonly googleGisRendered = signal(false);
  private googleRenderVersion = 0;

  activeTab = signal<RegisterTab>('email');
  loading = signal(false);
  errorMessage = signal<string | null>(null);
  readonly registrationErrorText = computed(() => {
    const message = this.errorMessage();
    if (!message || this.i18n.isVietnamese()) return message;
    if (/google/i.test(message)) return 'Unable to sign up with Google. Please try again.';
    if (/email.*(đã|tồn tại|in use|already)/i.test(message)) return 'This email may already be registered. Try signing in.';
    return 'Unable to create your account. Check your details and try again.';
  });
  phoneError = signal<string | null>(null);
  showPhoneOtpModal = signal(false);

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

  phoneFullName: string = '';
  selectedDialCode: string = '+84';
  rawPhoneNumber: string = '';
  formattedPhoneForModal: string = '';

  readonly countryCodes = SUPPORTED_PHONE_DIAL_CODES;
  private readonly regionNames = typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;
  countryLabel(country: (typeof SUPPORTED_PHONE_DIAL_CODES)[number]): string {
    if (this.i18n.isVietnamese()) return country.fullNameLabel;
    const name = country.code === 'US' ? 'United States / Canada' : this.regionNames?.of(country.code) ?? country.code;
    return `${name} (${country.dialCode})`;
  }

  get regPhonePlaceholder(): string {
    const opt = findPhoneDialCodeOption(this.selectedDialCode);
    return `${this.i18n.pick('Ví dụ', 'Example')}: ${opt?.placeholder ?? '912 345 678'}`;
  }

  onRegPhoneBlur(): void {
    const trimmed = this.rawPhoneNumber.trim();
    if (!trimmed || !/^[\d\s.()-]+$/.test(trimmed)) return;
    this.rawPhoneNumber = formatLocalPhoneForDisplay(trimmed, this.selectedDialCode);
  }

  emailRegisterForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), passwordComplexityValidator]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: passwordMatchValidator });

  get fullNameError(): string {
    const control = this.emailRegisterForm.controls.fullName;
    if (!control.touched) return '';
    if (control.hasError('required')) return this.i18n.pick('Họ tên không được để trống', 'Enter your full name');
    if (control.hasError('maxlength')) return this.i18n.pick('Họ tên tối đa 100 ký tự', 'Use up to 100 characters for your name');
    return '';
  }

  get emailError(): string {
    const control = this.emailRegisterForm.controls.email;
    if (!control.touched) return '';
    if (control.hasError('required')) return this.i18n.pick('Email không được để trống', 'Enter your email address');
    if (control.hasError('email')) return this.i18n.pick('Email không đúng định dạng', 'Enter a valid email address');
    return '';
  }

  get passwordError(): string {
    const control = this.emailRegisterForm.controls.password;
    if (!control.touched) return '';
    if (control.hasError('required')) return this.i18n.pick('Mật khẩu không được để trống', 'Enter your password');
    if (control.hasError('minlength')) return this.i18n.pick('Mật khẩu cần ít nhất 8 ký tự', 'Use at least 8 characters');
    if (control.hasError('requiresUppercase')) return this.i18n.pick('Mật khẩu cần ít nhất 1 chữ hoa (A-Z)', 'Include at least one uppercase letter (A–Z)');
    if (control.hasError('requiresLowercase')) return this.i18n.pick('Mật khẩu cần ít nhất 1 chữ thường (a-z)', 'Include at least one lowercase letter (a–z)');
    if (control.hasError('requiresDigit')) return this.i18n.pick('Mật khẩu cần ít nhất 1 chữ số (0-9)', 'Include at least one number (0–9)');
    if (control.hasError('requiresSpecialChar')) return this.i18n.pick('Mật khẩu cần ít nhất 1 ký tự đặc biệt', 'Include at least one special character');
    return '';
  }

  get passwordDescribedBy(): string {
    return this.passwordError ? 'password-rules-hint password-error' : 'password-rules-hint';
  }

  get confirmPasswordError(): string {
    const control = this.emailRegisterForm.controls.confirmPassword;
    if (!control.touched) return '';
    if (control.hasError('required')) return this.i18n.pick('Xác nhận mật khẩu không được để trống', 'Confirm your password');
    if (control.hasError('passwordMismatch')) return this.i18n.pick('Mật khẩu xác nhận không khớp', 'The passwords do not match');
    return '';
  }

  constructor() {
    effect(() => {
      this.portalParam();
      this.titleService.setTitle(this.i18n.pick('Đăng ký tài khoản — LuxeStay', 'Create an account — LuxeStay'));
    });

    effect(() => {
      const containerRef = this.googleBtnContainer();
      const isDark = this.themeService.isDark();
      const version = ++this.googleRenderVersion;
      if (!containerRef?.nativeElement) {
        this.googleGisRendered.set(false);
        return;
      }

      const container = containerRef.nativeElement;
      container.innerHTML = '';
      const measuredWidth = container.clientWidth || container.parentElement?.clientWidth || 360;
      const width = Math.min(400, Math.max(240, Math.floor(measuredWidth)));

      this.googleGisRendered.set(false);
      void this.socialAuth
        .renderGoogleButton(
          container,
          idToken => {
            this.ngZone.run(() => this.handleGoogleCredential(idToken));
          },
          {
            ...GOOGLE_GIS_BUTTON_OPTIONS,
            locale: this.i18n.locale(),
            width,
            theme: isDark ? 'filled_black' : 'outline'
          }
        )
        .then(rendered => {
          if (version === this.googleRenderVersion && !this.destroyRef.destroyed) {
            this.googleGisRendered.set(rendered);
          }
        });
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.portalParam.set(params.get('portal'));
      this.returnUrl.set(params.get('returnUrl'));
    });
  }

  setTab(tab: RegisterTab): void {
    this.activeTab.set(tab);
    this.errorMessage.set(null);
    this.phoneError.set(null);
  }

  onTabKeydown(event: KeyboardEvent): void {
    const tabs: readonly RegisterTab[] = ['email', 'phone'];
    const currentIndex = tabs.indexOf(this.activeTab());
    let nextTab: RegisterTab | null = null;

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
        ? (this.emailTabBtn()?.nativeElement ??
          this.element.nativeElement.querySelector<HTMLButtonElement>('#register-tab-email'))
        : (this.phoneTabBtn()?.nativeElement ??
          this.element.nativeElement.querySelector<HTMLButtonElement>('#register-tab-phone'));
    targetBtn?.focus();
  }

  onEmailSubmit(): void {
    if (this.loading()) return;
    if (this.emailRegisterForm.invalid) {
      this.emailRegisterForm.markAllAsTouched();
      this.cdr.markForCheck();
      const firstInvalidField = (['fullName', 'email', 'password', 'confirmPassword'] as const).find(
        key => this.emailRegisterForm.controls[key].invalid
      );
      if (firstInvalidField) {
        this.element.nativeElement.querySelector<HTMLInputElement>(`#${firstInvalidField}`)?.focus();
      }
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const { fullName, email, password } = this.emailRegisterForm.getRawValue();

    this.authService.register({
      fullName: fullName!.trim(),
      email: email!.trim().toLowerCase(),
      phoneNumber: undefined,
      password: password!,
      appUrl: typeof window !== 'undefined' ? window.location.origin : undefined
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response: ApiResponse<RegisterResponse>) => {
        this.loading.set(false);
        const bare = response as unknown as Partial<RegisterResponse> | null;
        if (response?.success || response?.data?.userId || response?.data || bare?.userId) {
          this.notification.success(
            this.i18n.pick('Đăng ký tài khoản thành công! Thư xác thực tài khoản đã được gửi đến email của bạn. Vui lòng mở hộp thư để bấm liên kết kích hoạt.', 'Account created. Open the verification email and follow the link to activate your account.')
          );
          const qp = this.loginQueryParams();
          if (Object.keys(qp).length > 0) {
            void this.router.navigate(['/auth/login'], { queryParams: qp });
          } else {
            void this.router.navigate(['/auth/login']);
          }
        } else if (response?.message) {
          this.errorMessage.set(response.message);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const body = err.error as ApiResponse<unknown>;
        this.errorMessage.set(body?.message || 'Đăng ký không thành công. Vui lòng thử lại.');
      }
    });
  }

  startPhoneRegistration(): void {
    if (this.loading()) return;
    const raw = this.rawPhoneNumber.trim();
    if (!raw) {
      this.phoneError.set('Vui lòng nhập số điện thoại.');
      this.element.nativeElement.querySelector<HTMLInputElement>('#regPhoneNumber')?.focus();
      return;
    }

    const compact = raw.replace(/[\s.()-]/g, '');
    const digits = compact.replace(/^\+/, '');
    const includesCountryCode = compact.startsWith('+') ||
      (this.selectedDialCode === '+84' && /^84\d{9}$/.test(compact));
    const e164 = includesCountryCode ? `+${digits}` : `${this.selectedDialCode}${digits.replace(/^0/, '')}`;
    if (!/^\+?\d{8,15}$/.test(compact) || !/^\+[1-9]\d{7,14}$/.test(e164)) {
      this.phoneError.set('Số điện thoại không hợp lệ (từ 8 đến 15 chữ số).');
      this.element.nativeElement.querySelector<HTMLInputElement>('#regPhoneNumber')?.focus();
      return;
    }

    if (includesCountryCode) {
      const matched = SORTED_PHONE_DIAL_CODES_BY_LENGTH.find((c) => e164.startsWith(c.dialCode));
      if (matched) {
        this.selectedDialCode = matched.dialCode;
      }
    } else {
      this.rawPhoneNumber = formatLocalPhoneForDisplay(raw, this.selectedDialCode);
    }
    this.formattedPhoneForModal = e164;

    this.errorMessage.set(null);
    this.phoneError.set(null);
    this.showPhoneOtpModal.set(true);
  }

  private navigateToReturnUrl(rawReturnUrl: string | null, fallback: string): void {
    const candidate = rawReturnUrl?.trim() ?? '';
    const hasUnsafeChars =
      /[\u0000-\u001F\u007F]/.test(candidate) ||
      candidate.split(/[?#]/)[0].includes('\\');
    const safeTarget =
      candidate.startsWith('/') && !candidate.startsWith('//') && !hasUnsafeChars
        ? candidate
        : fallback;
    void this.router.navigateByUrl(safeTarget);
  }

  onPhoneRegistered(event: { success: boolean; loginResponse?: LoginResponse; phoneNumber: string }): void {
    if (event.success) {
      this.notification.success(this.i18n.pick(`Chào mừng quý khách! Đăng ký thành công số điện thoại ${event.phoneNumber}`, `Welcome! You registered with ${event.phoneNumber}.`));
      this.navigateToReturnUrl(this.returnUrl(), '/booking/profile');
    }
  }

  private handleGoogleCredential(idToken: string): void {
    if (!idToken || this.loading()) return;
    this.loading.set(true);
    this.errorMessage.set(null);
    this.submitGoogleIdToken(idToken);
  }

  private submitGoogleIdToken(idToken: string): void {
    this.authService.googleLogin(idToken).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.loading.set(false);
        this.notification.success(this.i18n.pick(`Đăng ký Google thành công! Chào mừng ${response.user.fullName}`, `Signed up with Google. Welcome, ${response.user.fullName}!`));
        this.navigateToReturnUrl(this.returnUrl(), '/booking/profile');
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.detail || err.error?.message || 'Đăng ký Google thất bại.');
      }
    });
  }

  async registerWithGoogle(): Promise<void> {
    if (this.loading()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const user = await this.socialAuth.signInWithGoogle();
      const idToken = user.idToken;
      if (!idToken) throw new Error('Không nhận được mã xác thực Google.');

      this.submitGoogleIdToken(idToken);
    } catch (err: unknown) {
      this.loading.set(false);
      this.errorMessage.set(err instanceof Error && err.message ? err.message : 'Đăng ký Google không thành công.');
    }
  }
}
