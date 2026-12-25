import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  NgZone,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../../../core/i18n/i18n.service';
import { FirebaseAuthService } from '../../../core/services/firebase-auth.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { LoginResponse } from '../../../core/models/auth.model';
import { guestDisplayName } from '../../../core/utils/guest-identity';
import { environment } from '../../../../environments/environment';
import {
  SORTED_PHONE_DIAL_CODES_BY_LENGTH,
  SUPPORTED_PHONE_DIAL_CODES,
  SupportedPhoneDialCode,
  findPhoneDialCodeOption,
  formatLocalPhoneForDisplay,
} from '../../../core/constants/phone-dial-codes.constant';

export type PhoneOtpMode = 'login' | 'verify' | 'register' | 'link' | 'verify-for-booking' | 'reset-password';

export type PhoneOtpStep = 'phone' | 'otp' | 'complete-profile';

export type PhoneDialCodeOption = SupportedPhoneDialCode;

export interface PhoneOtpVerifiedEvent {
  success: boolean;
  loginResponse?: LoginResponse;
  phoneNumber: string;
  firebaseIdToken?: string;
}

export const POPULAR_PHONE_DIAL_CODES: readonly PhoneDialCodeOption[] = SUPPORTED_PHONE_DIAL_CODES;

@Component({
  selector: 'app-phone-otp-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, A11yModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host input::placeholder {
      color: var(--text-muted);
      opacity: 1;
    }
  `],
  template: `
    @if (visible) {
      <div
        [cdkTrapFocus]="!awaitingRecaptcha()"
        [cdkTrapFocusAutoCapture]="!awaitingRecaptcha()"
        class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[var(--surface-overlay)] animate-fade-in"
        [class.backdrop-blur-xs]="!awaitingRecaptcha()"
        [class.pointer-events-none]="awaitingRecaptcha()"
        role="dialog"
        aria-modal="true"
        aria-labelledby="phone-otp-modal-title"
        (keydown.escape)="closeModal()"
      >
        <div class="relative z-[65] pointer-events-auto bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl border border-[var(--border-subtle)] shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in duration-150">
          <!-- 1. Header -->
          <div class="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] flex items-center justify-center font-bold shrink-0" aria-hidden="true">
                <i class="pi pi-phone text-sm" aria-hidden="true"></i>
              </div>
              <div class="min-w-0">
                <h2 id="phone-otp-modal-title" class="font-bold text-[var(--text-primary)] text-sm text-balance">
                  {{ modalTitle }}
                </h2>
                <p class="text-xs text-[var(--text-muted)]">{{ modalSubtitle }}</p>
              </div>
            </div>
            <button
              type="button"
              (click)="closeModal()"
              [attr.aria-label]="i18n.pick('Đóng hộp thoại xác thực số điện thoại', 'Close verification dialog')"
              class="min-h-11 min-w-11 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors shrink-0"
            >
              <i class="pi pi-times text-xs" aria-hidden="true"></i>
            </button>
          </div>

          <!-- Mode Notice for Booking -->
          @if (isBookingVerifyMode) {
            <div class="px-3.5 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs leading-relaxed flex items-start gap-2.5">
              <i class="pi pi-shield text-[var(--brand-primary)] mt-0.5 shrink-0" aria-hidden="true"></i>
              <span class="text-pretty">{{ i18n.pick('Xác thực số điện thoại bằng mã SMS để giữ chỗ và nhận mã PIN khóa\u00a0phòng.', 'Verify your phone by SMS to place a room on hold.') }}</span>
            </div>
          }

          <!-- Mode Notice for Password Reset -->
          @if (mode === 'reset-password') {
            <div class="px-3.5 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs leading-relaxed flex items-start gap-2.5">
              <i class="pi pi-lock text-[var(--brand-primary)] mt-0.5 shrink-0" aria-hidden="true"></i>
              <span class="text-pretty">{{ i18n.pick('Xác thực số điện thoại đã đăng ký để tạo mật khẩu mới mà không làm lộ phiên đăng\u00a0nhập.', 'Verify your registered phone number to reset your password securely.') }}</span>
            </div>
          }

          <!-- 2. Thông báo lỗi / trạng thái -->
          @if (errorMessage()) {
            <div
              id="phone-otp-error"
              role="alert"
              class="px-3.5 py-3 rounded-xl bg-[var(--auth-alert-danger-bg)] border border-[var(--auth-alert-danger-border)] text-[var(--auth-alert-danger-fg)] text-xs leading-relaxed flex items-start gap-2.5"
            >
              <i class="pi pi-exclamation-circle text-[var(--auth-alert-danger-fg)] mt-0.5 shrink-0" aria-hidden="true"></i>
              <span class="text-pretty">{{ verificationError(errorMessage()) }}</span>
            </div>
          }

          @if (statusMessage()) {
            <div
              role="status"
              class="px-3.5 py-3 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--status-success-fg)] text-xs leading-relaxed flex items-start gap-2.5"
            >
              <i class="pi pi-check-circle text-[var(--status-success-fg)] mt-0.5 shrink-0" aria-hidden="true"></i>
              <span class="text-pretty">{{ i18n.pick(statusMessage() || '', step() === 'complete-profile' ? 'Phone verified! Add your display name or skip this step to continue.' : 'A 6-digit verification code has been sent by SMS.') }}</span>
            </div>
          }

          <!-- BƯỚC 1: NHẬP SỐ ĐIỆN THOẠI -->
          @if (step() === 'phone') {
            <form (ngSubmit)="sendOtp()" novalidate class="space-y-3.5">
              <div>
                <label for="phone-otp-number" class="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                  {{ i18n.pick('Số điện thoại', 'Phone number') }} <span class="text-[var(--auth-alert-danger-fg)]" aria-hidden="true">*</span><span class="sr-only"> {{ i18n.pick('(bắt buộc)', '(required)') }}</span>
                </label>
                <div class="flex items-center gap-2">
                  <div class="relative shrink-0">
                    <select
                      id="phone-otp-dial-code"
                      name="phoneOtpDialCode"
                      [(ngModel)]="selectedDialCode"
                      [attr.aria-label]="i18n.pick('Chọn mã vùng quốc gia', 'Select country calling code')"
                      [title]="i18n.pick('Chọn mã vùng quốc gia', 'Select country calling code')"
                      class="app-form-control !w-auto min-h-11 h-11 pl-3 pr-7 bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-semibold cursor-pointer appearance-none"
                    >
                      @for (opt of dialCodeOptions; track opt.dialCode) {
                        <option [value]="opt.dialCode" [title]="countryLabel(opt)" [attr.aria-label]="countryLabel(opt)">{{ opt.compactLabel }}</option>
                      }
                    </select>
                    <i class="pi pi-chevron-down absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)] pointer-events-none" aria-hidden="true"></i>
                  </div>
                  <div class="flex-1 min-w-0">
                    <input
                      id="phone-otp-number"
                      name="phoneOtpNumber"
                      type="tel"
                      autocomplete="tel"
                      [(ngModel)]="phoneNumber"
                      (blur)="onPhoneInputBlur()"
                      [placeholder]="phoneInputPlaceholder"
                      maxlength="20"
                      aria-describedby="phone-otp-number-hint"
                      [attr.aria-invalid]="errorMessage() ? 'true' : null"
                      class="app-form-control min-h-11 bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] text-[var(--text-primary)] text-sm font-mono placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                    />
                  </div>
                </div>
                <p id="phone-otp-number-hint" class="text-xs text-[var(--text-muted)] mt-1.5">
                  {{ selectedDialCode === '+84' ? i18n.pick('Định dạng VN: 912 345 678 hoặc 0912 345 678', 'Vietnam: 912 345 678 or 0912 345 678') : i18n.pick('Nhập số điện thoại theo mã vùng đã chọn', 'Enter a phone number for the selected country code') }}
                </p>
              </div>

              @if (mode === 'register') {
                <div>
                  <label for="phone-otp-fullname" class="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                    {{ i18n.pick('Họ và tên hiển thị', 'Display name') }} <span class="text-[var(--text-muted)] font-normal">{{ i18n.pick('(tùy chọn)', '(optional)') }}</span>
                  </label>
                  <input
                    id="phone-otp-fullname"
                    name="phoneOtpFullName"
                    type="text"
                    autocomplete="name"
                    [(ngModel)]="fullName"
                    maxlength="100"
                    placeholder="Nguyễn Văn A"
                    aria-describedby="phone-otp-fullname-hint"
                    class="app-form-control min-h-11 bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] text-[var(--text-primary)] text-sm placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                  />
                  <p id="phone-otp-fullname-hint" class="text-xs text-[var(--text-muted)] mt-1.5">{{ i18n.pick('Dành cho khách hàng mới đăng ký lần đầu', 'For customers creating an account for the first time.') }}</p>
                </div>
              }

              <!-- Action buttons -->
              <div class="pt-2 space-y-2">
                <button
                  type="submit"
                  [disabled]="loading() || !phoneNumber.trim()"
                  class="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  @if (loading()) {
                    <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Đang gửi mã qua SMS...', 'Sending code by SMS…') }}</span>
                  } @else {
                    <i class="pi pi-send text-xs" aria-hidden="true"></i>
                    <span>{{ sendOtpActionLabel }}</span>
                  }
                </button>

                @if (mode === 'login') {
                  <button
                    type="button"
                    data-testid="otp-switch-to-password"
                    (click)="onSwitchToPassword()"
                    class="w-full min-h-11 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                  >
                    {{ i18n.pick('Đăng nhập bằng mật khẩu thay thế', 'Sign in with a password instead') }}
                  </button>
                }

                @if (enableDevQuickFill) {
                  <button
                    type="button"
                    data-testid="otp-dev-quick-fill-phone"
                    (click)="quickFillDemoPhone()"
                    class="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-semibold text-xs transition-colors cursor-pointer"
                  >
                    {{ i18n.pick('Dùng số kiểm thử (+84 123 456 789 / Mã: 123456)', 'Use test phone number') }}
                  </button>
                }

                @if (awaitingRecaptcha()) {
                  <div class="px-3.5 py-3 rounded-xl bg-[var(--auth-alert-warn-bg)] border border-[var(--auth-alert-warn-border)] text-[var(--auth-alert-warn-fg)] text-xs space-y-2.5">
                    <div class="flex items-start gap-2">
                      <i class="pi pi-shield text-[var(--auth-alert-warn-fg)] mt-0.5 shrink-0" aria-hidden="true"></i>
                      <span class="text-pretty">{{ i18n.pick('Nếu khung xác minh bảo mật hiện ra, vui lòng hoàn thành để nhận mã\u00a0SMS.', 'If a security check appears, complete it to receive your SMS code.') }}</span>
                    </div>
                    @if (showRecaptchaCancel()) {
                      <button
                        type="button"
                        (click)="cancelPendingSend()"
                        class="w-full min-h-11 py-2.5 px-3 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] border border-[var(--border-strong)] text-[var(--text-primary)] font-semibold text-xs transition-colors cursor-pointer"
                      >
                        {{ i18n.pick('Hủy & Thử lại', 'Cancel and try again') }}
                      </button>
                    }
                  </div>
                }
              </div>
            </form>
          }

          <!-- BƯỚC 2: NHẬP MÃ OTP 6 CHỮ SỐ -->
          @if (step() === 'otp') {
            <form (ngSubmit)="verifyOtp()" novalidate class="space-y-4">
              <div class="text-center py-1">
                <span class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Mã xác thực đã được gửi tới:', 'Verification code sent to:') }}</span>
                <div class="text-sm font-mono font-bold text-[var(--brand-primary)] mt-0.5">{{ normalizedPhone() }}</div>
              </div>

              <div>
                <label for="phone-otp-code" class="block text-xs font-bold text-[var(--text-secondary)] mb-1.5 text-center">
                  {{ i18n.pick('Nhập mã gồm 6 chữ số', 'Enter the 6-digit verification code') }} <span class="text-[var(--auth-alert-danger-fg)]" aria-hidden="true">*</span><span class="sr-only"> {{ i18n.pick('(bắt buộc)', '(required)') }}</span>
                </label>
                <div class="flex justify-center">
                  <input
                    id="phone-otp-code"
                    name="phoneOtpCode"
                    type="text"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    [ngModel]="otpCode"
                    (ngModelChange)="onOtpInputChange($event)"
                    maxlength="6"
                    placeholder="••••••"
                    [attr.aria-invalid]="errorMessage() ? 'true' : null"
                    class="app-form-control !w-48 min-h-12 !h-12 text-center !text-xl font-mono tracking-widest font-extrabold bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                  />
                </div>
              </div>

              <!-- Countdown timer & Resend button -->
              <div class="text-center text-xs text-[var(--text-muted)]">
                @if (countdown() > 0) {
                  <span>{{ i18n.pick('Gửi lại mã sau', 'Resend code in') }} <strong class="text-[var(--brand-primary)] font-mono tabular-nums">{{ countdown() }}s</strong></span>
                } @else {
                  <button
                    type="button"
                    (click)="sendOtp()"
                    [disabled]="loading()"
                    class="min-h-11 px-3 text-xs text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] font-bold hover:underline cursor-pointer"
                  >
                    {{ i18n.pick('Gửi lại mã qua SMS', 'Resend code') }}
                  </button>
                }
              </div>

              <div class="pt-2 space-y-2">
                <button
                  type="submit"
                  [disabled]="loading() || otpCode.trim().length < 6"
                  class="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  @if (loading()) {
                    <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Đang kiểm tra mã xác thực...', 'Verifying code…') }}</span>
                  } @else {
                    <i class="pi pi-check-circle text-xs" aria-hidden="true"></i>
                    <span>{{ verifyActionLabel }}</span>
                  }
                </button>

                <div class="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    (click)="backToPhoneStep()"
                    class="min-h-11 px-2.5 inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold cursor-pointer"
                  >
                    <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Đổi số điện thoại', 'Change phone number') }}</span>
                  </button>

                  @if (enableDevQuickFill) {
                    <button
                      type="button"
                      data-testid="otp-dev-quick-fill-code"
                      (click)="quickFillOtp('123456')"
                      class="min-h-11 px-2.5 inline-flex items-center text-xs text-[var(--auth-alert-warn-fg)] hover:underline font-bold cursor-pointer"
                    >
                      {{ i18n.pick('Nhập mã mẫu 123456', 'Use test code') }}
                    </button>
                  }
                </div>
              </div>
            </form>
          }

          <!-- Bổ sung tên nếu hồ sơ vẫn dùng tên tạm từ số điện thoại. -->
          @if (step() === 'complete-profile') {
            <form (ngSubmit)="completeProfile()" novalidate class="space-y-4">
              <div>
                <label for="phone-otp-complete-fullname" class="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                  {{ i18n.pick('Họ và tên hiển thị', 'Display name') }} <span class="text-[var(--text-muted)] font-normal">{{ i18n.pick('(tùy chọn)', '(optional)') }}</span>
                </label>
                <input
                  id="phone-otp-complete-fullname"
                  name="phoneOtpCompleteFullName"
                  type="text"
                  autocomplete="name"
                  [(ngModel)]="fullName"
                  maxlength="100"
                  [placeholder]="i18n.pick('Ví dụ: Nguyễn Văn A', 'Example: Nguyễn Văn A')"
                  aria-describedby="phone-otp-complete-fullname-hint"
                  class="app-form-control min-h-11 bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] text-[var(--text-primary)] text-sm placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                />
                <p id="phone-otp-complete-fullname-hint" class="text-xs text-[var(--text-muted)] mt-1.5">
                  {{ i18n.pick('Giúp khách sạn xưng hô và in phiếu xác nhận đặt phòng chính xác hơn. Bạn có thể cập nhật sau trong hồ sơ.', 'This helps the hotel address you and print your booking confirmation correctly. You can update your name later in your profile.') }}
                </p>
              </div>

              <div class="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  data-testid="otp-complete-profile-skip"
                  [disabled]="loading()"
                  (click)="skipCompleteProfile()"
                  class="flex-1 min-h-11 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] hover:border-[var(--brand-primary)] text-[var(--text-primary)] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {{ i18n.pick('Bỏ qua', 'Skip') }}
                </button>
                <button
                  type="submit"
                  data-testid="otp-complete-profile-submit"
                  [disabled]="loading()"
                  class="flex-1 min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  @if (loading()) {
                    <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Đang lưu...', 'Saving…') }}</span>
                  } @else {
                    <i class="pi pi-check text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Hoàn tất', 'Finish') }}</span>
                  }
                </button>
              </div>
            </form>
          }

          <!-- Neo xác thực bảo mật ẩn (luôn tồn tại khi modal mở để hỗ trợ tự động gửi & gửi lại mã) -->
          <div id="recaptcha-phone-modal" class="sr-only" aria-hidden="true"></div>
        </div>
      </div>
    }
  `
})
export class PhoneOtpModalComponent implements OnChanges {
  readonly i18n = inject(I18nService);
  private readonly regions = typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames('en', { type: 'region' })
    : null;

  protected countryLabel(option: PhoneDialCodeOption): string {
    return this.i18n.isEnglish()
      ? `${this.regions?.of(option.code) ?? option.code} (${option.dialCode})`
      : option.fullNameLabel;
  }

  // Resolve provider errors at render time so switching language never resends a code.
  protected verificationError(message: string | null): string {
    if (!message || !this.i18n.isEnglish()) return message ?? '';
    if (/Vui lòng nhập số điện thoại|Số điện thoại chưa đúng/.test(message)) return 'Check the phone number and country calling code.';
    if (message.startsWith('Mã OTP phải')) return 'Enter the 6-digit verification code.';
    if (message.startsWith('Bạn đã yêu cầu gửi mã OTP')) return 'Too many requests. Wait a few minutes before requesting another code.';
    if (message.includes('xác minh bảo mật') || message.startsWith('Xác minh bảo mật')) return 'The security check was not completed. Reload the page and try again.';
    if (message.startsWith('Mã OTP đã hết') || message.startsWith('Phiên xác thực OTP')) return 'Your verification session has expired. Request a new code.';
    if (message.startsWith('Mã OTP')) return 'The code is invalid or expired. Check it or request a new code.';
    if (message.startsWith('Họ và tên hiển thị')) return 'Enter a name with 2 to 100 characters, or select Skip to continue.';
    if (message.startsWith('Vui lòng nhập tên')) return 'Enter your name instead of a phone number, or select Skip.';
    if (this.step() === 'complete-profile') return 'We could not update your name. Select Skip to continue.';
    if (this.step() === 'phone') return 'SMS verification is unavailable. Try again later or call 1900 6868 for help.';
    return 'We could not verify this phone number. Check your code and try again.';
  }

  private readonly firebaseAuth = inject(FirebaseAuthService);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngZone = inject(NgZone);

  @Input() visible: boolean = false;
  @Input() mode: PhoneOtpMode = 'login';
  @Input() dialCode: string = '+84';
  @Input() initialFullName: string = '';
  @Input() initialPhoneNumber?: string;
  @Input() initialPhone?: string;
  @Input() autoSendOnOpen: boolean = false;
  @Input() rememberMe: boolean = true;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() verified = new EventEmitter<PhoneOtpVerifiedEvent>();
  @Output() switchToPassword = new EventEmitter<string>();

  readonly dialCodeOptions = SUPPORTED_PHONE_DIAL_CODES;
  private readonly sortedDialCodesByLength = SORTED_PHONE_DIAL_CODES_BY_LENGTH;

  get phoneInputPlaceholder(): string {
    return findPhoneDialCodeOption(this.selectedDialCode)?.placeholder ?? '10 1234 5678';
  }

  get sendOtpActionLabel(): string {
    return this.selectedDialCode === '+84'
      ? this.i18n.pick('Gửi mã qua SMS (0đ SMS)', 'Send code by SMS (free)')
      : this.i18n.pick('Gửi mã qua SMS (Miễn phí SMS)', 'Send code by SMS (free)');
  }

  get isBookingVerifyMode(): boolean {
    return this.mode === 'verify' || this.mode === 'verify-for-booking';
  }

  get isVerifyOnlyMode(): boolean {
    return this.isBookingVerifyMode || this.mode === 'reset-password';
  }

  get modalTitle(): string {
    if (this.step() === 'complete-profile') return this.i18n.pick('Chào mừng bạn đến với LuxeStay', 'Welcome to LuxeStay');
    if (this.mode === 'register') return this.i18n.pick('Xác thực số điện thoại để đăng ký', 'Verify your phone to register');
    if (this.mode === 'link') return this.i18n.pick('Liên kết số điện thoại', 'Link your phone number');
    if (this.mode === 'reset-password') return this.i18n.pick('Xác thực số điện thoại để đặt lại mật khẩu', 'Verify your phone to reset your password');
    if (this.isBookingVerifyMode) return this.i18n.pick('Xác thực số điện thoại để giữ phòng', 'Verify your phone to hold a room');
    return this.i18n.pick('Đăng nhập bằng mã SMS', 'Sign in by SMS');
  }

  get modalSubtitle(): string {
    if (this.step() === 'complete-profile') return this.i18n.pick('Bổ sung tên hiển thị cho tài khoản của bạn', 'Add a display name to your account');
    return this.i18n.pick('Xác thực bảo mật qua tin nhắn SMS', 'Secure verification by SMS');
  }

  get verifyActionLabel(): string {
    if (this.mode === 'reset-password') return this.i18n.pick('Xác nhận mã & Đặt lại mật khẩu', 'Verify and reset password');
    if (this.isBookingVerifyMode) return this.i18n.pick('Xác thực và giữ phòng', 'Verify and hold room');
    if (this.mode === 'register') return this.i18n.pick('Xác nhận & Hoàn tất đăng ký', 'Verify and finish registration');
    if (this.mode === 'link') return this.i18n.pick('Xác nhận và liên kết số điện thoại', 'Verify and link phone');
    return this.i18n.pick('Xác nhận & Đăng nhập', 'Verify and sign in');
  }

  get enableDevQuickFill(): boolean {
    return Boolean((environment as typeof environment & { enableDevQuickFill?: boolean }).enableDevQuickFill);
  }

  step = signal<PhoneOtpStep>('phone');
  loading = signal<boolean>(false);
  awaitingRecaptcha = signal<boolean>(false);
  showRecaptchaCancel = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  statusMessage = signal<string | null>(null);
  countdown = signal<number>(0);
  normalizedPhone = signal<string>('');

  selectedDialCode: string = '+84';
  phoneNumber: string = '';
  fullName: string = '';
  otpCode: string = '';

  private pendingLoginResult: PhoneOtpVerifiedEvent | null = null;
  private countdownInterval: ReturnType<typeof setInterval> | null = null;
  private recaptchaCancelTimer: ReturnType<typeof setTimeout> | null = null;
  private sendAttemptId = 0;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopCountdown();
      this.clearRecaptchaState();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    const openedFromClosed =
      Boolean(changes['visible']) &&
      !changes['visible'].previousValue &&
      changes['visible'].currentValue === true;
    const openingModal = changes['visible']?.currentValue === true;

    if (openedFromClosed) {
      this.stopCountdown();
      this.clearRecaptchaState();
      this.loading.set(false);
      this.step.set('phone');
      this.errorMessage.set(null);
      this.statusMessage.set(null);
      this.otpCode = '';
      this.pendingLoginResult = null;
    }

    if ((changes['dialCode'] || openingModal) && this.dialCode?.trim()) {
      this.selectedDialCode = this.dialCode.trim();
    }

    if (openingModal || changes['initialFullName']) {
      this.fullName = this.initialFullName?.trim() ?? '';
    }

    if (openingModal || changes['initialPhoneNumber'] || changes['initialPhone']) {
      const rawPhone = (this.initialPhoneNumber ?? this.initialPhone ?? '').trim();
      if (rawPhone) {
        this.applyInitialPhoneInput(rawPhone);
      }
    }

    if (openedFromClosed && this.autoSendOnOpen && this.hasValidPhoneForAutoSend()) {
      const scheduledAttemptFloor = this.sendAttemptId;
      queueMicrotask(() => {
        if (
          this.visible &&
          !this.loading() &&
          this.step() === 'phone' &&
          this.sendAttemptId === scheduledAttemptFloor &&
          this.hasValidPhoneForAutoSend()
        ) {
          void this.sendOtp();
        }
      });
    }
  }

  onPhoneInputBlur(): void {
    const trimmed = this.phoneNumber.trim();
    if (!trimmed || trimmed.startsWith('+')) return;
    this.phoneNumber = formatLocalPhoneForDisplay(trimmed, this.selectedDialCode);
  }

  onOtpInputChange(value: string): void {
    this.otpCode = (value || '').replace(/\D/g, '').slice(0, 6);
  }

  onSwitchToPassword(): void {
    const typedPhone = this.buildFormattedPhoneForPrefill();
    this.switchToPassword.emit(typedPhone);
    this.closeModal();
  }

  private buildFormattedPhoneForPrefill(): string {
    const compact = this.phoneNumber.trim().replace(/[\s\-\.\(\)]/g, '');
    if (!compact) return '';
    if (compact.startsWith('+')) return compact;
    const digits = compact.replace(/\D/g, '');
    if (!digits) return '';
    if (this.selectedDialCode === '+84') {
      return digits.startsWith('0') ? digits : `0${digits}`;
    }
    const localDigits = digits.startsWith('0') ? digits.substring(1) : digits;
    return `${this.selectedDialCode}${localDigits}`;
  }

  private hasValidPhoneForAutoSend(): boolean {
    const digits = this.phoneNumber.replace(/\D/g, '');
    return digits.length >= 8 && digits.length <= 15;
  }

  private applyInitialPhoneInput(rawPhone: string): void {
    const trimmed = rawPhone.trim();
    const cleaned = trimmed.replace(/[\s\-\.\(\)]/g, '');
    if (!cleaned) return;

    if (cleaned.startsWith('+')) {
      const matched = this.sortedDialCodesByLength.find((opt) => cleaned.startsWith(opt.dialCode));
      if (matched) {
        this.selectedDialCode = matched.dialCode;
        const localPart = cleaned.slice(matched.dialCode.length);
        const strippedLocal = localPart.startsWith('0') ? localPart.substring(1) : localPart;
        this.phoneNumber = formatLocalPhoneForDisplay(strippedLocal, matched.dialCode);
        return;
      }
      this.phoneNumber = cleaned;
      return;
    }

    if (this.dialCode?.trim()) {
      this.selectedDialCode = this.dialCode.trim();
    }
    const localDigits = cleaned.startsWith('0') ? cleaned.substring(1) : cleaned;
    this.phoneNumber = formatLocalPhoneForDisplay(localDigits, this.selectedDialCode);
  }

  closeModal(): void {
    if (this.step() === 'complete-profile' && this.pendingLoginResult) {
      const pending = this.pendingLoginResult;
      this.pendingLoginResult = null;
      this.verified.emit(pending);
    }
    this.sendAttemptId++;
    this.stopCountdown();
    this.clearRecaptchaState();
    this.loading.set(false);
    this.firebaseAuth.reset();
    this.visible = false;
    this.visibleChange.emit(false);
  }

  cancelPendingSend(): void {
    this.sendAttemptId++;
    this.clearRecaptchaState();
    this.loading.set(false);
    this.errorMessage.set(null);
    this.statusMessage.set(null);
    this.firebaseAuth.reset();
  }

  quickFillDemoPhone(): void {
    if (!this.enableDevQuickFill) return;
    this.selectedDialCode = '+84';
    this.phoneNumber = '0123456789';
    if (this.mode === 'register') {
      this.fullName = 'Khách Kiểm Thử';
    }
  }

  quickFillOtp(code: string): void {
    if (!this.enableDevQuickFill) return;
    this.otpCode = code.replace(/\D/g, '').slice(0, 6);
  }

  backToPhoneStep(): void {
    this.stopCountdown();
    this.step.set('phone');
    this.errorMessage.set(null);
    this.statusMessage.set(null);
    this.otpCode = '';
  }

  async sendOtp(): Promise<void> {
    if (this.loading()) {
      return;
    }
    if (!this.phoneNumber.trim()) {
      this.errorMessage.set('Vui lòng nhập số điện thoại hợp lệ.');
      return;
    }

    const attemptId = ++this.sendAttemptId;
    this.clearRecaptchaState();
    this.loading.set(true);
    this.awaitingRecaptcha.set(true);
    this.showRecaptchaCancel.set(false);
    this.errorMessage.set(null);
    this.statusMessage.set(null);

    this.ngZone.runOutsideAngular(() => {
      this.recaptchaCancelTimer = setTimeout(() => {
        this.recaptchaCancelTimer = null;
        if (attemptId === this.sendAttemptId && this.awaitingRecaptcha()) {
          this.ngZone.run(() => {
            this.showRecaptchaCancel.set(true);
          });
        }
      }, 8000);
    });

    try {
      const compactRaw = this.phoneNumber.trim().replace(/[\s\-\.\(\)]/g, '');
      let phoneForAuth = compactRaw;
      if (!compactRaw.startsWith('+') && this.selectedDialCode && this.selectedDialCode !== '+84') {
        const digits = compactRaw.replace(/\D/g, '');
        const localDigits = digits.startsWith('0') ? digits.substring(1) : digits;
        phoneForAuth = `${this.selectedDialCode}${localDigits}`;
      }
      const res = await this.firebaseAuth.sendPhoneOtp(phoneForAuth, 'recaptcha-phone-modal');
      if (attemptId !== this.sendAttemptId) {
        return;
      }
      this.clearRecaptchaState();
      this.loading.set(false);
      this.normalizedPhone.set(res.phoneNumber);
      this.statusMessage.set(res.message || 'Mã xác thực đã được gửi.');
      this.step.set('otp');
      this.startCountdown(60);
    } catch (err: unknown) {
      if (attemptId !== this.sendAttemptId) {
        return;
      }
      this.clearRecaptchaState();
      this.loading.set(false);
      const msg = err instanceof Error && err.message ? err.message : 'Không thể gửi mã qua SMS. Vui lòng thử lại sau.';
      this.errorMessage.set(msg);
    }
  }

  async verifyOtp(): Promise<void> {
    if (this.loading()) {
      return;
    }
    const trimmedOtp = this.otpCode.trim();
    if (trimmedOtp.length < 6) {
      this.errorMessage.set('Mã xác thực phải gồm 6 chữ số.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      // 1. Kiểm tra mã OTP qua dịch vụ xác thực số điện thoại
      const verifyRes = await this.firebaseAuth.verifyPhoneOtp(trimmedOtp);

      // Kịch bản Verify-only (verify / verify-for-booking / reset-password): không gọi authService.verifyPhoneFirebase
      if (this.isVerifyOnlyMode) {
        this.loading.set(false);
        this.notification.success(this.i18n.pick('Xác thực số điện thoại thành công!', 'Phone verified successfully!'));
        this.verified.emit({
          success: true,
          phoneNumber: verifyRes.phoneNumber,
          firebaseIdToken: verifyRes.idToken
        });
        this.closeModal();
        return;
      }

      // 2. Gửi mã xác thực về WebApi Backend (cho mode login, register hoặc link)
      const submittedFullName = this.mode === 'register' && guestDisplayName(this.fullName)
        ? this.fullName.trim()
        : undefined;
      this.authService.verifyPhoneFirebase({
        firebaseIdToken: verifyRes.idToken,
        fullName: submittedFullName,
        rememberMe: this.rememberMe
      }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (loginResponse) => {
          this.loading.set(false);
          const resultEvent: PhoneOtpVerifiedEvent = {
            success: true,
            loginResponse,
            phoneNumber: verifyRes.phoneNumber,
            firebaseIdToken: verifyRes.idToken
          };

          const { globalRole, fullName } = loginResponse.user;
          const isGuest = globalRole === 'Customer' || globalRole === 'Guest';
          const displayName = guestDisplayName(fullName);
          // Existing accounts keep their saved name even when the registration form supplied another.
          if (isGuest && (this.mode === 'login' || this.mode === 'register') && !displayName) {
            this.stopCountdown();
            this.pendingLoginResult = resultEvent;
            this.fullName = submittedFullName ?? '';
            this.errorMessage.set(null);
            this.statusMessage.set('Xác thực thành công! Bạn có thể bổ sung tên hiển thị hoặc bỏ qua để tiếp tục.');
            this.step.set('complete-profile');
            return;
          }

          if (this.mode === 'link') {
            this.notification.success(this.i18n.pick('Liên kết số điện thoại thành công!', 'Phone linked successfully!'));
          } else if (isGuest && displayName) {
            this.notification.success(this.i18n.pick(`Chào mừng ${displayName}!`, `Welcome, ${displayName}!`));
          }
          this.verified.emit(resultEvent);
          this.closeModal();
        },
        error: (backendErr) => {
          this.loading.set(false);
          const detail = backendErr?.error?.detail || backendErr?.error?.message || 'Không thể liên kết hoặc đăng nhập với SĐT này.';
          this.errorMessage.set(detail);
        }
      });
    } catch (verifyErr: unknown) {
      this.loading.set(false);
      const msg = verifyErr instanceof Error && verifyErr.message ? verifyErr.message : 'Mã xác thực không đúng hoặc đã hết hạn. Hãy kiểm tra lại hoặc yêu cầu mã mới.';
      this.errorMessage.set(msg);
    }
  }

  completeProfile(): void {
    if (this.loading() || !this.pendingLoginResult) {
      return;
    }
    const trimmedName = this.fullName.trim();
    if (!trimmedName) {
      this.skipCompleteProfile();
      return;
    }
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      this.errorMessage.set('Họ và tên hiển thị cần ít nhất 2 ký tự và tối đa 100 ký tự. Bạn có thể bấm Bỏ qua để tiếp tục.');
      return;
    }
    const displayName = guestDisplayName(trimmedName);
    if (!displayName) {
      this.errorMessage.set('Vui lòng nhập tên của bạn thay cho số điện thoại hoặc bấm Bỏ qua.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService.updateDisplayName(trimmedName).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.loading.set(false);
        const pending = this.pendingLoginResult;
        this.pendingLoginResult = null;
        if (pending?.loginResponse?.user) {
          pending.loginResponse = {
            ...pending.loginResponse,
            user: {
              ...pending.loginResponse.user,
              fullName: trimmedName
            }
          };
        }
        this.notification.success(this.i18n.pick(`Chào mừng ${displayName}!`, `Welcome, ${displayName}!`));
        if (pending) {
          this.verified.emit(pending);
        }
        this.closeModal();
      },
      error: (err) => {
        this.loading.set(false);
        const detail = err?.error?.detail || err?.error?.message || 'Không thể cập nhật tên hiển thị lúc này. Bạn có thể bấm Bỏ qua để tiếp tục.';
        this.errorMessage.set(detail);
      }
    });
  }

  skipCompleteProfile(): void {
    const pending = this.pendingLoginResult;
    this.pendingLoginResult = null;
    if (pending) {
      this.notification.success(this.i18n.pick('Xác thực số điện thoại thành công!', 'Phone verified successfully!'));
      this.verified.emit(pending);
    }
    this.closeModal();
  }

  private startCountdown(seconds: number): void {
    this.stopCountdown();
    this.countdown.set(seconds);
    this.ngZone.runOutsideAngular(() => {
      this.countdownInterval = setInterval(() => {
        this.ngZone.run(() => {
          const current = this.countdown();
          if (current <= 1) {
            this.stopCountdown();
          } else {
            this.countdown.set(current - 1);
          }
        });
      }, 1000);
    });
  }

  private stopCountdown(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
    this.countdown.set(0);
  }

  private clearRecaptchaState(): void {
    if (this.recaptchaCancelTimer !== null) {
      clearTimeout(this.recaptchaCancelTimer);
      this.recaptchaCancelTimer = null;
    }
    this.awaitingRecaptcha.set(false);
    this.showRecaptchaCancel.set(false);
  }
}
