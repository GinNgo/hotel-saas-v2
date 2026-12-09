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
import { FirebaseAuthService } from '../../../core/services/firebase-auth.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { LoginResponse } from '../../../core/models/auth.model';
import { environment } from '../../../../environments/environment';
import {
  SORTED_PHONE_DIAL_CODES_BY_LENGTH,
  SUPPORTED_PHONE_DIAL_CODES,
  SupportedPhoneDialCode,
  findPhoneDialCodeOption,
  formatLocalPhoneForDisplay,
} from '../../../core/constants/phone-dial-codes.constant';

export type PhoneOtpMode = 'login' | 'verify' | 'register' | 'link' | 'verify-for-booking';

export type PhoneDialCodeOption = SupportedPhoneDialCode;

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
        class="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[var(--surface-overlay)] animate-fade-in"
        [class.backdrop-blur-xs]="!awaitingRecaptcha()"
        [class.pointer-events-none]="awaitingRecaptcha()"
        role="dialog"
        aria-modal="true"
        aria-labelledby="phone-otp-modal-title"
        (keydown.escape)="closeModal()"
      >
        <div class="pointer-events-auto bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl border border-[var(--border-subtle)] shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in duration-150">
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
                <p class="text-xs text-[var(--text-muted)]">Xác thực bảo mật qua tin nhắn SMS</p>
              </div>
            </div>
            <button
              type="button"
              (click)="closeModal()"
              aria-label="Đóng hộp thoại xác thực OTP"
              class="min-h-11 min-w-11 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors shrink-0"
            >
              <i class="pi pi-times text-xs" aria-hidden="true"></i>
            </button>
          </div>

          <!-- Mode Notice for Booking -->
          @if (isVerifyOnlyMode) {
            <div class="px-3.5 py-3 rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs leading-relaxed flex items-start gap-2.5">
              <i class="pi pi-shield text-[var(--brand-primary)] mt-0.5 shrink-0" aria-hidden="true"></i>
              <span class="text-pretty">Cần xác thực số điện thoại qua tin nhắn SMS OTP để cấp quyền giữ chỗ và mã PIN khóa&nbsp;phòng.</span>
            </div>
          }

          <!-- 2. Thông báo lỗi / trạng thái -->
          @if (errorMessage()) {
            <div id="phone-otp-error" role="alert" class="px-3.5 py-3 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs leading-relaxed flex items-start gap-2.5">
              <i class="pi pi-exclamation-circle text-[var(--status-danger-fg)] mt-0.5 shrink-0" aria-hidden="true"></i>
              <span class="text-pretty">{{ errorMessage() }}</span>
            </div>
          }

          @if (statusMessage()) {
            <div role="status" class="px-3.5 py-3 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-xs leading-relaxed flex items-start gap-2.5">
              <i class="pi pi-check-circle text-[var(--status-success-fg)] mt-0.5 shrink-0" aria-hidden="true"></i>
              <span class="text-pretty">{{ statusMessage() }}</span>
            </div>
          }

          <!-- BƯỚC 1: NHẬP SỐ ĐIỆN THOẠI -->
          @if (step() === 'phone') {
            <div class="space-y-3.5">
              <div>
                <label for="phone-otp-number" class="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                  Số điện thoại <span class="text-[var(--status-danger-fg)]" aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                </label>
                <div class="flex items-center gap-2">
                  <div class="relative shrink-0">
                    <select
                      id="phone-otp-dial-code"
                      name="phoneOtpDialCode"
                      [(ngModel)]="selectedDialCode"
                      aria-label="Chọn mã vùng quốc gia"
                      title="Chọn mã vùng quốc gia"
                      class="min-h-11 h-11 pl-3 pr-7 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-card)] text-[var(--text-primary)] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--focus-ring)] cursor-pointer appearance-none shadow-2xs transition-colors"
                    >
                      @for (opt of dialCodeOptions; track opt.dialCode) {
                        <option [value]="opt.dialCode" [title]="opt.fullNameLabel" [attr.aria-label]="opt.fullNameLabel">{{ opt.compactLabel }}</option>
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
                      class="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] text-sm font-mono placeholder:text-[var(--text-muted)] placeholder:opacity-100 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--focus-ring)]"
                    />
                  </div>
                </div>
                <p id="phone-otp-number-hint" class="text-xs text-[var(--text-muted)] mt-1.5">
                  {{ selectedDialCode === '+84' ? 'Định dạng VN: 912 345 678 hoặc 0912 345 678' : 'Nhập số điện thoại theo mã vùng đã chọn' }}
                </p>
              </div>

              @if (mode === 'login' || mode === 'register') {
                <div>
                  <label for="phone-otp-fullname" class="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                    Họ và tên hiển thị <span class="text-[var(--text-muted)] font-normal">(tùy chọn)</span>
                  </label>
                  <input
                    id="phone-otp-fullname"
                    name="phoneOtpFullName"
                    type="text"
                    autocomplete="name"
                    [(ngModel)]="fullName"
                    placeholder="Nguyễn Văn A"
                    aria-describedby="phone-otp-fullname-hint"
                    class="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] text-sm placeholder:text-[var(--text-muted)] placeholder:opacity-100 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--focus-ring)]"
                  />
                  <p id="phone-otp-fullname-hint" class="text-xs text-[var(--text-muted)] mt-1.5">Dành cho khách hàng mới đăng ký lần đầu</p>
                </div>
              }

              <!-- Action buttons -->
              <div class="pt-2 space-y-2">
                <button
                  type="button"
                  (click)="sendOtp()"
                  [disabled]="loading() || !phoneNumber.trim()"
                  class="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  @if (loading()) {
                    <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                    <span>Đang gửi mã qua SMS...</span>
                  } @else {
                    <i class="pi pi-send text-xs" aria-hidden="true"></i>
                    <span>{{ sendOtpActionLabel }}</span>
                  }
                </button>

                @if (enableDevQuickFill) {
                  <button
                    type="button"
                    data-testid="otp-dev-quick-fill-phone"
                    (click)="quickFillDemoPhone()"
                    class="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Dùng số kiểm thử (+84 123 456 789 / Mã: 123456)
                  </button>
                }

                @if (awaitingRecaptcha()) {
                  <div class="px-3.5 py-3 rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] text-xs space-y-2.5">
                    <div class="flex items-start gap-2">
                      <i class="pi pi-shield text-[var(--status-warning-fg)] mt-0.5 shrink-0" aria-hidden="true"></i>
                      <span class="text-pretty">Nếu khung xác minh bảo mật hiện ra, vui lòng hoàn thành để nhận mã&nbsp;SMS.</span>
                    </div>
                    @if (showRecaptchaCancel()) {
                      <button
                        type="button"
                        (click)="cancelPendingSend()"
                        class="w-full min-h-11 py-2.5 px-3 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] border border-[var(--border-strong)] text-[var(--text-primary)] font-semibold text-xs transition-colors cursor-pointer"
                      >
                        Hủy &amp; Thử lại
                      </button>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <!-- BƯỚC 2: NHẬP MÃ OTP 6 CHỮ SỐ -->
          @if (step() === 'otp') {
            <div class="space-y-4">
              <div class="text-center py-1">
                <span class="text-xs text-[var(--text-muted)]">Mã xác thực đã được gửi tới:</span>
                <div class="text-sm font-mono font-bold text-[var(--brand-primary)] mt-0.5">{{ normalizedPhone() }}</div>
              </div>

              <div>
                <label for="phone-otp-code" class="block text-xs font-bold text-[var(--text-secondary)] mb-1.5 text-center">
                  Nhập mã OTP gồm 6 chữ số <span class="text-[var(--status-danger-fg)]" aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                </label>
                <div class="flex justify-center">
                  <input
                    id="phone-otp-code"
                    name="phoneOtpCode"
                    type="text"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    [(ngModel)]="otpCode"
                    maxlength="6"
                    placeholder="••••••"
                    [attr.aria-invalid]="errorMessage() ? 'true' : null"
                    class="w-48 min-h-12 h-12 text-center text-xl font-mono tracking-widest font-extrabold rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:opacity-100 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--focus-ring)]"
                  />
                </div>
              </div>

              <!-- Countdown timer & Resend button -->
              <div class="text-center text-xs text-[var(--text-muted)]">
                @if (countdown() > 0) {
                  <span>Gửi lại mã sau <strong class="text-[var(--brand-primary)] font-mono tabular-nums">{{ countdown() }}s</strong></span>
                } @else {
                  <button
                    type="button"
                    (click)="sendOtp()"
                    [disabled]="loading()"
                    class="min-h-11 px-3 text-xs text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] font-bold hover:underline cursor-pointer"
                  >
                    Gửi lại mã OTP mới
                  </button>
                }
              </div>

              <div class="pt-2 space-y-2">
                <button
                  type="button"
                  (click)="verifyOtp()"
                  [disabled]="loading() || otpCode.trim().length < 6"
                  class="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  @if (loading()) {
                    <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                    <span>Đang kiểm tra mã xác thực...</span>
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
                    <span>Đổi số điện thoại</span>
                  </button>

                  @if (enableDevQuickFill) {
                    <button
                      type="button"
                      data-testid="otp-dev-quick-fill-code"
                      (click)="quickFillOtp('123456')"
                      class="min-h-11 px-2.5 inline-flex items-center text-xs text-[var(--status-warning-fg)] hover:underline font-bold cursor-pointer"
                    >
                      Nhập mã mẫu 123456
                    </button>
                  }
                </div>
              </div>
            </div>
          }

          <!-- Neo xác thực bảo mật ẩn (luôn tồn tại khi modal mở để hỗ trợ tự động gửi & gửi lại mã) -->
          <div id="recaptcha-phone-modal" class="sr-only" aria-hidden="true"></div>
        </div>
      </div>
    }
  `
})
export class PhoneOtpModalComponent implements OnChanges {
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
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() verified = new EventEmitter<{
    success: boolean;
    loginResponse?: LoginResponse;
    phoneNumber: string;
    firebaseIdToken?: string;
  }>();

  readonly dialCodeOptions = SUPPORTED_PHONE_DIAL_CODES;
  private readonly sortedDialCodesByLength = SORTED_PHONE_DIAL_CODES_BY_LENGTH;

  get phoneInputPlaceholder(): string {
    return findPhoneDialCodeOption(this.selectedDialCode)?.placeholder ?? '10 1234 5678';
  }

  get sendOtpActionLabel(): string {
    return this.selectedDialCode === '+84'
      ? 'Gửi mã xác thực OTP (0đ SMS)'
      : 'Gửi mã xác thực OTP (Miễn phí SMS)';
  }

  get isVerifyOnlyMode(): boolean {
    return this.mode === 'verify' || this.mode === 'verify-for-booking';
  }

  get modalTitle(): string {
    if (this.mode === 'register') return 'Xác thực SĐT đăng ký tài khoản';
    if (this.mode === 'link') return 'Liên kết Số Điện Thoại';
    if (this.isVerifyOnlyMode) return 'Xác thực SĐT Giữ Phòng';
    return 'Đăng nhập qua SMS OTP';
  }

  get verifyActionLabel(): string {
    if (this.isVerifyOnlyMode) return 'Xác thực & Tiến hành Giữ phòng';
    if (this.mode === 'register') return 'Xác nhận & Hoàn tất đăng ký';
    if (this.mode === 'link') return 'Xác nhận & Liên kết SĐT';
    return 'Xác nhận & Đăng nhập';
  }

  get enableDevQuickFill(): boolean {
    return Boolean((environment as typeof environment & { enableDevQuickFill?: boolean }).enableDevQuickFill);
  }

  step = signal<'phone' | 'otp'>('phone');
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
    }

    if ((changes['dialCode'] || openingModal) && this.dialCode?.trim()) {
      this.selectedDialCode = this.dialCode.trim();
    }

    if (
      (openingModal || changes['initialFullName']) &&
      typeof this.initialFullName === 'string' &&
      this.initialFullName.trim()
    ) {
      this.fullName = this.initialFullName.trim();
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
    this.fullName = 'Khách Kiểm Thử (+84123456789)';
  }

  quickFillOtp(code: string): void {
    if (!this.enableDevQuickFill) return;
    this.otpCode = code;
  }

  backToPhoneStep(): void {
    this.stopCountdown();
    this.step.set('phone');
    this.errorMessage.set(null);
    this.statusMessage.set(null);
    this.otpCode = '';
  }

  async sendOtp(): Promise<void> {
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
      const msg = err instanceof Error && err.message ? err.message : 'Không thể gửi mã SMS OTP. Vui lòng thử lại sau.';
      this.errorMessage.set(msg);
    }
  }

  async verifyOtp(): Promise<void> {
    const trimmedOtp = this.otpCode.trim();
    if (trimmedOtp.length < 6) {
      this.errorMessage.set('Mã OTP phải bao gồm 6 chữ số.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      // 1. Kiểm tra mã OTP qua dịch vụ xác thực số điện thoại
      const verifyRes = await this.firebaseAuth.verifyPhoneOtp(trimmedOtp);

      // Kịch bản Verify-only (verify / verify-for-booking): Không gọi authService.verifyPhoneFirebase (tránh đăng nhập/tạo tài khoản ngoài ý muốn)
      if (this.isVerifyOnlyMode) {
        this.loading.set(false);
        this.notification.success(`Xác thực SĐT ${verifyRes.phoneNumber} thành công!`);
        this.verified.emit({
          success: true,
          phoneNumber: verifyRes.phoneNumber,
          firebaseIdToken: verifyRes.idToken
        });
        this.closeModal();
        return;
      }

      // 2. Gửi mã xác thực về WebApi Backend (cho mode login hoặc link)
      this.authService.verifyPhoneFirebase({
        firebaseIdToken: verifyRes.idToken,
        fullName: this.fullName.trim() || undefined
      }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (loginResponse) => {
          this.loading.set(false);
          this.notification.success(`Xác thực SĐT ${verifyRes.phoneNumber} thành công!`);
          this.verified.emit({
            success: true,
            loginResponse,
            phoneNumber: verifyRes.phoneNumber,
            firebaseIdToken: verifyRes.idToken
          });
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
      const msg = verifyErr instanceof Error && verifyErr.message ? verifyErr.message : 'Mã OTP không hợp lệ hoặc đã hết hạn.';
      this.errorMessage.set(msg);
    }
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
