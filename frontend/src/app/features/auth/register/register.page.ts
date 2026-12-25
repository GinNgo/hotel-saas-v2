import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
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
import { GoogleAuthButtonComponent } from '../google-auth-button.component';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiResponse } from '../../../core/models/api-response.model';
import { LoginResponse, RegisterResponse } from '../../../core/models/auth.model';
import { guestDisplayName } from '../../../core/utils/guest-identity';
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

/**
 * Trang Đăng ký tài khoản Hội viên Khách lưu trú (Guest Portal Registration) phân hệ kép:
 * - Tab 1: Đăng ký bằng Email (Tinh gọn: Họ tên, Email, Mật khẩu — không ép nhập SĐT ngay).
 * - Tab 2: Đăng ký bằng Số điện thoại (SMS OTP Firebase — đăng ký 1-chạm không cần nhớ mật khẩu).
 * - Google OAuth dùng chung nút với trang đăng nhập.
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
    GoogleAuthButtonComponent,
    PhoneOtpModalComponent
  ],
  styles: [`
    :host input::placeholder,
    :host ::ng-deep .p-password-input::placeholder {
      color: var(--text-muted);
      opacity: 1;
    }
      @media (max-height: 46rem) and (max-width: 47.99rem) {
        .registration-title { margin-bottom: .5rem; }
        .registration-title p { display: none; }
        .registration-methods { margin-block: .25rem; }
        .auth-tabs { margin-bottom: .5rem; }
        form > :not(:last-child) { margin-bottom: .375rem; }
        form .app-field-label { margin-bottom: .1875rem; }
      }
  `],
  template: `
    <div class="w-full">
      <div class="registration-title text-center mb-3">
        <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance">{{ i18n.pick('Tạo tài khoản hội viên', 'Create a member account') }}</h1>
        <p class="text-xs text-[var(--text-secondary)] mt-1.5 max-w-xs mx-auto leading-relaxed text-pretty">
          {{ i18n.pick('Quản lý đặt phòng và tích điểm sau mỗi kỳ lưu trú.', 'Manage bookings and earn points after each stay.') }}
        </p>
      </div>

      @if (errorMessage()) {
        <div
          role="alert"
          class="[overflow-wrap:anywhere] mb-5 p-3.5 rounded-xl bg-[var(--auth-alert-danger-bg)] border border-[var(--auth-alert-danger-border)] text-[var(--auth-alert-danger-fg)] text-sm flex items-start gap-2.5 animate-fade-in"
        >
          <i class="pi pi-exclamation-triangle text-base text-[var(--auth-alert-danger-fg)] mt-0.5 shrink-0" aria-hidden="true"></i>
          <span>{{ registrationErrorText() }}</span>
        </div>
      }

      <app-google-auth-button
        [busy]="loading()"
        (credential)="handleGoogleCredential($event)"
        (fallback)="registerWithGoogle()"
      />
      <div class="registration-methods flex items-center gap-3 my-2 text-xs text-[var(--text-muted)]" aria-hidden="true">
        <span class="flex-1 border-t border-[var(--border-subtle)]"></span>
        {{ i18n.pick('hoặc', 'or') }}
        <span class="flex-1 border-t border-[var(--border-subtle)]"></span>
      </div>

      <!-- 1. BỘ CHUYỂN TAB ĐĂNG KÝ (EMAIL vs SỐ ĐIỆN THOẠI) -->
      <div
        role="tablist"
        [attr.aria-label]="i18n.pick('Phương thức đăng ký', 'Sign-up method')"
        class="auth-tabs mb-3"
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
          <span class="text-balance">Email</span>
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
          <span class="text-balance">{{ i18n.pick('Điện thoại', 'Phone') }}</span>
        </button>
      </div>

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
          class="space-y-3"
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
              {{ i18n.pick('Email nhận phiếu xác nhận', 'Email for booking confirmations') }} <span aria-hidden="true">*</span><span class="sr-only"> {{ i18n.pick('(bắt buộc)', '(required)') }}</span>
            </label>
            <input
              id="email"
              formControlName="email"
              type="email"
              autocomplete="email"
                autocapitalize="none"
                spellcheck="false"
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
              [feedback]="false"
              [toggleMask]="true"
              [placeholder]="i18n.pick('Tạo mật khẩu mới', 'Create a password')"
              autocomplete="new-password"
              styleClass="w-full"
              inputStyleClass="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
              [invalid]="!!passwordError"
              [pt]="{ pcInputText: { root: { 'aria-describedby': passwordDescribedBy, 'aria-invalid': passwordError ? 'true' : undefined } } }"
            />
            <ul id="password-rules-hint" [attr.aria-label]="i18n.pick('Yêu cầu mật khẩu', 'Password requirements')" class="grid grid-cols-[auto_auto_1fr] gap-x-2 gap-y-1 mt-1.5 text-xs leading-4 text-pretty text-[var(--text-secondary)]">
              @for (rule of passwordRules; track rule.key) {
                @let missing = !emailRegisterForm.controls.password.value || emailRegisterForm.controls.password.hasError(rule.key);
                <li [attr.data-met]="!missing" class="inline-flex gap-0.5 items-center last:col-span-2 data-[met=true]:text-[var(--brand-primary)]">
                  <span aria-hidden="true" class="w-3 shrink-0 text-center font-bold">{{ missing ? '–' : '✓' }}</span>
                  <span class="sr-only">{{ missing ? i18n.pick('Còn thiếu', 'Missing') : i18n.pick('Đã đạt', 'Met') }}</span>
                  {{ i18n.pick(rule.label, rule.en) }}
                </li>
              }
            </ul>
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
            } @else if (emailRegisterForm.controls.confirmPassword.value && emailRegisterForm.controls.confirmPassword.valid && emailRegisterForm.controls.password.valid) {
                <p role="status" class="text-xs text-[var(--brand-primary)] mt-1">
                  <i class="pi pi-check-circle" aria-hidden="true"></i> {{ i18n.pick('Mật khẩu trùng khớp', 'Passwords match') }}
                </p>
              }
          </div>

          <!-- Submit Button -->
          <div class="pt-1">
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
          <p class="text-center text-xs text-[var(--text-secondary)]">{{ i18n.pick('Bạn có thể xác thực số điện thoại khi giữ phòng.', 'You can verify your phone number when reserving a room.') }}</p>
        </form>
      }

      <!-- 2B. TAB 2: FORM ĐĂNG KÝ BẰNG SỐ ĐIỆN THOẠI (SMS OTP FIREBASE) -->
      @if (activeTab() === 'phone') {
        <form
          (ngSubmit)="startPhoneRegistration()"
          novalidate
          class="space-y-3"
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
              maxlength="100"
              type="text"
              autocomplete="name"
              [placeholder]="i18n.pick('Ví dụ: Nguyễn Văn A', 'Example: Nguyễn Văn A')"
              class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
            />
          </div>

          <!-- Phone Number with Country Code -->
          <div class="app-form-field">
            <label for="regPhoneNumber" class="app-field-label">
              {{ i18n.pick('Số điện thoại nhận mã SMS', 'Phone number for verification') }} <span aria-hidden="true">*</span><span class="sr-only"> {{ i18n.pick('(bắt buộc)', '(required)') }}</span>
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
              {{ i18n.pick('Bạn sẽ nhận mã xác thực gồm 6 chữ số qua SMS.', 'You will receive a six-digit verification code by SMS.') }}
            </p>
            @if (phoneError()) {
              <p id="regPhoneNumber-error" role="alert" class="app-field-error">{{ i18n.pick(phoneError() || '', phoneError() === 'Vui lòng nhập số điện thoại.' ? 'Enter your phone number.' : 'Enter a valid phone number with 8 to 15 digits.') }}</p>
            }
          </div>

          <!-- Progressive Profiling Notice (flat subtle background without nested card border/shadow) -->
          <p class="px-3 py-2.5 rounded-lg bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs leading-relaxed flex items-start gap-2">
            <i class="pi pi-bolt text-[var(--brand-primary)] mt-0.5 shrink-0" aria-hidden="true"></i>
            <span class="text-pretty">{{ i18n.pick('Bạn có thể bổ sung email sau để nhận phiếu xác nhận và Hóa đơn lưu trú PDF.', 'You can add an email later to receive a booking confirmation and PDF invoice.') }}</span>
          </p>

          <!-- Action Button: Open SMS OTP Modal -->
          <div class="pt-1">
            <button
              type="submit"
              [disabled]="loading()"
              class="w-full min-h-11 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] shadow-xs transition-all duration-200 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
            >
              <i class="pi pi-send text-sm" aria-hidden="true"></i>
              <span>{{ i18n.pick('Nhận mã qua SMS', 'Get a code by SMS') }}</span>
            </button>
          </div>
        </form>
      }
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
      [rememberMe]="false"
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
  private readonly titleService = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef);

  readonly emailTabBtn = viewChild<ElementRef<HTMLButtonElement>>('emailTabBtn');
  readonly phoneTabBtn = viewChild<ElementRef<HTMLButtonElement>>('phoneTabBtn');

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

  readonly passwordRules = [
    { key: 'minlength', label: 'Từ 8 ký tự', en: 'At least 8 characters' },
    { key: 'requiresUppercase', label: 'Chữ hoa', en: 'Uppercase letter' },
    { key: 'requiresLowercase', label: 'Chữ thường', en: 'Lowercase letter' },
    { key: 'requiresDigit', label: 'Chữ số', en: 'Number' },
    { key: 'requiresSpecialChar', label: 'Ký tự đặc biệt', en: 'Special character' },
  ] as const;

  emailRegisterForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), passwordComplexityValidator]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: passwordMatchValidator });

  get fullNameError(): string {
    const control = this.emailRegisterForm.controls.fullName;
    if (!control.touched) return '';
    if (control.hasError('required') || control.hasError('pattern')) return this.i18n.pick('Họ tên không được để trống', 'Enter your full name');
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
        } else {
          this.errorMessage.set(response?.message || 'Đăng ký không thành công. Vui lòng thử lại.');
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
      this.navigateToReturnUrl(this.returnUrl(), '/booking/profile');
    }
  }

  handleGoogleCredential(idToken: string): void {
    if (!idToken || this.loading()) return;
    this.loading.set(true);
    this.errorMessage.set(null);
    this.submitGoogleIdToken(idToken);
  }

  private submitGoogleIdToken(idToken: string): void {
    this.authService.googleLogin(idToken, false).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.loading.set(false);
        const name = guestDisplayName(response.user.fullName);
        this.notification.success(name
          ? this.i18n.pick(`Đăng ký Google thành công! Chào mừng ${name}`, `Signed up with Google. Welcome, ${name}!`)
          : this.i18n.pick('Đăng ký Google thành công!', 'Signed up with Google.'));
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
      if (this.destroyRef.destroyed) return;
      const idToken = user.idToken;
      if (!idToken) throw new Error('Không nhận được mã xác thực Google.');

      this.submitGoogleIdToken(idToken);
    } catch (err: unknown) {
      if (this.destroyRef.destroyed) return;
      this.loading.set(false);
      this.errorMessage.set(err instanceof Error && err.message ? err.message : 'Đăng ký Google không thành công.');
    }
  }
}
