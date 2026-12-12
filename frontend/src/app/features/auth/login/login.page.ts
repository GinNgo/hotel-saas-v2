import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, NgZone, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { Password } from 'primeng/password';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ThemeService } from '../../../core/services/theme.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ContextSelectorDialogComponent } from '../context-selector/context-selector.dialog';
import { LoginResponse, UserMembershipDto } from '../../../core/models/auth.model';
import { FormFieldComponent, FormControlDirective } from '../../../shared/components/form-field/form-field.component';
import { PhoneOtpModalComponent } from '../phone-otp-modal/phone-otp-modal.component';
import { SocialAuthService } from '../../../core/services/social-auth.service';
import { environment } from '../../../../environments/environment';

export type PortalType = 'guest' | 'admin';

const GOOGLE_GIS_BUTTON_OPTIONS = {
  text: 'continue_with' as const,
  locale: 'vi',
  shape: 'rectangular' as const,
  size: 'large' as const
};

/**
 * Trang Đăng nhập hệ thống LuxeStay phân hệ kép (Dual-Portal Architecture).
 * - Cổng Khách hàng Lưu trú (Guest / Customer Portal): Tra cứu đặt phòng, xem voucher, quản lý thẻ thành viên chuỗi & ví điểm.
 * - Cổng Quản trị Khách sạn & Nền tảng (PMS & Platform Admin Portal): Quản lý chi nhánh, phòng, buồng phòng, thu ngân & hợp đồng SaaS.
 * - Tự động điều hướng thông minh (Role-Based Smart Redirection) chống hoàn toàn xung đột quyền hạn 403 Forbidden.
 */
@Component({
  selector: 'app-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    Password,
    ContextSelectorDialogComponent,
    FormFieldComponent,
    FormControlDirective,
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
    <div class="w-full" [attr.data-shell]="portal() === 'guest' ? 'marketplace' : 'pms-ops'">
      <!-- 1. BỘ CHUYỂN ĐỔI PHÂN HỆ CỔNG ĐĂNG NHẬP (CHỈ HIỂN THỊ KHI Ở CỔNG ĐỐI TÁC / ADMIN) -->
      @if (portal() === 'admin' && !isGuestBookingReturnUrl()) {
        <div class="flex items-center gap-1 p-1 mb-5 bg-[var(--surface-subtle)] rounded-xl">
          <button
            type="button"
            (click)="setPortal('guest')"
            class="flex-1 min-h-11 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs transition-colors duration-200 cursor-pointer"
            [ngClass]="portal() === 'guest' ? 'bg-[var(--surface-card)] text-[var(--brand-primary)] font-semibold' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'"
          >
            <i class="pi pi-user text-xs" [ngClass]="portal() === 'guest' ? 'text-[var(--brand-primary)]' : 'text-[var(--text-muted)]'" aria-hidden="true"></i>
            <span>Khách hàng Lưu trú</span>
          </button>

          <button
            type="button"
            (click)="setPortal('admin')"
            class="flex-1 min-h-11 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs transition-colors duration-200 cursor-pointer"
            [ngClass]="portal() === 'admin' ? 'bg-[var(--surface-card)] text-[var(--brand-primary)] font-semibold' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'"
          >
            <i class="pi pi-shield text-xs" [ngClass]="portal() === 'admin' ? 'text-[var(--brand-primary)]' : 'text-[var(--text-muted)]'" aria-hidden="true"></i>
            <span>Quản trị Khách sạn (PMS)</span>
          </button>
        </div>
      }

      <!-- 2. HEADER TIÊU ĐỀ THEO TỪNG CỔNG -->
      <div class="text-center mb-4">
        @if (!isAdminPortal()) {
          <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance mb-1">Đăng nhập Khách hàng</h1>
          <p class="text-xs text-[var(--text-secondary)] text-balance">Tra cứu đơn đặt phòng, quản lý thẻ thành viên chuỗi &amp; ví điểm thưởng</p>
        } @else {
          <h1 class="text-2xl font-bold text-[var(--text-primary)] text-balance mb-1">Quản trị Khách sạn &amp; Nền tảng</h1>
          <p class="text-xs text-[var(--text-secondary)] text-balance">Bảng điều khiển quản lý phòng, lễ tân, buồng phòng &amp; cấu hình SaaS</p>
        }
      </div>

      <!-- 3. THÔNG BÁO LỖI NẾU CÓ -->
      @if (errorMessage()) {
        <div role="alert" class="mb-4 p-3.5 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] text-sm flex items-start gap-2.5 animate-fade-in">
          <i class="pi pi-exclamation-triangle text-base text-[var(--status-danger-fg)] mt-0.5 shrink-0" aria-hidden="true"></i>
          <span>{{ errorMessage() }}</span>
        </div>
      }

      <!-- 4. FORM NHẬP EMAIL & MẬT KHẨU -->
      <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" [attr.aria-busy]="loading()" novalidate class="space-y-3.5">
        <!-- Email Field -->
        <app-form-field #emailField controlId="email" label="Email" [required]="true" [error]="emailError">
          <input
            [appFormControl]="emailField"
            formControlName="email"
            type="email"
            placeholder="ten@vidu.vn"
            autocomplete="username"
            class="placeholder:text-[var(--text-muted)] placeholder:opacity-100"
            required
          />
        </app-form-field>

        <!-- Password Field -->
        <app-form-field #passwordField controlId="password" label="Mật khẩu" [required]="true" [error]="passwordError">
          <button
            #forgotPasswordBtn
            slot="action"
            type="button"
            (click)="navigateToForgotPassword()"
            class="inline-flex items-center min-h-11 px-1 text-xs font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:underline transition-colors cursor-pointer"
          >
            Quên mật khẩu?
          </button>
          <p-password
            inputId="password"
            formControlName="password"
            [feedback]="false"
            [toggleMask]="true"
            placeholder="Nhập mật khẩu của bạn"
            styleClass="w-full"
            inputStyleClass="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
            autocomplete="current-password"
            [required]="true"
            [invalid]="!!passwordError"
            [pt]="{ pcInputText: { root: { 'aria-describedby': passwordField.descriptionIds() || undefined, 'aria-invalid': passwordError ? 'true' : undefined } } }"
          />
        </app-form-field>

        <!-- Submit Button (Consistent brand token colors) -->
        <div class="pt-1">
          <button
            type="submit"
            [disabled]="loading()"
            class="w-full min-h-11 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] shadow-xs transition-all duration-200 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
          >
            @if (loading()) {
              <i class="pi pi-spin pi-spinner text-base" aria-hidden="true"></i>
              <span>Đang xử lý đăng nhập...</span>
            } @else {
              <i [class]="portal() === 'guest' ? 'pi pi-user text-base' : 'pi pi-sign-in text-base'" aria-hidden="true"></i>
              <span>{{ portal() === 'guest' ? 'Đăng nhập Khách hàng' : 'Đăng nhập Ban quản lý (PMS)' }}</span>
            }
          </button>
        </div>
      </form>

      <!-- 4B. SOCIAL LOGIN BUTTONS (GOOGLE & SMS OTP CHO CỔNG KHÁCH HÀNG - G0-02 Ẩn Facebook) -->
      @if (portal() === 'guest') {
        <div class="mt-3.5 space-y-2.5">
          <div class="relative flex items-center justify-center py-1">
            <div class="absolute inset-0 flex items-center" aria-hidden="true">
              <div class="w-full border-t border-[var(--border-subtle)]"></div>
            </div>
            <span class="relative z-10 bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">
              Hoặc tiếp tục với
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

            <!-- Fallback Google Button (khi SDK chưa tải xong hoặc bị chặn bởi trình duyệt) -->
            @if (!googleGisRendered()) {
              <button
                type="button"
                (click)="loginWithGoogle()"
                [disabled]="loading()"
                class="w-full min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-semibold shadow-2xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                <span>Tiếp tục với Google</span>
              </button>
            }
          </div>

          <!-- Nút Đăng nhập nhanh bằng SĐT qua SMS OTP (Firebase Phone Auth) -->
          <button
            type="button"
            (click)="showPhoneOtpModal.set(true)"
            [disabled]="loading()"
            class="w-full min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:opacity-90 text-[var(--text-primary)] text-xs font-bold shadow-2xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <i class="pi pi-phone text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
            <span>Đăng nhập bằng Số điện thoại (SMS OTP)</span>
          </button>
        </div>
      }

      <!-- 5. TÀI KHOẢN KIỂM THỬ (CHỈ HIỂN THỊ TRONG MÔI TRƯỜNG DEV) -->
      @if (isDevDemoVisible) {
        <div class="mt-5 pt-4 border-t border-[var(--border-subtle)]" data-testid="dev-quick-accounts">
          <div class="flex items-center justify-between mb-2.5 gap-2">
            <span class="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
              <i class="pi pi-key text-xs text-[var(--status-warning-fg)]" aria-hidden="true"></i>
              <span>Điền nhanh Email kiểm thử (Dev Mode)</span>
            </span>
            <span class="text-xs text-[var(--text-muted)]">Không lưu mật khẩu</span>
          </div>

          @if (portal() === 'guest') {
            <div class="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-8 h-8 rounded-lg bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center font-bold text-xs shrink-0">
                  <i class="pi pi-star text-xs" aria-hidden="true"></i>
                </div>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-[var(--text-primary)] truncate">Khách hàng VIP (Guest)</div>
                  <div class="text-xs text-[var(--brand-primary)] truncate">guest.vip&#64;hotelsaas.local</div>
                </div>
              </div>
              <button
                type="button"
                (click)="quickFill('guest.vip@hotelsaas.local')"
                [disabled]="loading()"
                class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
              >
                Điền email
              </button>
            </div>
          } @else {
            <div class="space-y-2">
              <div class="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-lg bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center font-bold text-xs shrink-0">
                    <i class="pi pi-shield text-xs" aria-hidden="true"></i>
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-bold text-[var(--text-primary)] truncate">Admin Nền tảng (SuperAdmin)</span>
                      <span class="px-1.5 py-0.5 rounded text-xs font-bold bg-[var(--status-info-bg)] text-[var(--status-info-fg)]">SaaS</span>
                    </div>
                    <div class="text-xs text-[var(--text-muted)] truncate">superadmin&#64;hotelsaas.platform</div>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="quickFill('superadmin@hotelsaas.platform')"
                  [disabled]="loading()"
                  class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Điền email
                </button>
              </div>

              <div class="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-lg bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center font-bold text-xs shrink-0">
                    <i class="pi pi-building text-xs" aria-hidden="true"></i>
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-bold text-[var(--text-primary)] truncate">Chủ Khách sạn (Owner / HQ)</span>
                      <span class="px-1.5 py-0.5 rounded text-xs font-bold bg-[var(--status-success-bg)] text-[var(--status-success-fg)]">Toàn chuỗi</span>
                    </div>
                    <div class="text-xs text-[var(--text-muted)] truncate">owner&#64;hotelsaas.local</div>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="quickFill('owner@hotelsaas.local')"
                  [disabled]="loading()"
                  class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Điền email
                </button>
              </div>

              <div class="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-lg bg-[var(--surface-card)] border border-[var(--border-strong)] text-[var(--text-primary)] flex items-center justify-center font-bold text-xs shrink-0">
                    <i class="pi pi-briefcase text-xs" aria-hidden="true"></i>
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-bold text-[var(--text-primary)] truncate">Quản lý Chi nhánh (Manager)</span>
                    </div>
                    <div class="text-xs text-[var(--text-muted)] truncate">manager.both&#64;hotelsaas.local</div>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="quickFill('manager.both@hotelsaas.local')"
                  [disabled]="loading()"
                  class="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)] text-[var(--text-primary)] text-xs font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Điền email
                </button>
              </div>

              <div class="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-lg bg-[var(--surface-card)] border border-[var(--border-strong)] text-[var(--brand-primary)] flex items-center justify-center font-bold text-xs shrink-0">
                    <i class="pi pi-id-card text-xs" aria-hidden="true"></i>
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-bold text-[var(--text-primary)] truncate">Lễ tân Cơ sở Q1</span>
                    </div>
                    <div class="text-xs text-[var(--text-muted)] truncate">staff.single&#64;hotelsaas.local</div>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="quickFill('staff.single@hotelsaas.local')"
                  [disabled]="loading()"
                  class="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)] text-[var(--text-primary)] text-xs font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Điền email
                </button>
              </div>
            </div>
          }
        </div>
      }

      <!-- 6. LIÊN KẾT ĐIỀU HƯỚNG PHỤ TRỢ (FOOTER LINKS) -->
      <div class="mt-3.5 pt-2.5 border-t border-[var(--border-subtle)] text-center text-xs text-[var(--text-secondary)] space-y-0.5">
        @if (portal() === 'guest') {
          <div>
            <span>Chưa có tài khoản khách lưu trú? </span>
            <a
              routerLink="/register"
              [queryParams]="registerQueryParams()"
              class="inline-flex items-center min-h-11 px-1 font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:underline"
            >
              Đăng ký tài khoản
            </a>
          </div>
          <div>
            <span>Cần tra cứu nhanh đơn đặt phòng? </span>
            <a
              routerLink="/booking/lookup"
              class="inline-flex items-center min-h-11 px-1 font-semibold text-[var(--text-primary)] hover:text-[var(--brand-primary)] hover:underline"
            >
              Tra cứu bằng mã đặt phòng
            </a>
          </div>
          @if (!returnUrl()) {
            <div>
              <button
                type="button"
                data-testid="partner-login-switch"
                (click)="setPortal('admin')"
                class="inline-flex items-center min-h-11 px-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--brand-primary)] hover:underline transition-colors cursor-pointer"
              >
                Đăng nhập đối tác khách sạn
              </button>
            </div>
          }
        } @else {
          <div>
            <span>Bạn là chủ khách sạn / nhà nghỉ mới? </span>
            <a
              routerLink="/auth/partner-register"
              class="inline-flex items-center min-h-11 px-1 font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:underline"
            >
              Đăng ký mở cơ sở / chuỗi
            </a>
          </div>
          <div>
            <button
              type="button"
              (click)="setPortal('guest')"
              class="inline-flex items-center min-h-11 px-2 gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--brand-primary)] font-medium cursor-pointer"
            >
              <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
              <span>Quay lại Cổng Khách hàng Lưu trú</span>
            </button>
          </div>
        }
      </div>
    </div>

    <!-- Modal bắt buộc chọn chi nhánh khi login bằng Bootstrap Token -->
    <app-context-selector-dialog
      [visible]="showBranchSelector()"
      (visibleChange)="showBranchSelector.set($event)"
      [requireSelection]="true"
      (contextSwitched)="onBranchSelected($event)"
      (cancel)="onBranchSelectCancelled()"
    />

    <!-- Modal Đăng nhập / Xác thực SĐT qua SMS OTP (Firebase Phone Auth) -->
    <app-phone-otp-modal
      [visible]="showPhoneOtpModal()"
      (visibleChange)="showPhoneOtpModal.set($event)"
      [mode]="'login'"
      (verified)="onPhoneLoginSuccess($event)"
    />
  `
})
export class LoginPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly socialAuth = inject(SocialAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);
  private readonly themeService = inject(ThemeService);
  private readonly titleService = inject(Title);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef);

  readonly googleBtnContainer = viewChild<ElementRef<HTMLElement>>('googleBtnContainer');
  readonly forgotPasswordBtn = viewChild<ElementRef<HTMLButtonElement>>('forgotPasswordBtn');
  readonly googleGisRendered = signal(false);
  private googleRenderVersion = 0;

  get emailError(): string {
    const control = this.loginForm.controls.email;
    if (!control.touched) return '';
    return control.hasError('required') ? 'Email không được để trống' : control.hasError('email') ? 'Email không đúng định dạng' : '';
  }

  get passwordError(): string {
    const control = this.loginForm.controls.password;
    return control.touched && control.hasError('required') ? 'Mật khẩu không được để trống' : '';
  }

  private readonly destroyRef = inject(DestroyRef);
  readonly isDevDemoVisible = !environment.production;
  portal = signal<PortalType>('guest');
  readonly isAdminPortal = computed(() => this.portal() === 'admin');
  readonly portalQueryParam = signal<string | null>(null);
  readonly returnUrl = signal<string | null>(null);
  readonly registerQueryParams = computed<Record<string, string>>(() => {
    const params: Record<string, string> = {};
    const p = this.portalQueryParam();
    const ret = this.returnUrl();
    if (p) params['portal'] = p;
    if (ret) params['returnUrl'] = ret;
    return params;
  });
  readonly isGuestBookingReturnUrl = computed(() => (this.returnUrl() ?? '').trim().startsWith('/booking'));
  loading = signal(false);
  errorMessage = signal<string | null>(null);
  showBranchSelector = signal(false);
  showPhoneOtpModal = signal(false);

  onPhoneLoginSuccess(_event: { success: boolean; loginResponse?: LoginResponse; phoneNumber: string }): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    this.router.navigate([returnUrl || '/booking/profile']);
  }

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  constructor() {
    effect(() => {
      this.titleService.setTitle(
        this.portal() === 'admin'
          ? 'Đăng nhập Quản trị — LuxeStay Cloud'
          : 'Đăng nhập — LuxeStay'
      );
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
    // Đọc query param 'portal' và 'returnUrl' nếu có trên URL
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const p = params.get('portal');
      this.portalQueryParam.set(p);
      if (p === 'admin' || p === 'guest') {
        this.setPortal(p, false);
      }
      this.returnUrl.set(params.get('returnUrl'));
    });
  }

  setPortal(type: PortalType, resetPassword: boolean = true): void {
    this.portal.set(type);
    this.errorMessage.set(null);

    if (resetPassword) {
      this.loginForm.patchValue({ password: '' });
      if (this.router.url.includes('/login')) {
        void this.router.navigateByUrl(
          this.router.createUrlTree(['/auth/login'], {
            queryParams: { ...this.route.snapshot?.queryParams, portal: type },
          })
        ).catch(() => undefined);
      }
    }
  }

  quickFill(email: string): void {
    if (!this.isDevDemoVisible) return;
    this.loginForm.patchValue({
      email,
      password: ''
    });
    this.element.nativeElement.querySelector<HTMLInputElement>('#password')?.focus();
  }

  navigateToForgotPassword(): void {
    const trimmedEmail = this.loginForm.controls.email.value?.trim() ?? '';
    const ret = this.returnUrl()?.trim() ?? '';
    void this.router.navigate(['/auth/forgot-password'], {
      queryParams: {
        portal: this.isAdminPortal() ? 'admin' : 'guest',
        ...(ret ? { returnUrl: ret } : {}),
        ...(trimmedEmail ? { email: trimmedEmail } : {})
      }
    });
  }

  onSubmit(): void {
    if (this.loading()) return;
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.cdr.markForCheck();
      const field = this.loginForm.controls.email.invalid ? 'email' : 'password';
      this.element.nativeElement.querySelector<HTMLInputElement>(`#${field}`)?.focus();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.loginForm.getRawValue();
    this.attemptLogin(email!, password!);
  }

  private attemptLogin(email: string, password: string): void {
    this.authService.login({ email, password }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.loading.set(false);
        const globalRole = response.user.globalRole;

        // PHÂN HỆ 1: Khách hàng Lưu trú (Customer / Guest) -> 100% không cho vào PMS dashboard, điều hướng sang Profile & Ví điểm
        if (globalRole === 'Customer' || globalRole === 'Guest') {
          this.notification.success(`Chào mừng quý khách ${response.user.fullName}!`);
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigate([returnUrl || '/booking/profile']);
          return;
        }

        // PHÂN HỆ 2: Quản trị viên Nền tảng SaaS (SuperAdmin) -> Điều hướng về Dashboard Tổng quan Nền tảng
        if (globalRole === 'SuperAdmin') {
          this.notification.success(`Chào mừng Quản trị viên Nền tảng: ${response.user.fullName}`);
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigate([returnUrl || '/dashboard']);
          return;
        }

        // PHÂN HỆ 3: Nhân sự & Quản lý Khách sạn / Chuỗi (TenantStaff)
        const memberships = response.memberships || [];
        const branchMemberships = memberships.filter(m => !!m.propertyId);

        // Trường hợp 3a: Quản lý từ 2 chi nhánh trở lên -> BẮT BUỘC hiện modal chọn chi nhánh làm việc
        if (branchMemberships.length > 1) {
          this.notification.info('Vui lòng chọn chi nhánh làm việc.');
          this.showBranchSelector.set(true);
          return;
        }

        // Trường hợp 3b: Nhân viên có duy nhất 1 chi nhánh -> Tự động kích hoạt ngữ cảnh chi nhánh đó
        if (branchMemberships.length === 1) {
          const soleBranch = branchMemberships[0];
          this.authService.switchContext(soleBranch.propertyId!).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: () => {
              this.notification.success(`Đăng nhập thành công chi nhánh: ${soleBranch.propertyName || soleBranch.propertyCode}`);
              this.router.navigate(['/dashboard']);
            },
            error: () => {
              this.router.navigate(['/dashboard']);
            }
          });
          return;
        }

        // Trường hợp 3c: Chủ sở hữu cấp Chuỗi (Tenant-wide Owner)
        this.notification.success('Đăng nhập thành công!');
        this.router.navigate(['/dashboard']);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const detail = err.error?.title || err.error?.message || 'Email hoặc mật khẩu không chính xác.';
        this.errorMessage.set(detail);
      }
    });
  }

  onBranchSelected(_membership: UserMembershipDto): void {
    this.showBranchSelector.set(false);
    this.router.navigate(['/dashboard']);
  }

  onBranchSelectCancelled(): void {
    this.showBranchSelector.set(false);
    this.loading.set(false);
    this.errorMessage.set(null);
    this.loginForm.patchValue({ password: '' });
    if (this.isAdminPortal()) {
      void this.router.navigate(['/auth/login'], { queryParams: { portal: 'admin' } }).catch(() => undefined);
    }
    this.element.nativeElement.querySelector<HTMLInputElement>('#email')?.focus();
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
        this.notification.success(`Đăng nhập Google thành công! Chào mừng ${response.user.fullName}`);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigate([returnUrl || '/booking/profile']);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.detail || err.error?.message || 'Đăng nhập Google thất bại.');
      }
    });
  }

  async loginWithGoogle(): Promise<void> {
    if (this.loading()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const user = await this.socialAuth.signInWithGoogle();
      const idToken = user.idToken;
      if (!idToken) {
        throw new Error('Không nhận được mã xác thực Google.');
      }

      this.submitGoogleIdToken(idToken);
    } catch (err: unknown) {
      this.loading.set(false);
      const msg = err instanceof Error && err.message ? err.message : 'Đăng nhập Google không thành công.';
      this.errorMessage.set(msg);
    }
  }
}
