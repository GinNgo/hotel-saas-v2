import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, OnInit, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Password } from 'primeng/password';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ContextSelectorDialogComponent } from '../context-selector/context-selector.dialog';
import { LoginResponse, UserMembershipDto } from '../../../core/models/auth.model';
import { FormFieldComponent, FormControlDirective } from '../../../shared/components/form-field/form-field.component';
import { PhoneOtpModalComponent } from '../phone-otp-modal/phone-otp-modal.component';
import { SocialAuthService } from '../../../core/services/social-auth.service';
import { TranslatePipe } from '../../../core/i18n';
import { environment } from '../../../../environments/environment';

export type PortalType = 'guest' | 'admin';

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
    A11yModule,
    ContextSelectorDialogComponent,
    FormFieldComponent,
    FormControlDirective,
    PhoneOtpModalComponent,
    TranslatePipe
  ],
  template: `
    <div class="w-full">
      <!-- 1. BỘ CHUYỂN ĐỔI PHÂN HỆ CỔNG ĐĂNG NHẬP (DUAL-PORTAL TAB SWITCHER) -->
      <div class="flex items-center p-1.5 mb-5 bg-slate-100/90 rounded-2xl border border-slate-200/80 shadow-2xs">
        <button
          type="button"
          (click)="setPortal('guest')"
          class="flex-1 min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer"
          [ngClass]="portal() === 'guest' ? 'bg-white text-emerald-700 shadow-sm border border-slate-200/80 ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-800'"
        >
          <i class="pi pi-user text-xs" [ngClass]="portal() === 'guest' ? 'text-emerald-600' : 'text-slate-400'"></i>
          <span>{{ 'auth.guestPortalTab' | t }}</span>
        </button>

        <button
          type="button"
          (click)="setPortal('admin')"
          class="flex-1 min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer"
          [ngClass]="portal() === 'admin' ? 'bg-white text-emerald-800 shadow-sm border border-slate-200/80 ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-800'"
        >
          <i class="pi pi-shield text-xs" [ngClass]="portal() === 'admin' ? 'text-emerald-600' : 'text-slate-400'"></i>
          <span>{{ 'auth.adminPortalTab' | t }}</span>
        </button>
      </div>

      <!-- 2. HEADER TIÊU ĐỀ THEO TỪNG CỔNG -->
      <div class="text-center mb-5">
        @if (portal() === 'guest') {
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-2 shadow-2xs">
            <i class="pi pi-sparkles text-[10px] text-amber-500"></i> {{ 'auth.guestPortalBadge' | t }}
          </span>
          <h2 class="text-xl font-bold text-slate-800 mb-1">{{ 'auth.guestLoginTitle' | t }}</h2>
          <p class="text-xs text-slate-500">{{ 'auth.guestLoginSubtitle' | t }}</p>
        } @else {
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80 mb-2 shadow-2xs">
            <i class="pi pi-building text-[10px] text-emerald-600"></i> {{ 'auth.adminPortalBadge' | t }}
          </span>
          <h2 class="text-xl font-bold text-slate-800 mb-1">{{ 'auth.adminLoginTitle' | t }}</h2>
          <p class="text-xs text-slate-500">{{ 'auth.adminLoginSubtitle' | t }}</p>
        }
      </div>

      <!-- 3. THÔNG BÁO LỖI NẾU CÓ -->
      @if (errorMessage()) {
        <div role="alert" class="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5 animate-fade-in">
          <i class="pi pi-exclamation-triangle text-base text-rose-500 mt-0.5 shrink-0"></i>
          <span>{{ errorMessage() }}</span>
        </div>
      }

      <!-- 4. FORM NHẬP EMAIL & MẬT KHẨU -->
      <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" [attr.aria-busy]="loading()" class="space-y-4">
        <!-- Email Field -->
        <app-form-field #emailField controlId="email" [label]="'auth.email' | t" [required]="true" [error]="emailError">
          <input
            [appFormControl]="emailField"
            formControlName="email"
            type="email"
            [placeholder]="'auth.emailPlaceholder' | t"
            autocomplete="username"
            required
          />
        </app-form-field>

        <!-- Password Field -->
        <app-form-field #passwordField controlId="password" [label]="'auth.password' | t" [required]="true" [error]="passwordError">
          <button
            slot="action"
            type="button"
            (click)="openForgotPasswordModal()"
            class="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline transition-colors cursor-pointer"
          >
            {{ 'auth.forgotPasswordLink' | t }}
          </button>
          <p-password
            inputId="password"
            formControlName="password"
            [feedback]="false"
            [toggleMask]="true"
            placeholder="••••••••"
            styleClass="w-full"
            inputStyleClass="app-form-control"
            autocomplete="current-password"
            [required]="true"
            [invalid]="!!passwordError"
            [pt]="{ pcInputText: { root: { 'aria-describedby': passwordField.descriptionIds() || undefined, 'aria-invalid': passwordError ? 'true' : undefined } } }"
          />
        </app-form-field>

        <!-- Submit Button (Consistent brand token colors) -->
        <div class="pt-2">
          <button
            type="submit"
            [disabled]="loading() || loginForm.invalid"
            class="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white shadow-md transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            [ngClass]="portal() === 'guest'
              ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 shadow-emerald-600/25 hover:shadow-emerald-600/35 ring-1 ring-emerald-500/20'
              : 'bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 shadow-emerald-700/25 hover:shadow-emerald-700/35 ring-1 ring-emerald-600/20'"
          >
            @if (loading()) {
              <i class="pi pi-spin pi-spinner text-base"></i>
              <span>{{ 'auth.signingIn' | t }}</span>
            } @else {
              <i [class]="portal() === 'guest' ? 'pi pi-user text-base' : 'pi pi-sign-in text-base'"></i>
              <span>{{ (portal() === 'guest' ? 'auth.signInGuest' : 'auth.signInAdmin') | t }}</span>
            }
          </button>
        </div>
      </form>

      <!-- 4B. SOCIAL LOGIN BUTTONS (GOOGLE & SMS OTP CHO CỔNG KHÁCH HÀNG - G0-02 Ẩn Facebook) -->
      @if (portal() === 'guest') {
        <div class="mt-4 space-y-3">
          <div class="relative flex items-center justify-center py-1">
            <div class="absolute inset-0 flex items-center" aria-hidden="true">
              <div class="w-full border-t border-slate-200"></div>
            </div>
            <span class="relative z-10 bg-white px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
              {{ 'auth.orContinueWith' | t }}
            </span>
          </div>

          <!-- Google GIS Official Button Container (hoạt động ổn định ngay cả khi One Tap bị chặn) -->
          <div
            #googleBtnContainer
            data-testid="google-gis-button-container"
            class="w-full flex justify-center"
            [class.min-h-11]="googleGisRendered()"
          ></div>

          <!-- Fallback Google Button (khi SDK chưa tải xong hoặc bị chặn bởi trình duyệt) -->
          @if (!googleGisRendered()) {
            <button
              type="button"
              (click)="loginWithGoogle()"
              [disabled]="loading()"
              class="w-full min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs hover:border-slate-300 transition-all cursor-pointer"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{{ 'auth.signInWithGoogle' | t }}</span>
            </button>
          }

          <!-- Nút Đăng nhập nhanh bằng SĐT qua SMS OTP (Firebase Phone Auth) -->
          <button
            type="button"
            (click)="showPhoneOtpModal.set(true)"
            [disabled]="loading()"
            class="w-full min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-900 text-xs font-bold shadow-2xs hover:border-emerald-300 transition-all cursor-pointer"
          >
            <i class="pi pi-phone text-emerald-600 text-xs"></i>
            <span>{{ 'auth.signInWithPhoneOtp' | t }}</span>
          </button>
        </div>
      }

      <!-- 5. TÀI KHOẢN KIỂM THỬ (CHỈ HIỂN THỊ TRONG MÔI TRƯỜNG DEV) -->
      @if (isDevDemoVisible) {
        <div class="mt-5 pt-4 border-t border-slate-100" data-testid="dev-quick-accounts">
          <div class="flex items-center justify-between mb-2.5">
            <span class="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <i class="pi pi-key text-xs text-amber-500"></i>
              <span>Điền nhanh Email kiểm thử (Dev Mode)</span>
            </span>
            <span class="text-[10px] text-slate-400">Không lưu mật khẩu</span>
          </div>

          @if (portal() === 'guest') {
            <div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  <i class="pi pi-star text-amber-300 text-xs"></i>
                </div>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-emerald-950 truncate">Khách hàng VIP (Guest)</div>
                  <div class="text-[10px] text-emerald-700 truncate">guest.vip&#64;hotelsaas.local</div>
                </div>
              </div>
              <button
                type="button"
                (click)="quickFill('guest.vip@hotelsaas.local')"
                [disabled]="loading()"
                class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
              >
                Điền email
              </button>
            </div>
          } @else {
            <div class="space-y-2">
              <div class="p-2.5 rounded-xl bg-teal-50/60 border border-teal-200/90 flex items-center justify-between gap-3 hover:bg-teal-50 transition-colors">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                    <i class="pi pi-shield text-xs"></i>
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-bold text-emerald-950 truncate">Admin Nền tảng (SuperAdmin)</span>
                      <span class="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-teal-200 text-teal-900">SaaS</span>
                    </div>
                    <div class="text-[10px] text-slate-500 truncate">superadmin&#64;hotelsaas.platform</div>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="quickFill('superadmin@hotelsaas.platform')"
                  [disabled]="loading()"
                  class="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Điền email
                </button>
              </div>

              <div class="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/90 flex items-center justify-between gap-3 hover:bg-emerald-50 transition-colors">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                    <i class="pi pi-building text-xs"></i>
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-bold text-emerald-950 truncate">Chủ Khách sạn (Owner / HQ)</span>
                      <span class="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-emerald-200 text-emerald-800">Toàn chuỗi</span>
                    </div>
                    <div class="text-[10px] text-slate-500 truncate">owner&#64;hotelsaas.local</div>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="quickFill('owner@hotelsaas.local')"
                  [disabled]="loading()"
                  class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Điền email
                </button>
              </div>

              <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 hover:bg-slate-100/70 transition-colors">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-lg bg-slate-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    <i class="pi pi-briefcase text-xs"></i>
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-bold text-slate-800 truncate">Quản lý Chi nhánh (Manager)</span>
                    </div>
                    <div class="text-[10px] text-slate-500 truncate">manager.both&#64;hotelsaas.local</div>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="quickFill('manager.both@hotelsaas.local')"
                  [disabled]="loading()"
                  class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Điền email
                </button>
              </div>

              <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 hover:bg-slate-100/70 transition-colors">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    <i class="pi pi-id-card text-xs"></i>
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-bold text-slate-800 truncate">Lễ tân Cơ sở Q1</span>
                    </div>
                    <div class="text-[10px] text-slate-500 truncate">staff.single&#64;hotelsaas.local</div>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="quickFill('staff.single@hotelsaas.local')"
                  [disabled]="loading()"
                  class="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold shadow-2xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Điền email
                </button>
              </div>
            </div>
          }
        </div>
      }

      <!-- Banner chuyển sang Cổng Quản trị PMS -->
      @if (portal() === 'guest') {
        <div class="mt-4 p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center">
          <div class="text-xs text-slate-600 font-medium mb-1.5">
            {{ 'auth.switchToAdminPrompt' | t }}
          </div>
          <button
            type="button"
            (click)="setPortal('admin')"
            class="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer"
          >
            <i class="pi pi-shield text-xs"></i>
            <span>{{ 'auth.switchToAdminBtn' | t }}</span>
            <i class="pi pi-arrow-right text-[11px]"></i>
          </button>
        </div>
      }

      <!-- 6. LIÊN KẾT ĐIỀU HƯỚNG PHỤ TRỢ (FOOTER LINKS) -->
      <div class="mt-4 pt-3 border-t border-slate-100 text-center text-xs text-slate-500 space-y-2">
        @if (portal() === 'guest') {
          <div>
            <span>Chưa có tài khoản khách lưu trú? </span>
            <a routerLink="/register" class="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline">
              Đăng ký tài khoản
            </a>
          </div>
          <div>
            <span>Cần tra cứu nhanh đơn đặt phòng? </span>
            <a routerLink="/booking/lookup" class="font-semibold text-slate-700 hover:text-emerald-600 hover:underline">
              Tra cứu bằng mã đặt phòng
            </a>
          </div>
        } @else {
          <div>
            <span>Bạn là chủ khách sạn / nhà nghỉ mới? </span>
            <a routerLink="/partner-register" class="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline">
              Đăng ký mở cơ sở / chuỗi
            </a>
          </div>
          <div class="pt-0.5">
            <button
              type="button"
              (click)="setPortal('guest')"
              class="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-emerald-600 font-medium cursor-pointer"
            >
              <i class="pi pi-arrow-left text-[10px]"></i>
              <span>{{ 'auth.backToGuestPortal' | t }}</span>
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
    />

    <!-- Modal Đăng nhập / Xác thực SĐT qua SMS OTP (Firebase Phone Auth) -->
    <app-phone-otp-modal
      [visible]="showPhoneOtpModal()"
      (visibleChange)="showPhoneOtpModal.set($event)"
      [mode]="'login'"
      (verified)="onPhoneLoginSuccess($event)"
    />

    <!-- Modal Hướng dẫn Khôi phục Mật khẩu / Tài khoản -->
    @if (showForgotPasswordModal()) {
      <div
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="forgot-password-title"
        (keydown.escape)="closeForgotPasswordModal()"
      >
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <i class="pi pi-lock-open text-sm"></i>
              </div>
              <h3 id="forgot-password-title" class="text-sm font-bold text-slate-900">
                Hướng dẫn khôi phục truy cập tài khoản
              </h3>
            </div>
            <button
              type="button"
              (click)="closeForgotPasswordModal()"
              aria-label="Đóng hướng dẫn khôi phục mật khẩu"
              class="min-h-11 min-w-11 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <i class="pi pi-times text-xs"></i>
            </button>
          </div>

          <div class="space-y-3 text-xs text-slate-600 leading-relaxed">
            <div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-950 space-y-2">
              <div class="font-bold">Đặt lại mật khẩu tự động qua Email:</div>
              <p>
                Bạn có thể yêu cầu gửi liên kết đặt lại mật khẩu an toàn trực tiếp tới email đã đăng ký tài khoản.
              </p>
              <a
                routerLink="/auth/forgot-password"
                (click)="closeForgotPasswordModal()"
                class="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors"
              >
                <i class="pi pi-envelope text-xs"></i>
                <span>Khôi phục mật khẩu qua Email</span>
                <i class="pi pi-arrow-right text-[11px]"></i>
              </a>
            </div>
            @if (portal() === 'guest') {
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 space-y-1.5">
                <div class="font-bold">Lựa chọn nhanh khác cho Khách lưu trú:</div>
                <ul class="list-disc list-inside space-y-1">
                  <li>Đăng nhập nhanh bằng <strong>Google</strong> hoặc <strong>Số điện thoại (SMS OTP)</strong> nếu đã liên kết tài khoản.</li>
                  <li>Hoặc tra cứu nhanh đơn giữ chỗ ở mục <strong>Tra cứu mã giữ chỗ / SĐT</strong> bên dưới.</li>
                </ul>
              </div>
            } @else {
              <div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-950 space-y-1.5">
                <div class="font-bold">Lưu ý cho Nhân sự &amp; Chủ khách sạn (PMS):</div>
                <ul class="list-disc list-inside space-y-1">
                  <li>Sử dụng liên kết khôi phục qua email công việc ở trên nếu tự quên mật khẩu.</li>
                  <li>Nhân sự chi nhánh cũng có thể nhờ <strong>Chủ cơ sở (Owner)</strong> hoặc <strong>Quản lý</strong> cấp lại tài khoản khi cần.</li>
                </ul>
              </div>
            }
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            @if (portal() === 'guest') {
              <button
                type="button"
                (click)="closeForgotPasswordModal(); showPhoneOtpModal.set(true)"
                class="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200 cursor-pointer"
              >
                Đăng nhập SMS OTP
              </button>
            }
            <button
              type="button"
              (click)="closeForgotPasswordModal()"
              class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class LoginPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly socialAuth = inject(SocialAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);
  private readonly ngZone = inject(NgZone);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef);

  readonly googleBtnContainer = viewChild<ElementRef<HTMLElement>>('googleBtnContainer');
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
  loading = signal(false);
  errorMessage = signal<string | null>(null);
  showBranchSelector = signal(false);
  showPhoneOtpModal = signal(false);
  showForgotPasswordModal = signal(false);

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
      const containerRef = this.googleBtnContainer();
      const version = ++this.googleRenderVersion;
      if (!containerRef?.nativeElement) {
        this.googleGisRendered.set(false);
        return;
      }

      this.googleGisRendered.set(false);
      void this.socialAuth
        .renderGoogleButton(containerRef.nativeElement, idToken => {
          this.ngZone.run(() => this.handleGoogleCredential(idToken));
        })
        .then(rendered => {
          if (version === this.googleRenderVersion && !this.destroyRef.destroyed) {
            this.googleGisRendered.set(rendered);
          }
        });
    });
  }

  ngOnInit(): void {
    // Đọc query param 'portal' nếu có trên URL (e.g. /auth/login?portal=admin)
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const p = params.get('portal');
      if (p === 'admin' || p === 'guest') {
        this.setPortal(p, false);
      }
    });
  }

  setPortal(type: PortalType, resetPassword: boolean = true): void {
    this.portal.set(type);
    this.errorMessage.set(null);

    if (resetPassword) {
      this.loginForm.patchValue({ password: '' });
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

  openForgotPasswordModal(): void {
    this.showForgotPasswordModal.set(true);
  }

  closeForgotPasswordModal(): void {
    this.showForgotPasswordModal.set(false);
  }

  onSubmit(): void {
    if (this.loading()) return;
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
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
