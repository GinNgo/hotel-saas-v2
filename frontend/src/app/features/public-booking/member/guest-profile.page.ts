import { GuestIconComponent } from '../../../shared/components/guest-icon/guest-icon.component';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { distinctUntilChanged, map, Subject, Subscription, takeUntil } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { I18nService } from '../../../core/i18n/i18n.service';
import { AuthService } from '../../../core/services/auth.service';
import { GuestAvatarComponent } from '../../../shared/components/guest-avatar/guest-avatar.component';
import { guestDisplayName, guestTierLabel, highestGuestTier, loyaltyTiers, LoyaltyTier } from '../../../core/utils/guest-identity';
import { GuestAccountService } from '../../../core/services/guest-account.service';
import { InvoicePrintModalService } from '../../../core/services/invoice-print-modal.service';
import { AlertService } from '../../../core/services/alert.service';
import { SocialAuthService } from '../../../core/services/social-auth.service';
import { PublicBookingService } from '../../../core/services/public-booking.service';
import {
  GuestMeDto,
  GuestBookingSummaryDto,
  GuestPagedBookingsDto,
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
import { BusinessDatePipe, BusinessDateTimePipe } from '../../../shared/pipes/business-date.pipe';
import { ListQueryService, LocalListService } from '../../../core/services/list-query.service';
import { ListControlsComponent } from '../../../shared/components/list-controls/list-controls.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { VndCurrencyPipe } from '../../../shared/pipes/vnd-currency.pipe';

@Component({
  selector: 'app-guest-profile-page',
  standalone: true,
  imports: [
    GuestIconComponent,
    CommonModule,
    FormsModule,
    RouterLink,
    A11yModule,
    BreadcrumbComponent,
    GuestAvatarComponent,
    PhoneOtpModalComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    BusinessDatePipe,
    BusinessDateTimePipe,
    PaginationComponent,
    ListControlsComponent,
    VndCurrencyPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :is(h2, h3)[tabindex] { scroll-margin-top: 7rem; }
    button:enabled { cursor: pointer; }
    :is(button, a, h2, h3):focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 3px; }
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
  `,
  template: `
    <main class="max-w-5xl mx-auto px-4 sm:px-6 py-3 sm:py-6 space-y-3 sm:space-y-5 text-[var(--text-primary)]">
      <app-breadcrumb class="hidden sm:block" [customItems]="breadcrumbItems()" [showBackButton]="false" />

      <div class="flex flex-wrap items-center justify-between gap-x-3">
        <h1 class="font-display text-xl sm:text-2xl font-bold text-balance">
          {{ i18n.pick('Tài khoản & Chuyến lưu trú', 'Account & stays') }}
        </h1>
        @if (isGuest()) {
          <a routerLink="/booking/lookup"
            class="min-h-11 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[var(--brand-primary)] hover:underline">
            <app-guest-icon name="search" [size]="17" />
            {{ i18n.pick('Tra cứu mã đặt phòng', 'Find a booking') }}
          </a>
        }
      </div>

      @if (!user()) {
        <section class="bg-[var(--surface-card)] rounded-2xl p-6 sm:p-8 border border-[var(--border-subtle)] space-y-4 shadow-xs">
          <h2 tabindex="-1" class="font-display text-xl font-semibold text-[var(--text-primary)]">{{ i18n.pick('Đăng nhập để xem Không gian Hội viên', 'Sign in to access your member area') }}</h2>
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
        <section class="flex flex-wrap items-center justify-between gap-x-6 gap-y-1" aria-labelledby="member-name">
          <div class="flex items-center gap-3 sm:gap-5 min-w-0 flex-1 basis-72">
            <app-guest-avatar data-testid="guest-profile-avatar" class="member-portrait size-20 sm:size-28 text-lg sm:text-2xl"
              [name]="displayName()" [tier]="tier()" [url]="currentAvatarUrl()"
              (imageError)="avatarUnavailable.set(true)" />
            <div class="min-w-0">
              <h2 id="member-name" class="font-display text-xl sm:text-3xl font-bold text-balance [overflow-wrap:anywhere]">
                {{ displayName() || i18n.pick('Tài khoản của bạn', 'Your account') }}
              </h2>
              @if (tier(); as activeTier) {
                <button type="button" (click)="openFramePreview()" class="min-h-11 inline-flex items-center gap-2 text-sm font-bold text-[var(--status-warning-fg)] hover:underline underline-offset-4">
                  <i class="pi pi-crown" aria-hidden="true"></i>
                  VIP {{ tierName(activeTier) }}
                  <i class="pi pi-chevron-right text-xs" aria-hidden="true"></i>
                </button>
              } @else if (loyaltyData() && !loyaltyError()) {
                <p class="mt-1 text-sm text-[var(--text-secondary)]">{{ i18n.pick('Khách lưu trú', 'Guest') }}</p>
              }
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-x-4 justify-between sm:justify-start w-full sm:w-auto">
            @if (profileLoaded()) {
            <button #editButton type="button" (click)="startEditing()" [disabled]="isSaving() || !profileLoaded()"
              [title]="i18n.pick('Thay đổi ảnh đại diện hoặc họ tên', 'Change your photo or full name')"
              class="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-primary)] hover:underline underline-offset-4">
              <app-guest-icon name="edit" [size]="18" />
              {{ isEditing() ? i18n.pick('Tiếp tục sửa', 'Continue editing') : displayName() ? i18n.pick('Sửa hồ sơ', 'Edit profile') : i18n.pick('Thêm tên hiển thị', 'Add display name') }}
            </button>
            }
            <button type="button" (click)="logout()" class="min-h-11 inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:underline underline-offset-4">
              <app-guest-icon name="exit" [size]="18" /> {{ i18n.pick('Đăng xuất', 'Sign out') }}
            </button>
          </div>
        </section>

        <nav [attr.aria-label]="i18n.pick('Các mục tài khoản', 'Account sections')" class="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-2xl bg-[var(--surface-subtle)]">
          @for (tab of tabs(); track tab.id) {
            <button type="button" (click)="selectTab(tab.id)" [attr.aria-current]="activeTab() === tab.id ? 'page' : null"
              [ngClass]="activeTab() === tab.id
                ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-card)]'"
              class="min-h-11 inline-flex items-center justify-center gap-1.5 px-1.5 py-1.5 rounded-xl text-xs lg:text-sm font-semibold transition-colors">
              <app-guest-icon [name]="tab.icon" />
              <span>{{ tab.label }}</span>
            </button>
          }
        </nav>

        <ng-template #bookingFeedback>
          @if (isLoadingBookings()) {
            <p role="status" class="py-3 text-sm text-[var(--text-secondary)]">{{ i18n.pick('Đang tải đặt phòng…', 'Loading bookings…') }}</p>
          } @else if (bookingsError()) {
            <div role="alert" class="flex flex-wrap gap-x-4 items-center justify-between text-sm">
              <p>{{ i18n.pick('Chưa tải được đặt phòng.', 'Unable to load bookings.') }}
                @if (bookingPage()) { {{ i18n.pick('Đang hiển thị dữ liệu lần tải trước.', 'Showing the last available results.') }} }
              </p>
              <button type="button" class="min-h-11 font-semibold text-[var(--brand-primary)] hover:underline" (click)="retryBookings()">{{ i18n.pick('Thử lại', 'Retry') }}</button>
            </div>
          } @else if (activeTab() === 'bookings' && bookingPage()?.totalCount === 0 && bookingList.search()) {
            <p role="status" class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('Không tìm thấy đặt phòng phù hợp.', 'No matching bookings.') }}</p>
          } @else if (accountBookingCount() === 0 && !overviewStay()) {
            <app-empty-state illustration="stays" [title]="i18n.pick('Chưa có đơn liên kết với tài khoản', 'No linked bookings')"
              [description]="i18n.pick('Đơn bạn đặt khi đăng nhập sẽ hiển thị tại đây.', 'Bookings you make while signed in will appear here.')"
              [actionLabel]="i18n.pick('Tìm phòng ngay', 'Find a room')" (actionClick)="goToBooking()" />
          }
        </ng-template>

        <ng-template #stay let-b let-featured="featured">
          <article class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6 py-4 [overflow-wrap:anywhere]">
            <div class="space-y-2 min-w-0">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h3 [class]="featured ? 'font-display text-xl sm:text-2xl font-bold text-balance' : 'text-base font-bold'">{{ b.property.name }}</h3>
                <app-status-badge type="custom" [status]="b.status" [customLabel]="getBookingStatusLabel(b.status)" [color]="getStatusBadgeColor(b.status)" />
              </div>
              <p class="flex gap-x-2 gap-y-1 flex-wrap items-center text-sm font-medium tabular-nums">
                <app-guest-icon name="calendar" [size]="17" class="text-[var(--brand-primary)]" />
                @if (b.rentalType === 'Hourly' && b.checkInTime && b.checkOutTime) {
                  <time [attr.datetime]="b.checkInTime">{{ b.checkInTime | businessDateTime }}</time>
                  <span>–</span>
                  <time [attr.datetime]="b.checkOutTime">{{ b.checkOutTime | businessDateTime }}</time>
                  <span class="text-xs text-[var(--text-secondary)]">{{ i18n.pick('Giờ Việt Nam', 'Vietnam time') }}</span>
                } @else {
                  <time [attr.datetime]="b.checkInDate">{{ b.checkInDate | businessDate }}</time>
                  @if (b.checkOutDate !== b.checkInDate) {
                    <span>–</span>
                    <time [attr.datetime]="b.checkOutDate">{{ b.checkOutDate | businessDate }}</time>
                  }
                  @if (b.rentalType === 'Hourly') {
                    <span class="text-xs text-[var(--text-secondary)]">{{ i18n.pick('Chưa có giờ nhận và trả phòng', 'Check-in and check-out times unavailable') }}</span>
                  }
                }
              </p>
              <p class="text-sm text-[var(--text-secondary)]">{{ b.roomTypeName }} · {{ getRentalTypeLabel(b.rentalType) }} ·
                <span class="sr-only">{{ i18n.pick('Mã đặt phòng', 'Booking reference') }}</span>
                <span class="font-mono">{{ b.reference }}</span>
              </p>
            </div>
            <div class="flex flex-wrap justify-between items-center sm:items-end sm:flex-col sm:text-right gap-x-4 sm:shrink-0">
              <div>
                <p class="text-xs text-[var(--text-secondary)]">{{ i18n.pick('Giá trị đơn', 'Booking total') }}</p>
                <div class="font-sans font-bold tabular-nums break-words">{{ b.totalAmount | vndCurrency }}</div>
              </div>
              <a [routerLink]="['/booking/status', b.lookupToken || b.reference]"
                class="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-semibold"
                [ngClass]="featured ? 'sm:mt-2 px-4 bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] hover:bg-[var(--brand-primary-hover)] rounded-xl' : 'text-[var(--brand-primary)] hover:underline'">
                {{ featured ? i18n.pick('Chi tiết', 'Details') : i18n.pick('Xem chi tiết', 'View details') }}
                <span class="sr-only">{{ b.reference }}</span><i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
              </a>
            </div>
          </article>
        </ng-template>

        <section #tabPanel class="space-y-5 sm:space-y-6 [overflow-wrap:anywhere]">
          @switch (activeTab()) {
            @case ('account') {
              @if (!isEditing()) {
                <div class="rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] px-4 sm:px-6 pt-2">
                  <div class="flex flex-wrap items-center justify-between gap-x-3 border-b border-[var(--border-subtle)]">
                    <h2 tabindex="-1" class="font-display font-bold text-lg sm:text-xl py-2">
                      {{ stayTitle() }}
                    </h2>
                    @if (accountBookingCount() !== null) {
                      <button type="button" (click)="viewAllBookings()" class="min-h-11 inline-flex items-center gap-2 text-sm text-[var(--brand-primary)] font-semibold hover:underline">
                        {{ i18n.pick('Xem tất cả', 'View all') }} ({{ accountBookingCount() }})
                        <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                      </button>
                    }
                  </div>
                  <ng-container [ngTemplateOutlet]="bookingFeedback" />
                  @if (overviewStay(); as current) {
                    <ng-container [ngTemplateOutlet]="stay" [ngTemplateOutletContext]="{ $implicit: current, featured: true }" />
                  }
                </div>

                <div class="grid md:grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 pt-2">
                  <dl class="grid grid-cols-[1.4fr_1fr] sm:grid-cols-2 gap-4">
                    <div class="space-y-1">
                      <dt class="text-sm font-medium text-[var(--text-secondary)]">{{ i18n.pick('Chi tiêu tích lũy', 'Total spending') }}</dt>
                      <dd data-testid="net-paid">
                        @if (totalSpentVnd() !== null) {
                          <div class="text-base min-[375px]:text-lg sm:text-xl font-bold font-sans text-[var(--brand-primary)] break-words tabular-nums">{{ totalSpentVnd() | vndCurrency }}</div>
                          <p class="text-xs text-[var(--text-secondary)] mt-1">{{ i18n.pick('Đã trừ tiền hoàn', 'After refunds') }}</p>
                        } @else {
                          {{ isLoadingBookings() ? i18n.pick('Đang tải…', 'Loading…') : i18n.pick('Chưa có dữ liệu', 'Unavailable') }}
                        }
                      </dd>
                    </div>
                    <div class="space-y-1">
                      <dt class="text-sm font-medium text-[var(--text-secondary)]">{{ i18n.pick('Điểm hiện có', 'Available points') }}</dt>
                      <dd data-testid="available-points">
                        @if (loyaltyData(); as wallet) {
                          <div class="font-sans tabular-nums font-bold text-xl">{{ formatPoints(wallet.totalPoints) }}</div>
                          <div class="text-xs text-[var(--text-secondary)] tabular-nums mt-1">{{ i18n.pick('Tương đương', 'Worth') }} {{ wallet.pointsValueVnd | vndCurrency }}</div>
                        }
                        @if (loyaltyError()) {
                          <button type="button" (click)="loadLoyalty()" class="min-h-11 text-sm text-[var(--brand-primary)] font-semibold underline underline-offset-4">{{ i18n.pick('Chưa tải được điểm. Thử lại', 'Points unavailable. Retry') }}</button>
                        } @else if (isLoadingLoyalty()) {
                          {{ i18n.pick('Đang tải…', 'Loading…') }}
                        }
                      </dd>
                    </div>
                  </dl>
                  <button type="button" (click)="goToInvoices()" class="inline-flex items-center gap-2 justify-center min-h-11 text-sm font-semibold text-[var(--brand-primary)] hover:underline">
                    <app-guest-icon name="booking" />{{ i18n.pick('Hóa đơn lưu trú PDF', 'PDF invoices') }}
                  </button>
                </div>
              }

              <div class="pt-4 sm:pt-6 space-y-4 border-t border-[var(--border-subtle)]">
                <h2 tabindex="-1" class="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                  {{ isEditing() ? i18n.pick('Sửa hồ sơ', 'Edit profile') : i18n.pick('Thông tin cá nhân', 'Personal details') }}
                </h2>

                @if (isLoadingProfile()) {
                  <p role="status" class="text-sm text-[var(--text-secondary)]">
                    {{ i18n.pick('Đang tải thông tin cá nhân…', 'Loading personal details…') }}
                  </p>
                } @else if (profileError()) {
                  <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <p role="status" class="text-[var(--status-danger-fg)]">
                      {{ i18n.pick('Chưa tải được thông tin cá nhân.', 'Could not load your personal details.') }}
                    </p>
                    <button type="button" (click)="loadProfile()" data-testid="retry-profile"
                      class="inline-flex min-h-11 items-center gap-2 font-semibold text-[var(--brand-primary)] hover:underline underline-offset-4">
                      <i class="pi pi-refresh text-xs" aria-hidden="true"></i>
                      {{ i18n.pick('Thử lại', 'Try again') }}
                    </button>
                  </div>
                }

                @if (isEditing()) {
                  <form (ngSubmit)="saveProfile()" [attr.aria-busy]="isSaving()" class="max-w-xl space-y-5">
                    <div>
                      <label for="profile-full-name" class="block text-sm font-semibold mb-2">
                        {{ i18n.pick('Họ và tên', 'Full name') }}
                      </label>
                      <input
                        #nameInput
                        id="profile-full-name"
                        type="text"
                        autocomplete="name"
                        [(ngModel)]="editFullName"
                        (ngModelChange)="saveProfileError.set(false)"
                        name="fullName"
                        required
                        minlength="2"
                        maxlength="100"
                        [disabled]="isSaving()"
                        [attr.aria-invalid]="invalidName"
                        [attr.aria-describedby]="invalidName ? 'profile-name-error' : null"
                        class="app-form-control scroll-mt-20"
                      />
                      @if (invalidName) {
                        <p id="profile-name-error" class="app-field-error" role="alert">
                          {{ nameError }}
                        </p>
                      }
                    </div>

                    <div>
                      <label for="profile-avatar-url" class="block text-sm font-semibold mb-2">
                        {{ i18n.pick('Đường dẫn ảnh đại diện', 'Profile photo URL') }}
                      </label>
                      <div class="flex items-start gap-3">
                        <app-guest-avatar class="compact size-16 sm:size-20 text-base"
                          [name]="editFullName" [tier]="tier()" [url]="avatarMalformed ? null : editAvatarUrl"
                          (imageError)="previewUnavailable.set(true)" />
                        <div class="flex-1 min-w-0">
                          <input
                            id="profile-avatar-url"
                            type="url"
                            [(ngModel)]="editAvatarUrl"
                            (ngModelChange)="previewUnavailable.set(false); saveProfileError.set(false)"
                            name="avatarUrl"
                            maxlength="1000"
                            [disabled]="isSaving()"
                            autocomplete="url"
                            autocapitalize="none"
                            spellcheck="false"
                            [attr.aria-invalid]="invalidAvatar"
                            [attr.aria-describedby]="invalidAvatar ? 'profile-avatar-error' : 'profile-avatar-hint'"
                            class="app-form-control"
                            placeholder="https://..."
                          />
                          @if (invalidAvatar) {
                            <p id="profile-avatar-error" class="app-field-error" role="alert">
                              {{ i18n.pick('Nhập đường dẫn ảnh đầy đủ bắt đầu bằng https:// hoặc http://, hoặc để trống.', 'Enter a full photo URL starting with https:// or http://, or leave it blank.') }}
                            </p>
                          } @else {
                            <p id="profile-avatar-hint" class="app-field-hint" role="status">
                              @if (avatarMalformed) {
                                {{ i18n.pick('Bạn có thể giữ ảnh cũ khi sửa tên, thay đường dẫn hoặc gỡ ảnh.', 'Keep the current photo when changing your name, replace the URL or remove the photo.') }}
                              } @else if (previewUnavailable()) {
                                {{ i18n.pick('Chưa tải được ảnh xem trước. Bạn vẫn có thể lưu đường dẫn này.', 'Preview unavailable. You can still save this URL.') }}
                              } @else {
                                {{ i18n.pick('Để trống để dùng chữ cái đầu của tên.', 'Leave blank to use your initials.') }}
                              }
                            </p>
                          }
                          @if (editAvatarUrl) {
                            <button
                              type="button"
                              (click)="clearAvatarUrl(); saveProfileError.set(false)"
                              [disabled]="isSaving()"
                              class="min-h-11 inline-flex items-center gap-2 text-sm font-medium text-[var(--status-danger-fg)] hover:underline disabled:opacity-50 cursor-pointer"
                            >
                              <i class="pi pi-trash text-xs" aria-hidden="true"></i>
                              {{ i18n.pick('Gỡ ảnh', 'Remove photo') }}
                            </button>
                          }
                        </div>
                      </div>
                    </div>

                    <p class="text-xs text-[var(--text-muted)]">
                      {{ i18n.pick('Bạn không thể đổi email và số điện thoại trong biểu mẫu này.', 'You cannot change your email or phone number in this form.') }}
                    </p>
                    @if (saveProfileError()) {
                      <p id="profile-save-error" role="alert" class="app-field-error">
                        {{ i18n.pick('Chưa lưu được hồ sơ. Bản nháp vẫn còn. Hãy thử lưu lại.', 'Could not save your profile. Your draft is still here. Try saving again.') }}
                      </p>
                    }
                    <div class="flex items-center flex-wrap gap-2">
                      <button
                        #saveProfileButton
                        type="submit"
                        [attr.aria-describedby]="saveProfileError() ? 'profile-save-error' : null"
                        [disabled]="isSaving() || isLoadingProfile() || invalidName || invalidAvatar"
                        class="min-h-11 inline-flex items-center px-4 rounded-xl text-sm font-semibold bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] enabled:hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {{ isSaving() ? i18n.pick('Đang lưu...', 'Saving...') : i18n.pick('Lưu thay đổi', 'Save changes') }}
                      </button>
                      <button
                        type="button"
                        (click)="cancelEditing()"
                        [disabled]="isSaving()"
                        class="min-h-11 inline-flex items-center px-4 rounded-xl text-sm font-medium border border-[var(--border-strong)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] disabled:opacity-50 cursor-pointer"
                      >
                        {{ i18n.pick('Hủy bỏ', 'Cancel') }}
                      </button>
                    </div>
                  </form>
                } @else if (profileLoaded()) {
                  <dl class="grid gap-5 md:grid-cols-2 lg:grid-cols-3 [overflow-wrap:anywhere]">
                    <div>
                      <dt class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">{{ i18n.pick('Họ và tên', 'Full name') }}</dt>
                      <dd class="mt-1.5 text-base font-bold text-balance text-[var(--text-primary)]">
                        {{ displayName() || i18n.pick('Chưa cập nhật', 'Not set') }}
                      </dd>
                    </div>
                    <div class="min-w-0">
                      <dt class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">{{ i18n.pick('Địa chỉ email', 'Email address') }}</dt>
                      <dd class="mt-1.5 text-base font-medium text-[var(--text-secondary)] break-words">
                        @if (isSyntheticEmail()) {
                          <span class="block text-sm">
                            {{ i18n.pick('Bạn đăng nhập bằng số điện thoại. Khi có hóa đơn, bạn có thể lưu Hóa đơn lưu trú PDF ngay tại đây.', 'You sign in by phone. Once issued, you can save your invoice as a PDF here.') }}
                          </span>
                          <button type="button" (click)="goToInvoices()"
                            class="inline-flex min-h-11 items-center gap-2 font-semibold text-sm text-[var(--brand-primary)] hover:underline underline-offset-4">
                            {{ i18n.pick('Xem hóa đơn', 'View invoices') }}
                            <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                          </button>
                        } @else {
                          {{ user()?.email }}
                          @if (isEmailVerified()) {
                            <span class="mt-2 flex gap-1 items-center text-xs text-[var(--status-success-fg)]">
                              <i class="pi pi-verified" aria-hidden="true"></i>{{ i18n.pick('Email đã xác thực', 'Email verified') }}
                            </span>
                          } @else {
                            <p class="mt-2 text-sm">{{ i18n.pick('Email chưa xác thực', 'Email not verified') }}</p>
                            <button type="button" (click)="resendVerificationEmail()" [disabled]="isResendingVerification()"
                              class="min-h-11 text-sm font-semibold text-[var(--brand-primary)] hover:underline">
                              {{ isResendingVerification() ? i18n.pick('Đang gửi…', 'Sending…') : i18n.pick('Gửi lại email xác thực', 'Resend verification email') }}
                            </button>
                            @if (verificationFeedback()) { <p role="status" class="text-sm">{{ verificationFeedback() }}</p> }
                          }
                        }
                      </dd>
                    </div>
                    <div>
                      <dt class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">{{ i18n.pick('Số điện thoại', 'Phone number') }}</dt>
                      <dd class="mt-1.5 flex items-center gap-2 flex-wrap">
                        <span class="text-base font-sans tabular-nums font-bold" [ngClass]="phoneNumber() ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] italic text-xs'">
                          {{ phoneNumber() || i18n.pick('Chưa liên kết', 'Not linked') }}
                        </span>
                        <button
                          type="button"
                          (click)="showPhoneOtpModal.set(true)"
                          class="min-h-11 inline-flex items-center px-3 py-2 rounded-lg text-xs font-semibold text-[var(--brand-primary)] bg-[var(--brand-primary-50)] hover:opacity-90 border border-[var(--border-subtle)] cursor-pointer transition-colors"
                        >
                          <i class="pi pi-phone mr-1" aria-hidden="true"></i>
                          {{ phoneNumber() ? i18n.pick('Đổi SĐT', 'Change phone') : i18n.pick('Liên kết SĐT', 'Link phone') }}
                        </button>
                      </dd>
                    </div>
                  </dl>
                }
              </div>
            }

            @case ('bookings') {
              <div class="flex flex-wrap gap-x-4 items-center justify-between">
                <h2 tabindex="-1" class="font-display text-xl font-bold">{{ i18n.pick('Đặt phòng và hóa đơn', 'Bookings and invoices') }}</h2>
                <div class="flex items-center gap-4">
                  <button type="button" (click)="goToInvoices()" class="min-h-11 text-sm text-[var(--brand-primary)] font-semibold hover:underline">{{ i18n.pick('Đến hóa đơn', 'Go to invoices') }}</button>
                  <button type="button" (click)="loadBookings()" [disabled]="isLoadingBookings()" class="inline-flex gap-2 items-center min-h-11 text-sm text-[var(--brand-primary)] font-semibold hover:underline">
                    <i class="pi pi-refresh text-xs" aria-hidden="true"></i>{{ i18n.pick('Làm mới', 'Refresh') }}
                  </button>
                </div>
              </div>
              <p class="text-sm text-[var(--text-secondary)] max-w-prose">{{ i18n.pick('Chỉ hiển thị đơn đã liên kết với tài khoản. Nếu thiếu đơn tại quầy, hãy tra cứu bằng mã hoặc liên hệ lễ tân.', 'Only linked bookings appear here. For a missing front desk booking, look up its reference or contact reception.') }}</p>

              <app-list-controls [list]="bookingList" [placeholder]="i18n.pick('Tìm mã đặt phòng hoặc cơ sở', 'Search by booking code or property')"
                (changed)="loadBookings()" />
              @if (bookingPage(); as page) {
                <p class="font-semibold text-sm tabular-nums">{{ page.totalCount }} {{ i18n.pick('đơn đặt phòng', page.totalCount === 1 ? 'booking' : 'bookings') }}
                  @if (!bookingList.search() && !isLoadingBookings() && !bookingsError() && activeBookingsCount() !== null) {
                    · {{ activeBookingsCount() }} {{ i18n.pick('đơn đang hiệu lực', 'active') }}
                  }
                </p>
              }
              <ng-container [ngTemplateOutlet]="bookingFeedback" />
              @if (bookingPage(); as page) {
                <div class="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]" [attr.aria-busy]="isLoadingBookings()">
                  @for (b of page.items; track b.id) {
                    <ng-container [ngTemplateOutlet]="stay" [ngTemplateOutletContext]="{ $implicit: b, featured: false }" />
                  }
                </div>
                @if (page.totalCount > 10) {
                  <app-pagination [pageSizeOptions]="[10, 20, 50]" [page]="page.page" [pageSize]="page.pageSize" [totalCount]="page.totalCount"
                    [english]="i18n.isEnglish()" [unitLabel]="i18n.pick('đơn', 'bookings')" [pageSizeLabel]="i18n.pick('Mỗi trang', 'Per page')"
                    (pageChange)="loadBookings($event, page.pageSize, true)" (pageSizeChange)="loadBookings(1, $event, true)" />
                }
              }

              <section aria-labelledby="invoice-section-title" class="pt-6 border-t border-[var(--border-subtle)] space-y-3">
                <div class="flex items-center justify-between gap-x-3 flex-wrap">
                  <h3 #invoiceSection tabindex="-1" id="invoice-section-title"
                    class="scroll-mt-24 text-base font-bold text-[var(--text-primary)]">
                    {{ i18n.pick('Hóa đơn lưu trú của bạn', 'Your invoices') }}
                  </h3>
                  <button type="button" (click)="loadInvoices()" [disabled]="isLoadingInvoices()"
                    class="min-h-11 inline-flex items-center gap-2 text-sm text-[var(--brand-primary)] hover:underline font-semibold cursor-pointer disabled:opacity-60">
                    <i class="pi pi-refresh text-xs" aria-hidden="true"></i>
                    {{ invoicesError() ? i18n.pick('Thử tải lại hóa đơn', 'Retry invoices') : i18n.pick('Tải lại hóa đơn', 'Refresh invoices') }}
                  </button>
                </div>
                @if ((accountBookingCount() ?? 0) > 50) {
                  <p class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('Hóa đơn của 50 đơn đặt phòng gần nhất.', 'Invoices from your 50 most recent bookings.') }}</p>
                }
                <app-list-controls [list]="invoiceList" [live]="true"
                  [placeholder]="i18n.pick('Tìm hóa đơn, mã đặt phòng hoặc cơ sở', 'Search by invoice, booking code or property')" />
                @if (isLoadingInvoices()) {
                  <p role="status" class="text-sm text-[var(--text-secondary)]">
                    {{ i18n.pick('Đang tải hóa đơn…', 'Loading invoices…') }}
                  </p>
                } @else if (invoicesError()) {
                  <p role="alert" class="text-sm text-[var(--status-danger-fg)]">
                    {{ i18n.pick('Chưa tải được hóa đơn.', 'Could not load invoices.') }}
                    @if (invoices().length) {
                      {{ i18n.pick('Danh sách bên dưới là kết quả lần tải trước.', 'Showing the last available invoices.') }}
                    }
                  </p>
                } @else if (invoices().length === 0) {
                  <app-empty-state icon="pi-receipt"
                    [title]="i18n.pick('Chưa có hóa đơn lưu trú', 'No invoices yet')"
                    [description]="i18n.pick('Khi có hóa đơn, bạn có thể xem và in tại đây.', 'You can view and print invoices here when they are available.')"
                  />
                }
                @if (invoices().length && !invoiceList.count()) {
                  <p role="status" class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('Không tìm thấy hóa đơn phù hợp.', 'No matching invoices.') }}</p>
                }
                @if (invoiceList.count()) {
                  <ul class="divide-y divide-[var(--border-subtle)]" [attr.aria-busy]="isLoadingInvoices()">
                    @for (inv of invoiceList.rows(); track inv.invoiceId) {
                      <li class="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 [overflow-wrap:anywhere]">
                        <div class="min-w-0 space-y-1">
                          <div class="flex items-center gap-2 flex-wrap">
                            <span class="font-bold text-sm text-[var(--text-primary)]">{{ inv.propertyName }}</span>
                            <span class="font-mono text-sm text-[var(--text-secondary)]">{{ inv.invoiceNumber }}</span>
                            <app-status-badge [status]="inv.status"
                              [customLabel]="getInvoiceStatusLabel(inv.status)"
                              [color]="getInvoiceStatusBadgeColor(inv.status)"
                            />
                          </div>
                          <p class="text-sm text-[var(--text-secondary)]">
                            {{ i18n.pick('Mã đặt phòng', 'Booking code') }} <span class="font-mono">{{ inv.reservationCode }}</span>
                            @if (inv.roomName) { · {{ inv.roomName }} }
                            ·
                            @let issued = guestActivityDate(inv.issuedAt);
                            <time class="tabular-nums" [attr.datetime]="issued || null">{{ issued | businessDate }}{{ issued.includes('T') ? ' ' + (issued | date:'HH:mm':'+0700') : '' }}</time>
                          </p>
                          @if ((inv.promoDiscountAmount ?? 0) > 0) {
                            <p class="text-sm text-[var(--status-success-fg)]">{{ i18n.pick('Mã ưu đãi', 'Promo code') }} {{ inv.promoCode }} · -{{ inv.promoDiscountAmount | vndCurrency }}</p>
                          }
                          @if (inv.pointsDiscountAmount > 0) {
                            <p class="text-sm text-[var(--status-success-fg)]">{{ i18n.pick('Đổi điểm thưởng', 'Rewards redeemed') }} ({{ inv.pointsUsed | number }}) · -{{ inv.pointsDiscountAmount | vndCurrency }}</p>
                          }
                          @if ((inv.otherDiscountAmount ?? 0) > 0) {
                            <p class="text-sm text-[var(--status-success-fg)]">{{ i18n.pick('Giảm giá khác', 'Other discounts') }} · -{{ inv.otherDiscountAmount | vndCurrency }}</p>
                          }
                        </div>
                        <div class="flex items-center justify-between md:justify-end gap-3 flex-wrap">
                          <span class="font-sans tabular-nums font-bold text-[var(--brand-primary)]">{{ inv.grandTotal | vndCurrency }}</span>
                          <button type="button" (click)="openInvoicePrintModal(inv.reservationId || inv.invoiceId, inv.invoiceId)"
                            [attr.aria-label]="i18n.pick('Xem & In hóa đơn ', 'View & print invoice ') + inv.invoiceNumber"
                            class="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--brand-primary-50)] border border-[var(--border-subtle)] text-sm font-bold text-[var(--brand-primary)] hover:border-[var(--brand-primary)] cursor-pointer">
                            <i class="pi pi-print text-xs" aria-hidden="true"></i>
                            <span>{{ i18n.pick('Xem & In hóa đơn', 'View & print invoice') }}</span>
                          </button>
                        </div>
                      </li>
                    }
                  </ul>
                  @if (invoiceList.count() > 10) {
                    <app-pagination [page]="invoiceList.current()" [pageSize]="invoiceList.pageSize()" [totalCount]="invoiceList.count()"
                      [english]="i18n.isEnglish()" [unitLabel]="i18n.pick('hóa đơn', 'invoices')" [pageSizeLabel]="i18n.pick('Mỗi trang', 'Per page')"
                      (pageChange)="invoiceList.page.set($event)" (pageSizeChange)="invoiceList.resize($event)" />
                  }
                }
              </section>

              <section aria-labelledby="vat-details-title" class="pt-6 border-t border-[var(--border-subtle)] space-y-3">
                <h3 id="vat-details-title" class="text-base font-bold text-[var(--text-primary)]">{{ i18n.pick('Thông tin xuất Hóa đơn lưu trú PDF', 'PDF invoice details') }}</h3>
                @if (loyaltyData()) {
                  <p class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('Bạn có thể lưu thông tin doanh nghiệp để dùng cho hóa đơn PDF.', 'Save your company details for use on PDF invoices.') }}</p>
                  <form (ngSubmit)="saveVatProfile()" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label for="vat-company-name" class="block text-sm font-semibold text-[var(--text-secondary)] mb-1">{{ i18n.pick('Tên công ty', 'Company name') }}</label>
                      <input id="vat-company-name" type="text" autocomplete="organization" maxlength="200"
                        [(ngModel)]="vatCompanyName" name="vatCompanyName" [readOnly]="isSavingVat()"
                        class="w-full min-h-11 px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]" />
                    </div>
                    <div>
                      <label for="vat-tax-code" class="block text-sm font-semibold text-[var(--text-secondary)] mb-1">{{ i18n.pick('Mã số thuế', 'Tax ID') }}</label>
                      <input id="vat-tax-code" type="text" maxlength="50"
                        [(ngModel)]="vatTaxCode" name="vatTaxCode" [readOnly]="isSavingVat()"
                        class="w-full min-h-11 px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]" />
                    </div>
                    <div class="sm:col-span-2 lg:col-span-1">
                      <label for="vat-company-address" class="block text-sm font-semibold text-[var(--text-secondary)] mb-1">{{ i18n.pick('Địa chỉ xuất hóa đơn', 'Billing address') }}</label>
                      <input id="vat-company-address" type="text" autocomplete="billing street-address" maxlength="500"
                        [(ngModel)]="vatAddress" name="vatAddress" [readOnly]="isSavingVat()"
                        class="w-full min-h-11 px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]" />
                    </div>
                    <div class="col-span-full flex flex-wrap items-center justify-end gap-3">
                      @if (vatSaveError()) {
                        <span role="alert" class="text-sm text-[var(--status-danger-fg)]">{{ i18n.pick('Chưa lưu được thông tin xuất hóa đơn. Vui lòng thử lại.', 'Could not save your invoice details. Please try again.') }}</span>
                      }
                      <button type="submit" [disabled]="isSavingVat()"
                        class="min-h-11 inline-flex items-center px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-sm font-bold cursor-pointer disabled:opacity-50">
                        {{ isSavingVat() ? i18n.pick('Đang lưu…', 'Saving…') : i18n.pick('Lưu thông tin VAT', 'Save VAT details') }}
                      </button>
                    </div>
                  </form>
                } @else if (loyaltyError()) {
                  <div class="flex flex-wrap gap-x-4 items-center text-sm">
                    <p role="alert" class="text-[var(--status-danger-fg)]">{{ i18n.pick('Chưa tải được thông tin xuất hóa đơn.', 'Could not load your billing details.') }}</p>
                    <button type="button" (click)="loadLoyalty(false)" class="min-h-11 text-[var(--brand-primary)] hover:underline font-semibold cursor-pointer">
                      {{ i18n.pick('Thử lại', 'Retry') }}
                    </button>
                  </div>
                } @else {
                  <p role="status" class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('Đang tải thông tin xuất hóa đơn…', 'Loading billing details…') }}</p>
                }
              </section>
            }

            @case ('loyalty') {
              <div class="border-b border-[var(--border-subtle)] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 tabindex="-1" class="font-display text-xl font-bold text-[var(--text-primary)]">{{ i18n.pick('Hội viên và điểm thưởng', 'Memberships and rewards') }}</h2>
                <button #enrollTriggerBtn type="button" (click)="openEnrollModal()" [disabled]="isLoadingLoyalty()"
                  class="min-h-11 px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-sm font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 self-start sm:self-auto disabled:opacity-60">
                  <i class="pi pi-id-card text-sm" aria-hidden="true"></i>
                  <span>{{ i18n.pick('Đăng ký thẻ hội viên', 'Join a loyalty program') }}</span>
                </button>
              </div>
              <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_22rem] items-start gap-6 lg:gap-8">
                <div class="min-w-0 space-y-4">
                  @if (isLoadingLoyalty()) {
                    <p role="status" class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('Đang tải điểm và thẻ hội viên…', 'Loading your points and memberships…') }}</p>
                  } @else if (loyaltyError()) {
                    <div class="flex flex-wrap items-center gap-x-4 text-sm">
                      <p role="alert" class="text-[var(--status-danger-fg)]">
                        {{ i18n.pick('Chưa tải được điểm và thẻ hội viên.', 'Could not load your points and memberships.') }}
                        @if (loyaltyData()) {
                          {{ i18n.pick('Bạn đang xem dữ liệu lần tải trước.', 'Showing the last available details.') }}
                        }
                      </p>
                      <button type="button" (click)="loadLoyalty(false)" class="min-h-11 text-[var(--brand-primary)] hover:underline font-semibold cursor-pointer">
                        {{ i18n.pick('Thử lại', 'Retry') }}
                      </button>
                    </div>
                  }
                  @if (loyaltyData(); as loyalty) {
                    <dl class="space-y-2 tabular-nums">
                      <div class="flex flex-wrap gap-x-3 items-baseline justify-between">
                        <dt class="text-sm font-semibold text-[var(--text-secondary)]">{{ i18n.pick('Điểm hiện có', 'Available points') }}</dt>
                        <dd class="text-[var(--brand-primary)] font-bold text-xl">{{ loyalty.totalPoints | number }}</dd>
                      </div>
                      <div class="flex flex-wrap gap-x-3 justify-between text-sm text-[var(--text-secondary)]">
                        <dt>{{ i18n.pick('Giá trị quy đổi', 'Redemption value') }}</dt>
                        <dd>{{ loyalty.pointsValueVnd | vndCurrency }}</dd>
                      </div>
                      <div class="flex flex-wrap gap-x-3 justify-between text-sm text-[var(--text-secondary)]">
                        <dt>{{ i18n.pick('Điểm đã hoàn', 'Refunded points') }}</dt>
                        <dd>{{ loyalty.totalPointsRefunded | number }}</dd>
                      </div>
                    </dl>
                    <h3 class="border-t border-[var(--border-subtle)] pt-5 font-bold text-[var(--text-primary)]">
                      {{ i18n.pick('Thẻ hội viên', 'Membership cards') }} ({{ loyalty.memberships.length }})
                    </h3>
                    @if (loyalty.memberships.length) {
                      <ul class="divide-y divide-[var(--border-subtle)]">
                        @for (m of loyalty.memberships; track m.membershipId) {
                          <li class="py-4 first:pt-0 space-y-1.5 text-sm [overflow-wrap:anywhere]">
                            <div class="flex items-center justify-between flex-wrap gap-2">
                              <span class="font-bold text-[var(--text-primary)]">{{ m.tenantBrandName || m.enrolledPropertyName }}</span>
                              <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]">{{ tierName(m.tier) }}</span>
                            </div>
                            <p class="text-[var(--text-secondary)]">{{ i18n.pick('Mã thẻ', 'Card number') }} <span class="font-mono font-semibold">{{ m.memberCode }}</span> · {{ m.enrolledPropertyName }}</p>
                            <div class="flex items-center flex-wrap justify-between gap-x-3">
                              <strong class="tabular-nums text-[var(--brand-primary)]">{{ m.pointsBalance | number }} {{ i18n.pick('điểm', m.pointsBalance === 1 ? 'point' : 'points') }}</strong>
                              <span class="text-[var(--status-success-fg)] font-semibold">{{ i18n.pick('Ưu đãi', 'Discount') }} {{ m.discountPercent }}%</span>
                            </div>
                            @if (m.staysToNextTier > 0 && m.nextTierName) {
                              <p class="text-[var(--text-secondary)]">{{ i18n.pick('Còn ' + m.staysToNextTier + ' lượt lưu trú để lên hạng ' + tierName(m.nextTierName) + '.', m.staysToNextTier + (m.staysToNextTier === 1 ? ' more stay' : ' more stays') + ' to reach ' + tierName(m.nextTierName) + '.') }}</p>
                            } @else if (m.tier === 'Diamond') {
                              <p class="text-[var(--brand-primary)]">{{ i18n.pick('Đã đạt hạng cao nhất', 'Highest tier reached') }}</p>
                            }
                          </li>
                        }
                      </ul>
                    } @else {
                      <p class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('Bạn chưa có thẻ hội viên. Chọn “Đăng ký thẻ hội viên” để xem các cơ sở tham gia.', 'You have no membership cards yet. Choose “Join a loyalty program” to see participating properties.') }}</p>
                    }
                  }
                </div>

                <section #frameGallery tabindex="-1" data-testid="vip-frames" class="min-w-0 space-y-3 scroll-mt-24" aria-labelledby="vip-frames-title">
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
              </div>

              <section aria-labelledby="rewards-history-title" class="pt-6 border-t border-[var(--border-subtle)] space-y-3">
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <h3 id="rewards-history-title" class="text-base font-bold text-[var(--text-primary)]">{{ i18n.pick('Lịch sử điểm thưởng', 'Rewards history') }}</h3>
                  <div role="group" [attr.aria-label]="i18n.pick('Lọc giao dịch điểm', 'Filter points activity')"
                    class="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
                    @for (f of ledgerFilters(); track f.value) {
                      <button type="button" (click)="filterLedger(f.value)" [attr.aria-pressed]="ledgerFilter() === f.value"
                        class="min-h-11 inline-flex justify-center items-center px-3 py-2 rounded-lg text-sm font-semibold border cursor-pointer transition-colors"
                        [ngClass]="ledgerFilter() === f.value
                          ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]'
                          : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)]'">
                        {{ f.label }}
                      </button>
                    }
                  </div>
                </div>
                @if (loyaltyLedger().length >= 100) {
                  <p class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('100 giao dịch gần nhất thuộc nhóm đã chọn.', 'The latest 100 transactions in the selected category.') }}</p>
                }
                <app-list-controls [list]="ledgerList" [live]="true"
                  [placeholder]="i18n.pick('Tìm cơ sở, mã đặt phòng hoặc nội dung', 'Search by property, booking code or description')" />
                @if (isLoadingLedger()) {
                  <p role="status" class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('Đang tải lịch sử điểm thưởng…', 'Loading rewards history…') }}</p>
                } @else if (ledgerError()) {
                  <div class="flex flex-wrap items-center gap-x-4 text-sm">
                    <p role="alert" class="text-[var(--status-danger-fg)]">
                      {{ i18n.pick('Chưa tải được lịch sử điểm thưởng.', 'Could not load your rewards history.') }}
                      @if (loyaltyLedger().length) {
                        {{ i18n.pick('Bạn đang xem dữ liệu lần tải trước.', 'Showing the last available activity.') }}
                      }
                    </p>
                    <button type="button" (click)="loadLoyaltyLedger()" class="min-h-11 text-[var(--brand-primary)] hover:underline font-semibold cursor-pointer">
                      {{ i18n.pick('Thử lại', 'Retry') }}
                    </button>
                  </div>
                } @else if (loyaltyLedger().length === 0) {
                  @if (ledgerFilter()) {
                    <p role="status" class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('Không có giao dịch phù hợp với bộ lọc này.', 'No transactions match this filter.') }}</p>
                  } @else {
                    <app-empty-state illustration="rewards" [title]="i18n.pick('Chưa có giao dịch điểm', 'No points activity yet')"
                      [description]="i18n.pick('Các lần cộng, đổi và hoàn điểm sẽ xuất hiện tại đây.', 'Points you earn, redeem or get back will appear here.')" />
                  }
                }
                @if (loyaltyLedger().length && !ledgerList.count()) {
                  <p role="status" class="text-sm text-[var(--text-secondary)]">{{ i18n.pick('Không tìm thấy giao dịch phù hợp.', 'No matching transactions.') }}</p>
                }
                @if (ledgerList.count()) {
                  <ul class="divide-y divide-[var(--border-subtle)]" [attr.aria-busy]="isLoadingLedger()">
                    @for (item of ledgerList.rows(); track item.id) {
                      <li class="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 text-sm [overflow-wrap:anywhere]">
                        <div class="space-y-1 min-w-0">
                          <p class="font-semibold text-[var(--text-primary)]">{{ item.description || item.type }}</p>
                          <p class="text-[var(--text-secondary)]">
                            {{ item.propertyName }} ·
                            @if (item.reservationCode && item.reservationCode !== 'WELCOME-MEMBER') {
                              {{ i18n.pick('Mã đơn', 'Booking code') }} <span class="font-mono">{{ item.reservationCode }}</span> ·
                            }
                            @let created = guestActivityDate(item.createdAt);
                            <time class="tabular-nums" [attr.datetime]="created || null">{{ created | businessDate }}{{ created.includes('T') ? ' ' + (created | date:'HH:mm':'+0700') : '' }}</time>
                          </p>
                        </div>
                        <div class="flex flex-wrap justify-between gap-x-3 sm:block sm:text-right sm:shrink-0 tabular-nums">
                          <strong [ngClass]="item.pointsDelta >= 0 ? 'text-[var(--status-success-fg)]' : 'text-[var(--status-danger-fg)]'">
                            {{ item.pointsDelta >= 0 ? '+' : '' }}{{ item.pointsDelta | number }} {{ i18n.pick('điểm', item.pointsDelta === 1 || item.pointsDelta === -1 ? 'point' : 'points') }}
                          </strong>
                          <p class="text-[var(--text-secondary)]">{{ i18n.pick('Số dư', 'Balance') }} {{ item.balanceAfter | number }}</p>
                        </div>
                      </li>
                    }
                  </ul>
                  @if (ledgerList.count() > 10) {
                    <app-pagination [page]="ledgerList.current()" [pageSize]="ledgerList.pageSize()" [totalCount]="ledgerList.count()"
                      [english]="i18n.isEnglish()" [unitLabel]="i18n.pick('giao dịch', 'transactions')" [pageSizeLabel]="i18n.pick('Mỗi trang', 'Per page')"
                      (pageChange)="ledgerList.page.set($event)" (pageSizeChange)="ledgerList.resize($event)" />
                  }
                }
              </section>
            }

            @case ('security') {
              <div class="border-b border-[var(--border-subtle)] pb-4">
                <h2 tabindex="-1" class="font-display text-xl font-bold text-[var(--text-primary)]">{{ i18n.pick('Bảo mật tài khoản & Liên kết đăng nhập', 'Account security & linked accounts') }}</h2>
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

        @if (bookingPage() && !bookingsError() && !isLoadingBookings() && activeBookingsCount() === 0 && (accountBookingCount() ?? 0) > 0) {
            <a routerLink="/booking" class="inline-flex min-h-11 items-center gap-1.5 text-[var(--brand-primary)] hover:underline font-semibold text-sm">
          <span>{{ i18n.pick('Tiếp tục khám phá chỗ nghỉ', 'Explore more places to stay') }}</span>
          <i class="pi pi-arrow-right text-xs"></i>
        </a>
          }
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
    return email.toLowerCase().endsWith('@phone.hotelsaas.local') || !email.includes('@');
  });
  readonly activeTab = signal<string>('account');

  readonly currentFullName = signal<string>('');
  readonly currentAvatarUrl = signal<string>('');
  readonly phoneNumber = signal<string>('');
  readonly isEmailVerified = signal<boolean>(false);
  readonly profileLoaded = signal<boolean>(false);
  readonly showPhoneOtpModal = signal<boolean>(false);
  readonly isResendingVerification = signal<boolean>(false);
  private readonly verificationFeedbackText = signal<() => string>(() => '');
  readonly verificationFeedback = computed(() => this.verificationFeedbackText()());

  readonly displayName = computed(() => guestDisplayName(this.currentFullName() || this.user()?.fullName));
  readonly ranks = loyaltyTiers;
  readonly tier = computed(() => highestGuestTier(this.loyaltyData()?.memberships));
  readonly previewTier = linkedSignal<LoyaltyTier>(() => this.tier() ?? 'Silver');
  private readonly frameGallery = viewChild<ElementRef<HTMLElement>>('frameGallery');

  openFramePreview(): void {
    this.previewTier.set(this.tier() ?? 'Silver');
    this.selectTab('loyalty', false, false);
    afterNextRender(() => {
      const gallery = this.frameGallery()?.nativeElement;
      gallery?.focus({ preventScroll: true });
      gallery?.scrollIntoView?.({ block: 'start' });
    }, { injector: this.injector });
  }

  tierName(value: string): string {
    const rank = this.ranks.find(tier => tier === value);
    return rank ? guestTierLabel(rank, this.i18n) : value;
  }

  readonly avatarUnavailable = signal(false);
  readonly previewUnavailable = signal(false);
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');
  private readonly editButton = viewChild<ElementRef<HTMLButtonElement>>('editButton');

  openInvoicePrintModal(targetId: string, invoiceId?: string): void {
    if (!targetId) return;
    this.invoicePrintModal?.open(targetId, {
      invoiceId: invoiceId ?? null,
      email: this.user()?.email ?? null
    });
  }

  clearAvatarUrl(): void {
    this.editAvatarUrl = '';
    this.previewUnavailable.set(false);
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
  private originalAvatarUrl = '';

  readonly isLoadingBookings = signal<boolean>(false);

  readonly loyaltyData = signal<GuestProfileResponseDto | null>(null);
  readonly loyaltyLedger = signal<LoyaltyPointLedgerItemDto[]>([]);
  readonly isLoadingLedger = signal<boolean>(false);
  readonly ledgerFilter = signal<string>('');
  readonly invoices = signal<GuestInvoiceRecordDto[]>([]);
  readonly invoiceList = new LocalListService(this.invoices, [
    { key: 'issuedAt', label: this.i18n.pick('Ngày xuất', 'Issue date'), value: row => this.guestActivityTime(row.issuedAt) },
    { key: 'invoiceNumber', label: this.i18n.pick('Số hóa đơn', 'Invoice number'), value: row => row.invoiceNumber },
    { key: 'grandTotal', label: this.i18n.pick('Tổng tiền', 'Total'), value: row => row.grandTotal },
  ], row => [row.invoiceNumber, row.reservationCode, row.propertyName, row.roomName, row.roomNumber].join(' '));
  readonly ledgerList = new LocalListService(this.loyaltyLedger, [
    { key: 'createdAt', label: this.i18n.pick('Ngày ghi nhận', 'Date'), value: row => this.guestActivityTime(row.createdAt) },
    { key: 'pointsDelta', label: this.i18n.pick('Số điểm', 'Points'), value: row => row.pointsDelta },
    { key: 'propertyName', label: this.i18n.pick('Cơ sở', 'Property'), value: row => row.propertyName },
  ], row => [row.description || row.type, row.propertyName, row.reservationCode].join(' '), () => this.ledgerFilter());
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

  readonly bookingPage = signal<GuestPagedBookingsDto | null>(null);
  readonly bookingsError = signal(false);
  readonly accountBookingCount = signal<number | null>(null);
  readonly bookingList = new ListQueryService([
    { key: 'createdAtUtc', label: this.i18n.pick('Ngày tạo', 'Date booked') },
    { key: 'propertyName', label: this.i18n.pick('Cơ sở', 'Property') },
    { key: 'checkInDate', label: this.i18n.pick('Ngày nhận phòng', 'Check-in date') },
    { key: 'confirmationCode', label: this.i18n.pick('Mã đặt phòng', 'Booking code') },
    { key: 'totalAmount', label: this.i18n.pick('Tổng tiền', 'Total') },
  ]);
  private readonly recentStay = signal<GuestBookingSummaryDto | null>(null);
  readonly activeBookingsCount = computed(() => this.bookingPage()?.activeCount ?? null);
  readonly totalSpentVnd = computed(() => this.bookingPage()?.netPaidVnd ?? null);
  readonly overviewStay = computed(() => this.bookingPage()?.featuredBooking ?? this.recentStay());
  readonly stayTitle = computed(() => {
    switch (this.overviewStay()?.status) {
      case 'Held':
      case 'PendingPayment': return this.i18n.pick('Đơn cần xử lý', 'Action needed');
      case 'CheckedIn': return this.i18n.pick('Chuyến đang lưu trú', 'Current stay');
      case 'Confirmed': return this.i18n.pick('Chuyến sắp tới', 'Upcoming stay');
      default: return this.i18n.pick('Đặt phòng gần đây', 'Recent booking');
    }
  });
  private readonly tabPanel = viewChild<ElementRef<HTMLElement>>('tabPanel');
  private readonly invoiceSection = viewChild<ElementRef<HTMLElement>>('invoiceSection');
  private readonly route = inject(ActivatedRoute);

  formatPoints(value: number): string {
    return value.toLocaleString(this.i18n.pick('vi-VN', 'en-US'));
  }

  readonly breadcrumbItems = computed<BreadcrumbItem[]>(() => [
    { label: this.i18n.pick('Trang chủ', 'Home'), url: '/booking', icon: 'pi pi-home', isLast: false },
    { label: this.i18n.pick('Tài khoản & Chuyến lưu trú', 'Account & stays'), url: '/booking/profile', isLast: true },
  ]);

  readonly tabs = computed(() => [
    { id: 'account', icon: 'profile' as const, label: this.i18n.pick('Tổng quan', 'Overview') },
    { id: 'bookings', icon: 'booking' as const, label: this.i18n.pick('Đặt phòng', 'Bookings') },
    { id: 'loyalty', icon: 'wallet' as const, label: this.i18n.pick('Ví điểm', 'Rewards') },
    { id: 'security', icon: 'secure' as const, label: this.i18n.pick('Bảo mật', 'Security') },
  ]);

  private readonly sessionEnded = new Subject<void>();

  ngOnInit(): void {
    this.auth.currentUser$.pipe(
      map(user => user && ['Customer', 'Guest'].includes(user.globalRole) ? user.id : null),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(id => {
      this.sessionEnded.next();
      this.resetAccount();
      if (!id) return;
      this.loadProfile();
      this.loadBookings();
      this.loadLoyalty();
      this.loadInvoices();
      this.loadSocialAccounts();
    });

    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const requested = params.get('tab');
      const tab = this.tabs().find(item => item.id === requested)?.id ?? 'account';
      const invoices = tab === 'bookings' && params.get('section') === 'invoices';
      if (this.activeTab() !== tab || this.invoicesSelected !== invoices) {
        this.activeTab.set(tab);
        this.invoicesSelected = invoices;
        this.focusPanel(invoices);
      }
    });
  }

  private invoicesSelected = false;

  selectTab(tabId: string, invoices = false, focus = true): void {
    if (!this.tabs().some(tab => tab.id === tabId)) return;
    this.activeTab.set(tabId);
    this.invoicesSelected = invoices;
    if (this.route.snapshot.routeConfig) {
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { tab: tabId === 'account' ? null : tabId, section: invoices ? 'invoices' : null },
        queryParamsHandling: 'merge',
        preserveFragment: true,
      });
    }
    if (focus) this.focusPanel(invoices);
  }

  goToInvoices(): void {
    this.selectTab('bookings', true);
  }

  private focusPanel(invoices = false): void {
    afterNextRender(() => {
      const heading = invoices ? this.invoiceSection()?.nativeElement
        : this.tabPanel()?.nativeElement.querySelector('h2');
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView?.({ block: 'start' });
    }, { injector: this.injector });
  }

  readonly isLoadingProfile = signal(false);
  readonly profileError = signal(false);
  readonly saveProfileError = signal(false);
  private readonly saveProfileButton = viewChild<ElementRef<HTMLButtonElement>>('saveProfileButton');

  loadProfile(): void {
    if (this.isLoadingProfile()) return;
    this.isLoadingProfile.set(true);
    this.profileError.set(false);
    this.profileLoaded.set(false);
    this.guestAccountService
      .getMe()
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: me => {
          this.isLoadingProfile.set(false);
          if (me && me.id === this.user()?.id) this.applyProfile(me);
          else this.profileError.set(true);
        },
        error: () => {
          this.isLoadingProfile.set(false);
          this.profileError.set(true);
          if (!this.currentAvatarUrl()) this.currentAvatarUrl.set(this.user()?.avatarUrl || '');
        },
      });
  }

  private applyProfile(me: GuestMeDto): void {
    this.profileError.set(false);
    this.profileLoaded.set(true);
    this.currentFullName.set(me.fullName);
    this.phoneNumber.set(me.phoneNumber || '');
    this.isEmailVerified.set(me.emailVerified);
    this.avatarUnavailable.set(false);
    this.currentAvatarUrl.set(me.avatarUrl === undefined ? this.user()?.avatarUrl || '' : me.avatarUrl || '');
  }

  resendVerificationEmail(): void {
    if (!this.profileLoaded() || this.isEmailVerified() || this.isSyntheticEmail()) return;
    if (this.isResendingVerification() || typeof this.guestAccountService.resendVerificationEmail !== 'function') {
      return;
    }
    const email = this.user()?.email;
    this.isResendingVerification.set(true);
    this.verificationFeedbackText.set(() => '');

    this.guestAccountService
      .resendVerificationEmail(email)
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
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
    if (this.isSaving() || !this.profileLoaded()) return;
    this.selectTab('account', false, false);
    if (!this.isEditing()) {
      this.editFullName = this.displayName();
      this.originalAvatarUrl = this.currentAvatarUrl().trim();
      this.editAvatarUrl = this.originalAvatarUrl;
      this.previewUnavailable.set(this.avatarUnavailable());
      this.isEditing.set(true);
    }
    afterNextRender(() => {
      const input = this.nameInput()?.nativeElement;
      input?.focus({ preventScroll: true });
      input?.scrollIntoView?.({ block: 'center' });
    }, { injector: this.injector });
  }

  cancelEditing(): void {
    if (this.isSaving()) return;
    this.isEditing.set(false);
    this.saveProfileError.set(false);
    this.editFullName = '';
    this.originalAvatarUrl = '';
    this.clearAvatarUrl();
    if (this.activeTab() === 'account') {
      afterNextRender(() => this.editButton()?.nativeElement.focus(), { injector: this.injector });
    }
  }

  get nameError(): string {
    const name = this.editFullName.trim();
    if (name.length < 2 || name.length > 100) {
      return this.i18n.pick('Nhập họ và tên từ 2 đến 100 ký tự.', 'Enter a full name of 2 to 100 characters.');
    }
    if (!guestDisplayName(name) || !/\p{L}/u.test(name)) {
      return this.i18n.pick('Nhập họ và tên có chữ cái thay cho số điện thoại.', 'Enter your name using letters instead of a phone number.');
    }
    return '';
  }

  get invalidName(): boolean {
    return !!this.nameError;
  }

  get avatarMalformed(): boolean {
    const url = this.editAvatarUrl.trim();
    if (!url) return false;
    if (url.length > 1000 || !/^https?:\/\/[^/?#]/i.test(url) || /[\s\\]/.test(url)) return true;
    try {
      const parsed = new URL(url);
      return !parsed.hostname || !!parsed.username || !!parsed.password;
    } catch {
      return true;
    }
  }

  get invalidAvatar(): boolean {
    // An unchanged legacy photo is omitted from the update, even if its URL is no longer accepted.
    return this.editAvatarUrl.trim() !== this.originalAvatarUrl && this.avatarMalformed;
  }

  saveProfile(): void {
    if (this.isSaving() || this.isLoadingProfile() || !this.isEditing() || this.invalidName || this.invalidAvatar) return;
    const trimmed = this.editFullName.trim();
    const avatar = this.editAvatarUrl.trim();
    // PATCH treats null as unchanged and an empty string as explicit removal.
    const avatarToSave = avatar === this.originalAvatarUrl ? null : avatar;
    this.saveProfileError.set(false);
    this.isSaving.set(true);
    this.guestAccountService
      .updateMe(trimmed, avatarToSave)
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated: GuestMeDto) => {
          this.isSaving.set(false);
          this.cancelEditing();
          this.applyProfile(updated);
          this.auth.updateCurrentUser({ fullName: updated.fullName, avatarUrl: updated.avatarUrl });
          this.alert.success(this.i18n.pick('Hồ sơ cá nhân và ảnh đại diện đã được cập nhật thành công.', 'Your profile and photo have been updated.'));
        },
        error: () => {
          this.isSaving.set(false);
          this.saveProfileError.set(true);
          afterNextRender(() => {
            const button = this.saveProfileButton()?.nativeElement;
            if (button && button.ownerDocument.activeElement === button.ownerDocument.body) button.focus();
          }, { injector: this.injector });
        },
      });
  }

  viewAllBookings(): void {
    this.selectTab('bookings');
    if (this.bookingsError() || this.bookingList.search() || this.bookingList.sortBy() || this.bookingList.page() !== 1) {
      this.bookingList.setSearch('');
      this.bookingList.setSort(null);
      this.loadBookings();
    }
  }

  loadBookings(page = this.bookingList.page(), size = this.bookingList.pageSize(), focus = false): void {
    this.bookingList.page.set(page);
    this.bookingList.pageSize.set(size);
    const options = this.bookingList.options();
    this.isLoadingBookings.set(true);
    this.bookingsError.set(false);
    if (focus && this.activeTab() === 'bookings') this.focusPanel();
    this.bookingList.latest(this.guestAccountService.getBookings(page, size, options))
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          this.isLoadingBookings.set(false);
          if (!result || !Array.isArray(result.items) || !Number.isInteger(result.totalCount)) {
            this.bookingsError.set(true);
            return;
          }
          if (page > 1 && !result.items.length) {
            this.loadBookings(1, size);
            return;
          }
          this.bookingPage.set(result);
          this.bookingList.page.set(result.page);
          this.bookingList.pageSize.set(result.pageSize);
          if (!options.search) {
            this.accountBookingCount.set(result.totalCount);
            if (page === 1 && !options.sortBy) this.recentStay.set(result.items[0] ?? null);
          }
          if (this.invoicesSelected && this.activeTab() === 'bookings') this.focusPanel(true);
        },
        error: () => {
          this.isLoadingBookings.set(false);
          this.bookingsError.set(true);
        },
      });
  }

  retryBookings(): void {
    this.loadBookings(this.bookingList.page(), this.bookingList.pageSize(), true);
  }

  readonly isLoadingLoyalty = signal(false);
  readonly loyaltyError = signal(false);
  readonly ledgerError = signal(false);
  readonly invoicesError = signal(false);
  readonly vatSaveError = signal(false);
  private ledgerRead?: Subscription;

  // The loyalty endpoints also return UTC in dd/MM/yyyy HH:mm without an offset.
  // Convert explicitly before rendering in the business timezone, never parse it as MM/dd.
  guestActivityDate(value: string): string {
    const legacy = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2})$/.exec(value);
    const iso = legacy ? legacy[3] + '-' + legacy[2] + '-' + legacy[1] + 'T' + legacy[4] + ':00Z' : value;
    return iso && /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(iso) && Number.isFinite(Date.parse(iso)) ? iso : '';
  }

  private guestActivityTime(value: string): number | null {
    const iso = this.guestActivityDate(value);
    return iso ? Date.parse(iso) : null;
  }

  loadLoyalty(includeHistory = true): void {
    const userId = this.user()?.id;
    if (!userId || !this.isGuest() || this.isLoadingLoyalty()) return;
    this.isLoadingLoyalty.set(true);
    this.loyaltyError.set(false);
    this.guestAccountService.getLoyaltyProfile()
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          if (this.user()?.id !== userId) return;
          this.isLoadingLoyalty.set(false);
          if (!data || data.userId !== userId || !Array.isArray(data.memberships) || !Number.isFinite(data.totalPoints)) {
            this.loyaltyError.set(true);
            return;
          }
          // A refresh after enrollment must not overwrite the billing form on another tab.
          if (!this.loyaltyData()) {
            this.vatCompanyName = data.companyName ?? '';
            this.vatTaxCode = data.companyTaxCode ?? '';
            this.vatAddress = data.companyAddress ?? '';
          }
          this.loyaltyData.set(data);
        },
        error: () => {
          if (this.user()?.id !== userId) return;
          this.isLoadingLoyalty.set(false);
          this.loyaltyError.set(true);
        },
      });
    if (includeHistory) this.loadLoyaltyLedger();
  }

  loadLoyaltyLedger(): void {
    const userId = this.user()?.id;
    if (!userId || !this.isGuest()) return;
    this.ledgerRead?.unsubscribe();
    this.isLoadingLedger.set(true);
    this.ledgerError.set(false);
    this.ledgerRead = this.guestAccountService.getLoyaltyLedger(this.ledgerFilter() || undefined)
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: items => {
          if (this.user()?.id !== userId) return;
          this.isLoadingLedger.set(false);
          if (Array.isArray(items)) this.loyaltyLedger.set(items);
          else this.ledgerError.set(true);
        },
        error: () => {
          if (this.user()?.id !== userId) return;
          this.isLoadingLedger.set(false);
          this.ledgerError.set(true);
        },
      });
  }

  filterLedger(filterType: string): void {
    if (this.ledgerFilter() !== filterType) {
      this.ledgerFilter.set(filterType);
      this.loyaltyLedger.set([]);
    } else if (this.isLoadingLedger()) {
      return;
    }
    this.loadLoyaltyLedger();
  }

  loadInvoices(): void {
    const userId = this.user()?.id;
    if (!userId || !this.isGuest() || this.isLoadingInvoices()) return;
    this.isLoadingInvoices.set(true);
    this.invoicesError.set(false);
    this.guestAccountService.getInvoices()
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: items => {
          if (this.user()?.id !== userId) return;
          this.isLoadingInvoices.set(false);
          if (Array.isArray(items)) this.invoices.set(items);
          else this.invoicesError.set(true);
        },
        error: () => {
          if (this.user()?.id !== userId) return;
          this.isLoadingInvoices.set(false);
          this.invoicesError.set(true);
        },
      });
  }

  saveVatProfile(): void {
    const userId = this.user()?.id;
    if (!userId || !this.isGuest() || this.loyaltyData()?.userId !== userId || this.isSavingVat()) return;
    this.isSavingVat.set(true);
    this.vatSaveError.set(false);
    const details = {
      companyName: this.vatCompanyName.trim() || null,
      companyTaxCode: this.vatTaxCode.trim() || null,
      companyAddress: this.vatAddress.trim() || null,
    };
    this.guestAccountService.updateVatProfile(details)
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: saved => {
          if (this.user()?.id !== userId) return;
          this.isSavingVat.set(false);
          if (!saved) {
            this.vatSaveError.set(true);
            return;
          }
          this.loyaltyData.update(profile => profile ? { ...profile, ...details } : null);
          this.alert.success(this.i18n.pick('Đã lưu thông tin xuất hóa đơn.', 'Invoice details saved.'));
        },
        error: () => {
          if (this.user()?.id !== userId) return;
          this.isSavingVat.set(false);
          this.vatSaveError.set(true);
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
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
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
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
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
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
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
        .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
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
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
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
      .pipe(takeUntil(this.sessionEnded), takeUntilDestroyed(this.destroyRef))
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
    this.auth.logout();
  }

  private resetAccount(): void {
    this.activeTab.set('account');
    this.invoicesSelected = false;
    this.isLoadingProfile.set(false);
    this.isLoadingBookings.set(false);
    this.isLoadingInvoices.set(false);
    this.isLoadingLoyalty.set(false);
    this.isLoadingLedger.set(false);
    this.isLoadingSocialAccounts.set(false);
    this.isSaving.set(false);
    this.isSavingVat.set(false);
    this.isResendingVerification.set(false);
    this.showPhoneOtpModal.set(false);
    this.profileError.set(false);
    this.saveProfileError.set(false);
    this.vatSaveError.set(false);
    this.ledgerFilter.set('');
    this.isEditing.set(false);
    this.editFullName = '';
    this.originalAvatarUrl = '';
    this.clearAvatarUrl();
    this.avatarUnavailable.set(false);
    this.currentFullName.set('');
    this.currentAvatarUrl.set('');
    this.phoneNumber.set('');
    this.isEmailVerified.set(false);
    this.profileLoaded.set(false);
    this.verificationFeedbackText.set(() => '');
    this.bookingList.reset();
    this.invoiceList.reset();
    this.ledgerList.reset();
    this.accountBookingCount.set(null);
    this.bookingPage.set(null);
    this.recentStay.set(null);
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
  }
}
