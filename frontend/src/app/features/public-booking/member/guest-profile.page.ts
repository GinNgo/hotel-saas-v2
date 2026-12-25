import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  OnInit,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { I18nService } from '../../../core/i18n/i18n.service';
import { AuthService } from '../../../core/services/auth.service';
import { GuestAccountService } from '../../../core/services/guest-account.service';
import { InvoicePrintModalService } from '../../../core/services/invoice-print-modal.service';
import { AlertService } from '../../../core/services/alert.service';
import { SocialAuthService } from '../../../core/services/social-auth.service';
import { PublicBookingService } from '../../../core/services/public-booking.service';
import {
  GuestMeDto,
  GuestBookingSummaryDto,
  GuestProfileResponseDto,
  LoyaltyPointLedgerItemDto,
  GuestInvoiceRecordDto,
  SocialAccountItemDto,
} from '../../../core/models/guest-account.model';
import { PublicPropertyDto } from '../../../core/models/public-booking.model';
import { BreadcrumbItem } from '../../../core/services/breadcrumb.utils';
import { isSyntheticLoadTestListing } from '../public-booking-display.util';
import { PhoneOtpModalComponent } from '../../auth/phone-otp-modal/phone-otp-modal.component';
import { BreadcrumbComponent } from '../../../shared/components/breadcrumb/breadcrumb.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeColor, StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { VndCurrencyPipe } from '../../../shared/pipes/vnd-currency.pipe';
import { GuestAvatarComponent } from '../../../shared/components/guest-avatar/guest-avatar.component';
import { guestDisplayName, guestTierLabel, highestGuestTier, loyaltyTiers, LoyaltyTier } from '../../../core/utils/guest-identity';

@Component({
  selector: 'app-guest-profile-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    A11yModule,
    BreadcrumbComponent,
    PhoneOtpModalComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    GuestAvatarComponent,
    VndCurrencyPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .frame-preview {
      container-type: inline-size;
      background:
        radial-gradient(ellipse 49% 60% at 50% 35%, var(--light, #364969), transparent),
        linear-gradient(120deg, #101a2c, #0c1222 56%, #151b34);
    }
    [data-testid="vip-preview"] { width: min(51cqw, 17rem); }
    .frame-preview[data-preview="Gold"] { --light: #72432d; }
    .frame-preview[data-preview="Diamond"] { --light: #6c295f; }
    .frame-option { --wing-scale: .61; border: 1px solid transparent; }
    @container (min-width: 25rem) {
      .frame-option { flex-direction: row; gap: .5rem; }
    }
    .frame-option:hover { background-color: #ffffff0f; }
    .frame-option[aria-pressed="true"] { background-color: #ffe4b315; border-color: #f8d999; color: #fce5b1; }
    .frame-option:focus-visible { outline: 2px solid white; outline-offset: 1px; }
    .member-portrait[data-tier="Silver"] { margin-inline: 1rem; }
    .member-portrait:is([data-tier="Gold"],[data-tier="Diamond"]) { margin-inline: 2.8rem; }
    @media (max-width: 639px) {
      .member-portrait:is([data-tier="Gold"],[data-tier="Diamond"]) { margin-inline: 2rem; }
    }
    @media (max-width: 359px) {
      .member-portrait:is([data-tier="Gold"],[data-tier="Diamond"]) {
        margin-inline: 1.6rem; width: 4rem; height: 4rem;
      }
    }
  `],
  template: `
    <main class="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8 text-[var(--text-primary)]">
      <app-breadcrumb [customItems]="breadcrumbItems()" [showBackButton]="false" />

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] text-balance">
            {{ i18n.pick('Tài khoản & Chuyến lưu trú', 'Account & stays') }}
          </h1>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <a
            routerLink="/booking/lookup"
            class="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs font-semibold transition-colors"
          >
            <i class="pi pi-search text-xs text-[var(--brand-primary)]"></i>
            <span>{{ i18n.pick('Tra cứu mã đặt phòng', 'Find a booking') }}</span>
          </a>
          <a
            routerLink="/booking"
            class="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold shadow-xs transition-colors"
          >
            <i class="pi pi-plus text-xs"></i>
            <span>{{ i18n.pick('Đặt phòng mới', 'Book a new stay') }}</span>
          </a>
        </div>
      </div>

      @if (!user()) {
        <section class="bg-[var(--surface-card)] rounded-2xl p-6 sm:p-8 border border-[var(--border-subtle)] space-y-4 shadow-xs">
          <h2 class="font-display text-xl font-semibold text-[var(--text-primary)]">{{ i18n.pick('Đăng nhập để xem Không gian Hội viên', 'Sign in to access your member area') }}</h2>
          <p class="text-sm text-[var(--text-secondary)]">
            {{ i18n.pick('Bạn có thể đăng nhập tài khoản khách lưu trú để quản lý lịch sử đặt phòng, hóa đơn, thẻ hội viên và ví điểm thưởng, hoặc tra cứu nhanh bằng mã giữ chỗ mà không cần đăng nhập.', 'Sign in to manage bookings, invoices, memberships and reward points, or look up a booking with your reservation code without signing in.') }}
          </p>
          <div class="flex flex-wrap gap-3">
            <a
              routerLink="/auth/login"
              [queryParams]="{ portal: 'guest', returnUrl: '/booking/profile' }"
              class="inline-flex min-h-11 items-center px-5 rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] text-sm font-semibold hover:bg-[var(--brand-primary-hover)] transition-colors"
            >
              {{ i18n.pick('Đăng nhập khách hàng', 'Guest sign-in') }}
            </a>
            <a
              routerLink="/booking/lookup"
              class="inline-flex min-h-11 items-center px-5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-secondary)] text-sm font-semibold hover:bg-[var(--surface-subtle)]"
            >
              {{ i18n.pick('Tra cứu đặt phòng bằng mã', 'Look up a booking by code') }}
            </a>
          </div>
        </section>
      } @else if (!isGuest()) {
        <section class="p-6 sm:p-8 bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] space-y-4 shadow-xs">
          <div class="flex items-center gap-2 text-[var(--brand-primary)] font-bold text-sm">
            <i class="pi pi-shield"></i>
            <span>{{ i18n.pick('Phiên đăng nhập Quản trị viên / Nhân sự vận hành', 'Administrator / staff session') }} ({{ user()?.globalRole }})</span>
          </div>
          <p class="text-sm text-[var(--text-secondary)]">
            {{ i18n.pick('Bạn đang đăng nhập bằng tài khoản quản trị khách sạn. Để xem bảng điều hành, vui lòng truy cập Trang quản trị khách sạn.', 'You are signed in with a hotel management account. Open the hotel dashboard to manage your property.') }}
          </p>
          <div class="flex flex-wrap gap-3">
            <a
              routerLink="/dashboard"
              class="inline-flex min-h-11 items-center gap-2 px-5 rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] text-sm font-semibold hover:bg-[var(--brand-primary-hover)] transition-colors"
            >
              <i class="pi pi-chart-bar text-xs"></i>
              <span>{{ i18n.pick('Về Trang quản trị khách sạn', 'Go to hotel dashboard') }}</span>
            </a>
            <button
              type="button"
              (click)="logout()"
              class="min-h-11 px-5 border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-secondary)] rounded-xl hover:bg-[var(--surface-subtle)] text-sm font-medium cursor-pointer"
            >
              {{ i18n.pick('Đăng xuất để đổi sang Khách hàng', 'Sign out to switch to a guest account') }}
            </button>
          </div>
        </section>
      } @else {
        <!-- 1. BANNER TỔNG QUAN TÀI KHOẢN KHÁCH HÀNG -->
        <section aria-labelledby="member-name"
          class="bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl p-3 sm:p-6 border border-[var(--border-subtle)] flex flex-col lg:flex-row justify-between gap-5 lg:items-center shadow-xs"
        >
          <div class="flex min-w-0 items-center gap-3 sm:gap-5">
            <app-guest-avatar data-testid="guest-profile-avatar" class="member-portrait size-20 sm:size-28 text-lg sm:text-2xl"
              [name]="displayName()" [tier]="tier()" [url]="currentAvatarUrl()" />

            <div class="space-y-1.5 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                @if (tier(); as activeTier) {
                  <button type="button" (click)="openFramePreview()" class="min-h-11 inline-flex cursor-pointer items-center gap-2 text-sm font-bold text-[var(--status-warning-fg)] hover:underline underline-offset-4">
                    <i class="pi pi-crown" aria-hidden="true"></i>
                    VIP {{ tierName(activeTier) }}
                    <i class="pi pi-chevron-right text-xs" aria-hidden="true"></i>
                  </button>
                } @else {
                  <span class="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">
                    <i class="pi pi-star-fill text-xs"></i> {{ i18n.pick('Tài khoản LuxeStay', 'LuxeStay account') }}
                  </span>
                }
                @if (isEmailVerified()) {
                  <span class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                    <i class="pi pi-verified text-xs"></i> {{ i18n.pick('Đã xác thực', 'Verified') }}
                  </span>
                }
              </div>
              <h2 id="member-name" class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] [overflow-wrap:anywhere] text-balance">
                @if (displayName()) {
                  <span class="hidden sm:inline">{{ i18n.pick('Xin chào,', 'Hello,') }} </span>{{ displayName() }}<span class="hidden sm:inline">!</span>
                } @else {
                  {{ i18n.pick('Tài khoản của bạn', 'Your account') }}
                }
              </h2>
              <p class="text-xs sm:text-sm text-[var(--text-secondary)] flex items-center gap-2 flex-wrap">
                <span class="min-w-0 [overflow-wrap:anywhere]">{{ user()?.email }}</span>
                @if (phoneNumber()) {
                  <span class="tabular-nums">• {{ phoneNumber() }}</span>
                }
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2.5 self-start sm:self-center shrink-0">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="startEditing()"
                aria-label="Sửa hồ sơ, thay đổi ảnh đại diện hoặc họ tên"
                class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] px-3 text-sm font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-50)] cursor-pointer"
                title="Thay đổi ảnh đại diện hoặc họ tên"
              >
                <i class="pi pi-pencil" aria-hidden="true"></i> Sửa hồ sơ
              </button>
              <button
              type="button"
              (click)="logout()"
              class="min-h-11 px-4 py-2.5 bg-[var(--surface-subtle)] border border-[var(--border-strong)] text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-canvas)] text-xs font-semibold transition-colors cursor-pointer"
            >
              <i class="pi pi-sign-out mr-1 text-xs"></i> {{ i18n.pick('Đăng xuất', 'Sign out') }}
            </button>
            </div>
          </div>
        </section>

        <!-- BANNER GỢI Ý BỔ SUNG EMAIL CHO TÀI KHOẢN ĐĂNG KÝ BẰNG SĐT -->
        @if (isSyntheticEmail()) {
          <div class="p-4 rounded-2xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] text-[var(--text-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-[var(--surface-card)] border border-[var(--status-warning-border)] text-[var(--status-warning-fg)] flex items-center justify-center shrink-0">
                <i class="pi pi-envelope text-lg"></i>
              </div>
              <div>
                <div class="text-xs font-bold text-[var(--status-warning-fg)]">{{ i18n.pick('Tài khoản được đăng ký bằng Số điện thoại (Chưa liên kết Email cá nhân)', 'You registered with a phone number and have yet to link a personal email') }}</div>
                <p class="text-xs text-[var(--text-secondary)] mt-0.5">
                  {{ i18n.pick('Thêm địa chỉ Email để tự động nhận vé phòng PDF, mã QR check-in và Hóa đơn lưu trú PDF về hộp thư cá nhân.', 'Add your email to receive your booking voucher, check-in QR code and PDF invoices.') }}
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="startEditing()"
              class="min-h-11 px-3.5 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs shadow-xs transition-colors shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <i class="pi pi-plus text-xs mr-1"></i>
              <span>{{ i18n.pick('Cập nhật Email ngay', 'Add email') }}</span>
            </button>
          </div>
        } @else if (profileLoaded() && !isEmailVerified()) {
          <div role="status" class="p-4 rounded-2xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] text-[var(--text-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-[var(--surface-card)] border border-[var(--status-warning-border)] text-[var(--status-warning-fg)] flex items-center justify-center shrink-0">
                <i class="pi pi-envelope text-lg"></i>
              </div>
              <div>
                <div class="text-xs font-bold text-[var(--status-warning-fg)]">{{ i18n.pick('Email chưa xác thực', 'Email not verified') }}</div>
                <p class="text-xs text-[var(--text-secondary)] mt-0.5">
                  {{ i18n.pick('Vui lòng xác thực địa chỉ email', 'Please verify your email') }} <strong>{{ user()?.email }}</strong> {{ i18n.pick('để bảo vệ tài khoản và nhận Hóa đơn lưu trú PDF.', 'to protect your account and receive PDF invoices.') }}
                </p>
                @if (verificationFeedback()) {
                  <p class="text-xs font-semibold text-[var(--status-success-fg)] mt-1">{{ verificationFeedback() }}</p>
                }
              </div>
            </div>
            <button
              type="button"
              (click)="resendVerificationEmail()"
              [disabled]="isResendingVerification()"
              class="min-h-11 px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs shadow-xs transition-colors shrink-0 cursor-pointer disabled:opacity-50 self-start sm:self-auto inline-flex items-center gap-1.5"
            >
              @if (isResendingVerification()) {
                <i class="pi pi-spin pi-spinner text-xs"></i>
                <span>{{ i18n.pick('Đang gửi...', 'Sending...') }}</span>
              } @else {
                <i class="pi pi-send text-xs"></i>
                <span>{{ i18n.pick('Gửi lại email xác thực', 'Resend verification email') }}</span>
              }
            </button>
          </div>
        }

        <!-- 2. GUEST KPI METRICS STRIP (4 CARDS) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-[var(--surface-card)] rounded-xl border border-[var(--border-subtle)] p-4 sm:p-5 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">{{ i18n.pick('Chuyến lưu trú', 'Stays') }}</span>
              <div class="w-9 h-9 rounded-xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] flex items-center justify-center">
                <i class="pi pi-calendar text-base"></i>
              </div>
            </div>
            <div class="mt-2.5">
              <div class="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] font-sans tabular-nums">{{ bookings().length }}</div>
              <div class="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
                {{ activeBookingsCount() }} {{ i18n.pick('đơn đang hiệu lực', activeBookingsCount() === 1 ? 'active booking' : 'active bookings') }}
              </div>
            </div>
          </div>

          <div class="bg-[var(--surface-card)] rounded-xl border border-[var(--border-subtle)] p-4 sm:p-5 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">{{ i18n.pick('Ví điểm thưởng', 'Rewards wallet') }}</span>
              <div class="w-9 h-9 rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] flex items-center justify-center">
                <i class="pi pi-star-fill text-base"></i>
              </div>
            </div>
            <div class="mt-2.5">
              <div class="text-2xl sm:text-3xl font-extrabold text-[var(--status-warning-fg)] font-sans tabular-nums">
                {{ (loyaltyData()?.totalPoints || 0) | number }}
              </div>
              <div class="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
                {{ i18n.pick('Quy đổi ~', 'Worth about') }} {{ (loyaltyData()?.pointsValueVnd || 0) | vndCurrency }}
              </div>
            </div>
          </div>

          <div class="bg-[var(--surface-card)] rounded-xl border border-[var(--border-subtle)] p-4 sm:p-5 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">{{ i18n.pick('Chi tiêu tích lũy', 'Total spending') }}</span>
              <div class="w-9 h-9 rounded-xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] flex items-center justify-center">
                <i class="pi pi-wallet text-base"></i>
              </div>
            </div>
            <div class="mt-2.5">
              <div class="text-2xl sm:text-3xl font-extrabold text-[var(--brand-primary)] font-sans leading-tight break-words tabular-nums">
                {{ totalSpentVnd() | vndCurrency }}
              </div>
              <div class="text-xs text-[var(--text-muted)] mt-1">
                {{ i18n.pick('Tích điểm tự động sau trả phòng', 'Earn points automatically after check-out') }}
              </div>
            </div>
          </div>

          <div class="bg-[var(--surface-card)] rounded-xl border border-[var(--border-subtle)] p-4 sm:p-5 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">{{ i18n.pick('Đặc quyền hội viên', 'Member benefits') }}</span>
              <div class="w-9 h-9 rounded-xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] flex items-center justify-center">
                <i class="pi pi-shield text-base"></i>
              </div>
            </div>
            <div class="mt-2.5">
              <div class="text-lg font-extrabold text-[var(--text-primary)]">{{ i18n.pick('Giữ phòng 15 phút', 'Hold a room for 15 minutes') }}</div>
              <div class="text-xs text-[var(--text-muted)] mt-1">
                {{ i18n.pick('Quản lý đơn đặt phòng, đổi lịch & Hóa đơn lưu trú PDF', 'Manage bookings, change dates and get PDF invoices') }}
              </div>
            </div>
          </div>
        </div>

        <!-- 3. NAVIGATION TABS -->
        <nav [attr.aria-label]="i18n.pick('Các mục tài khoản', 'Account sections')" class="flex flex-wrap gap-2">
          @for (tab of tabs(); track tab.id) {
            <button
              type="button"
              (click)="selectTab(tab.id)"
              [attr.aria-current]="activeTab() === tab.id ? 'page' : null"
              [ngClass]="activeTab() === tab.id
                ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]'
                : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-strong)] hover:border-[var(--brand-primary)]'"
              class="min-h-11 px-4 sm:px-5 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer"
            >
              {{ tab.label }}
            </button>
          }
        </nav>

        <!-- 4. NỘI DUNG TỪNG TAB -->
        <section class="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-8 space-y-6 shadow-xs">
          @switch (activeTab()) {
            @case ('account') {
              <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 flex-wrap gap-2">
                <div>
                  <h2 class="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">{{ i18n.pick('Thông tin cá nhân & Tổng quan', 'Personal details & overview') }}</h2>
                  <p class="text-xs text-[var(--text-muted)] mt-0.5">{{ i18n.pick('Dữ liệu được xác thực trực tiếp theo tài khoản phiên đăng nhập', 'Details from your signed-in account') }}</p>
                </div>
                @if (!isEditing()) {
                  <button
                    type="button"
                    (click)="startEditing()"
                    class="min-h-11 inline-flex items-center px-4 py-2 rounded-xl text-xs font-semibold text-[var(--brand-primary)] bg-[var(--brand-primary-50)] hover:opacity-90 border border-[var(--border-subtle)] cursor-pointer transition-colors"
                  >
                    {{ i18n.pick('Chỉnh sửa họ tên', 'Edit name') }}
                  </button>
                }
              </div>

              @if (isEditing()) {
                <!-- FORM CHỈNH SỬA HỌ TÊN VÀ ẢNH ĐẠI DIỆN -->
                <form (ngSubmit)="saveProfile()" class="max-w-xl space-y-4 bg-[var(--surface-subtle)] p-5 sm:p-6 rounded-2xl border border-[var(--border-subtle)]">
                  <!-- Avatar Picker -->
                  <div>
                    <label for="profile-avatar-url" class="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                      {{ i18n.pick('Ảnh đại diện', 'Profile photo') }}
                    </label>
                    <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
                      <div class="relative shrink-0">
                        @if (editAvatarUrl) {
                          <img
                            [src]="editAvatarUrl"
                            [alt]="i18n.pick('Xem trước ảnh đại diện', 'Profile photo preview')"
                            width="64"
                            height="64"
                            loading="lazy"
                            class="w-16 h-16 rounded-2xl object-cover border-2 border-[var(--brand-primary)] shadow-sm"
                            (error)="onAvatarImgError($event)"
                          />
                        } @else {
                          <div class="w-16 h-16 rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-secondary)] flex items-center justify-center font-bold text-lg border-2 border-[var(--border-strong)]">
                            {{ userInitials() }}
                          </div>
                        }
                      </div>

                      <div class="flex-1 min-w-0 w-full space-y-2">
                        <input
                          id="profile-avatar-url"
                          type="url"
                          [(ngModel)]="editAvatarUrl"
                          name="avatarUrl"
                          class="w-full min-h-11 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] focus:ring-2 focus:ring-[var(--focus-ring)] focus:outline-none bg-[var(--surface-canvas)]"
                          [placeholder]="i18n.pick('Dán đường dẫn ảnh đại diện cá nhân (https://...)', 'Paste your profile photo URL (https://...)')"
                        />
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Để trống để dùng ảnh chữ cái viết tắt từ tên của bạn.', 'Leave blank to use your initials.') }}</span>
                          @if (editAvatarUrl) {
                            <button
                              type="button"
                              (click)="clearAvatarUrl()"
                              class="min-h-11 text-xs px-3 py-1.5 rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] hover:opacity-90 cursor-pointer transition-colors"
                            >
                              {{ i18n.pick('Gỡ ảnh', 'Remove photo') }}
                            </button>
                          }
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label for="profile-full-name" class="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                      {{ i18n.pick('Họ và tên mới', 'New full name') }}
                    </label>
                    <input
                      id="profile-full-name"
                      type="text"
                      [(ngModel)]="editFullName"
                      name="fullName"
                      required
                      minlength="2"
                      maxlength="100"
                      class="w-full min-h-11 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] text-sm text-[var(--text-primary)] focus:ring-2 focus:ring-[var(--focus-ring)] focus:outline-none bg-[var(--surface-card)]"
                      [placeholder]="i18n.pick('Nhập họ và tên...', 'Enter your full name...')"
                    />
                    <p class="text-xs text-[var(--text-muted)] mt-1">
                      {{ i18n.pick('Email và Số điện thoại được bảo vệ và không thể thay đổi tại màn hình này.', 'Your email and phone number are protected. You cannot change them here.') }}
                    </p>
                  </div>

                  <div class="flex items-center gap-2 pt-2">
                    <button
                      type="submit"
                      [disabled]="isSaving() || !editFullName.trim()"
                      class="min-h-11 inline-flex items-center px-4 py-2 rounded-xl text-xs font-bold bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 cursor-pointer"
                    >
                      {{ isSaving() ? i18n.pick('Đang lưu...', 'Saving...') : i18n.pick('Lưu thay đổi', 'Save changes') }}
                    </button>
                    <button
                      type="button"
                      (click)="cancelEditing()"
                      class="min-h-11 inline-flex items-center px-4 py-2 rounded-xl text-xs font-medium border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                    >
                      {{ i18n.pick('Hủy bỏ', 'Cancel') }}
                    </button>
                  </div>
                </form>
              } @else {
                <dl class="grid sm:grid-cols-3 gap-6">
                  <div>
                    <dt class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">{{ i18n.pick('Họ và tên', 'Full name') }}</dt>
                    <dd class="mt-1.5 text-base font-bold text-[var(--text-primary)]">
                      {{ currentFullName() || user()?.fullName }}
                    </dd>
                  </div>
                  <div class="min-w-0">
                    <dt class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">{{ i18n.pick('Địa chỉ Email', 'Email address') }}</dt>
                    <dd class="mt-1.5 text-base font-medium text-[var(--text-secondary)] break-words">
                      {{ user()?.email }}
                    </dd>
                  </div>
                  <div>
                    <dt class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">{{ i18n.pick('Số điện thoại xác thực', 'Verified phone number') }}</dt>
                    <dd class="mt-1.5 flex items-center gap-2 flex-wrap">
                      <span class="text-base font-sans tabular-nums font-bold" [ngClass]="phoneNumber() ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] italic text-xs'">
                        {{ phoneNumber() || i18n.pick('Chưa liên kết', 'Not linked') }}
                      </span>
                      <button
                        type="button"
                        (click)="showPhoneOtpModal.set(true)"
                        class="min-h-11 inline-flex items-center px-3 py-2 rounded-lg text-xs font-semibold text-[var(--brand-primary)] bg-[var(--brand-primary-50)] hover:opacity-90 border border-[var(--border-subtle)] cursor-pointer transition-colors"
                      >
                        <i class="pi pi-phone mr-1"></i>
                        {{ phoneNumber() ? i18n.pick('Đổi SĐT', 'Change phone') : i18n.pick('Liên kết SĐT', 'Link phone') }}
                      </button>
                    </dd>
                  </div>
                </dl>
              }

              <!-- Recent Bookings Preview inside Overview -->
              <div class="pt-6 border-t border-[var(--border-subtle)] space-y-3">
                <div class="flex items-center justify-between">
                  <h3 class="text-sm font-bold text-[var(--text-primary)]">{{ i18n.pick('Đặt phòng gần đây của bạn', 'Recent bookings') }}</h3>
                  <button
                    type="button"
                    (click)="selectTab('bookings')"
                    class="min-h-11 inline-flex items-center gap-1.5 px-2 text-xs font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer"
                  >
                    <span>{{ i18n.pick('Xem tất cả', 'View all') }} (<span class="tabular-nums">{{ bookings().length }}</span>)</span>
                    <i class="pi pi-arrow-right text-xs"></i>
                  </button>
                </div>

                @if (bookings().length === 0) {
                  <app-empty-state
                    icon="pi-calendar-times"
                    [title]="i18n.pick('Chưa có chuyến lưu trú nào', 'No stays yet')"
                    [description]="i18n.pick('Bạn chưa có chuyến lưu trú nào gắn với tài khoản này. Khám phá các khách sạn & cơ sở lưu trú ngay!', 'This account has no stays yet. Explore hotels and other places to stay.')"
                    [actionLabel]="i18n.pick('Tìm phòng ngay', 'Find a room')"
                    actionIcon="pi pi-arrow-right"
                    (actionClick)="goToBooking()"
                  />
                } @else {
                  <div class="space-y-2.5">
                    @for (b of bookings().slice(0, 3); track b.id) {
                      <div class="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div class="flex items-center gap-2 flex-wrap">
                            <span class="font-bold text-[var(--text-primary)] text-sm">{{ b.property.name }}</span>
                            <app-status-badge
                              [status]="b.status"
                              [customLabel]="getBookingStatusLabel(b.status)"
                              [color]="getStatusBadgeColor(b.status)"
                            />
                          </div>
                          <p class="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums inline-flex items-center gap-1 flex-wrap">
                            <span>{{ i18n.pick('Mã', 'Code') }}: <span class="font-mono font-semibold text-[var(--text-secondary)]">{{ b.reference }}</span></span>
                            <span>•</span>
                            <span>{{ b.checkInDate }}</span>
                            <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                            <span>{{ b.checkOutDate }}</span>
                          </p>
                        </div>
                        <div class="flex items-center justify-between sm:justify-end gap-3">
                          <span class="font-sans font-extrabold text-[var(--brand-primary)] text-sm tabular-nums">{{ b.totalAmount | vndCurrency }}</span>
                          <a
                            [routerLink]="['/booking/status', b.lookupToken || b.reference]"
                            class="min-h-11 inline-flex items-center px-3 py-1.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--surface-canvas)]"
                          >
                            {{ i18n.pick('Chi tiết', 'Details') }}
                          </a>
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            }

            @case ('bookings') {
              <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <h2 class="font-display text-xl font-bold text-[var(--text-primary)]">{{ i18n.pick('Đặt phòng và hóa đơn', 'Bookings and invoices') }}</h2>
                  <p class="text-xs text-[var(--text-muted)] mt-0.5">{{ i18n.pick('Chỉ hiển thị đơn đã liên kết với tài khoản. Với đơn tại quầy, hãy tra cứu bằng mã và liên hệ lễ tân để xác minh danh tính và kiểm tra liên kết.', 'Only bookings linked to your account appear here. For front desk bookings, look up the code and contact reception to verify your identity and check the account link.') }}</p>
                </div>
                <button
                  type="button"
                  (click)="loadBookings()"
                  class="min-h-11 px-3 inline-flex items-center text-xs text-[var(--brand-primary)] hover:underline font-medium cursor-pointer"
                >
                  {{ i18n.pick('Làm mới', 'Refresh') }}
                </button>
              </div>

              @if (isLoadingBookings()) {
                <div class="py-12 text-center text-[var(--text-muted)] text-sm">
                  <i class="pi pi-spin pi-spinner text-[var(--brand-primary)] text-xl mb-2"></i>
                  <p>{{ i18n.pick('Đang tải danh sách đặt phòng...', 'Loading bookings...') }}</p>
                </div>
              } @else if (bookings().length === 0) {
                <app-empty-state
                  icon="pi-calendar-times"
                  [title]="i18n.pick('Chưa có đơn liên kết với tài khoản', 'No linked bookings')"
                  [description]="i18n.pick('Các chuyến lưu trú bạn đặt sau khi đăng nhập sẽ tự động hiển thị tại đây.', 'Bookings you make while signed in will appear here automatically.')"
                  [actionLabel]="i18n.pick('Khám phá chỗ nghỉ ngay', 'Explore places to stay')"
                  (actionClick)="goToBooking()"
                />
              } @else {
                <div class="space-y-4">
                  @for (b of bookings(); track b.id) {
                    <article class="p-4 rounded-xl border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] transition-all flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-[var(--surface-subtle)]">
                      <div>
                        <div class="flex items-center gap-2 mb-1 flex-wrap">
                          <span class="font-bold text-[var(--text-primary)] text-sm">{{ b.property.name }}</span>
                          <app-status-badge
                            [status]="b.status"
                            [customLabel]="getBookingStatusLabel(b.status)"
                            [color]="getStatusBadgeColor(b.status)"
                          />
                        </div>
                        <p class="text-xs text-[var(--text-muted)]">
                          {{ i18n.pick('Mã đặt chỗ', 'Booking reference') }}: <span class="font-mono font-semibold text-[var(--text-secondary)]">{{ b.reference }}</span> • {{ b.roomTypeName }}
                        </p>
                        <p class="text-xs text-[var(--text-secondary)] mt-1">
                          {{ i18n.pick('Lưu trú', 'Stay') }}: <strong>{{ b.checkInDate }}</strong> {{ i18n.pick('đến', 'to') }} <strong>{{ b.checkOutDate }}</strong> ({{ getRentalTypeLabel(b.rentalType) }})
                        </p>
                      </div>
                      <div class="text-right sm:shrink-0">
                        <span class="block text-base font-sans font-extrabold text-[var(--brand-primary)] tabular-nums">
                          {{ b.totalAmount | vndCurrency }}
                        </span>
                        <a
                          [routerLink]="['/booking/status', b.lookupToken || b.reference]"
                          class="min-h-11 inline-flex items-center gap-1 px-2 text-xs text-[var(--brand-primary)] hover:underline font-semibold mt-1"
                        >
                          {{ i18n.pick('Xem chi tiết', 'View details') }} <i class="pi pi-arrow-right text-xs"></i>
                        </a>
                      </div>
                    </article>
                  }
                </div>
              }

              <!-- Danh sách Hóa đơn & Sổ cái (GET /api/guest/invoices) -->
              <div class="pt-6 border-t border-[var(--border-subtle)] space-y-4">
                <div class="flex items-center justify-between">
                  <div>
                    <h3 class="text-base font-bold text-[var(--text-primary)]">{{ i18n.pick('Hóa đơn lưu trú của bạn', 'Your invoices') }}</h3>
                    <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Hóa đơn phát sinh từ các đơn đặt phòng đã xác nhận hoặc trả phòng', 'Invoices for confirmed or completed stays') }}</p>
                  </div>
                  <button
                    type="button"
                    (click)="loadInvoices()"
                    class="min-h-11 px-3 inline-flex items-center text-xs text-[var(--brand-primary)] hover:underline font-medium cursor-pointer"
                  >
                    {{ i18n.pick('Tải lại hóa đơn', 'Refresh invoices') }}
                  </button>
                </div>

                @if (isLoadingInvoices()) {
                  <div class="py-6 text-center text-[var(--text-muted)] text-xs">
                    <i class="pi pi-spin pi-spinner text-[var(--brand-primary)] mr-1"></i>
                    <span>{{ i18n.pick('Đang tải danh sách hóa đơn...', 'Loading invoices...') }}</span>
                  </div>
                } @else if (invoices().length === 0) {
                  <app-empty-state
                    icon="pi-receipt"
                    [title]="i18n.pick('Chưa có hóa đơn lưu trú', 'No invoices yet')"
                    [description]="i18n.pick('Chưa có hóa đơn lưu trú nào được ghi nhận cho tài khoản này.', 'There are no invoices for this account yet.')"
                  />
                } @else {
                  <div class="space-y-3">
                    @for (inv of invoices(); track inv.invoiceId) {
                      <div class="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="space-y-1">
                          <div class="flex items-center gap-2 flex-wrap">
                            <span class="font-mono font-bold text-[var(--text-primary)] text-xs">{{ inv.invoiceNumber }}</span>
                            <span class="text-xs font-semibold text-[var(--text-secondary)]">{{ inv.propertyName }}</span>
                            <app-status-badge
                              [status]="inv.status"
                              [customLabel]="getInvoiceStatusLabel(inv.status)"
                              [color]="getInvoiceStatusBadgeColor(inv.status)"
                            />
                          </div>
                          <p class="text-xs text-[var(--text-muted)]">
                            {{ i18n.pick('Mã đặt phòng', 'Booking code') }}: <span class="font-mono">{{ inv.reservationCode }}</span> • {{ inv.roomName }} • {{ inv.issuedAt }}
                          </p>
                          @if ((inv.promoDiscountAmount ?? 0) > 0) {
                            <p class="text-xs break-all text-[var(--status-success-fg)]">Voucher {{ inv.promoCode }} · -{{ inv.promoDiscountAmount | vndCurrency }}</p>
                          }
                          @if (inv.pointsDiscountAmount > 0) {
                            <p class="text-xs text-[var(--status-success-fg)]">Đổi {{ inv.pointsUsed || '' }} điểm thưởng · -{{ inv.pointsDiscountAmount | vndCurrency }}</p>
                          }
                          @if ((inv.otherDiscountAmount ?? 0) > 0) {
                            <p class="text-xs text-[var(--status-success-fg)]">Giảm giá khác · -{{ inv.otherDiscountAmount | vndCurrency }}</p>
                          }
                        </div>
                        <div class="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
                          <span class="font-sans tabular-nums font-extrabold text-[var(--brand-primary)] text-sm mr-1">{{ inv.grandTotal | vndCurrency }}</span>
                          <button
                            type="button"
                            (click)="openInvoicePrintModal(inv.reservationId || inv.invoiceId, inv.invoiceId)"
                            class="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--brand-primary-50)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--brand-primary)] hover:opacity-90 cursor-pointer"
                          >
                            <i class="pi pi-print text-xs"></i>
                            <span>{{ i18n.pick('Xem & In hóa đơn', 'View & print invoice') }}</span>
                          </button>
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>

              <!-- Thông tin xuất Hóa đơn lưu trú PDF (PUT /api/guest/vat-profile) -->
              <div class="pt-6 border-t border-[var(--border-subtle)] space-y-3">
                <div>
                  <h3 class="text-base font-bold text-[var(--text-primary)]">{{ i18n.pick('Thông tin xuất Hóa đơn lưu trú PDF', 'PDF invoice details') }}</h3>
                  <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Lưu thông tin đơn vị / doanh nghiệp để hiển thị trên Hóa đơn lưu trú PDF khi cần', 'Save your company details for use on PDF invoices.') }}</p>
                </div>
                <form (ngSubmit)="saveVatProfile()" class="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[var(--surface-subtle)] p-4 rounded-xl border border-[var(--border-subtle)]">
                  <div>
                    <label for="vat-company-name" class="block text-xs font-bold text-[var(--text-secondary)] mb-1">{{ i18n.pick('Tên công ty', 'Company name') }}</label>
                    <input
                      id="vat-company-name"
                      type="text"
                      [(ngModel)]="vatCompanyName"
                      name="vatCompanyName"
                      [placeholder]="i18n.pick('Công ty TNHH...', 'Company Ltd...')"
                      class="w-full min-h-11 px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                    />
                  </div>
                  <div>
                    <label for="vat-tax-code" class="block text-xs font-bold text-[var(--text-secondary)] mb-1">{{ i18n.pick('Mã số thuế', 'Tax ID') }}</label>
                    <input
                      id="vat-tax-code"
                      type="text"
                      [(ngModel)]="vatTaxCode"
                      name="vatTaxCode"
                      placeholder="010xxxxxxx"
                      class="w-full min-h-11 px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                    />
                  </div>
                  <div>
                    <label for="vat-company-address" class="block text-xs font-bold text-[var(--text-secondary)] mb-1">{{ i18n.pick('Địa chỉ xuất hóa đơn', 'Billing address') }}</label>
                    <input
                      id="vat-company-address"
                      type="text"
                      [(ngModel)]="vatAddress"
                      name="vatAddress"
                      [placeholder]="i18n.pick('Địa chỉ đăng ký kinh doanh...', 'Registered business address...')"
                      class="w-full min-h-11 px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                    />
                  </div>
                  <div class="sm:col-span-3 flex justify-end">
                    <button
                      type="submit"
                      [disabled]="isSavingVat()"
                      class="min-h-11 inline-flex items-center px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {{ isSavingVat() ? i18n.pick('Đang lưu...', 'Saving...') : i18n.pick('Lưu thông tin VAT', 'Save VAT details') }}
                    </button>
                  </div>
                </form>
              </div>
            }

            @case ('loyalty') {
              <div class="border-b border-[var(--border-subtle)] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 class="font-display text-xl font-bold text-[var(--text-primary)]">{{ i18n.pick('Hội viên và điểm thưởng', 'Memberships and rewards') }}</h2>
                  <p class="text-xs text-[var(--text-muted)] mt-0.5">{{ i18n.pick('Số dư điểm thưởng thực tế từ hệ thống sổ cái điểm', 'Current balance from your rewards activity') }}</p>
                </div>
                <button
                  #enrollTriggerBtn
                  type="button"
                  (click)="openEnrollModal()"
                  class="min-h-11 px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <i class="pi pi-id-card text-xs"></i>
                  <span>{{ i18n.pick('Đăng ký thẻ hội viên', 'Join a loyalty program') }}</span>
                </button>
              </div>

              <section #frameGallery tabindex="-1" data-testid="vip-frames" class="min-w-0 mx-auto max-w-md space-y-3 scroll-mt-24" aria-labelledby="vip-frames-title">
                <h3 id="vip-frames-title" class="font-bold text-[var(--text-primary)]">
                  {{ i18n.pick('Khung ảnh đại diện VIP', 'VIP avatar frames') }}
                </h3>
                <div class="frame-preview rounded-2xl overflow-hidden text-center text-white" [attr.data-preview]="previewTier()">
                  <div class="relative grid place-items-center pt-5">
                    <app-guest-avatar data-testid="vip-preview" class="text-2xl sm:text-3xl"
                      [url]="currentAvatarUrl()" [name]="displayName()" [tier]="previewTier()" />
                  </div>
                  <p aria-live="polite" class="mt-4 mb-3 text-sm font-semibold">
                    <span class="text-[#f8d999]">{{ tier() === previewTier() ? i18n.pick('Đang dùng', 'In use') : i18n.pick('Xem thử', 'Preview') }}</span>
                    <span aria-hidden="true"> · </span>VIP {{ tierName(previewTier()) }}
                  </p>
                  <div class="flex justify-center px-1 pb-3 sm:pb-5" role="group" aria-labelledby="vip-frames-title">
                    @for (rank of ranks; track rank) {
                      <button type="button" [attr.aria-pressed]="rank === previewTier()" (click)="previewTier.set(rank)"
                        [attr.data-rank]="rank"
                        class="frame-option basis-36 flex flex-col items-center justify-center gap-1 cursor-pointer min-h-11 rounded-xl py-1 text-xs sm:text-sm font-semibold">
                        <app-guest-avatar class="compact size-10 sm:size-12 text-[10px]"
                          [url]="currentAvatarUrl()" [name]="displayName()" [tier]="rank" />
                        <span>{{ tierName(rank) }}</span>
                      </button>
                    }
                  </div>
                </div>
                <p class="text-xs text-[var(--text-secondary)]">
                  {{ i18n.pick('Ảnh đại diện dùng khung của thẻ có hạng cao nhất. Ưu đãi áp dụng theo từng thẻ.', 'Your highest membership tier sets your frame. Benefits apply separately to each card.') }}
                </p>
              </section>

              @if (loyaltyData(); as loyalty) {
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div class="bg-[var(--brand-primary-50)] p-4 rounded-xl border border-[var(--border-subtle)]">
                    <span class="text-xs font-semibold text-[var(--brand-primary)]">{{ i18n.pick('Tổng điểm tích lũy', 'Total points') }}</span>
                    <p class="text-2xl font-sans font-extrabold text-[var(--text-primary)] tabular-nums mt-1">{{ loyalty.totalPoints | number }}</p>
                    <span class="text-xs text-[var(--text-muted)] mt-0.5 block tabular-nums">{{ i18n.pick('Quy đổi ~', 'Worth about') }} {{ loyalty.pointsValueVnd | vndCurrency }}</span>
                  </div>
                  <div class="bg-[var(--status-success-bg)] p-4 rounded-xl border border-[var(--status-success-border)]">
                    <span class="text-xs font-semibold text-[var(--status-success-fg)]">{{ i18n.pick('Điểm đã hoàn trả', 'Refunded points') }}</span>
                    <p class="text-2xl font-sans font-extrabold text-[var(--status-success-fg)] tabular-nums mt-1">{{ loyalty.totalPointsRefunded | number }}</p>
                    <span class="text-xs text-[var(--text-muted)] mt-0.5 block">{{ i18n.pick('Từ các đơn hủy hợp lệ', 'From eligible cancellations') }}</span>
                  </div>
                  <div class="bg-[var(--status-warning-bg)] p-4 rounded-xl border border-[var(--status-warning-border)]">
                    <span class="text-xs font-semibold text-[var(--status-warning-fg)]">{{ i18n.pick('Thẻ hội viên', 'Membership cards') }}</span>
                    <p class="text-2xl font-sans font-extrabold text-[var(--status-warning-fg)] tabular-nums mt-1">{{ loyalty.memberships?.length || 0 }}</p>
                    <span class="text-xs text-[var(--text-muted)] mt-0.5 block">{{ i18n.pick('Tại các chuỗi liên kết', 'Across participating hotel chains') }}</span>
                  </div>
                </div>

                @if (loyalty.memberships && loyalty.memberships.length > 0) {
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    @for (m of loyalty.memberships; track m.membershipId) {
                      <div class="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                          <span class="font-bold text-[var(--text-primary)] text-sm">{{ m.tenantBrandName || m.enrolledPropertyName }}</span>
                          <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">{{ tierName(m.tier) }}</span>
                        </div>
                        <div class="text-xs text-[var(--text-muted)]">
                          {{ i18n.pick('Mã thẻ', 'Card number') }}: <span class="font-mono font-semibold text-[var(--text-secondary)]">{{ m.memberCode }}</span> • {{ m.enrolledPropertyName }}
                        </div>
                        <div class="flex items-center justify-between text-xs pt-1">
                          <span class="text-[var(--text-secondary)]">{{ i18n.pick('Điểm hiện có', 'Available points') }}: <strong class="font-sans tabular-nums text-[var(--brand-primary)]">{{ m.pointsBalance | number }}</strong></span>
                          <span class="text-[var(--status-success-fg)] font-semibold">{{ i18n.pick('Ưu đãi', 'Discount') }} {{ m.discountPercent }}%</span>
                        </div>
                      </div>
                    }
                  </div>
                }
              } @else {
                <p class="text-sm text-[var(--text-secondary)]">
                  {{ i18n.pick('Chưa có dữ liệu hội viên theo tài khoản. Điểm thưởng sẽ được tích lũy khi bạn hoàn tất chuyến lưu trú.', 'This account has no memberships yet. You will earn points after completing a stay.') }}
                </p>
              }

              <!-- Sổ cái biến động điểm thưởng (GET /api/guest/loyalty-ledger) -->
              <div class="pt-6 border-t border-[var(--border-subtle)] space-y-3">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 class="text-base font-bold text-[var(--text-primary)]">{{ i18n.pick('Lịch sử sổ cái điểm thưởng', 'Rewards history') }}</h3>
                    <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Chi tiết giao dịch tích điểm, tiêu điểm và hoàn điểm', 'Points earned, redeemed and refunded') }}</p>
                  </div>
                  <div class="flex items-center gap-1.5 flex-wrap">
                    @for (f of ledgerFilters(); track f.value) {
                      <button
                        type="button"
                        (click)="filterLedger(f.value)"
                        class="min-h-11 inline-flex items-center px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors"
                        [ngClass]="ledgerFilter() === f.value
                          ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]'
                          : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)]'"
                      >
                        {{ f.label }}
                      </button>
                    }
                  </div>
                </div>

                @if (isLoadingLedger()) {
                  <div class="py-6 text-center text-[var(--text-muted)] text-xs">
                    <i class="pi pi-spin pi-spinner text-[var(--brand-primary)] mr-1"></i>
                    <span>{{ i18n.pick('Đang tải lịch sử điểm thưởng...', 'Loading rewards history...') }}</span>
                  </div>
                } @else if (loyaltyLedger().length === 0) {
                  <app-empty-state
                    icon="pi-star"
                    [title]="i18n.pick('Chưa có biến động điểm', 'No points activity yet')"
                    [description]="i18n.pick('Chưa phát sinh giao dịch biến động điểm thưởng nào.', 'Your rewards transactions will appear here.')"
                  />
                } @else {
                  <div class="space-y-2">
                    @for (item of loyaltyLedger(); track item.id) {
                      <div class="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] flex items-center justify-between gap-3 text-xs">
                        <div class="space-y-0.5 min-w-0">
                          <div class="font-bold text-[var(--text-primary)] truncate">{{ item.description || item.type }}</div>
                          <div class="text-[var(--text-muted)] truncate">
                            {{ item.propertyName }} • {{ i18n.pick('Mã đơn', 'Booking code') }}: <span class="font-mono">{{ item.reservationCode }}</span> • {{ item.createdAt }}
                          </div>
                        </div>
                        <div class="text-right shrink-0">
                          <div
                            class="font-sans tabular-nums font-extrabold text-sm"
                            [ngClass]="item.pointsDelta >= 0 ? 'text-[var(--status-success-fg)]' : 'text-[var(--status-danger-fg)]'"
                          >
                            {{ item.pointsDelta >= 0 ? '+' : '' }}{{ item.pointsDelta | number }} {{ i18n.pick('điểm', item.pointsDelta === 1 || item.pointsDelta === -1 ? 'point' : 'points') }}
                          </div>
                          <div class="text-xs text-[var(--text-muted)] font-sans tabular-nums">{{ i18n.pick('Số dư', 'Balance') }}: {{ item.balanceAfter | number }}</div>
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            }

            @case ('security') {
              <div class="border-b border-[var(--border-subtle)] pb-4">
                <h2 class="font-display text-xl font-bold text-[var(--text-primary)]">{{ i18n.pick('Bảo mật tài khoản & Liên kết đăng nhập', 'Account security & linked accounts') }}</h2>
                <p class="text-xs text-[var(--text-muted)] mt-0.5">{{ i18n.pick('Quản lý mật khẩu đăng nhập và các tài khoản liên kết Google', 'Manage your password and linked Google accounts') }}</p>
              </div>

              <!-- 1. LIÊN KẾT TÀI KHOẢN MẠNG XÃ HỘI (GOOGLE) -->
              <div class="space-y-4">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 class="text-base font-bold text-[var(--text-primary)]">{{ i18n.pick('Tài khoản liên kết', 'Linked accounts') }}</h3>
                    <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Đăng nhập một chạm bằng tài khoản Google đã xác thực', 'Sign in with a verified Google account') }}</p>
                  </div>
                  @if (!hasLinkedGoogle()) {
                    <button
                      type="button"
                      (click)="linkGoogle()"
                      [disabled]="isLinkingSocial()"
                      class="min-h-11 px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-2 self-start sm:self-auto"
                    >
                      @if (isLinkingSocial()) {
                        <i class="pi pi-spin pi-spinner text-xs"></i>
                        <span>{{ i18n.pick('Đang liên kết Google...', 'Linking Google account...') }}</span>
                      } @else {
                        <i class="pi pi-google text-[var(--status-danger-fg)] text-xs"></i>
                        <span>{{ i18n.pick('Liên kết tài khoản Google', 'Link Google account') }}</span>
                      }
                    </button>
                  }
                </div>

                @if (isLoadingSocialAccounts()) {
                  <div class="py-4 text-xs text-[var(--text-muted)]">
                    <i class="pi pi-spin pi-spinner text-[var(--brand-primary)] mr-1"></i>
                    <span>{{ i18n.pick('Đang tải danh sách liên kết...', 'Loading linked accounts...') }}</span>
                  </div>
                } @else if (socialAccounts().length === 0) {
                  <app-empty-state
                    icon="pi-google"
                    [title]="i18n.pick('Chưa liên kết tài khoản mạng xã hội', 'No social accounts linked')"
                    [description]="i18n.pick('Liên kết Google để đăng nhập nhanh và đồng bộ đặt phòng.', 'Link Google for faster sign-in and booking sync.')"
                  />
                } @else {
                  <div class="space-y-2.5">
                    @for (acc of socialAccounts(); track acc.id) {
                      <div class="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="space-y-0.5 min-w-0">
                          <div class="flex items-center gap-2">
                            <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--border-subtle)]">{{ acc.provider }}</span>
                            <span class="text-xs font-bold text-[var(--text-primary)] truncate">{{ acc.providerEmail }}</span>
                          </div>
                          <p class="text-xs text-[var(--text-muted)]">
                            {{ i18n.pick('Đăng nhập gần nhất', 'Last sign-in') }}: {{ acc.lastLoginAtUtc | date:'dd/MM/yyyy HH:mm':'+0700' }}
                          </p>
                        </div>
                        <button
                          type="button"
                          (click)="unlinkSocial(acc.provider)"
                          [disabled]="unlinkingProvider() === acc.provider || (!hasLocalPassword() && socialAccounts().length <= 1)"
                          [title]="!hasLocalPassword() && socialAccounts().length <= 1 ? i18n.pick('Cần có mật khẩu hoặc phương thức khác trước khi hủy liên kết duy nhất', 'Set a password or add another sign-in method before unlinking your only account') : i18n.pick('Hủy liên kết tài khoản', 'Unlink account')"
                          class="min-h-11 px-4 py-2 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] hover:opacity-90 text-[var(--status-danger-fg)] text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0 self-start sm:self-auto"
                        >
                          {{ unlinkingProvider() === acc.provider ? i18n.pick('Đang hủy...', 'Unlinking...') : i18n.pick('Hủy liên kết', 'Unlink') }}
                        </button>
                      </div>
                    }
                  </div>
                }

                @if (!hasLocalPassword() && socialAccounts().length <= 1 && socialAccounts().length > 0) {
                  <p class="text-xs text-[var(--status-warning-fg)] bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] rounded-xl p-3">
                    {{ i18n.pick('Tài khoản của bạn chưa có mật khẩu cục bộ, nên không thể hủy phương thức đăng nhập Google duy nhất.', 'Google is your only sign-in method. Set a password before unlinking it.') }}
                  </p>
                }
              </div>

              <!-- 2. ĐỔI MẬT KHẨU (CHANGE PASSWORD) -->
              <div class="pt-6 border-t border-[var(--border-subtle)] space-y-4">
                <div>
                  <h3 class="text-base font-bold text-[var(--text-primary)]">{{ i18n.pick('Đổi mật khẩu', 'Change password') }}</h3>
                  <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Mật khẩu mới cần tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt', 'Use at least 8 characters with uppercase and lowercase letters, a number and a special character.') }}</p>
                </div>

                @if (!hasLocalPassword() && socialAccountsLoaded()) {
                  <div class="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                    {{ i18n.pick('Tài khoản hiện đang đăng nhập bằng Google / SMS OTP và chưa thiết lập mật khẩu cục bộ.', 'You sign in with Google or an SMS code and have not set a password yet.') }}
                  </div>
                } @else {
                  <form (ngSubmit)="submitChangePassword()" class="max-w-lg space-y-3.5 bg-[var(--surface-subtle)] p-5 rounded-2xl border border-[var(--border-subtle)]">
                    <div>
                      <label for="profile-current-password" class="block text-xs font-bold text-[var(--text-secondary)] mb-1">{{ i18n.pick('Mật khẩu hiện tại', 'Current password') }}</label>
                      <input
                        id="profile-current-password"
                        type="password"
                        [(ngModel)]="currentPassword"
                        name="currentPassword"
                        autocomplete="current-password"
                        required
                        class="w-full min-h-11 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                      />
                    </div>
                    <div>
                      <label for="profile-new-password" class="block text-xs font-bold text-[var(--text-secondary)] mb-1">{{ i18n.pick('Mật khẩu mới', 'New password') }}</label>
                      <input
                        id="profile-new-password"
                        type="password"
                        [(ngModel)]="newPassword"
                        name="newPassword"
                        autocomplete="new-password"
                        required
                        minlength="8"
                        class="w-full min-h-11 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                      />
                    </div>
                    <div>
                      <label for="profile-confirm-password" class="block text-xs font-bold text-[var(--text-secondary)] mb-1">{{ i18n.pick('Xác nhận mật khẩu mới', 'Confirm new password') }}</label>
                      <input
                        id="profile-confirm-password"
                        type="password"
                        [(ngModel)]="confirmNewPassword"
                        name="confirmNewPassword"
                        autocomplete="new-password"
                        required
                        class="w-full min-h-11 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                      />
                    </div>

                    @if (changePasswordError()) {
                      <div role="alert" class="p-3 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] text-xs">
                        {{ changePasswordError() }}
                      </div>
                    }

                    <button
                      type="submit"
                      [disabled]="isChangingPassword()"
                      class="min-h-11 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {{ isChangingPassword() ? i18n.pick('Đang cập nhật...', 'Updating...') : i18n.pick('Cập nhật mật khẩu', 'Update password') }}
                    </button>
                  </form>
                }
              </div>
            }
          }
        </section>

        <a routerLink="/booking" class="inline-flex min-h-11 items-center gap-1.5 text-[var(--brand-primary)] hover:underline font-semibold text-sm">
          <span>{{ i18n.pick('Tiếp tục khám phá chỗ nghỉ', 'Explore more places to stay') }}</span>
          <i class="pi pi-arrow-right text-xs"></i>
        </a>
      }

      <!-- Modal Xác thực & Liên kết SĐT qua Firebase SMS OTP -->
      <app-phone-otp-modal
        [visible]="showPhoneOtpModal()"
        (visibleChange)="showPhoneOtpModal.set($event)"
        [mode]="'link'"
        (verified)="onPhoneLinked($event)"
      />

      <!-- Modal Đăng ký thẻ hội viên cơ sở (POST /api/guest/memberships/enroll) -->
      @if (showEnrollModal()) {
        <div
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          role="dialog"
          aria-modal="true"
          aria-labelledby="enroll-modal-title"
          data-testid="enroll-modal-backdrop"
          (click)="onEnrollBackdropClick($event)"
          (keydown.escape)="closeEnrollModal()"
          class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--surface-overlay)] backdrop-blur-xs"
        >
          <div
            (click)="$event.stopPropagation()"
            class="bg-[var(--surface-card)] text-[var(--text-primary)] rounded-3xl border border-[var(--border-subtle)] shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <div class="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
              <div>
                <h3 id="enroll-modal-title" class="text-base font-bold text-[var(--text-primary)]">{{ i18n.pick('Đăng ký thẻ hội viên mới', 'Join a new loyalty program') }}</h3>
                <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Nhận ngay 50 điểm thưởng chào mừng khi gia nhập', 'Earn 50 welcome points when you join') }}</p>
              </div>
              <button
                type="button"
                (click)="closeEnrollModal()"
                [attr.aria-label]="i18n.pick('Đóng hộp thoại đăng ký hội viên', 'Close membership dialog')"
                class="min-h-11 min-w-11 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
              >
                <i class="pi pi-times text-xs"></i>
              </button>
            </div>

            @if (isLoadingEnrollProperties()) {
              <div class="py-6 text-center text-xs text-[var(--text-muted)]">
                <i class="pi pi-spin pi-spinner text-[var(--brand-primary)] mr-1"></i>
                <span>{{ i18n.pick('Đang tải danh sách cơ sở lưu trú...', 'Loading properties...') }}</span>
              </div>
            } @else if (enrollProperties().length === 0) {
              <div class="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                {{ i18n.pick('Hiện chưa có cơ sở khả dụng hoặc bạn đã gia nhập tất cả các chuỗi hiện có.', 'No properties are available or you have already joined every participating chain.') }}
              </div>
            } @else {
              <div class="space-y-3">
                <label for="enroll-property-select" class="block text-xs font-bold text-[var(--text-secondary)]">{{ i18n.pick('Chọn cơ sở tham gia', 'Choose a property') }}</label>
                <select
                  id="enroll-property-select"
                  [ngModel]="selectedEnrollPropertyId()"
                  (ngModelChange)="selectedEnrollPropertyId.set($event)"
                  name="selectedEnrollPropertyId"
                  class="w-full min-h-11 px-3 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                >
                  @for (prop of enrollProperties(); track prop.propertyId) {
                    <option [value]="prop.propertyId">{{ prop.name }} ({{ prop.tenantBrandName }})</option>
                  }
                </select>
              </div>
            }

            @if (enrollError()) {
              <div role="alert" class="p-3 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] text-xs">
                {{ enrollError() }}
              </div>
            }

            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                (click)="closeEnrollModal()"
                [disabled]="isEnrolling()"
                class="min-h-11 px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                {{ i18n.pick('Đóng', 'Close') }}
              </button>
              <button
                type="button"
                (click)="confirmEnrollMembership()"
                [disabled]="isEnrolling() || !selectedEnrollPropertyId()"
                class="min-h-11 px-5 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {{ isEnrolling() ? i18n.pick('Đang đăng ký...', 'Joining...') : i18n.pick('Đăng ký ngay (+50 điểm)', 'Join now (+50 points)') }}
              </button>
            </div>
          </div>
        </div>
      }

    </main>
  `,
})
export class GuestProfilePageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly guestAccountService = inject(GuestAccountService);
  private readonly invoicePrintModal = inject(InvoicePrintModalService, { optional: true });
  private readonly alert = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly socialAuth = inject(SocialAuthService, { optional: true });
  private readonly publicBookingService = inject(PublicBookingService, { optional: true });

  readonly enrollTriggerBtn = viewChild<ElementRef<HTMLButtonElement>>('enrollTriggerBtn');
  private enrollModalTrigger?: HTMLElement;

  readonly user = toSignal(this.auth.currentUser$, { initialValue: this.auth.currentUser });
  readonly isGuest = computed(() => ['Customer', 'Guest'].includes(this.user()?.globalRole ?? ''));
  readonly isSyntheticEmail = computed(() => {
    const email = this.user()?.email || '';
    return email.endsWith('@phone.hotelsaas.local') || email.includes('phone_') || !email.includes('@');
  });
  readonly activeTab = signal<string>('account');

  readonly currentFullName = signal<string>('');
  readonly currentAvatarUrl = signal<string>('');
  readonly displayName = computed(() => guestDisplayName(this.currentFullName() || this.user()?.fullName));
  readonly ranks = loyaltyTiers;
  readonly tier = computed(() => highestGuestTier(this.loyaltyData()?.memberships));
  readonly previewTier = linkedSignal<LoyaltyTier>(() => this.tier() ?? 'Silver');
  private readonly frameGallery = viewChild<ElementRef<HTMLElement>>('frameGallery');

  tierName(value: string): string {
    const rank = this.ranks.find(tier => tier === value);
    return rank ? guestTierLabel(rank, this.i18n) : value;
  }

  openFramePreview(): void {
    this.previewTier.set(this.tier() ?? 'Silver');
    this.selectTab('loyalty');
    afterNextRender(() => {
      const gallery = this.frameGallery()?.nativeElement;
      gallery?.focus({ preventScroll: true });
      gallery?.scrollIntoView?.({ block: 'start' });
    }, { injector: this.injector });
  }

  readonly phoneNumber = signal<string>('');
  readonly isEmailVerified = signal<boolean>(false);
  readonly profileLoaded = signal<boolean>(false);
  readonly showPhoneOtpModal = signal<boolean>(false);
  readonly isResendingVerification = signal<boolean>(false);
  private readonly verificationFeedbackText = signal<() => string>(() => '');
  readonly verificationFeedback = computed(() => this.verificationFeedbackText()());

  readonly userInitials = computed(() => {
    const name = (this.currentFullName() || this.user()?.fullName || this.i18n.pick('Khách', 'Guest')).trim();
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  });

  onAvatarImgError(_event: Event): void {
    this.currentAvatarUrl.set('');
  }

  openInvoicePrintModal(targetId: string, invoiceId?: string): void {
    if (!targetId) return;
    this.invoicePrintModal?.open(targetId, {
      invoiceId: invoiceId ?? null,
      email: this.user()?.email ?? null
    });
  }

  clearAvatarUrl(): void {
    this.editAvatarUrl = '';
  }

  onPhoneLinked(event: { success: boolean; phoneNumber: string }): void {
    if (event.success) {
      this.phoneNumber.set(event.phoneNumber);
      this.loadProfile();
    }
  }

  readonly isEditing = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  editFullName = '';
  editAvatarUrl = '';

  readonly bookings = signal<GuestBookingSummaryDto[]>([]);
  readonly isLoadingBookings = signal<boolean>(false);

  readonly loyaltyData = signal<GuestProfileResponseDto | null>(null);
  readonly loyaltyLedger = signal<LoyaltyPointLedgerItemDto[]>([]);
  readonly isLoadingLedger = signal<boolean>(false);
  readonly ledgerFilter = signal<string>('');
  readonly invoices = signal<GuestInvoiceRecordDto[]>([]);
  readonly isLoadingInvoices = signal<boolean>(false);
  readonly isSavingVat = signal<boolean>(false);

  readonly showEnrollModal = signal<boolean>(false);
  readonly isLoadingEnrollProperties = signal<boolean>(false);
  readonly enrollProperties = signal<PublicPropertyDto[]>([]);
  readonly selectedEnrollPropertyId = signal<string>('');
  readonly isEnrolling = signal<boolean>(false);
  private readonly enrollErrorText = signal<() => string>(() => '');
  readonly enrollError = computed(() => this.enrollErrorText()());

  readonly socialAccounts = signal<SocialAccountItemDto[]>([]);
  readonly hasLocalPassword = signal<boolean>(true);
  readonly socialAccountsLoaded = signal<boolean>(false);
  readonly isLoadingSocialAccounts = signal<boolean>(false);
  readonly isLinkingSocial = signal<boolean>(false);
  readonly unlinkingProvider = signal<string | null>(null);
  readonly hasLinkedGoogle = computed(() =>
    this.socialAccounts().some(a => a.provider.toLowerCase() === 'google')
  );

  currentPassword = '';
  newPassword = '';
  confirmNewPassword = '';
  readonly isChangingPassword = signal<boolean>(false);
  private readonly changePasswordErrorText = signal<() => string>(() => '');
  readonly changePasswordError = computed(() => this.changePasswordErrorText()());

  vatCompanyName = '';
  vatTaxCode = '';
  vatAddress = '';

  readonly ledgerFilters = computed(() => [
    { value: '', label: this.i18n.pick('Tất cả', 'All') },
    { value: 'Earned', label: this.i18n.pick('Cộng điểm', 'Earned') },
    { value: 'Redeemed', label: this.i18n.pick('Đổi điểm', 'Redeemed') },
    { value: 'Refunded', label: this.i18n.pick('Hoàn điểm', 'Refunded') },
  ]);

  readonly activeBookingsCount = computed(() =>
    this.bookings().filter(
      b => b.status === 'Confirmed' || b.status === 'CheckedIn' || b.status === 'Held' || b.status === 'PendingPayment'
    ).length
  );

  readonly totalSpentVnd = computed(() =>
    this.bookings()
      .filter(b => b.status !== 'Cancelled' && b.status !== 'Expired')
      .reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0)
  );

  readonly breadcrumbItems = computed<BreadcrumbItem[]>(() => [
    { label: this.i18n.pick('Trang chủ', 'Home'), url: '/booking', icon: 'pi pi-home', isLast: false },
    { label: this.i18n.pick('Tài khoản & Chuyến lưu trú', 'Account & stays'), url: '/booking/profile', isLast: true },
  ]);

  readonly tabs = computed(() => [
    { id: 'account', label: this.i18n.pick('Tổng quan & Hồ sơ', 'Overview & profile') },
    { id: 'bookings', label: this.i18n.pick('Đặt phòng & Hóa đơn', 'Bookings & invoices') },
    { id: 'loyalty', label: this.i18n.pick('Ví điểm & Hội viên', 'Rewards & memberships') },
    { id: 'security', label: this.i18n.pick('Bảo mật & Liên kết', 'Security & linked accounts') },
  ]);

  ngOnInit(): void {
    if (this.isGuest()) {
      this.loadProfile();
      this.loadBookings();
      this.loadLoyalty();
      this.loadInvoices();
      this.loadSocialAccounts();
    }
  }

  selectTab(tabId: string): void {
    this.activeTab.set(tabId);
    if (tabId === 'bookings') {
      if (this.bookings().length === 0) {
        this.loadBookings();
      }
      if (this.invoices().length === 0) {
        this.loadInvoices();
      }
    } else if (tabId === 'loyalty') {
      if (!this.loyaltyData()) {
        this.loadLoyalty();
      } else if (this.loyaltyLedger().length === 0) {
        this.loadLoyaltyLedger();
      }
    } else if (tabId === 'security') {
      this.loadSocialAccounts();
    }
  }

  loadProfile(): void {
    this.guestAccountService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me: GuestMeDto) => {
          this.profileLoaded.set(true);
          this.currentFullName.set(me.fullName);
          this.phoneNumber.set(me.phoneNumber || '');
          this.isEmailVerified.set(me.emailVerified);
          this.currentAvatarUrl.set(me.avatarUrl === undefined ? this.user()?.avatarUrl || '' : me.avatarUrl || '');
        },
        error: () => {
          this.profileLoaded.set(true);
          this.currentFullName.set(this.user()?.fullName || '');
          this.currentAvatarUrl.set(this.user()?.avatarUrl || '');
        },
      });
  }

  resendVerificationEmail(): void {
    if (this.isResendingVerification() || typeof this.guestAccountService.resendVerificationEmail !== 'function') {
      return;
    }
    const email = this.user()?.email;
    this.isResendingVerification.set(true);
    this.verificationFeedbackText.set(() => '');

    this.guestAccountService
      .resendVerificationEmail(email)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isResendingVerification.set(false);
          const msg = () => this.i18n.pick(res?.message || 'Đã gửi lại email xác thực. Vui lòng kiểm tra hộp thư (kể cả thư rác).', 'Verification email sent again. Please check your inbox and spam folder.');
          this.verificationFeedbackText.set(msg);
          this.alert.success(msg());
        },
        error: (err) => {
          this.isResendingVerification.set(false);
          this.alert.error(err?.error?.message || this.i18n.pick('Không thể gửi lại email xác thực lúc này.', 'Unable to resend the verification email right now.'));
        },
      });
  }

  startEditing(): void {
    this.editFullName = this.currentFullName() || this.user()?.fullName || '';
    this.editAvatarUrl = this.currentAvatarUrl() || '';
    this.isEditing.set(true);
  }

  cancelEditing(): void {
    this.isEditing.set(false);
  }

  saveProfile(): void {
    const trimmed = this.editFullName.trim();
    if (trimmed.length < 2) return;

    this.isSaving.set(true);
    const avatarToSave = this.editAvatarUrl.trim() || null;
    this.guestAccountService
      .updateMe(trimmed, avatarToSave)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated: GuestMeDto) => {
          this.isSaving.set(false);
          this.isEditing.set(false);
          this.currentFullName.set(updated.fullName);
          this.currentAvatarUrl.set(updated.avatarUrl || '');
          this.auth.updateCurrentUser({ fullName: updated.fullName, avatarUrl: updated.avatarUrl });
          this.alert.success(this.i18n.pick('Hồ sơ cá nhân và ảnh đại diện đã được cập nhật thành công.', 'Your profile and photo have been updated.'));
        },
        error: (err) => {
          this.isSaving.set(false);
          this.alert.error(err?.error?.message || this.i18n.pick('Không thể cập nhật hồ sơ vào lúc này.', 'Unable to update your profile right now.'));
        },
      });
  }

  loadBookings(): void {
    this.isLoadingBookings.set(true);
    this.guestAccountService
      .getBookings(1, 20)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isLoadingBookings.set(false);
          this.bookings.set(res.items || []);
        },
        error: () => {
          this.isLoadingBookings.set(false);
          this.bookings.set([]);
        },
      });
  }

  loadLoyalty(): void {
    this.guestAccountService
      .getLoyaltyProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.loyaltyData.set(data);
          if (data) {
            this.vatCompanyName = data.companyName || '';
            this.vatTaxCode = data.companyTaxCode || '';
            this.vatAddress = data.companyAddress || '';
          }
        },
        error: () => {
          this.loyaltyData.set(null);
        },
      });
    this.loadLoyaltyLedger();
  }

  loadLoyaltyLedger(): void {
    if (typeof this.guestAccountService.getLoyaltyLedger !== 'function') {
      return;
    }
    this.isLoadingLedger.set(true);
    this.guestAccountService
      .getLoyaltyLedger(this.ledgerFilter() || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.isLoadingLedger.set(false);
          this.loyaltyLedger.set(items || []);
        },
        error: () => {
          this.isLoadingLedger.set(false);
          this.loyaltyLedger.set([]);
        },
      });
  }

  filterLedger(filterType: string): void {
    this.ledgerFilter.set(filterType);
    this.loadLoyaltyLedger();
  }

  loadInvoices(): void {
    if (typeof this.guestAccountService.getInvoices !== 'function') {
      return;
    }
    this.isLoadingInvoices.set(true);
    this.guestAccountService
      .getInvoices()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.isLoadingInvoices.set(false);
          this.invoices.set(items || []);
        },
        error: () => {
          this.isLoadingInvoices.set(false);
          this.invoices.set([]);
        },
      });
  }

  saveVatProfile(): void {
    if (typeof this.guestAccountService.updateVatProfile !== 'function') {
      return;
    }
    this.isSavingVat.set(true);
    this.guestAccountService
      .updateVatProfile({
        companyName: this.vatCompanyName.trim() || null,
        companyTaxCode: this.vatTaxCode.trim() || null,
        companyAddress: this.vatAddress.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSavingVat.set(false);
          this.alert.success(this.i18n.pick('Cập nhật thông tin xuất hóa đơn VAT thành công.', 'VAT details updated.'));
        },
        error: (err) => {
          this.isSavingVat.set(false);
          this.alert.error(err?.error?.message || this.i18n.pick('Không thể cập nhật thông tin VAT lúc này.', 'Unable to update your VAT details right now.'));
        },
      });
  }

  openEnrollModal(triggerEl?: HTMLElement): void {
    this.enrollModalTrigger =
      triggerEl ??
      this.enrollTriggerBtn()?.nativeElement ??
      (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : undefined);
    this.enrollErrorText.set(() => '');
    this.selectedEnrollPropertyId.set('');
    this.showEnrollModal.set(true);

    if (!this.publicBookingService || typeof this.publicBookingService.getProperties !== 'function') {
      this.enrollProperties.set([]);
      return;
    }

    this.isLoadingEnrollProperties.set(true);
    const enrolledTenantIds = new Set((this.loyaltyData()?.memberships ?? []).map(m => m.tenantId));

    this.publicBookingService
      .getProperties({ page: 1, pageSize: 50 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (props) => {
          this.isLoadingEnrollProperties.set(false);
          const eligible = (props || []).filter(
            p => !isSyntheticLoadTestListing(p) && !enrolledTenantIds.has(p.tenantId)
          );
          this.enrollProperties.set(eligible);
          if (eligible.length > 0) {
            this.selectedEnrollPropertyId.set(eligible[0].propertyId);
          }
        },
        error: () => {
          this.isLoadingEnrollProperties.set(false);
          this.enrollProperties.set([]);
        },
      });
  }

  onEnrollBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeEnrollModal();
    }
  }

  closeEnrollModal(): void {
    if (this.isEnrolling()) return;
    this.showEnrollModal.set(false);
    this.restoreEnrollTriggerFocus();
  }

  private restoreEnrollTriggerFocus(): void {
    const target = this.enrollModalTrigger;
    const immediate = target?.isConnected ? target : this.enrollTriggerBtn()?.nativeElement;
    immediate?.focus({ preventScroll: true });
    afterNextRender(
      {
        write: () => {
          const restoreEl = target?.isConnected ? target : this.enrollTriggerBtn()?.nativeElement;
          restoreEl?.focus({ preventScroll: true });
        },
      },
      { injector: this.injector }
    );
  }

  confirmEnrollMembership(): void {
    const propertyId = this.selectedEnrollPropertyId().trim();
    if (!propertyId || this.isEnrolling() || typeof this.guestAccountService.enrollMembership !== 'function') {
      return;
    }

    this.isEnrolling.set(true);
    this.enrollErrorText.set(() => '');

    this.guestAccountService
      .enrollMembership(propertyId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (membership) => {
          this.isEnrolling.set(false);
          this.showEnrollModal.set(false);
          this.restoreEnrollTriggerFocus();
          this.alert.success(this.i18n.pick(`Đăng ký thành viên ${membership.enrolledPropertyName} thành công!`, `You have joined ${membership.enrolledPropertyName}!`));
          this.loadLoyalty();
        },
        error: (err) => {
          this.isEnrolling.set(false);
          this.enrollErrorText.set(() => err?.error?.message || this.i18n.pick('Không thể đăng ký thẻ hội viên lúc này.', 'Unable to join the loyalty program right now.'));
        },
      });
  }

  loadSocialAccounts(): void {
    if (typeof this.guestAccountService.getSocialAccounts !== 'function') {
      return;
    }
    this.isLoadingSocialAccounts.set(true);
    this.guestAccountService
      .getSocialAccounts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isLoadingSocialAccounts.set(false);
          this.socialAccountsLoaded.set(true);
          this.hasLocalPassword.set(res.hasPassword);
          this.socialAccounts.set(res.accounts || []);
        },
        error: () => {
          this.isLoadingSocialAccounts.set(false);
        },
      });
  }

  async linkGoogle(): Promise<void> {
    if (this.isLinkingSocial() || typeof this.guestAccountService.linkGoogleAccount !== 'function') {
      return;
    }
    if (!this.socialAuth) {
      this.alert.error(this.i18n.pick('Chức năng liên kết Google chưa được cấu hình.', 'Google account linking has not been set up.'));
      return;
    }

    this.isLinkingSocial.set(true);
    try {
      const socialUser = await this.socialAuth.signInWithGoogle();
      const idToken = socialUser.idToken;
      if (!idToken) {
        throw new Error(this.i18n.pick('Không nhận được mã xác thực Google.', 'No Google verification code was received.'));
      }
      this.guestAccountService
        .linkGoogleAccount(idToken)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.isLinkingSocial.set(false);
            this.alert.success(this.i18n.pick('Liên kết tài khoản Google thành công.', 'Google account linked.'));
            this.loadSocialAccounts();
          },
          error: (err) => {
            this.isLinkingSocial.set(false);
            this.alert.error(err?.error?.message || this.i18n.pick('Không thể liên kết tài khoản Google.', 'Unable to link your Google account.'));
          },
        });
    } catch (err) {
      this.isLinkingSocial.set(false);
      const msg = err instanceof Error && err.message ? err.message : this.i18n.pick('Liên kết Google không thành công.', 'Google account linking failed.');
      this.alert.error(msg);
    }
  }

  unlinkSocial(provider: string): void {
    if (!provider || this.unlinkingProvider() || typeof this.guestAccountService.unlinkSocialAccount !== 'function') {
      return;
    }
    this.unlinkingProvider.set(provider);
    this.guestAccountService
      .unlinkSocialAccount(provider)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.unlinkingProvider.set(null);
          this.alert.success(this.i18n.pick(res?.message || `Đã hủy liên kết ${provider}.`, `${provider} unlinked.`));
          this.loadSocialAccounts();
        },
        error: (err) => {
          this.unlinkingProvider.set(null);
          this.alert.error(err?.error?.message || this.i18n.pick(`Không thể hủy liên kết ${provider}.`, `Unable to unlink ${provider}.`));
        },
      });
  }

  submitChangePassword(): void {
    if (this.isChangingPassword() || typeof this.guestAccountService.changePassword !== 'function') {
      return;
    }

    const currentPwd = this.currentPassword;
    const nextPwd = this.newPassword;
    const confirmPwd = this.confirmNewPassword;

    if (!currentPwd || !nextPwd) {
      this.changePasswordErrorText.set(() => this.i18n.pick('Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.', 'Enter both your current and new passwords.'));
      return;
    }
    if (nextPwd !== confirmPwd) {
      this.changePasswordErrorText.set(() => this.i18n.pick('Xác nhận mật khẩu mới không trùng khớp.', 'The new passwords do not match.'));
      return;
    }
    if (
      nextPwd.length < 8 ||
      !/[A-Z]/.test(nextPwd) ||
      !/[a-z]/.test(nextPwd) ||
      !/[0-9]/.test(nextPwd) ||
      !/[^a-zA-Z0-9]/.test(nextPwd)
    ) {
      this.changePasswordErrorText.set(() => this.i18n.pick('Mật khẩu mới phải từ 8 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.', 'Use at least 8 characters with uppercase and lowercase letters, a number and a special character.'));
      return;
    }
    if (nextPwd === currentPwd) {
      this.changePasswordErrorText.set(() => this.i18n.pick('Mật khẩu mới phải khác mật khẩu hiện tại.', 'Choose a password different from your current one.'));
      return;
    }

    this.isChangingPassword.set(true);
    this.changePasswordErrorText.set(() => '');

    this.guestAccountService
      .changePassword({ currentPassword: currentPwd, newPassword: nextPwd })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isChangingPassword.set(false);
          this.currentPassword = '';
          this.newPassword = '';
          this.confirmNewPassword = '';
          this.alert.success(this.i18n.pick(res?.message || 'Đổi mật khẩu thành công.', 'Your password has been changed.'));
        },
        error: (err) => {
          this.isChangingPassword.set(false);
          this.changePasswordErrorText.set(() => err?.error?.message || this.i18n.pick('Không thể đổi mật khẩu lúc này.', 'Unable to change your password right now.'));
        },
      });
  }

  getBookingStatusLabel(status?: string | null): string {
    switch (status) {
      case 'PendingPayment':
        return this.i18n.pick('Chờ thanh toán', 'Awaiting payment');
      case 'Held':
        return this.i18n.pick('Đang giữ phòng', 'Room on hold');
      case 'Confirmed':
        return this.i18n.pick('Đã xác nhận', 'Confirmed');
      case 'CheckedIn':
        return this.i18n.pick('Đang lưu trú', 'Checked in');
      case 'CheckedOut':
        return this.i18n.pick('Đã trả phòng', 'Checked out');
      case 'Cancelled':
        return this.i18n.pick('Đã hủy', 'Cancelled');
      case 'NoShow':
        return this.i18n.pick('Không đến', 'No-show');
      case 'Expired':
        return this.i18n.pick('Hết hạn', 'Expired');
      default:
        return status || this.i18n.pick('Không xác định', 'Unknown');
    }
  }

  getRentalTypeLabel(rentalType?: string | null): string {
    switch (rentalType) {
      case 'Hourly':
        return this.i18n.pick('Theo giờ', 'Hourly');
      case 'Overnight':
        return this.i18n.pick('Qua đêm', 'Overnight');
      case 'Daily':
        return this.i18n.pick('Theo ngày', 'Daily');
      default:
        return rentalType || this.i18n.pick('Tiêu chuẩn', 'Standard');
    }
  }

  getInvoiceStatusLabel(status?: string | null): string {
    switch (status) {
      case 'Issued':
        return this.i18n.pick('Đã xuất', 'Issued');
      case 'Paid':
        return this.i18n.pick('Đã thanh toán', 'Paid');
      case 'Unpaid':
        return this.i18n.pick('Chưa thanh toán', 'Unpaid');
      case 'PartiallyPaid':
        return this.i18n.pick('Đã thanh toán một phần', 'Partially paid');
      case 'Refunded':
        return this.i18n.pick('Đã hoàn tiền', 'Refunded');
      case 'Draft':
        return this.i18n.pick('Nháp', 'Draft');
      case 'Voided':
      case 'Cancelled':
        return this.i18n.pick('Đã hủy', 'Cancelled');
      default:
        return status || this.i18n.pick('Không xác định', 'Unknown');
    }
  }

  goToBooking(): void {
    void this.router.navigate(['/booking']);
  }

  getStatusBadgeColor(status?: string | null): StatusBadgeColor {
    switch (status) {
      case 'Confirmed':
      case 'CheckedIn':
        return 'emerald';
      case 'PendingPayment':
      case 'Held':
        return 'amber';
      case 'Cancelled':
      case 'Expired':
      case 'NoShow':
        return 'rose';
      default:
        return 'slate';
    }
  }

  getInvoiceStatusBadgeColor(status?: string | null): StatusBadgeColor {
    switch (status) {
      case 'Paid':
      case 'Issued':
        return 'emerald';
      case 'Draft':
        return 'amber';
      case 'Voided':
      case 'Cancelled':
        return 'rose';
      default:
        return 'slate';
    }
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'Confirmed':
      case 'CheckedIn':
        return 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]';
      case 'PendingPayment':
      case 'Held':
        return 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]';
      case 'Cancelled':
      case 'Expired':
        return 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)]';
      default:
        return 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]';
    }
  }

  logout(): void {
    this.activeTab.set('account');
    this.currentFullName.set('');
    this.currentAvatarUrl.set('');
    this.phoneNumber.set('');
    this.isEmailVerified.set(false);
    this.profileLoaded.set(false);
    this.verificationFeedbackText.set(() => '');
    this.bookings.set([]);
    this.loyaltyData.set(null);
    this.loyaltyLedger.set([]);
    this.invoices.set([]);
    this.showEnrollModal.set(false);
    this.enrollProperties.set([]);
    this.enrollErrorText.set(() => '');
    this.socialAccounts.set([]);
    this.socialAccountsLoaded.set(false);
    this.hasLocalPassword.set(true);
    this.currentPassword = '';
    this.newPassword = '';
    this.confirmNewPassword = '';
    this.changePasswordErrorText.set(() => '');
    this.vatCompanyName = '';
    this.vatTaxCode = '';
    this.vatAddress = '';
    this.auth.logout();
  }
}
