import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { Password } from 'primeng/password';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { GoogleAuthButtonComponent } from '../google-auth-button.component';
import { HttpErrorResponse } from '@angular/common/http';
import { ContextSelectorDialogComponent } from '../context-selector/context-selector.dialog';
import { LoginResponse, UserMembershipDto } from '../../../core/models/auth.model';
import { FormFieldComponent, FormControlDirective } from '../../../shared/components/form-field/form-field.component';
import { PhoneOtpModalComponent, PhoneOtpVerifiedEvent } from '../phone-otp-modal/phone-otp-modal.component';
import { SocialAuthService } from '../../../core/services/social-auth.service';
import { environment } from '../../../../environments/environment';

export type PortalType = 'guest' | 'admin';
export type LoginErrorKind = 'credentials' | 'oauth' | 'system';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^(\+?\d[\d\s.-]{7,15})$/;
const USERNAME_PATTERN = /^\S{3,}$/;

export function isValidEmailIdentifier(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function isValidPhoneIdentifier(value: string): boolean {
  const trimmed = value.trim();
  if (!PHONE_PATTERN.test(trimmed)) {
    return false;
  }
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

/**
 * Trang Đăng nhập hệ thống LuxeStay phân hệ kép (Dual-Portal Architecture).
 * - Cổng Khách hàng Lưu trú (Guest / Customer Portal): Đăng nhập bằng Email / SĐT, Google OAuth hoặc SMS OTP.
 * - Cổng Quản trị Khách sạn & Nền tảng (PMS & Platform Admin Portal): Đăng nhập bằng Email / Tên đăng nhập.
 * - Tự động điều hướng thông minh (Role-Based Smart Redirection) thống nhất cho mọi phương thức đăng nhập.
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
    GoogleAuthButtonComponent,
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
        <div class="auth-tabs mb-5">
          <button
            type="button"
            (click)="setPortal('guest')"
            class="flex-1 min-h-11 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs transition-colors duration-200 cursor-pointer"
            [ngClass]="portal() === 'guest'
              ? 'bg-[var(--auth-tab-active-bg)] text-[var(--auth-tab-active-fg)] font-semibold shadow-[var(--shadow-xs)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'"
          >
            <i class="pi pi-user text-xs" [ngClass]="portal() === 'guest' ? 'text-[var(--brand-primary)]' : 'text-[var(--text-muted)]'" aria-hidden="true"></i>
            <span>Khách hàng Lưu trú</span>
          </button>

          <button
            type="button"
            (click)="setPortal('admin')"
            [disabled]="loading()"
            class="flex-1 min-h-11 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs transition-colors duration-200 cursor-pointer"
            [ngClass]="portal() === 'admin'
              ? 'bg-[var(--auth-tab-active-bg)] text-[var(--auth-tab-active-fg)] font-semibold shadow-[var(--shadow-xs)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'"
          >
            <i class="pi pi-shield text-xs" [ngClass]="portal() === 'admin' ? 'text-[var(--brand-primary)]' : 'text-[var(--text-muted)]'" aria-hidden="true"></i>
            <span>Quản trị Khách sạn (PMS)</span>
          </button>
        </div>
      }

      <!-- 2. HEADER TIÊU ĐỀ THEO TỪNG CỔNG -->
      <div class="text-center mb-4">
        @if (!isAdminPortal()) {
          <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance mb-1">Đăng nhập</h1>
          <p class="text-xs text-[var(--text-secondary)] text-balance">Quản lý chuyến đi và điểm thưởng của bạn.</p>
        } @else {
          <h1 class="text-2xl font-bold text-[var(--text-primary)] text-balance mb-1">Quản trị Khách sạn &amp; Nền tảng</h1>
          <p class="text-xs text-[var(--text-secondary)] text-balance">Bảng điều khiển quản lý phòng, lễ tân, buồng phòng &amp; cấu hình SaaS</p>
        }
      </div>

      <!-- 3. THÔNG BÁO LỖI CÓ CẤU TRÚC & HÀNH ĐỘNG KHÔI PHỤC -->
      @if (errorMessage()) {
        <div
          role="alert"
          data-testid="login-error-banner"
          class="mb-4 p-3.5 rounded-xl border text-sm animate-fade-in space-y-2.5"
          [ngClass]="errorKind() === 'credentials'
            ? 'bg-[var(--auth-alert-danger-bg)] border-[var(--auth-alert-danger-border)] text-[var(--auth-alert-danger-fg)]'
            : 'bg-[var(--auth-alert-warn-bg)] border-[var(--auth-alert-warn-border)] text-[var(--auth-alert-warn-fg)]'"
        >
          <div class="flex items-start gap-2.5">
            <i
              class="pi text-base mt-0.5 shrink-0"
              [ngClass]="errorKind() === 'credentials'
                ? 'pi-exclamation-triangle text-[var(--auth-alert-danger-fg)]'
                : 'pi-info-circle text-[var(--auth-alert-warn-fg)]'"
              aria-hidden="true"
            ></i>
            <span class="text-pretty leading-relaxed [overflow-wrap:anywhere]">{{ errorMessage() }}</span>
          </div>

          @if (errorKind() === 'credentials') {
            <button type="button" class="min-h-11 font-semibold underline" (click)="navigateToForgotPassword()">
              Đặt lại mật khẩu
            </button>
          }
          @if (errorKind() === 'oauth' || errorKind() === 'system') {
            <div class="flex flex-wrap items-center gap-2 pl-6">
              <button
                type="button"
                data-testid="login-error-retry"
                (click)="retryLastAction()"
                [disabled]="loading()"
                class="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--auth-alert-warn-border)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                Thử lại
              </button>
              @if (!isAdminPortal()) {
                <button
                  type="button"
                  data-testid="login-error-use-otp"
                  (click)="openPhoneOtpModal()"
                  [disabled]="loading()"
                  class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  Nhận mã qua SMS
                </button>
              }
            </div>
          }
        </div>
      }

      @if (!isAdminPortal()) {
        <div role="group" aria-label="Đăng nhập không cần mật khẩu" class="grid grid-cols-1 gap-2">
          <app-google-auth-button
            [busy]="loading()"
            (credential)="handleGoogleCredential($event)"
            (fallback)="loginWithGoogle()"
          />
          <button
            type="button"
            data-testid="phone-otp-login-btn"
            aria-haspopup="dialog"
            [attr.aria-describedby]="smsDestination ? 'sms-destination' : null"
            (click)="openPhoneOtpModal()"
            [disabled]="loading()"
            class="min-h-11 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--auth-control-border)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] text-sm font-semibold cursor-pointer disabled:cursor-wait"
          >
            <i class="pi pi-mobile text-[var(--brand-primary)]" aria-hidden="true"></i>
            Đăng nhập bằng SMS
          </button>
          @if (smsDestination) {
            <p id="sms-destination" class="text-center text-xs text-[var(--text-secondary)]">
              Bạn sẽ nhận mã tại số {{ smsDestination }}. Bạn có thể đổi số ở bước sau.
            </p>
          }
        </div>
        <div class="flex items-center gap-3 my-3 text-xs text-[var(--text-muted)]" aria-hidden="true">
          <span class="flex-1 border-t border-[var(--border-subtle)]"></span>
          hoặc
          <span class="flex-1 border-t border-[var(--border-subtle)]"></span>
        </div>
      }

      <!-- 4. FORM NHẬP ĐỊNH DANH THỐNG NHẤT & MẬT KHẨU -->
      <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" [attr.aria-busy]="loading()" novalidate class="space-y-3.5">
        <!-- Unified Identifier Field (preserves formControlName="email" & id="email" for Playwright E2E compatibility) -->
        <app-form-field
          #identifierField
          controlId="email"
          [label]="identifierLabel()"
          [required]="true"
          [error]="identifierError"
        >
          <input
            [appFormControl]="identifierField"
            formControlName="email"
            data-testid="login-identifier-input"
            type="text"
            inputmode="email"
              autocapitalize="none"
              spellcheck="false"
            [placeholder]="identifierPlaceholder()"
            autocomplete="username"
            class="bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
            required
          />
        </app-form-field>

        <!-- Password Field (clean label row, utility row directly below) -->
        <app-form-field #passwordField controlId="password" label="Mật khẩu" [required]="true" [error]="passwordError">
          <p-password
            (keydown)="checkCapsLock($event)"
            (keyup)="checkCapsLock($event)"
            (focusout)="capsLockOn.set(false)"
            inputId="password"
            formControlName="password"
            [feedback]="false"
            [toggleMask]="true"
            placeholder="Nhập mật khẩu của bạn"
            styleClass="w-full"
            inputStyleClass="app-form-control bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
            autocomplete="current-password"
            [required]="true"
            [invalid]="!!passwordError"
            [pt]="{ pcInputText: { root: { 'aria-describedby': passwordField.descriptionIds() || undefined, 'aria-invalid': passwordError ? 'true' : undefined } } }"
          />
          @if (capsLockOn()) {
            <p role="status" class="mt-1.5 text-xs font-medium text-[var(--text-secondary)]" data-testid="login-caps-lock">
              <i class="pi pi-arrow-up mr-1" aria-hidden="true"></i>Caps Lock đang bật. Kiểm tra chữ hoa khi nhập mật khẩu.
            </p>
          }
        </app-form-field>

        <!-- Utility Row: Remember Me + Forgot Password -->
        <div class="flex flex-wrap items-center justify-between gap-x-2">
          <label class="auth-checkbox min-h-11 text-xs font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              id="rememberMe"
              data-testid="login-remember-me"
              formControlName="rememberMe"
            />
            <span>Ghi nhớ đăng nhập</span>
          </label>

          <button
            #forgotPasswordBtn
            type="button"
            (click)="navigateToForgotPassword()"
            class="inline-flex items-center min-h-11 px-1 text-xs font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:underline transition-colors cursor-pointer"
          >
            Quên mật khẩu?
          </button>
        </div>

        <!-- Submit Button (Consistent brand token colors) -->
        <div class="pt-0.5">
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
              <span>{{ portal() === 'guest' ? 'Đăng nhập' : 'Đăng nhập Ban quản lý (PMS)' }}</span>
            }
          </button>
        </div>
      </form>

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
            <span>Chưa có tài khoản? </span>
            <a
              routerLink="/register"
              [queryParams]="registerQueryParams()"
              class="inline-flex items-center min-h-11 px-1 font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:underline"
            >
              Đăng ký tài khoản
            </a>
          </div>
          <div class="flex items-center flex-wrap justify-center gap-x-3 gap-y-1 text-center">
              <a
              aria-label="Tra cứu đặt phòng không cần đăng nhập"
              routerLink="/booking/lookup"
              class="inline-flex items-center min-h-11 px-1 font-semibold text-[var(--text-primary)] hover:text-[var(--brand-primary)] hover:underline"
            >
              Tra cứu đặt phòng
            </a>
              @if (!returnUrl()) {
                <button
                aria-label="Đăng nhập đối tác khách sạn"
                type="button"
                data-testid="partner-login-switch"
                [disabled]="loading()"
                (click)="setPortal('admin')"
                class="inline-flex items-center min-h-11 px-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--brand-primary)] hover:underline transition-colors cursor-pointer"
              >
                Đối tác khách sạn
              </button>
              }
            </div>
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
      [rememberMe]="rememberMeValue"
      [initialPhoneNumber]="prefillPhoneForOtp()"
      (verified)="onPhoneLoginSuccess($event)"
      (switchToPassword)="onSwitchFromOtpToPassword($event)"
    />
  `
})
export class LoginPage implements OnInit {
  readonly capsLockOn = signal(false);

  checkCapsLock(event: Event): void {
    if (event instanceof KeyboardEvent) {
      this.capsLockOn.set(event.getModifierState('CapsLock'));
    }
  }

  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly socialAuth = inject(SocialAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);
  private readonly titleService = inject(Title);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly forgotPasswordBtn = viewChild<ElementRef<HTMLButtonElement>>('forgotPasswordBtn');

  readonly isDevDemoVisible = !environment.production;
  portal = signal<PortalType>('guest');
  readonly isAdminPortal = computed(() => this.portal() === 'admin');
  readonly identifierLabel = computed(() =>
    this.isAdminPortal() ? 'Email hoặc Tên đăng nhập' : 'Email hoặc số điện thoại'
  );
  readonly identifierPlaceholder = computed(() =>
    this.isAdminPortal() ? 'ten@khachsan.vn hoặc admin' : 'ten@vidu.vn hoặc 0912 345 678'
  );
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
  errorKind = signal<LoginErrorKind | null>(null);
  lastFailedAction = signal<'password' | 'google' | null>(null);
  showBranchSelector = signal(false);
  showPhoneOtpModal = signal(false);
  readonly prefillPhoneForOtp = signal<string>('');

  private readonly identifierValidator = (control: AbstractControl): ValidationErrors | null => {
    const raw = typeof control.value === 'string' ? control.value.trim() : '';
    if (!raw) {
      return control.value ? { required: true } : null;
    }
    if (this.portal() === 'admin') {
      return isValidEmailIdentifier(raw) || USERNAME_PATTERN.test(raw)
        ? null
        : { invalidAdminIdentifier: true };
    }
    return isValidEmailIdentifier(raw) || isValidPhoneIdentifier(raw)
      ? null
      : { invalidGuestIdentifier: true };
  };

  loginForm = this.fb.group({
    email: ['', [Validators.required, this.identifierValidator]],
    password: ['', [Validators.required]],
    rememberMe: [false]
  });

  get rememberMeValue(): boolean {
    return this.loginForm.controls.rememberMe.value ?? false;
  }

  get identifierError(): string {
    const control = this.loginForm.controls.email;
    if (!control.touched) return '';
    if (control.hasError('required')) {
      return this.isAdminPortal()
        ? 'Vui lòng nhập email hoặc tên đăng nhập'
        : 'Vui lòng nhập email hoặc số điện thoại';
    }
    if (control.hasError('invalidAdminIdentifier')) {
      return 'Email hoặc tên đăng nhập không hợp lệ (tối thiểu 3 ký tự, không chứa khoảng trắng)';
    }
    if (control.hasError('invalidGuestIdentifier')) {
      return 'Vui lòng nhập email hoặc số điện thoại hợp lệ';
    }
    return '';
  }

  get passwordError(): string {
    const control = this.loginForm.controls.password;
    return control.touched && control.hasError('required') ? 'Mật khẩu không được để trống' : '';
  }

  constructor() {
    effect(() => {
      this.titleService.setTitle(
        this.portal() === 'admin'
          ? 'Đăng nhập Quản trị — LuxeStay Cloud'
          : 'Đăng nhập — LuxeStay'
      );
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const p = params.get('portal');
      this.portalQueryParam.set(p);
      if (p === 'admin' || p === 'guest') {
        this.setPortal(p, false);
      }
      this.returnUrl.set(params.get('returnUrl'));

      const prefill = (params.get('identifier') ?? params.get('email') ?? '').trim();
      if (prefill && !this.loginForm.controls.email.dirty) {
        this.loginForm.patchValue({ email: prefill });
      }
    });
  }

  setPortal(type: PortalType, resetPassword: boolean = true): void {
    this.portal.set(type);
    if (type === 'admin') this.showPhoneOtpModal.set(false);
    this.clearError();
    this.loginForm.controls.email.updateValueAndValidity({ emitEvent: false });

    if (resetPassword) {
      this.loginForm.patchValue({ password: '', rememberMe: false });
      if (this.router.url.includes('/login')) {
        void this.router.navigateByUrl(
          this.router.createUrlTree(['/auth/login'], {
            queryParams: { ...this.route.snapshot?.queryParams, portal: type },
          })
        ).catch(() => undefined);
      }
    }
  }

  quickFill(identifier: string): void {
    if (!this.isDevDemoVisible) return;
    this.loginForm.patchValue({
      email: identifier,
      password: ''
    });
    this.element.nativeElement.querySelector<HTMLInputElement>('#password')?.focus();
  }

  get smsDestination(): string {
    const typed = this.loginForm.controls.email.value?.trim() ?? '';
    return isValidPhoneIdentifier(typed) ? typed : '';
  }

  openPhoneOtpModal(): void {
    if (this.isAdminPortal() || this.loading()) return;
    this.prefillPhoneForOtp.set(this.smsDestination);
    this.clearError();
    this.showPhoneOtpModal.set(true);
  }

  onSwitchFromOtpToPassword(phone: string): void {
    if (phone.trim()) {
      this.loginForm.patchValue({ email: phone.trim() });
      this.loginForm.controls.email.updateValueAndValidity();
    }
    this.clearError();
    this.cdr.markForCheck();
    queueMicrotask(() => {
      this.element.nativeElement.querySelector<HTMLInputElement>('#password')?.focus();
    });
  }

  navigateToForgotPassword(): void {
    const trimmed = this.loginForm.controls.email.value?.trim() ?? '';
    const passableIdentifier = isValidEmailIdentifier(trimmed) || isValidPhoneIdentifier(trimmed) ? trimmed : '';
    const ret = this.returnUrl()?.trim() ?? '';
    void this.router.navigate(['/auth/forgot-password'], {
      queryParams: {
        portal: this.isAdminPortal() ? 'admin' : 'guest',
        ...(ret ? { returnUrl: ret } : {}),
        ...(passableIdentifier ? { identifier: passableIdentifier } : {})
      }
    });
  }

  retryLastAction(): void {
    const action = this.lastFailedAction();
    if (action === 'google') {
      void this.loginWithGoogle();
      return;
    }
    if (action === 'password') {
      this.onSubmit();
    }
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
    this.clearError();

    const { email, password, rememberMe } = this.loginForm.getRawValue();
    this.attemptLogin(email!.trim(), password!, rememberMe ?? false);
  }

  private attemptLogin(identifier: string, password: string, rememberMe: boolean): void {
    this.authService
      .login({ email: identifier, identifier, password, rememberMe })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.loading.set(false);
          this.handleLoginSuccess(response, 'password');
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.lastFailedAction.set('password');
          if (err.status === 0 || err.status >= 500 || err.status === 429) {
            this.errorKind.set('system');
            this.errorMessage.set(
              err.error?.detail ||
                err.error?.message ||
                'Hệ thống đang tạm gián đoạn. Vui lòng thử lại sau giây lát.'
            );
            return;
          }
          this.errorKind.set('credentials');
          const detail =
            err.error?.title ||
            err.error?.detail ||
            err.error?.message ||
            'Tài khoản hoặc mật khẩu không chính xác.';
          this.errorMessage.set(detail);
        }
      });
  }

  onPhoneLoginSuccess(event: PhoneOtpVerifiedEvent): void {
    if (event.loginResponse) {
      this.handleLoginSuccess(event.loginResponse, 'phone');
      return;
    }
    const returnUrl = this.route.snapshot?.queryParamMap?.get('returnUrl') ?? this.returnUrl();
    this.navigateToReturnUrl(returnUrl, '/booking/profile');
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

  private handleLoginSuccess(response: LoginResponse, method: 'password' | 'google' | 'phone'): void {
    const globalRole = response.user.globalRole;
    const returnUrl = this.route.snapshot?.queryParamMap?.get('returnUrl') ?? this.returnUrl();

    // PHÂN HỆ 1: Khách hàng Lưu trú (Customer / Guest)
    if (globalRole === 'Customer' || globalRole === 'Guest') {
      if (method === 'google') {
        this.notification.success(`Đăng nhập Google thành công! Chào mừng ${response.user.fullName}`);
      } else if (method === 'password') {
        this.notification.success(`Chào mừng quý khách ${response.user.fullName}!`);
      }
      this.navigateToReturnUrl(returnUrl, '/booking/profile');
      return;
    }

    // PHÂN HỆ 2: Quản trị viên Nền tảng SaaS (SuperAdmin)
    if (globalRole === 'SuperAdmin') {
      this.notification.success(`Chào mừng Quản trị viên Nền tảng: ${response.user.fullName}`);
      this.navigateToReturnUrl(returnUrl, '/dashboard');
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
          void this.router.navigate(['/dashboard']);
        },
        error: () => {
          void this.router.navigate(['/dashboard']);
        }
      });
      return;
    }

    // Trường hợp 3c: Chủ sở hữu cấp Chuỗi (Tenant-wide Owner)
    this.notification.success('Đăng nhập thành công!');
    void this.router.navigate(['/dashboard']);
  }

  onBranchSelected(_membership: UserMembershipDto): void {
    this.showBranchSelector.set(false);
    void this.router.navigate(['/dashboard']);
  }

  onBranchSelectCancelled(): void {
    this.showBranchSelector.set(false);
    this.loading.set(false);
    this.clearError();
    this.loginForm.patchValue({ password: '' });
    if (this.isAdminPortal()) {
      void this.router.navigate(['/auth/login'], { queryParams: { portal: 'admin' } }).catch(() => undefined);
    }
    this.element.nativeElement.querySelector<HTMLInputElement>('#email')?.focus();
  }

  handleGoogleCredential(idToken: string): void {
    if (!idToken || this.loading() || this.isAdminPortal()) return;
    this.loading.set(true);
    this.clearError();
    this.submitGoogleIdToken(idToken);
  }

  private submitGoogleIdToken(idToken: string): void {
    this.authService
      .googleLogin(idToken, this.rememberMeValue)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.loading.set(false);
          this.handleLoginSuccess(response, 'google');
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.lastFailedAction.set('google');
          this.errorKind.set('oauth');
          const serverDetail = err.status >= 500 || err.status === 0
            ? 'Không thể đăng nhập bằng Google lúc này. Vui lòng thử lại hoặc dùng email hoặc số điện thoại.'
            : (err.error?.detail || err.error?.message || 'Không thể đăng nhập bằng Google lúc này. Vui lòng thử lại hoặc dùng email hoặc số điện thoại.');
          this.errorMessage.set(serverDetail);
        }
      });
  }

  async loginWithGoogle(): Promise<void> {
    if (this.loading() || this.isAdminPortal()) return;
    this.loading.set(true);
    this.clearError();

    try {
      const user = await this.socialAuth.signInWithGoogle();
      if (this.destroyRef.destroyed) return;
      if (this.isAdminPortal()) {
        this.loading.set(false);
        return;
      }
      const idToken = user.idToken;
      if (!idToken) {
        throw new Error('Không nhận được mã xác thực Google.');
      }

      this.submitGoogleIdToken(idToken);
    } catch (err: unknown) {
      if (this.destroyRef.destroyed) return;
      this.loading.set(false);
      if (this.isAdminPortal()) return;
      this.lastFailedAction.set('google');
      this.errorKind.set('oauth');
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Không thể đăng nhập bằng Google lúc này. Vui lòng thử lại hoặc dùng email hoặc số điện thoại.';
      this.errorMessage.set(msg);
    }
  }

  private clearError(): void {
    this.errorMessage.set(null);
    this.errorKind.set(null);
    this.lastFailedAction.set(null);
  }
}
