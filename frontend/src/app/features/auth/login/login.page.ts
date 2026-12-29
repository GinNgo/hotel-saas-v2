import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { Subject, from, takeUntil } from 'rxjs';
import { isManagementPortal } from '../../../core/auth-portal';
import { I18nService } from '../../../core/i18n/i18n.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { GoogleAuthButtonComponent } from '../google-auth-button.component';
import { HttpErrorResponse } from '@angular/common/http';
import { ContextSelectorDialogComponent } from '../context-selector/context-selector.dialog';
import { LoginResponse, UserMembershipDto } from '../../../core/models/auth.model';
import { guestDisplayName } from '../../../core/utils/guest-identity';
import { FormFieldComponent, FormControlDirective } from '../../../shared/components/form-field/form-field.component';
import { PhoneOtpModalComponent, PhoneOtpVerifiedEvent } from '../phone-otp-modal/phone-otp-modal.component';
import { SocialAuthService } from '../../../core/services/social-auth.service';
import { environment } from '../../../../environments/environment';

export type PortalType = 'guest' | 'admin';
export type LoginErrorKind = 'credentials' | 'oauth' | 'system' | 'access';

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
 * - Cổng Quản trị Khách sạn & Nền tảng (PMS & Platform Admin Portal): Đăng nhập bằng Google hoặc email / tên đăng nhập.
 * - Tự động điều hướng thông minh (Role-Based Smart Redirection) thống nhất cho mọi phương thức đăng nhập.
 */
@Component({
  selector: 'app-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    ContextSelectorDialogComponent,
    FormFieldComponent,
    FormControlDirective,
    GoogleAuthButtonComponent,
    PhoneOtpModalComponent
  ],
  styles: [`
    :host input::placeholder {
      color: var(--text-muted);
      opacity: 1;
    }
    .password-control input { padding-inline-end: 3rem; }
    .password-control button:focus-visible {
      outline: 2px solid var(--brand-primary);
      outline-offset: -4px;
    }
  `],
  template: `
    <div class="w-full" [attr.data-shell]="portal() === 'guest' ? 'marketplace' : 'pms-ops'">
      @if (isAdminPortal()) {
        <div class="mb-4">
          <h1 class="text-2xl font-bold text-[var(--text-primary)]">Cổng quản lý</h1>
          <p class="mt-1.5 text-sm text-[var(--text-secondary)] text-pretty">Dùng tài khoản được cấp quyền quản lý.</p>
        </div>
      } @else {
        <div class="text-center mb-4">
          <h1 class="font-display text-2xl font-bold text-[var(--text-primary)] text-balance mb-1">{{ i18n.pick('Đăng nhập', 'Sign in') }}</h1>
          <p class="text-xs text-[var(--text-secondary)] text-balance">{{ i18n.pick('Quản lý chuyến đi và điểm thưởng của bạn.', 'Manage your trips and reward points.') }}</p>
        </div>
      }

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
            <span class="text-pretty leading-relaxed [overflow-wrap:anywhere]">{{ loginErrorText() }}</span>
          </div>

          @if (errorKind() === 'access') {
            <a routerLink="/auth/partner-register" class="inline-flex items-center min-h-11 font-semibold underline">
              Đăng ký cơ sở
            </a>
          }
          @if (errorKind() === 'credentials') {
            <button type="button" class="min-h-11 font-semibold underline" (click)="navigateToForgotPassword()">
              {{ isAdminPortal() ? 'Đặt lại mật khẩu' : i18n.pick('Đặt lại mật khẩu', 'Reset password') }}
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
                {{ isAdminPortal() ? 'Thử lại' : i18n.pick('Thử lại', 'Try again') }}
              </button>
              @if (!isAdminPortal()) {
                <button
                  type="button"
                  data-testid="login-error-use-otp"
                  (click)="openPhoneOtpModal()"
                  [disabled]="loading()"
                  class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {{ i18n.pick('Nhận mã qua SMS', 'Get a code by SMS') }}
                </button>
              }
            </div>
          }
        </div>
      }

      @if (isAdminPortal()) {
        <app-google-auth-button
          [busy]="loading()"
          (credential)="handleGoogleCredential($event)"
          (fallback)="loginWithGoogle()"
        />
      } @else {
        <div role="group" [attr.aria-label]="i18n.pick('Đăng nhập không cần mật khẩu', 'Passwordless sign-in')" class="grid grid-cols-1 gap-2">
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
            {{ i18n.pick('Đăng nhập bằng SMS', 'Sign in by SMS') }}
          </button>
          @if (smsDestination) {
            <p id="sms-destination" class="text-center text-xs text-[var(--text-secondary)]">
              {{ i18n.pick('Bạn sẽ nhận mã tại số ', 'We will send a code to ') }}{{ smsDestination }}{{ i18n.pick('. Bạn có thể đổi số ở bước sau.', '. You can change the number in the next step.') }}
            </p>
          }
        </div>
      }
      <div class="flex items-center gap-3 my-3 text-xs text-[var(--text-muted)]" aria-hidden="true">
        <span class="flex-1 border-t border-[var(--border-subtle)]"></span>
        {{ isAdminPortal() ? 'hoặc' : i18n.pick('hoặc', 'or') }}
        <span class="flex-1 border-t border-[var(--border-subtle)]"></span>
      </div>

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
            [attr.inputmode]="isAdminPortal() ? 'text' : 'email'"
            autocapitalize="none"
            spellcheck="false"
            [placeholder]="identifierPlaceholder()"
            name="username" autocomplete="username"
            class="bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
            required
          />
        </app-form-field>

        <!-- Password Field (clean label row, utility row directly below) -->
        <app-form-field #passwordField controlId="password" [label]="isAdminPortal() ? 'Mật khẩu' : i18n.pick('Mật khẩu', 'Password')" [required]="true" [error]="passwordError">
          <div class="password-control relative">
            <input
              [appFormControl]="passwordField"
              [type]="passwordVisible() ? 'text' : 'password'"
              (keydown)="checkCapsLock($event)"
              (keyup)="checkCapsLock($event)"
              (blur)="capsLockOn.set(false)"
              formControlName="password"
              [placeholder]="isAdminPortal() ? 'Nhập mật khẩu của bạn' : i18n.pick('Nhập mật khẩu của bạn', 'Enter your password')"
              name="password" autocomplete="current-password"
              autocapitalize="none"
              spellcheck="false"
              class="bg-[var(--auth-control-bg)] border-[var(--auth-control-border)] placeholder:text-[var(--text-muted)] placeholder:opacity-100"
              required
            />
            <button
              type="button"
              aria-controls="password"
              [attr.aria-label]="isAdminPortal() || i18n.isVietnamese() ? (passwordVisible() ? 'Ẩn mật khẩu' : 'Hiện mật khẩu') : (passwordVisible() ? 'Hide password' : 'Show password')"
              (click)="passwordVisible.set(!passwordVisible())"
              class="absolute inset-y-0 right-0 w-11 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <i class="pi" [class]="passwordVisible() ? 'pi-eye-slash' : 'pi-eye'" aria-hidden="true"></i>
            </button>
          </div>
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
            <span>{{ isAdminPortal() ? 'Ghi nhớ đăng nhập' : i18n.pick('Ghi nhớ đăng nhập', 'Remember me') }}</span>
          </label>

          <button
            type="button"
            (click)="navigateToForgotPassword()"
            class="inline-flex items-center min-h-11 px-1 text-xs font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:underline transition-colors cursor-pointer"
          >
            {{ isAdminPortal() ? 'Quên mật khẩu?' : i18n.pick('Quên mật khẩu?', 'Forgot password?') }}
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
              <span>{{ isAdminPortal() ? 'Đang xử lý đăng nhập...' : i18n.pick('Đang xử lý đăng nhập...', 'Signing in...') }}</span>
            } @else {
              @if (!isAdminPortal()) {
                <i class="pi pi-user text-base" aria-hidden="true"></i>
              }
              <span>{{ isAdminPortal() ? 'Đăng nhập' : i18n.pick('Đăng nhập', 'Sign in') }}</span>
            }
          </button>
        </div>
      </form>

      @if (isDevDemoVisible) {
        <div class="mt-5 pt-4 border-t border-[var(--border-subtle)]" data-testid="dev-quick-accounts">
          <div class="flex items-center justify-between mb-2.5 gap-2">
            <span class="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
              <i class="pi pi-key text-xs text-[var(--status-warning-fg)]" aria-hidden="true"></i>
              <span>{{ i18n.pick('Điền nhanh Email kiểm thử (Dev Mode)', 'Fill in a test email (Dev Mode)') }}</span>
            </span>
            <span class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Không lưu mật khẩu', 'Passwords are not stored') }}</span>
          </div>

          @if (portal() === 'guest') {
            <div class="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-8 h-8 rounded-lg bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center font-bold text-xs shrink-0">
                  <i class="pi pi-star text-xs" aria-hidden="true"></i>
                </div>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-[var(--text-primary)] truncate">{{ i18n.pick('Khách hàng VIP (Guest)', 'VIP guest') }}</div>
                  <div class="text-xs text-[var(--brand-primary)] truncate">guest.vip&#64;hotelsaas.local</div>
                </div>
              </div>
              <button
                type="button"
                (click)="quickFill('guest.vip@hotelsaas.local')"
                [disabled]="loading()"
                class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
              >
                {{ i18n.pick('Điền email', 'Fill in email') }}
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

      <div class="mt-4 pt-2 border-t border-[var(--border-subtle)] text-center text-xs text-[var(--text-secondary)]">
        @if (isAdminPortal()) {
          <div class="flex flex-wrap items-center justify-between gap-x-3">
            <a
              [routerLink]="loading() ? null : '/auth/login'"
              [queryParams]="{ portal: 'guest' }"
              class="inline-flex items-center min-h-11 gap-2 font-medium hover:text-[var(--brand-primary)] hover:underline"
            >
              <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
              Đăng nhập cho khách
            </a>
            <a
              [routerLink]="loading() ? null : '/auth/partner-register'"
              class="inline-flex items-center min-h-11 font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:underline"
            >
              Đăng ký cơ sở
            </a>
          </div>
        } @else {
          <div>
            <span>{{ i18n.pick('Chưa có tài khoản?', 'New to LuxeStay?') }} </span>
            <a
              routerLink="/register"
              [queryParams]="registerQueryParams()"
              class="inline-flex items-center min-h-11 px-1 font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:underline"
            >
              {{ i18n.pick('Đăng ký tài khoản', 'Create an account') }}
            </a>
          </div>
          <div class="flex items-center flex-wrap justify-center gap-x-3 gap-y-1 text-center">
            <a
              [attr.aria-label]="i18n.pick('Tra cứu đặt phòng không cần đăng nhập', 'Find a booking without signing in')"
              routerLink="/booking/lookup"
              class="inline-flex items-center min-h-11 px-1 font-semibold text-[var(--text-primary)] hover:text-[var(--brand-primary)] hover:underline"
            >
              {{ i18n.pick('Tra cứu đặt phòng', 'Find a booking') }}
            </a>
            @if (!returnUrl()) {
              <a
                [attr.aria-label]="i18n.pick('Đăng nhập đối tác khách sạn', 'Hotel partner sign-in')"
                data-testid="partner-login-switch"
                [routerLink]="loading() ? null : '/auth/login'"
                [queryParams]="{ portal: 'admin' }"
                class="inline-flex items-center min-h-11 px-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--brand-primary)] hover:underline transition-colors"
              >
                {{ i18n.pick('Đối tác khách sạn', 'Hotel partners') }}
              </a>
            }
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

    @if (!isAdminPortal()) {
      <app-phone-otp-modal
        [visible]="showPhoneOtpModal()"
        (visibleChange)="showPhoneOtpModal.set($event)"
        [mode]="'login'"
        [rememberMe]="rememberMeValue"
        [initialPhoneNumber]="prefillPhoneForOtp()"
        (verified)="onPhoneLoginSuccess($event)"
        (switchToPassword)="onSwitchFromOtpToPassword($event)"
      />
    }
  `
})
export class LoginPage implements OnInit {
  readonly capsLockOn = signal(false);

  checkCapsLock(event: Event): void {
    if (event instanceof KeyboardEvent) {
      this.capsLockOn.set(event.getModifierState('CapsLock'));
    }
  }

  readonly i18n = inject(I18nService);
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

  private readonly portalChanged = new Subject<void>();
  readonly passwordVisible = signal(false);

  readonly isDevDemoVisible = !environment.production;
  readonly portal = signal<PortalType>('guest');
  readonly isAdminPortal = computed(() => this.portal() === 'admin');
  readonly identifierLabel = computed(() =>
    this.isAdminPortal() ? 'Email hoặc tên đăng nhập' : this.i18n.pick('Email hoặc số điện thoại', 'Email or phone number')
  );
  readonly identifierPlaceholder = computed(() =>
    this.isAdminPortal() ? 'letan01 hoặc ten@khachsan.vn' : this.i18n.pick('ten@vidu.vn hoặc 0912 345 678', 'name@example.com or 0912 345 678')
  );
  readonly returnUrl = signal<string | null>(null);
  readonly registerQueryParams = computed(() =>
    this.returnUrl() ? { portal: 'guest', returnUrl: this.returnUrl() } : {}
  );

  loading = signal(false);
  errorMessage = signal<string | null>(null);
  errorKind = signal<LoginErrorKind | null>(null);
  readonly loginErrorText = computed(() => {
    const message = this.errorMessage();
    if (!message || this.isAdminPortal() || this.i18n.isVietnamese()) return message;
    switch (this.errorKind()) {
      case 'oauth': return 'Unable to sign in with Google. Try again or use your email or phone number.';
      case 'system': return 'Sign-in is temporarily unavailable. Please try again in a moment.';
      default: return 'Unable to sign in. Check your email or phone number and password.';
    }
  });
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
        : this.i18n.pick('Vui lòng nhập email hoặc số điện thoại', 'Enter your email or phone number');
    }
    if (control.hasError('invalidAdminIdentifier')) {
      return 'Email hoặc tên đăng nhập không hợp lệ (tối thiểu 3 ký tự, không chứa khoảng trắng)';
    }
    if (control.hasError('invalidGuestIdentifier')) {
      return this.i18n.pick('Vui lòng nhập email hoặc số điện thoại hợp lệ', 'Enter a valid email or phone number');
    }
    return '';
  }

  get passwordError(): string {
    const control = this.loginForm.controls.password;
    return control.touched && control.hasError('required') ? (this.isAdminPortal() ? 'Mật khẩu không được để trống' : this.i18n.pick('Mật khẩu không được để trống', 'Enter your password')) : '';
  }

  constructor() {
    effect(() => {
      this.titleService.setTitle(
        this.portal() === 'admin'
          ? 'Đăng nhập Quản trị — LuxeStay Cloud'
          : this.i18n.pick('Đăng nhập — LuxeStay', 'Sign in — LuxeStay')
      );
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.setPortal(isManagementPortal(params) ? 'admin' : 'guest');
      this.returnUrl.set(params.get('returnUrl'));

      const prefill = (params.get('identifier') ?? params.get('email') ?? '').trim();
      if (prefill && !this.loginForm.controls.email.dirty) {
        this.loginForm.patchValue({ email: prefill });
      }
    });
  }

  setPortal(type: PortalType): void {
    if (this.portal() === type) return;
    this.portalChanged.next();
    this.portal.set(type);
    this.loading.set(false);
    this.passwordVisible.set(false);
    this.capsLockOn.set(false);
    this.prefillPhoneForOtp.set('');
    this.showPhoneOtpModal.set(false);
    this.clearError();
    this.loginForm.reset({ email: '', password: '', rememberMe: false });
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
      .pipe(takeUntil(this.portalChanged), takeUntilDestroyed(this.destroyRef))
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
      const name = guestDisplayName(response.user.fullName);
      if (!name && method !== 'phone') {
        this.notification.success(this.i18n.pick('Đăng nhập thành công!', 'Signed in successfully!'));
      } else if (method === 'google') {
        this.notification.success(this.i18n.pick(`Đăng nhập Google thành công! Chào mừng ${name}`, `Signed in with Google. Welcome, ${name}!`));
      } else if (method === 'password') {
        this.notification.success(this.i18n.pick(`Chào mừng quý khách ${name}!`, `Welcome, ${name}!`));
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
    // Expand an owner's available branches before deciding which one to activate.
    if (memberships.some(m => m.isTenantWide && !m.propertyId)) {
      this.loading.set(true);
      this.authService.fetchMyMemberships()
        .pipe(takeUntil(this.portalChanged), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: list => this.enterStaffContext(list, true),
          error: () => this.branchLoginFailed()
        });
      return;
    }
    this.enterStaffContext(memberships, false);
  }

  private enterStaffContext(list: UserMembershipDto[], tenantWide: boolean): void {
    const branches = list.filter(m => !!m.propertyId);
    if (!branches.length) {
      this.loading.set(false);
      if (tenantWide) {
        this.notification.info('Không có chi nhánh đang hoạt động. Đang mở tổng quan toàn chuỗi.');
        void this.router.navigate(['/dashboard']);
      } else {
        this.branchLoginFailed();
      }
      return;
    }

    const primary = branches.filter(m => m.propertyCode?.trim().toUpperCase() === 'MAIN');
    const branch = branches.length === 1 ? branches[0] :
      new Set(list.map(m => m.tenantId)).size === 1 && primary.length === 1 ? primary[0] : null;
    if (!branch?.propertyId) {
      this.loading.set(false);
      this.notification.info('Vui lòng chọn chi nhánh làm việc.');
      this.showBranchSelector.set(true);
      return;
    }

    this.loading.set(true);
    this.authService.switchContext(branch.propertyId)
      .pipe(takeUntil(this.portalChanged), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.notification.success('Đã vào chi nhánh ' + (branch.propertyName || branch.propertyCode));
          this.navigateToReturnUrl(this.returnUrl(), '/dashboard');
        },
        error: () => this.branchLoginFailed()
      });
  }

  private branchLoginFailed(): void {
    this.loading.set(false);
    this.errorMessage.set('Không thể xác nhận quyền tại chi nhánh. Vui lòng đăng nhập lại.');
    this.authService.logout();
  }

  onBranchSelected(_membership: UserMembershipDto): void {
    this.showBranchSelector.set(false);
    this.navigateToReturnUrl(this.returnUrl(), '/dashboard');
  }

  onBranchSelectCancelled(): void {
    this.showBranchSelector.set(false);
    this.loading.set(false);
    this.clearError();
    this.passwordVisible.set(false);
    this.loginForm.patchValue({ password: '' });
    if (this.isAdminPortal()) {
      void this.router.navigate(['/auth/login'], { queryParams: { portal: 'admin' } }).catch(() => undefined);
    }
    this.element.nativeElement.querySelector<HTMLInputElement>('#email')?.focus();
  }

  handleGoogleCredential(idToken: string): void {
    if (!idToken || this.loading()) return;
    this.loading.set(true);
    this.clearError();
    this.submitGoogleIdToken(idToken);
  }

  private submitGoogleIdToken(idToken: string): void {
    this.authService.googleLogin(idToken, this.rememberMeValue, this.isAdminPortal())
      .pipe(takeUntil(this.portalChanged), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.loading.set(false);
          this.handleLoginSuccess(response, 'google');
        },
        error: (err: HttpErrorResponse) => this.showGoogleError(err)
      });
  }

  loginWithGoogle(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.clearError();
    from(this.socialAuth.signInWithGoogle())
      .pipe(takeUntil(this.portalChanged), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: user => {
          if (user.idToken) this.submitGoogleIdToken(user.idToken);
          else this.showGoogleError();
        },
        error: () => this.showGoogleError()
      });
  }

  private showGoogleError(err?: HttpErrorResponse): void {
    this.loading.set(false);
    this.lastFailedAction.set('google');
    const denied = this.isAdminPortal() && err?.status === 403;
    this.errorKind.set(denied ? 'access' : 'oauth');
    const detail = err && err.status >= 400 && err.status < 500 && (err.error?.detail || err.error?.message);
    this.errorMessage.set(detail || (denied
      ? 'Tài khoản Google này chưa có quyền quản lý. Hãy dùng email được cấp quyền hoặc đăng ký cơ sở mới.'
      : 'Không thể đăng nhập bằng Google. Vui lòng thử lại hoặc dùng mật khẩu.'));
  }

  private clearError(): void {
    this.errorMessage.set(null);
    this.errorKind.set(null);
    this.lastFailedAction.set(null);
  }
}
