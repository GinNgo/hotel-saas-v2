import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, OnInit, inject, signal, computed, effect, untracked } from '@angular/core';
import { Subscription } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Password } from 'primeng/password';
import { GoogleAuthButtonComponent } from '../google-auth-button.component';
import { SocialAuthService } from '../../../core/services/social-auth.service';
import { UserDto } from '../../../core/models/auth.model';
import { AuthService } from '../../../core/services/auth.service';
import { LocationService } from '../../../core/services/location.service';
import { LoadingOverlayService } from '../../../core/services/loading-overlay.service';
import { Province, Ward } from '../../../core/models/location.model';
import { VIETNAM_34_PROVINCES } from '../../../core/data/vietnam-provinces.data';
import { HttpErrorResponse } from '@angular/common/http';
import { SearchableSelectComponent, SearchableSelectItem } from '../../../shared/components/searchable-select/searchable-select.component';
import { GoogleMapPickerComponent, LocationPickerResult } from '../../../shared/components/google-map-picker/google-map-picker.component';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes.guard';

interface PartnerPropertyTypeOption {
  readonly value: number;
  readonly label: string;
  readonly description: string;
  readonly icon: string;
}

const BUNDLED_34_PROVINCES: readonly Province[] = VIETNAM_34_PROVINCES
  .map((p): Province => ({
    code: p.code,
    name: p.name,
    type: p.name.startsWith('Thành phố ') ? 'thành phố trung ương' : 'tỉnh'
  }))
  .sort((a, b) => {
    const aIsTop = a.code === '79' || a.code === '01';
    const bIsTop = b.code === '79' || b.code === '01';
    if (aIsTop !== bIsTop) {
      return aIsTop ? -1 : 1;
    }
    return a.name.localeCompare(b.name, 'vi');
  });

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

/**
 * Trang Đăng ký Đối tác Mở Khách sạn & Nâng cấp Chủ Khách sạn
 * Tích hợp Google Maps Places, Bản đồ vị trí tương tác và Bộ chọn 34 Tỉnh/Thành phố (mô hình 2 cấp) thông minh.
 */
@Component({
  selector: 'app-partner-register',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    Password,
    SearchableSelectComponent,
    GoogleAuthButtonComponent,
    GoogleMapPickerComponent
  ],
  styles: [`
    :host input::placeholder,
    :host textarea::placeholder,
    :host ::ng-deep .p-password-input::placeholder {
      color: var(--text-muted);
      opacity: 1;
    }
  `],
  template: `
    <div class="w-full">
      <!-- Header -->
      <div class="text-center mb-6">
        <h1 class="font-sans text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight text-balance">
          Đăng ký cơ sở
        </h1>
        <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5 max-w-xl mx-auto leading-relaxed text-pretty" [hidden]="!!successMessage()">
          {{ isAuthenticated()
              ? 'Hoàn tất thông tin cơ sở để bắt đầu quản lý trên LuxeStay Cloud.'
              : 'Dùng Google để điền tên và email, hoặc tạo tài khoản bằng mật khẩu.' }}
        </p>
      </div>

      @if (!isAuthenticated() && !successMessage()) {
        <div class="mx-auto w-full max-w-[25rem] mb-5">
          <app-google-auth-button
            [busy]="googleBusy() || isLoading()"
            (credential)="handleGoogleCredential($event)"
            (fallback)="registerWithGoogle()"
          />
          @if (googleBusy()) {
            <p class="mt-2 text-center text-xs text-[var(--text-secondary)]" role="status">Đang xác thực với Google…</p>
          }
        </div>
      }
      @if (isAuthenticated() && !successMessage()) {
        <div
          role="status"
          class="mb-6 px-4 py-3.5 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-8 h-8 rounded-lg bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center font-bold shrink-0" aria-hidden="true">
              <i class="pi pi-check-circle text-sm" aria-hidden="true"></i>
            </div>
            <div class="min-w-0">
              <span class="font-bold text-[var(--text-primary)]">Tài khoản hiện tại: </span>
              <span class="text-[var(--status-success-fg)] font-semibold break-all">{{ currentEmail() }}</span>
            </div>
          </div>
          <button type="button" [disabled]="googleBusy() || isLoading()" (click)="switchAccount.set(!switchAccount())"
            class="min-h-11 px-2 text-xs font-semibold underline underline-offset-4 disabled:opacity-50">
            {{ switchAccount() ? 'Hủy đổi tài khoản' : 'Đổi tài khoản Google' }}
          </button>
          @if (switchAccount()) {
            <div class="mx-auto w-full max-w-[25rem]">
              <app-google-auth-button
                [busy]="googleBusy() || isLoading()"
                (credential)="handleGoogleCredential($event)"
                (fallback)="registerWithGoogle()"
              />
            </div>
          }
        </div>
      }

      @if (errorMessage()) {
        <div
          role="alert"
          class="mb-6 px-4 py-3.5 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs sm:text-sm flex items-start gap-2.5"
        >
          <i class="pi pi-exclamation-triangle text-base mt-0.5 shrink-0" aria-hidden="true"></i>
          <div>
            <span class="font-bold">Chưa thể hoàn tất đăng ký:</span>
            <p class="mt-0.5 text-pretty">{{ errorMessage() }}</p>
          </div>
        </div>
      }

      @if (successMessage()) {
        <div
          role="status"
          class="mb-6 p-6 rounded-2xl bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-sm flex flex-col items-center text-center"
        >
          <i class="pi pi-check-circle text-3xl mb-2" aria-hidden="true"></i>
          <h2 class="font-bold text-lg text-[var(--text-primary)] text-balance">
            Chúc mừng bạn đã hoàn tất đăng ký đối tác!
          </h2>
          <p class="mt-1.5 text-[var(--status-success-fg)] max-w-lg text-pretty">{{ successMessage() }}</p>
          @if (isAuthenticated()) {
            <p class="mt-2 text-pretty">Đăng nhập lại bằng cùng tài khoản để sử dụng quyền quản lý mới.</p>
          }
          <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              [routerLink]="registeredPropertySlug() ? ['/booking/properties', registeredPropertySlug()] : ['/booking/explore']"
              class="min-h-11 px-5 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold rounded-xl text-sm shadow-xs transition-colors inline-flex items-center gap-2"
            >
              <i class="pi pi-external-link text-xs" aria-hidden="true"></i>
              <span>Xem cơ sở vừa đăng ký trên Cổng Đặt Phòng</span>
            </a>
            <a
              routerLink="/auth/login"
              [queryParams]="{ portal: 'admin' }"
              class="min-h-11 px-5 py-2.5 bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] font-bold rounded-xl text-sm transition-colors inline-flex items-center gap-2"
            >
              <i class="pi pi-sign-in text-xs" aria-hidden="true"></i>
              <span>Đăng nhập cổng quản lý</span>
            </a>
          </div>
          @if (registeredTenantSlug()) {
            <a
              [routerLink]="['/booking/brands', registeredTenantSlug()]"
              class="mt-3 min-h-11 inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-[var(--status-success-fg)] underline underline-offset-4 hover:opacity-80"
            >
              <span>Xem trang thương hiệu đối tác</span>
              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
            </a>
          }
        </div>
      } @else {
        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" [attr.aria-busy]="isLoading() || googleBusy()" novalidate class="space-y-6">
          <!-- Phần 1: Thông tin Chủ sở hữu -->
          <section class="pt-6 border-t border-[var(--border-subtle)] first:border-t-0 first:pt-0 space-y-4">
            <div class="flex items-start justify-between gap-3 flex-wrap">
              <div class="flex items-center gap-2.5">
                <div
                  class="w-8 h-8 rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success-fg)] flex items-center justify-center font-bold text-xs shrink-0"
                  aria-hidden="true"
                >
                  <i class="pi pi-user text-xs" aria-hidden="true"></i>
                </div>
                <div>
                  <h2 class="font-bold text-[var(--text-primary)] text-sm text-balance">1. Thông tin Chủ sở hữu</h2>
                  <p class="text-xs text-[var(--text-secondary)] text-pretty">
                    Người đại diện pháp lý và nhận thông báo vận&nbsp;hành
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-1.5 text-[var(--text-secondary)] text-xs">
                <i class="pi pi-shield text-[var(--status-success-fg)] text-xs shrink-0" aria-hidden="true"></i>
                <span class="text-pretty">Quản lý tập trung chuỗi &amp; đa chi&nbsp;nhánh</span>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- Full Name Field -->
              <div class="app-form-field">
                <label for="fullName" class="app-field-label">
                  Họ và tên người đại diện <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="fullName"
                  type="text"
                  autocomplete="name"
                  formControlName="fullName"
                  placeholder="Ví dụ: Nguyễn Văn Hoàng"
                  class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                  [attr.aria-invalid]="isFieldInvalid('fullName') ? 'true' : null"
                  [attr.aria-describedby]="isFieldInvalid('fullName') ? 'partner-fullName-error' : null"
                />
                @if (isFieldInvalid('fullName')) {
                  <p id="partner-fullName-error" role="alert" class="app-field-error">
                    Vui lòng nhập họ và tên người đại diện.
                  </p>
                }
              </div>

              <!-- Email Field -->
              <div class="app-form-field">
                <label for="email" class="app-field-label">
                  Email liên hệ &amp; đăng nhập <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="email"
                  type="email"
                  autocomplete="email"
                  formControlName="email"
                  [readonly]="isAuthenticated()"
                  placeholder="chu.khachsan@vidu.vn"
                  class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                  [class.bg-[var(--surface-subtle)]]="isAuthenticated()"
                  [attr.aria-invalid]="isFieldInvalid('email') ? 'true' : null"
                  [attr.aria-describedby]="isFieldInvalid('email') ? 'partner-email-error' : null"
                />
                @if (isFieldInvalid('email')) {
                  <p id="partner-email-error" role="alert" class="app-field-error">
                    Vui lòng nhập địa chỉ email hợp lệ.
                  </p>
                }
              </div>

              <!-- Phone Field -->
              <div class="app-form-field" [class.md:col-span-2]="isAuthenticated()">
                <label for="phoneNumber" class="app-field-label">
                  Số điện thoại liên hệ <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="phoneNumber"
                  type="tel"
                  autocomplete="tel"
                  formControlName="phoneNumber"
                  placeholder="Ví dụ: 0912 345 678"
                  class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                  [attr.aria-invalid]="isFieldInvalid('phoneNumber') ? 'true' : null"
                  [attr.aria-describedby]="isFieldInvalid('phoneNumber') ? 'partner-phone-error' : null"
                />
                @if (isFieldInvalid('phoneNumber')) {
                  <p id="partner-phone-error" role="alert" class="app-field-error">
                    Vui lòng nhập số điện thoại liên hệ.
                  </p>
                }
              </div>

              <!-- Password Fields (Chỉ hiển thị với khách chưa đăng nhập) -->
              @if (!isAuthenticated()) {
                <div class="app-form-field">
                  <label for="password" class="app-field-label">
                    Mật khẩu tài khoản <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                  </label>
                  <p-password
                    inputId="password"
                    formControlName="password"
                    [feedback]="true"
                    [toggleMask]="true"
                    placeholder="Nhập mật khẩu an toàn"
                    promptLabel="Nhập mật khẩu an toàn"
                    weakLabel="Yếu"
                    mediumLabel="Trung bình"
                    strongLabel="Mạnh"
                    autocomplete="new-password"
                    styleClass="w-full"
                    inputStyleClass="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                    [invalid]="!!passwordError"
                    [pt]="{ pcInputText: { root: { 'aria-describedby': passwordDescribedBy, 'aria-invalid': passwordError ? 'true' : undefined } } }"
                  />
                  <p id="partner-password-rules-hint" class="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed text-pretty">
                    Tối thiểu 8 ký tự gồm chữ hoa, chữ thường, chữ số và ký&nbsp;tự&nbsp;đặc&nbsp;biệt
                  </p>
                  @if (passwordError) {
                    <p id="partner-password-error" role="alert" class="app-field-error">
                      {{ passwordError }}
                    </p>
                  }
                </div>

                <div class="app-form-field md:col-span-2">
                  <label for="confirmPassword" class="app-field-label">
                    Xác nhận mật khẩu <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                  </label>
                  <p-password
                    inputId="confirmPassword"
                    formControlName="confirmPassword"
                    [feedback]="false"
                    [toggleMask]="true"
                    placeholder="Nhập lại chính xác mật khẩu"
                    autocomplete="new-password"
                    styleClass="w-full"
                    inputStyleClass="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                    [invalid]="!!confirmPasswordError"
                    [pt]="{ pcInputText: { root: { 'aria-describedby': confirmPasswordError ? 'partner-confirmPassword-error' : undefined, 'aria-invalid': confirmPasswordError ? 'true' : undefined } } }"
                  />
                  @if (confirmPasswordError) {
                    <p id="partner-confirmPassword-error" role="alert" class="app-field-error">
                      {{ confirmPasswordError }}
                    </p>
                  }
                </div>
              }
            </div>
          </section>

          <!-- Phần 2: Thông tin Cơ sở lưu trú -->
          <section class="pt-6 border-t border-[var(--border-subtle)] first:border-t-0 first:pt-0 space-y-4">
            <div class="flex items-start justify-between gap-3 flex-wrap">
              <div class="flex items-center gap-2.5">
                <div
                  class="w-8 h-8 rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success-fg)] flex items-center justify-center font-bold text-xs shrink-0"
                  aria-hidden="true"
                >
                  <i class="pi pi-building text-xs" aria-hidden="true"></i>
                </div>
                <div>
                  <h2 class="font-bold text-[var(--text-primary)] text-sm text-balance">2. Thông tin Cơ sở Lưu trú</h2>
                  <p class="text-xs text-[var(--text-secondary)] text-pretty">
                    Tên thương hiệu và địa chỉ hành chính 34 tỉnh/thành của cơ&nbsp;sở
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-1.5 text-[var(--text-secondary)] text-xs">
                <i class="pi pi-check-circle text-[var(--status-success-fg)] text-xs shrink-0" aria-hidden="true"></i>
                <span class="text-pretty">Tự động khởi tạo cấu hình phòng sau khi kích&nbsp;hoạt</span>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- Brand Name Field -->
              <div class="app-form-field">
                <label for="brandName" class="app-field-label">
                  Tên hệ thống / Chuỗi thương hiệu <span class="text-[var(--text-muted)] font-normal">(Tùy chọn)</span>
                </label>
                <input
                  id="brandName"
                  type="text"
                  formControlName="brandName"
                  placeholder="Ví dụ: Anantara Hospitality Group"
                  aria-describedby="partner-brandName-hint"
                  class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                />
                <p id="partner-brandName-hint" class="app-field-hint text-pretty">
                  Nếu là cơ sở độc lập, có thể để trống hoặc điền trùng tên cơ&nbsp;sở.
                </p>
              </div>

              <!-- Property Name Field -->
              <div class="app-form-field">
                <label for="propertyName" class="app-field-label">
                  Tên Khách sạn / Homestay / Resort <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="propertyName"
                  type="text"
                  formControlName="propertyName"
                  placeholder="Ví dụ: Khách Sạn Biển Xanh Grand"
                  class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                  [attr.aria-invalid]="isFieldInvalid('propertyName') ? 'true' : null"
                  [attr.aria-describedby]="isFieldInvalid('propertyName') ? 'partner-propertyName-error' : null"
                />
                @if (isFieldInvalid('propertyName')) {
                  <p id="partner-propertyName-error" role="alert" class="app-field-error">
                    Vui lòng nhập tên khách sạn hoặc cơ sở lưu trú.
                  </p>
                }
              </div>

              <!-- Tỉnh / Thành phố Searchable Dropdown -->
              <div class="app-form-field">
                <div class="flex items-center justify-between gap-2 mb-1.5">
                  <label for="provinceCode" class="text-xs font-semibold text-[var(--text-secondary)]">
                    Tỉnh / Thành phố (34 đơn vị) <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                  </label>
                  <span class="text-xs text-[var(--text-secondary)] font-medium">Tìm kiếm nhanh</span>
                </div>
                <app-searchable-select
                  controlId="provinceCode"
                  label="Tỉnh / Thành phố (34 đơn vị)"
                  [describedBy]="isFieldInvalid('provinceCode') ? 'partner-provinceCode-error' : ''"
                  [items]="provinceItems()"
                  [loading]="provincesLoading()"
                  placeholder="-- Chọn hoặc gõ tìm Tỉnh / Thành phố --"
                  searchPlaceholder="Tìm theo tên tỉnh/thành phố..."
                  formControlName="provinceCode"
                  [invalid]="isFieldInvalid('provinceCode')"
                  (selectionChange)="onProvinceChange($event)"
                />
                @if (isFieldInvalid('provinceCode')) {
                  <p id="partner-provinceCode-error" role="alert" class="app-field-error">
                    Vui lòng chọn Tỉnh/Thành phố nơi cơ sở tọa lạc.
                  </p>
                }
              </div>

              <!-- Phường / Xã / Đặc khu Searchable Dropdown -->
              <div class="app-form-field">
                <div class="flex items-center justify-between gap-2 mb-1.5">
                  <label for="wardCode" class="text-xs font-semibold text-[var(--text-secondary)]">
                    Phường / Xã / Đặc khu <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                  </label>
                  @if (wardsLoading()) {
                    <span class="text-xs text-[var(--text-secondary)] flex items-center gap-1 font-medium">
                      <i class="pi pi-spin pi-spinner text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                      <span>Đang tải...</span>
                    </span>
                  }
                </div>
                <app-searchable-select
                  controlId="wardCode"
                  label="Phường / Xã / Đặc khu"
                  [describedBy]="!selectedProvinceCode ? 'partner-wardCode-hint' : (isFieldInvalid('wardCode') ? 'partner-wardCode-error' : '')"
                  [items]="wardItems()"
                  [placeholder]="selectedProvinceCode ? '-- Chọn hoặc gõ tìm Phường / Xã / Đặc khu --' : '-- Chọn Tỉnh/Thành trước --'"
                  searchPlaceholder="Tìm kiếm phường, xã, đặc khu..."
                  formControlName="wardCode"
                  [loading]="wardsLoading()"
                  [invalid]="isFieldInvalid('wardCode')"
                />
                @if (!selectedProvinceCode) {
                  <p id="partner-wardCode-hint" class="app-field-hint text-pretty">
                    Chọn Tỉnh/Thành phố trước để tải danh sách Phường / Xã / Đặc&nbsp;khu.
                  </p>
                } @else if (isFieldInvalid('wardCode')) {
                  <p id="partner-wardCode-error" role="alert" class="app-field-error">
                    Vui lòng chọn Phường / Xã / Đặc khu.
                  </p>
                }
              </div>

              <!-- Street Address Field -->
              <div class="app-form-field md:col-span-2">
                <label for="address" class="app-field-label">
                  Địa chỉ số nhà, tên đường chi tiết <span aria-hidden="true">*</span><span class="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="address"
                  type="text"
                  autocomplete="street-address"
                  formControlName="address"
                  placeholder="Ví dụ: 123 Võ Nguyên Giáp"
                  class="app-form-control placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                  [attr.aria-invalid]="isFieldInvalid('address') ? 'true' : null"
                  [attr.aria-describedby]="isFieldInvalid('address') ? 'partner-address-error' : null"
                />
                @if (isFieldInvalid('address')) {
                  <p id="partner-address-error" role="alert" class="app-field-error">
                    Vui lòng nhập địa chỉ chi tiết số nhà, tên đường.
                  </p>
                }
              </div>
            </div>
          </section>

          <!-- Phần 3: Loại hình Cơ sở & Hạng sao -->
          <section class="pt-6 border-t border-[var(--border-subtle)] first:border-t-0 first:pt-0 space-y-4">
            <div class="flex items-center gap-2.5">
              <div
                class="w-8 h-8 rounded-lg bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] flex items-center justify-center font-bold text-xs shrink-0"
                aria-hidden="true"
              >
                <i class="pi pi-th-large text-xs" aria-hidden="true"></i>
              </div>
              <div>
                <h2 class="font-bold text-[var(--text-primary)] text-sm text-balance">3. Loại hình Cơ sở &amp; Hạng sao</h2>
                <p class="text-xs text-[var(--text-secondary)] text-pretty">
                  Chọn đúng mô hình lưu trú để hiển thị chính xác trên cổng đặt phòng công&nbsp;khai
                </p>
              </div>
            </div>

            <!-- Hạng sao selector (own full-width flex-wrap group so 1★–5★ sit on a single row) -->
            <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Chọn hạng sao cơ sở lưu trú">
              <span class="w-full sm:w-auto text-xs font-semibold text-[var(--text-secondary)] sm:mr-1">Hạng sao:</span>
              @for (star of starRatingOptions; track star) {
                <button
                  type="button"
                  (click)="selectStarRating(star)"
                  [attr.aria-label]="'Chọn hạng ' + star + ' sao'"
                  [attr.aria-pressed]="registerForm.get('starRating')?.value === star"
                  class="min-h-11 min-w-11 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1 tabular-nums"
                  [ngClass]="registerForm.get('starRating')?.value === star
                    ? 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[var(--status-warning-fg)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'"
                >
                  <span>{{ star }}</span>
                  <i class="pi pi-star-fill text-xs" aria-hidden="true"></i>
                </button>
              }
            </div>

            <div
              id="partner-property-types-grid"
              class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
              role="radiogroup"
              aria-label="Chọn loại hình cơ sở lưu trú"
            >
              @for (opt of visiblePropertyTypeOptions(); track opt.value) {
                <button
                  type="button"
                  role="radio"
                  [attr.aria-checked]="registerForm.get('propertyType')?.value === opt.value"
                  (click)="selectPropertyType(opt.value)"
                  class="text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-2.5"
                  [ngClass]="registerForm.get('propertyType')?.value === opt.value
                    ? 'bg-[var(--status-success-bg)] border-[var(--brand-primary)]'
                    : 'bg-[var(--surface-subtle)] border-transparent hover:border-[var(--border-strong)]'"
                >
                  <div
                    class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    [ngClass]="registerForm.get('propertyType')?.value === opt.value
                      ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]'
                      : 'bg-[var(--surface-card)] text-[var(--text-secondary)]'"
                    aria-hidden="true"
                  >
                    <i [class]="'pi ' + opt.icon + ' text-xs'" aria-hidden="true"></i>
                  </div>
                  <div class="min-w-0">
                    <div class="text-xs font-bold text-[var(--text-primary)] text-balance">{{ opt.label }}</div>
                    <p class="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug text-pretty">{{ opt.description }}</p>
                  </div>
                </button>
              }
            </div>

            @if (!isSecondaryPropertyTypeSelected()) {
              <div>
                <button
                  type="button"
                  data-testid="toggle-more-property-types"
                  (click)="toggleMorePropertyTypes()"
                  [attr.aria-expanded]="isPropertyTypesExpanded()"
                  aria-controls="partner-property-types-grid"
                  class="min-h-11 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{{ isPropertyTypesExpanded() ? 'Thu gọn loại hình lưu trú khác' : 'Loại hình lưu trú khác (4)' }}</span>
                  <i
                    class="pi text-xs transition-transform duration-200"
                    [ngClass]="isPropertyTypesExpanded() ? 'pi-chevron-up' : 'pi-chevron-down'"
                    aria-hidden="true"
                  ></i>
                </button>
              </div>
            }
          </section>

          <!-- Phần 4: Cấu hình Giá & Hình thức Đặt phòng ban đầu -->
          <section class="pt-6 border-t border-[var(--border-subtle)] first:border-t-0 first:pt-0 space-y-4">
            <div class="flex items-center gap-2.5">
              <div
                class="w-8 h-8 rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success-fg)] flex items-center justify-center font-bold text-xs shrink-0"
                aria-hidden="true"
              >
                <i class="pi pi-wallet text-xs" aria-hidden="true"></i>
              </div>
              <div>
                <h2 class="font-bold text-[var(--text-primary)] text-sm text-balance">4. Cấu hình Giá &amp; Hình thức Đặt phòng</h2>
                <p class="text-xs text-[var(--text-secondary)] text-pretty">
                  Thiết lập mức giá khởi tạo giúp cơ sở hiển thị giá minh bạch ngay sau khi&nbsp;tạo
                </p>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label class="min-h-11 flex items-center gap-3 px-3.5 py-3 rounded-xl bg-[var(--surface-subtle)] cursor-pointer hover:opacity-90 transition-opacity">
                <input type="checkbox" formControlName="allowDailyBooking" class="w-4 h-4 rounded accent-[var(--brand-primary)] shrink-0" />
                <div>
                  <span class="block text-xs font-bold text-[var(--text-primary)]">Nhận đặt theo ngày</span>
                  <span class="block text-xs text-[var(--text-secondary)] tabular-nums">Nhận 14:00, trả 12:00</span>
                </div>
              </label>

              <label class="min-h-11 flex items-center gap-3 px-3.5 py-3 rounded-xl bg-[var(--surface-subtle)] cursor-pointer hover:opacity-90 transition-opacity">
                <input type="checkbox" formControlName="allowOvernightBooking" class="w-4 h-4 rounded accent-[var(--brand-primary)] shrink-0" />
                <div>
                  <span class="block text-xs font-bold text-[var(--text-primary)]">Nhận đặt qua đêm</span>
                  <span class="block text-xs text-[var(--text-secondary)] tabular-nums">Nghỉ đêm linh hoạt từ 21:00</span>
                </div>
              </label>

              <label class="min-h-11 flex items-center gap-3 px-3.5 py-3 rounded-xl bg-[var(--surface-subtle)] cursor-pointer hover:opacity-90 transition-opacity">
                <input type="checkbox" formControlName="allowHourlyBooking" class="w-4 h-4 rounded accent-[var(--brand-primary)] shrink-0" />
                <div>
                  <span class="block text-xs font-bold text-[var(--text-primary)]">Nhận đặt theo giờ</span>
                  <span class="block text-xs text-[var(--text-secondary)]">Tối ưu công suất phòng trống</span>
                </div>
              </label>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div class="app-form-field">
                <label for="defaultNightlyPrice" class="app-field-label">
                  Giá khởi điểm theo đêm / ngày (VNĐ)
                </label>
                <input
                  id="defaultNightlyPrice"
                  type="number"
                  min="0"
                  step="10000"
                  formControlName="defaultNightlyPrice"
                  placeholder="500000"
                  class="app-form-control tabular-nums placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                />
              </div>

              <div class="app-form-field">
                <label for="defaultHourlyPrice" class="app-field-label">
                  Giá khởi điểm theo giờ (VNĐ)
                </label>
                <input
                  id="defaultHourlyPrice"
                  type="number"
                  min="0"
                  step="10000"
                  formControlName="defaultHourlyPrice"
                  placeholder="150000"
                  class="app-form-control tabular-nums placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                />
              </div>
            </div>
          </section>

          <!-- Phần 5: Định vị Tọa độ Bản đồ -->
          <section class="pt-6 border-t border-[var(--border-subtle)] first:border-t-0 first:pt-0 space-y-4">
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              <div class="flex items-center gap-2.5">
                <div
                  class="w-8 h-8 rounded-lg bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] flex items-center justify-center font-bold text-xs shrink-0"
                  aria-hidden="true"
                >
                  <i class="pi pi-map-marker text-xs" aria-hidden="true"></i>
                </div>
                <div>
                  <h2 class="font-bold text-[var(--text-primary)] text-sm text-balance">5. Định vị Tọa độ Bản đồ</h2>
                  <p class="text-xs text-[var(--text-secondary)] text-pretty">
                    Tìm địa chỉ, chạm chọn điểm trên bản đồ (OpenStreetMap) hoặc dán link Google Maps để điền tọa độ&nbsp;GPS
                  </p>
                </div>
              </div>
              <div class="flex min-w-0 flex-wrap items-center gap-2 lg:shrink-0">
                @if (selectedLatitude() !== null && selectedLongitude() !== null) {
                  <span class="text-xs text-[var(--status-success-fg)] font-semibold bg-[var(--status-success-bg)] px-2.5 py-1 rounded-full max-w-full inline-flex items-center gap-1.5 tabular-nums">
                    <i class="pi pi-compass text-xs" aria-hidden="true"></i>
                    <span>{{ selectedLatitude() | number:'1.4-4' }}, {{ selectedLongitude() | number:'1.4-4' }}</span>
                  </span>
                }
                <span class="text-xs text-[var(--text-secondary)] font-semibold bg-[var(--surface-subtle)] border border-[var(--border-subtle)] px-2.5 py-1 rounded-full max-w-full inline-flex items-center gap-1.5">
                  <i class="pi pi-sparkles text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                  <span>Tự động điền biểu mẫu</span>
                </span>
              </div>
            </div>

            <app-google-map-picker
              [initialAddress]="registerForm.get('address')?.value || ''"
              [focusProvinceName]="selectedProvinceName()"
              (locationSelected)="onGoogleMapLocationSelected($event)"
            />
          </section>

          <!-- Submit Button -->
          <div class="pt-6 border-t border-[var(--border-subtle)] space-y-3">
            @if (invalidFieldCount() > 0) {
              <div
                role="alert"
                data-testid="partner-validation-summary"
                class="px-4 py-3 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs sm:text-sm font-semibold flex items-start gap-2.5"
              >
                <i class="pi pi-exclamation-circle text-base mt-0.5 shrink-0" aria-hidden="true"></i>
                <span class="text-pretty">
                  Vui lòng kiểm tra và hoàn thiện {{ invalidFieldCount() }} thông tin bắt buộc được đánh dấu phía trên.
                </span>
              </div>
            }
            <button
              type="submit"
              [disabled]="isLoading() || googleBusy() || switchAccount()"
              class="w-full min-h-11 py-3.5 px-6 rounded-xl font-bold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed shadow-xs transition-colors flex items-center justify-center gap-2 text-sm sm:text-base cursor-pointer"
            >
              @if (isLoading()) {
                <i class="pi pi-spin pi-spinner text-base" aria-hidden="true"></i>
                <span>Đang khởi tạo khách sạn của bạn...</span>
              } @else {
                <i class="pi pi-building text-base" aria-hidden="true"></i>
                <span>Đăng ký cơ sở</span>
              }
            </button>
          </div>
        </form>
      }

      <div class="text-center mt-6 pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
        <span>Đã có tài khoản đối tác? </span>
        <a
          routerLink="/auth/login"
          [queryParams]="{ portal: 'admin' }"
          class="inline-flex items-center min-h-11 px-1.5 font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:underline"
        >
          Đăng nhập ngay
        </a>
      </div>
    </div>
  `
})
export class PartnerRegisterPage implements OnInit, HasUnsavedChanges {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly socialAuth = inject(SocialAuthService);
  private readonly locationService = inject(LocationService);
  private readonly loadingOverlay = inject(LoadingOverlayService, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor() {
    effect(() => {
      const tasks = this.loadingOverlay?.tasks() ?? [];
      for (const task of tasks) {
        if (task.url?.toLowerCase().includes('/locations/')) {
          untracked(() => this.loadingOverlay?.end(task.id));
        }
      }
    });
  }

  hasUnsavedChanges(): boolean {
    return this.registerForm.dirty && !this.successMessage();
  }

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly submitAttempted = signal(false);
  readonly invalidFieldCount = signal(0);
  readonly registeredPropertySlug = signal('');
  readonly registeredTenantSlug = signal('');
  readonly selectedLatitude = signal<number | null>(null);
  readonly selectedLongitude = signal<number | null>(null);
  private wardsSub?: Subscription;
  readonly selectedProvinceCodeSignal = signal<string>('');
  readonly provinces = signal<Province[]>([...BUNDLED_34_PROVINCES]);
  readonly provincesLoading = signal(false);
  readonly wards = signal<Ward[]>([]);
  readonly wardsLoading = signal(false);

  readonly googleBusy = signal(false);
  readonly switchAccount = signal(false);
  readonly isAuthenticated = signal(false);
  readonly currentEmail = signal('');

  /** Matches backend C# HotelSaas.Domain.Enums.PropertyType (1-based). */
  readonly propertyTypeOptions: readonly PartnerPropertyTypeOption[] = [
    { value: 1, label: 'Khách sạn (Hotel)', description: 'Phòng tiêu chuẩn, khách sạn phố, boutique hotel', icon: 'pi-building' },
    { value: 2, label: 'Resort nghỉ dưỡng', description: 'Khu nghỉ dưỡng biển, núi, sinh thái cao cấp', icon: 'pi-sun' },
    { value: 8, label: 'Homestay', description: 'Không gian bản địa, lưu trú gần gũi ấm cúng', icon: 'pi-home' },
    { value: 5, label: 'Biệt thự / Villa', description: 'Villa nguyên căn, nghỉ dưỡng gia đình & nhóm bạn', icon: 'pi-star' },
    { value: 6, label: 'Căn hộ dịch vụ (Apartment)', description: 'Studio, căn hộ du lịch đầy đủ bếp & tiện nghi', icon: 'pi-key' },
    { value: 7, label: 'Nhà nghỉ / Motel', description: 'Thuận tiện qua đêm, thuê giờ linh hoạt & dừng chân', icon: 'pi-moon' },
    { value: 3, label: 'Hostel / Dorm', description: 'Giường tầng cộng đồng, tiết kiệm cho khách trẻ', icon: 'pi-users' },
    { value: 4, label: 'Bed & Breakfast / Nhà khách', description: 'Lưu trú kèm bữa sáng, nhà khách quy mô vừa', icon: 'pi-home' },
  ];

  private readonly primaryPropertyTypeValues = new Set<number>([1, 2, 8, 5]);
  readonly showMorePropertyTypes = signal(false);
  readonly selectedPropertyType = signal<number>(1);
  readonly isSecondaryPropertyTypeSelected = computed(
    () => !this.primaryPropertyTypeValues.has(this.selectedPropertyType())
  );
  readonly isPropertyTypesExpanded = computed(
    () => this.showMorePropertyTypes() || this.isSecondaryPropertyTypeSelected()
  );
  readonly visiblePropertyTypeOptions = computed<readonly PartnerPropertyTypeOption[]>(() =>
    this.isPropertyTypesExpanded() ? this.propertyTypeOptions : this.propertyTypeOptions.slice(0, 4)
  );

  readonly starRatingOptions: readonly number[] = [1, 2, 3, 4, 5];

  registerForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
    phoneNumber: ['', [Validators.required, Validators.maxLength(20)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100), passwordComplexityValidator]],
    confirmPassword: ['', [Validators.required]],
    brandName: ['', [Validators.maxLength(150)]],
    propertyName: ['', [Validators.required, Validators.maxLength(200)]],
    propertyType: [1, [Validators.required]],
    starRating: [3, [Validators.required, Validators.min(1), Validators.max(5)]],
    provinceCode: ['', [Validators.required]],
    wardCode: ['', [Validators.required]],
    address: ['', [Validators.required, Validators.maxLength(300)]],
    allowDailyBooking: [true],
    allowOvernightBooking: [true],
    allowHourlyBooking: [true],
    defaultNightlyPrice: [500000, [Validators.min(0)]],
    defaultHourlyPrice: [150000, [Validators.min(0)]],
  }, { validators: passwordMatchValidator });

  get selectedProvinceCode(): string {
    return this.registerForm.get('provinceCode')?.value || '';
  }

  readonly selectedProvinceName = computed<string | null>(() => {
    const code = this.selectedProvinceCodeSignal();
    if (!code) return null;
    return this.provinces().find((p) => p.code === code)?.name ?? null;
  });

  readonly provinceItems = computed<SearchableSelectItem[]>(() => {
    return this.provinces().map(p => ({
      value: p.code,
      label: p.name,
      badge: p.type === 'thành phố trung ương' ? 'Đô thị TW' : undefined
    }));
  });

  readonly wardItems = computed<SearchableSelectItem[]>(() => {
    return this.wards().map(w => ({
      value: w.code,
      label: w.name,
      subLabel: w.type
    }));
  });

  ngOnInit(): void {
    this.registerForm.get('wardCode')?.disable();
    this.selectedProvinceCodeSignal.set(this.selectedProvinceCode);
    this.registerForm
      .get('provinceCode')
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((code) => {
        this.selectedProvinceCodeSignal.set(code || '');
      });
    this.registerForm.statusChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.submitAttempted()) {
        this.invalidFieldCount.set(this.countInvalidFields());
      }
    });
    this.selectedPropertyType.set(Number(this.registerForm.get('propertyType')?.value ?? 1));
    this.registerForm
      .get('propertyType')
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((val) => {
        const nextType = Number(val ?? 1);
        this.selectedPropertyType.set(nextType);
        if (!this.primaryPropertyTypeValues.has(nextType)) {
          this.showMorePropertyTypes.set(true);
        }
      });
    const user = this.authService.currentUser;
    if (this.authService.isLoggedIn && user) this.useAccount(user);
    this.loadProvinces();
  }

  private useAccount(user: UserDto): void {
    this.switchAccount.set(false);
    this.isAuthenticated.set(true);
    this.currentEmail.set(user.email);
    const controls = this.registerForm.controls;
    this.registerForm.patchValue({
      fullName: user.fullName || '',
      email: user.email,
      password: '',
      confirmPassword: ''
    });
    this.registerForm.removeValidators(passwordMatchValidator);
    controls.password.disable();
    controls.confirmPassword.disable();
    this.registerForm.updateValueAndValidity();
  }

  async registerWithGoogle(): Promise<void> {
    if (this.isLoading() || this.googleBusy()) return;
    this.googleBusy.set(true);
    this.errorMessage.set('');
    try {
      const { idToken } = await this.socialAuth.signInWithGoogle();
      if (this.destroyRef.destroyed) return;
      this.googleBusy.set(false);
      this.handleGoogleCredential(idToken);
    } catch {
      if (this.destroyRef.destroyed) return;
      this.googleBusy.set(false);
      this.errorMessage.set('Không thể xác thực với Google. Vui lòng thử lại.');
    }
  }

  handleGoogleCredential(idToken?: string): void {
    if (this.isLoading() || this.googleBusy()) return;
    if (!idToken) {
      this.errorMessage.set('Không nhận được mã xác thực Google. Vui lòng thử lại.');
      return;
    }
    this.googleBusy.set(true);
    this.errorMessage.set('');
    this.authService.googleLogin(idToken, false).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ user }) => {
        this.googleBusy.set(false);
        this.useAccount(user);
        this.elementRef.nativeElement.querySelector<HTMLInputElement>('#phoneNumber')?.focus();
      },
      error: (err: HttpErrorResponse) => {
        this.googleBusy.set(false);
        this.errorMessage.set(err.error?.detail || err.error?.message || 'Không thể xác thực với Google. Vui lòng thử lại.');
      }
    });
  }

  loadProvinces(): void {
    if (this.provinces().length === 0) {
      this.provincesLoading.set(true);
    }
    this.locationService.getProvinces().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (list) => {
        this.provincesLoading.set(false);
        if (list && list.length > 0) {
          this.provinces.set(list);
        }
      },
      error: () => {
        this.provincesLoading.set(false);
        if (this.provinces().length === 0) {
          this.errorMessage.set('Không thể tải danh mục Tỉnh/Thành phố. Vui lòng tải lại trang.');
        }
      }
    });
  }

  onProvinceChange(code?: string): void {
    const provinceCode = code !== undefined ? code : this.selectedProvinceCode;
    this.selectedProvinceCodeSignal.set(provinceCode || '');
    this.wardsSub?.unsubscribe();
    this.wardsLoading.set(false);
    this.registerForm.patchValue({ wardCode: '' });
    this.wards.set([]);

    if (!provinceCode) {
      this.registerForm.get('wardCode')?.disable();
      return;
    }

    this.registerForm.get('wardCode')?.enable();
    this.wardsLoading.set(true);
    this.wardsSub = this.locationService.getWards(provinceCode).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (list) => {
        this.wards.set(list.filter(w => w.provinceCode === provinceCode));
        this.wardsLoading.set(false);
      },
      error: () => {
        this.wardsLoading.set(false);
        this.errorMessage.set('Không thể tải danh sách Phường / Xã / Đặc khu cho tỉnh/thành đã chọn.');
      }
    });
  }

  selectPropertyType(propertyType: number): void {
    this.selectedPropertyType.set(propertyType);
    if (!this.primaryPropertyTypeValues.has(propertyType)) {
      this.showMorePropertyTypes.set(true);
    }
    this.registerForm.patchValue({ propertyType });
  }

  toggleMorePropertyTypes(): void {
    if (this.isSecondaryPropertyTypeSelected()) {
      this.showMorePropertyTypes.set(true);
      return;
    }
    this.showMorePropertyTypes.update((v) => !v);
  }

  selectStarRating(starRating: number): void {
    this.registerForm.patchValue({ starRating });
  }

  onGoogleMapLocationSelected(result: LocationPickerResult): void {
    if (Number.isFinite(result.latitude) && Number.isFinite(result.longitude)) {
      this.selectedLatitude.set(result.latitude);
      this.selectedLongitude.set(result.longitude);
    }

    if (result.address) {
      this.registerForm.patchValue({ address: result.address });
    }

    const matchedByCode = result.provinceCode
      ? this.provinces().find(p => p.code === result.provinceCode)
      : undefined;

    if (matchedByCode) {
      this.registerForm.patchValue({ provinceCode: matchedByCode.code });
      this.onProvinceChange(matchedByCode.code);
    } else if (result.provinceName) {
      const match = this.locationService.findProvinceByKeyword(result.provinceName, this.provinces());
      if (match) {
        this.registerForm.patchValue({ provinceCode: match.code });
        this.onProvinceChange(match.code);
      }
    }
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.registerForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  get passwordError(): string {
    const control = this.registerForm.get('password');
    if (!control?.touched) return '';
    if (control.hasError('required')) return 'Mật khẩu không được để trống';
    if (control.hasError('minlength')) return 'Mật khẩu cần ít nhất 8 ký tự';
    if (control.hasError('requiresUppercase')) return 'Mật khẩu cần ít nhất 1 chữ hoa (A-Z)';
    if (control.hasError('requiresLowercase')) return 'Mật khẩu cần ít nhất 1 chữ thường (a-z)';
    if (control.hasError('requiresDigit')) return 'Mật khẩu cần ít nhất 1 chữ số (0-9)';
    if (control.hasError('requiresSpecialChar')) return 'Mật khẩu cần ít nhất 1 ký tự đặc biệt';
    return '';
  }

  get passwordDescribedBy(): string {
    return this.passwordError ? 'partner-password-rules-hint partner-password-error' : 'partner-password-rules-hint';
  }

  get confirmPasswordError(): string {
    const control = this.registerForm.get('confirmPassword');
    if (!control?.touched) return '';
    if (control.hasError('required')) return 'Vui lòng xác nhận lại mật khẩu.';
    if (control.hasError('passwordMismatch')) return 'Mật khẩu xác nhận không khớp.';
    return '';
  }

  private countInvalidFields(): number {
    return Object.values(this.registerForm.controls).filter((ctrl) => ctrl.invalid).length;
  }

  private focusFirstInvalidControl(): void {
    const orderedIds = [
      'fullName',
      'email',
      'phoneNumber',
      'password',
      'confirmPassword',
      'propertyName',
      'provinceCode',
      'wardCode',
      'address',
    ] as const;
    const host = this.elementRef.nativeElement;
    let target: HTMLElement | null = null;
    for (const id of orderedIds) {
      const ctrl = this.registerForm.get(id);
      if (ctrl && ctrl.invalid) {
        target = host.querySelector<HTMLElement>(`#${id}`);
        if (target) break;
      }
    }
    if (!target) {
      target = host.querySelector<HTMLElement>(
        'form input.ng-invalid, form select.ng-invalid, form textarea.ng-invalid, form .ng-invalid button, form .ng-invalid input'
      );
    }
    if (target) {
      if (typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus();
      }
    }
  }

  onSubmit(): void {
    if (this.googleBusy() || this.switchAccount() || this.isLoading() || this.successMessage()) return;
    this.submitAttempted.set(true);
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.invalidFieldCount.set(this.countInvalidFields());
      this.cdr.markForCheck();
      this.focusFirstInvalidControl();
      return;
    }

    this.invalidFieldCount.set(0);
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.registeredPropertySlug.set('');
    this.registeredTenantSlug.set('');

    const formVal = this.registerForm.getRawValue();
    const nightlyPrice = Number(formVal.defaultNightlyPrice);
    const hourlyPrice = Number(formVal.defaultHourlyPrice);

    this.authService.partnerRegister({
      fullName: formVal.fullName || '',
      email: formVal.email || '',
      password: this.isAuthenticated() ? '' : (formVal.password || ''),
      phoneNumber: formVal.phoneNumber || '',
      brandName: formVal.brandName?.trim() || null,
      propertyName: formVal.propertyName || '',
      propertyType: formVal.propertyType ?? 1,
      starRating: formVal.starRating ?? 3,
      provinceCode: formVal.provinceCode || '',
      wardCode: formVal.wardCode || null,
      address: formVal.address || '',
      latitude: this.selectedLatitude(),
      longitude: this.selectedLongitude(),
      allowDailyBooking: formVal.allowDailyBooking ?? true,
      allowOvernightBooking: formVal.allowOvernightBooking ?? true,
      allowHourlyBooking: formVal.allowHourlyBooking ?? true,
      defaultNightlyPrice: Number.isFinite(nightlyPrice) && nightlyPrice > 0 ? nightlyPrice : null,
      defaultHourlyPrice: Number.isFinite(hourlyPrice) && hourlyPrice > 0 ? hourlyPrice : null,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.registeredPropertySlug.set(res.data?.propertySlug || '');
        this.registeredTenantSlug.set(res.data?.tenantSlug || '');
        this.successMessage.set(
          res.data?.message || 'Khách sạn của bạn đã được khởi tạo thành công trên hệ thống!'
        );
        this.elementRef.nativeElement.scrollIntoView?.({ block: 'start' });
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.elementRef.nativeElement.scrollIntoView?.({ block: 'start' });
        if (err.status === 401 && this.isAuthenticated()) {
          this.switchAccount.set(true);
          this.errorMessage.set('Phiên đăng nhập đã hết hạn. Hãy xác thực lại với Google rồi gửi lại thông tin cơ sở.');
        } else if (err.status === 409) {
          this.errorMessage.set('Email này đã được sử dụng. Vui lòng đăng nhập hoặc sử dụng email khác.');
        } else if (err.error?.detail || err.error?.message) {
          this.errorMessage.set(err.error.detail || err.error.message);
        } else {
          this.errorMessage.set('Có lỗi xảy ra khi xử lý yêu cầu. Vui lòng thử lại sau.');
        }
      }
    });
  }
}
