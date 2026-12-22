import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, OnDestroy, OnInit, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of, switchMap } from 'rxjs';
import { LIVE_CHANNEL_SENDER_ID, PublicBookingService } from '../../core/services/public-booking.service';
import { AlertService } from '../../core/services/alert.service';
import { CalculatePublicQuoteRequest, CreateGuestHoldRequest, GuestBookingDetailDto, GuestHoldDto, PublicPropertyDto, PublicQuoteDto } from '../../core/models/public-booking.model';
import { PublicStayContext, publicStayInterval, readPublicStay } from '../../core/models/public-stay-context';
import { FormFieldComponent, FormControlDirective } from '../../shared/components/form-field/form-field.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { PhoneOtpModalComponent } from '../auth/phone-otp-modal/phone-otp-modal.component';
import { AuthService } from '../../core/services/auth.service';
import { GuestAccountService } from '../../core/services/guest-account.service';
import { GuestLoyaltyMembershipDto, GuestMeDto } from '../../core/models/guest-account.model';
import { UserDto } from '../../core/models/auth.model';
import { HasUnsavedChanges } from '../../core/guards/unsaved-changes.guard';
import { environment } from '../../../environments/environment';
import { formatBreakdownDescription } from './public-booking-display.util';
import {
  SUPPORTED_PHONE_DIAL_CODES,
  findPhoneDialCodeOption,
  formatLocalPhoneForDisplay,
  matchDialCodeFromE164,
} from '../../core/constants/phone-dial-codes.constant';

type UserDtoWithVerification = UserDto & {
  isPhoneVerified?: boolean;
  isEmailVerified?: boolean;
};

export interface HoldErrorState {
  title: string;
  message: string;
  type: 'network' | 'server' | 'business' | 'expired';
  isRetryable: boolean;
  note?: string;
}

type QuoteWithPromo = PublicQuoteDto;

@Component({
  selector: 'app-booking-hold-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FormFieldComponent, FormControlDirective, PhoneOtpModalComponent, EmptyStateComponent, VndCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host ::ng-deep app-empty-state > div {
        padding-bottom: 1.25rem;
      }
      :host ::ng-deep app-empty-state h3 {
        text-wrap: balance;
      }
      :host ::ng-deep app-empty-state p {
        text-wrap: pretty;
      }
    `,
  ],
  template: `
    <div class="bg-[var(--surface-canvas)] min-h-screen py-8 px-4 sm:px-6 lg:px-8 relative text-[var(--text-primary)]">
      <!-- TOAST THÔNG BÁO HỆ THỐNG (LUXESTAY TOAST — VỊ TRÍ GÓC DƯỚI KHÔNG CHE HEADER/NAV) -->
      @if (toast(); as t) {
        @if (!(t.type === 'error' && holdError())) {
        <aside
          role="status"
          aria-live="polite"
          class="fixed bottom-20 right-4 sm:right-6 z-50 max-w-sm w-[calc(100vw-2rem)] sm:w-96 pointer-events-auto transition-all duration-300 animate-in fade-in slide-in-from-bottom-3"
        >
          <div
            class="flex items-start gap-3 p-4 rounded-2xl bg-[var(--surface-card)] backdrop-blur-md border shadow-lg sm:shadow-xl transition-all text-[var(--text-primary)]"
            [ngClass]="{
              'border-[var(--status-danger-border)]': t.type === 'error',
              'border-[var(--status-warning-border)]': t.type === 'warning',
              'border-[var(--border-subtle)]': t.type === 'info'
            }"
          >
            <div
              class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-sm shadow-2xs border"
              [ngClass]="{
                'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[var(--status-danger-border)]': t.type === 'error',
                'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[var(--status-warning-border)]': t.type === 'warning',
                'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-[var(--status-success-border)]': t.type === 'info'
              }"
            >
              <i
                class="pi"
                [ngClass]="{
                  'pi-exclamation-circle': t.type === 'error',
                  'pi-exclamation-triangle': t.type === 'warning',
                  'pi-info-circle': t.type === 'info'
                }"
                aria-hidden="true"
              ></i>
            </div>

            <div class="flex-1 min-w-0 pr-1">
              <h4
                class="text-xs font-bold tracking-wider uppercase"
                [ngClass]="{
                  'text-[var(--status-danger-fg)]': t.type === 'error',
                  'text-[var(--status-warning-fg)]': t.type === 'warning',
                  'text-[var(--text-primary)]': t.type === 'info'
                }"
              >
                {{ t.title }}
              </h4>
              <p class="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                {{ t.message }}
              </p>
            </div>

            <button
              type="button"
              (click)="dismissToast()"
              class="min-h-11 min-w-11 inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] p-2 -mr-2 -mt-2 rounded-lg transition-colors cursor-pointer shrink-0"
              title="Đóng thông báo"
              aria-label="Đóng thông báo"
            >
              <i class="pi pi-times text-xs" aria-hidden="true"></i>
            </button>
          </div>
        </aside>
        }
      }

      <main class="max-w-5xl mx-auto space-y-6">
        <!-- Navigation Breadcrumb -->
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <a
            data-testid="hold-back-link"
            [routerLink]="propertySlug() ? ['/booking/properties', propertySlug()] : ['/booking/explore']"
            [queryParams]="stayQueryParams()"
            class="min-h-11 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)] transition-colors bg-[var(--surface-card)] px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] shadow-2xs"
          >
            <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
            <span>{{ propertySlug() ? 'Quay lại chọn hạng phòng' : 'Quay lại danh sách chỗ nghỉ' }}</span>
          </a>
          <span class="text-xs text-[var(--text-muted)] font-medium flex items-center gap-1.5">
            <i class="pi pi-shield text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
            <span>Thủ tục giữ phòng được mã hóa và bảo vệ an toàn</span>
          </span>
        </div>

        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
            {{ booking() ? 'Giữ phòng thành công!' : 'Kiểm Tra & Xác Nhận Giữ Chỗ' }}
          </h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)] mt-1 text-pretty">
            {{ booking()
                ? 'Thông tin giữ chỗ tạm thời của bạn đã được ghi nhận. Vui lòng hoàn tất bước tiếp theo trước khi thời hạn giữ chỗ kết thúc.'
                : 'Xác nhận thông tin lưu trú, nhập thông tin liên lạc để hệ thống cấp mã giữ\u00a0phòng.' }}
          </p>
        </div>

        @if (hasRequiredBookingSelection() && error() && !holdError()) {
          <div role="alert" class="p-4 bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] rounded-2xl flex items-start justify-between gap-3 shadow-2xs">
            <div class="flex items-start gap-3">
              <i class="pi pi-exclamation-triangle text-lg shrink-0 mt-0.5" aria-hidden="true"></i>
              <div>
                <span class="font-bold text-xs uppercase tracking-wider block">Thông báo từ hệ thống</span>
                <p class="text-xs sm:text-sm mt-0.5 leading-relaxed">{{ error() }}</p>
              </div>
            </div>
            <button
              type="button"
              (click)="error.set('')"
              class="min-h-11 min-w-11 inline-flex items-center justify-center text-[var(--status-danger-fg)] hover:opacity-80 p-2 -mr-2 -mt-2 rounded-lg transition-colors cursor-pointer shrink-0"
              title="Đóng thông báo"
              aria-label="Đóng thông báo"
            >
              <i class="pi pi-times text-xs" aria-hidden="true"></i>
            </button>
          </div>
        }

        @if (hasRequiredBookingSelection() && !booking() && loading() && (!quote() || activeRouteToken)) {
          <div role="status" class="bg-[var(--surface-card)] rounded-2xl p-8 border border-[var(--border-subtle)] text-center flex flex-col items-center justify-center gap-3">
            <i class="pi pi-spin pi-spinner text-2xl text-[var(--brand-primary)]" aria-hidden="true"></i>
            <p class="text-sm font-medium text-[var(--text-secondary)]">
              {{ activeRouteToken ? 'Đang tải thông tin giữ phòng…' : 'Đang đối soát giá và tình trạng phòng thời gian thực…' }}
            </p>
          </div>
        }

        @if (booking(); as detail) {
          <!-- VOUCHER THÀNH CÔNG SAU KHI TẠO GIỮ PHÒNG -->
          <section class="bg-[var(--surface-card)] rounded-3xl p-6 sm:p-8 border border-[var(--border-strong)] shadow-md space-y-6">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[var(--border-subtle)] gap-3">
              <div class="flex items-center gap-3">
                <div class="w-12 h-12 rounded-2xl bg-[var(--status-success-bg)] text-[var(--status-success-fg)] flex items-center justify-center text-xl shrink-0 border border-[var(--status-success-border)]">
                  <i class="pi pi-check-circle" aria-hidden="true"></i>
                </div>
                <div>
                  <div class="text-xs font-bold uppercase tracking-wider text-[var(--status-success-fg)]">Đã giữ phòng tạm thời</div>
                  <h2 class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">{{ detail.propertyName }}</h2>
                </div>
              </div>

              <div class="text-left sm:text-right space-y-1">
                <span
                  class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
                  [ngClass]="statusBadgeClass(detail.status)"
                >
                  <i class="pi pi-tag text-xs" aria-hidden="true"></i> {{ statusLabel(detail.status) }}
                </span>
                @if (detail.status === 'PendingPayment') {
                  <p class="text-xs text-[var(--status-warning-fg)] font-medium">
                    Phòng đang được giữ tạm thời, chưa xác nhận thanh toán
                  </p>
                }
              </div>
            </div>

            <!-- BANNER THỜI HẠN GIỮ PHÒNG NỔI BẬT -->
            @if (!isHoldExpired() && detail.holdExpiresAtUtc) {
              <div class="p-4 sm:p-5 rounded-2xl bg-[var(--status-warning-bg)] border-2 border-[var(--status-warning-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div class="flex items-start sm:items-center gap-3.5">
                  <div class="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center text-xl shrink-0 shadow-xs">
                    <i class="pi pi-clock" aria-hidden="true"></i>
                  </div>
                  <div>
                    <div class="flex items-center gap-2 flex-wrap">
                      <div class="text-xs font-bold uppercase tracking-wider text-[var(--status-warning-fg)]">Thời hạn giữ phòng</div>
                      @if (isExpiringSoon()) {
                        <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)] animate-pulse motion-reduce:animate-none">
                          <i class="pi pi-exclamation-triangle text-xs" aria-hidden="true"></i> Sắp hết hạn
                        </span>
                      }
                      @if (isHoldExtended() && !isHoldExpired()) {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                          <i class="pi pi-history text-xs" aria-hidden="true"></i> Đã gia hạn (+5 phút)
                        </span>
                      }
                    </div>
                    <p class="text-xs sm:text-sm text-[var(--text-primary)] font-medium mt-0.5">
                      Vui lòng hoàn tất thanh toán cọc trước khi thời hạn giữ phòng kết thúc.
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-3 shrink-0 self-start sm:self-center">
                  <div class="text-left sm:text-right">
                    <div class="font-sans text-2xl sm:text-3xl font-black text-[var(--status-warning-fg)] tracking-tight tabular-nums">
                      {{ formattedTimeRemaining() }}
                    </div>
                    <div class="text-xs text-[var(--text-secondary)] tabular-nums">
                      Hết hạn lúc: {{ detail.holdExpiresAtUtc | date:'HH:mm:ss dd/MM':'+0700' }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- CẢNH BÁO SẮP HẾT HẠN & NÚT GIA HẠN THÊM 5 PHÚT -->
              @if (isExpiringSoon()) {
                <div
                  role="alert"
                  class="w-full p-4 rounded-2xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-[var(--surface-card)] text-[var(--status-danger-fg)] flex items-center justify-center shrink-0">
                      <i class="pi pi-exclamation-triangle text-base" aria-hidden="true"></i>
                    </div>
                    <div>
                      <div class="text-xs font-bold uppercase tracking-wider">Cảnh báo sắp hết hạn</div>
                      <p class="text-xs sm:text-sm font-semibold mt-0.5 leading-snug">
                        Thời gian giữ phòng sắp hết. Bạn có thể gia hạn thêm 5 phút (tối đa 1 lần) để hoàn tất thủ tục.
                      </p>
                    </div>
                  </div>

                  <div class="shrink-0 flex items-center gap-2 self-start sm:self-center">
                    @if (canExtendHold()) {
                      <button
                        type="button"
                        (click)="extendHold()"
                        [disabled]="isExtendingHold()"
                        class="min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs sm:text-sm shadow-xs transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
                      >
                        @if (isExtendingHold()) {
                          <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                          <span>Đang gia hạn...</span>
                        } @else {
                          <i class="pi pi-plus-circle text-xs" aria-hidden="true"></i>
                          <span>Gia hạn thêm 5 phút</span>
                        }
                      </button>
                    } @else if (isHoldExtended()) {
                      <span class="text-xs font-bold text-[var(--brand-primary)] bg-[var(--surface-card)] px-3 py-1.5 rounded-xl border border-[var(--border-subtle)]">
                        <i class="pi pi-check text-xs mr-1" aria-hidden="true"></i>Đã sử dụng 1/1 lượt gia hạn
                      </span>
                    }
                  </div>
                </div>
              }

              @if (extendHoldError()) {
                <div role="alert" class="w-full p-3.5 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] text-xs font-semibold flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <i class="pi pi-exclamation-circle shrink-0" aria-hidden="true"></i>
                    <span>{{ extendHoldError() }}</span>
                  </div>
                  <button type="button" (click)="extendHoldError.set('')" class="min-h-11 min-w-11 flex items-center justify-center hover:opacity-80 p-1 rounded cursor-pointer" aria-label="Đóng thông báo lỗi gia hạn">
                    <i class="pi pi-times text-xs" aria-hidden="true"></i>
                  </button>
                </div>
              }
            }

            <!-- PROMINENT ONE-TAP SEPAY VIETQR CTA PANEL -->
            @if (isHoldExpired()) {
              <div role="status" class="p-4 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] text-xs font-semibold flex items-center gap-2">
                <i class="pi pi-times-circle text-base shrink-0" aria-hidden="true"></i>
                <span>Giữ phòng đã hết hạn. Vui lòng quay lại tìm kiếm và đặt phòng mới.</span>
              </div>
              <div class="flex justify-end">
                <a
                  routerLink="/booking"
                  class="min-h-12 w-full sm:w-auto px-6 py-3 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <i class="pi pi-search text-xs" aria-hidden="true"></i>
                  <span>Tìm phòng mới</span>
                </a>
              </div>
            } @else {
              <div
                data-testid="post-hold-vietqr-cta"
                class="p-5 rounded-2xl bg-[var(--status-success-bg)] border-2 border-[var(--brand-primary)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div class="space-y-1">
                  <div class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--status-success-fg)]">
                    <i class="pi pi-qrcode text-sm" aria-hidden="true"></i>
                    <span>{{ paymentScope() === 'full' ? 'Bước cuối: Thanh toán 100% SePay VietQR 24/7' : 'Bước cuối: Thanh toán cọc SePay VietQR 24/7' }}</span>
                  </div>
                  <p class="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                    @if (paymentScope() === 'full') {
                      Cần thanh toán {{ (detail.remainingBalance || detail.totalAmount) | vndCurrency }} để xác nhận phòng ngay (tự động sau 2–5 giây)
                    } @else {
                      Cần đặt cọc {{ detail.depositRequired | vndCurrency }} để xác nhận phòng ngay (tự động sau 2–5 giây)
                    }
                  </p>
                  <p class="text-xs text-[var(--text-secondary)] text-pretty">
                    Nếu hết thời hạn giữ phòng 15&nbsp;phút trước khi chuyển khoản, vui lòng đặt lại trước khi thanh toán (nếu đã lỡ chuyển sau khi hết hạn, liên hệ Hotline&nbsp;1900&nbsp;6868 để được đối soát hoàn&nbsp;tiền).
                  </p>
                </div>
                <a
                  [routerLink]="['/booking/status', detail.lookupToken]"
                  [queryParams]="{ paymentMethod: selectedPaymentMethod, paymentScope: paymentScope() }"
                  class="min-h-12 w-full sm:w-auto px-6 py-3 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-sm shadow-md transition-all inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <i class="pi pi-qrcode text-sm" aria-hidden="true"></i>
                  <span>{{ paymentMethodActionLabel() }}</span>
                  <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                </a>
              </div>
            }

            <!-- Mã tra cứu & Hướng dẫn sao chép an toàn -->
            <div class="p-4 sm:p-5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-strong)] space-y-2.5">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div class="flex items-center gap-2">
                  <i class="pi pi-key text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                  <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">Mã tra cứu bảo mật</span>
                </div>
                @if (isCopied()) {
                  <span class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-success-fg)] bg-[var(--status-success-bg)] border border-[var(--status-success-border)] px-2 py-0.5 rounded-lg">
                    <i class="pi pi-check text-xs" aria-hidden="true"></i> Đã sao chép vào bộ nhớ tạm!
                  </span>
                }
              </div>

              <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div class="flex-1 min-w-0 bg-[var(--surface-card)] px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] shadow-2xs">
                  <span class="font-mono text-xs sm:text-sm font-bold text-[var(--text-primary)] break-all select-all block leading-relaxed">
                    {{ detail.lookupToken }}
                  </span>
                </div>
                <button
                  type="button"
                  (click)="copyToken(detail.lookupToken)"
                  class="min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs sm:text-sm shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  title="Sao chép mã tra cứu"
                  aria-label="Sao chép mã tra cứu"
                >
                  <i class="pi" [class.pi-copy]="!isCopied()" [class.pi-check]="isCopied()" aria-hidden="true"></i>
                  <span>{{ isCopied() ? 'Đã sao chép' : 'Sao chép mã' }}</span>
                </button>
              </div>

              <p class="text-xs text-[var(--text-muted)] leading-relaxed">
                Mã tra cứu dùng để mở lại đơn đặt phòng và hoàn tất thanh toán. Vui lòng lưu lại và bảo mật mã này.
              </p>
            </div>

            <!-- Lưới chi tiết đặt phòng -->
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-strong)]">
              <div>
                <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">Hạng phòng</span>
                <span class="text-sm font-bold text-[var(--text-primary)]">{{ detail.roomTypeName }}</span>
              </div>
              <div>
                <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">Số lượng khách</span>
                <span class="text-sm font-bold text-[var(--text-primary)] tabular-nums">{{ detail.numberOfGuests }} khách</span>
              </div>
              <div class="sm:col-span-2">
                <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">Thời gian lưu trú</span>
                <span class="text-xs sm:text-sm font-bold text-[var(--brand-primary)] tabular-nums inline-flex items-center gap-1.5 flex-wrap">
                  <span>{{ detail.startAtUtc | date:'dd/MM/yyyy HH:mm':'+0700' }}</span>
                  <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                  <span>{{ detail.endAtUtc | date:'dd/MM/yyyy HH:mm':'+0700' }}</span>
                </span>
              </div>
            </div>

            <!-- Tổng tiền & Cọc yêu cầu -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between p-5 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-strong)] gap-4">
              <div>
                <div class="text-xs text-[var(--text-secondary)] font-medium">Tổng tiền lưu trú dự tính</div>
                <div class="text-2xl sm:text-3xl font-sans font-bold tracking-tight text-[var(--text-primary)] tabular-nums">{{ detail.totalAmount | vndCurrency }}</div>
                @if (detail.promoCode) {
                  <div class="mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)] text-xs font-semibold tabular-nums">
                    <i class="pi pi-ticket text-xs" aria-hidden="true"></i>
                    <span>Mã {{ detail.promoCode }} (Giảm {{ (detail.promoDiscountAmount ?? 0) | vndCurrency }})</span>
                  </div>
                }
              </div>
              <div class="sm:text-right">
                <div class="text-xs text-[var(--text-secondary)] font-semibold uppercase tracking-wide">
                  {{ paymentScope() === 'full' ? 'Mức thanh toán đã chọn (100%)' : 'Đặt cọc yêu cầu theo quy định' }}
                </div>
                <div class="text-xl font-sans font-bold text-[var(--brand-primary)] tabular-nums">
                  {{ (paymentScope() === 'full' ? (detail.remainingBalance || detail.totalAmount) : detail.depositRequired) | vndCurrency }}
                </div>
              </div>
            </div>
          </section>
        } @else if (!hasRequiredBookingSelection()) {
          <!-- TRẠNG THÁI CHƯA CHỌN CƠ SỞ & HẠNG PHÒNG (F5 EMPTY STATE GATE) -->
          <section
            data-testid="hold-empty-selection-state"
            class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)]"
          >
            <h2 class="sr-only">Hướng dẫn chọn phòng trước khi giữ chỗ</h2>
            <app-empty-state
              icon="pi-building"
              title="Chưa chọn hạng phòng để giữ chỗ"
              description="Vui lòng chọn cơ sở lưu trú và hạng phòng trước khi nhập thông tin đặt phòng, hoặc tra cứu đơn đã đặt bằng mã tra cứu."
              actionLabel="Tìm chỗ nghỉ ngay"
              actionIcon="pi pi-search"
              (actionClick)="navigateToExplore()"
            />
            <div class="pb-10 px-4 flex justify-center">
              <a
                routerLink="/booking/lookup"
                data-testid="hold-empty-lookup-link"
                class="min-h-11 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <i class="pi pi-ticket text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                <span>Tra cứu đơn đã đặt</span>
              </a>
            </div>
          </section>
        } @else {
          <!-- FORM CHECKOUT & TÓM TẮT ĐƠN ĐẶT PHÒNG -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <!-- Cột Trái: Thông tin Người nhận phòng (7 cột) -->
            <form
              (ngSubmit)="confirmBooking()"
              [attr.aria-busy]="isSubmitting()"
              class="lg:col-span-7 bg-[var(--surface-card)] rounded-3xl p-6 sm:p-8 border border-[var(--border-strong)] shadow-md space-y-6"
            >
              <div class="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
                <div class="w-8 h-8 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success-fg)] flex items-center justify-center font-bold text-sm">
                  <i class="pi pi-user" aria-hidden="true"></i>
                </div>
                <div>
                  <h2 class="font-display text-lg font-bold text-[var(--text-primary)]">Thông tin Khách nhận phòng</h2>
                  <p class="text-xs text-[var(--text-muted)] text-pretty">Dùng để cấp mã giữ phòng và liên hệ xác&nbsp;nhận</p>
                </div>
              </div>

              <div
                data-testid="hold-two-step-banner"
                class="p-3.5 rounded-2xl bg-[var(--brand-primary-50)] text-xs text-[var(--text-primary)] flex items-center gap-2.5"
              >
                <i
                  class="pi text-[var(--brand-primary)] text-sm shrink-0"
                  [ngClass]="hasVerifiedAccountPhone() ? 'pi-verified' : 'pi-list-check'"
                  aria-hidden="true"
                ></i>
                <p class="font-semibold leading-relaxed text-pretty">
                  @if (hasVerifiedAccountPhone()) {
                    Bước 1: Kiểm tra thông tin &amp; nhấn xác nhận (đã xác thực SĐT) → Bước 2: Nhận mã VietQR giữ phòng 15&nbsp;phút
                  } @else {
                    Bước 1: Nhập thông tin &amp; xác thực SĐT (OTP) → Bước 2: Nhận mã VietQR giữ phòng 15&nbsp;phút
                  }
                </p>
              </div>

              @if (!isLoggedIn()) {
                <div
                  data-testid="hold-guest-signin-callout"
                  class="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div class="flex items-start gap-2.5 min-w-0">
                    <div class="w-8 h-8 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                      <i class="pi pi-user text-xs" aria-hidden="true"></i>
                    </div>
                    <div class="min-w-0">
                      <p class="text-xs font-bold text-[var(--text-primary)]">Đã có tài khoản LuxeStay?</p>
                      <p class="text-xs text-[var(--text-secondary)] mt-0.5 text-pretty">
                        Đăng nhập để tự động điền hồ sơ, dùng điểm thưởng và bỏ qua bước SMS&nbsp;OTP.
                      </p>
                    </div>
                  </div>
                  <a
                    routerLink="/auth/login"
                    [queryParams]="{ portal: 'guest', returnUrl: currentHoldReturnUrl() }"
                    class="min-h-11 px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)] text-[var(--brand-primary)] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
                  >
                    <i class="pi pi-sign-in text-xs" aria-hidden="true"></i>
                    <span>Đăng nhập ngay</span>
                  </a>
                </div>
              }

              @if (isLoggedIn()) {
                <div
                  data-testid="hold-verified-account-card"
                  class="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-strong)] space-y-3"
                >
                  <div class="flex items-start justify-between gap-3 flex-wrap">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <div class="w-9 h-9 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                        <i class="pi pi-id-card text-sm" aria-hidden="true"></i>
                      </div>
                      <div class="min-w-0">
                        <div class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Tài khoản đặt phòng</div>
                        <div class="text-sm font-bold text-[var(--text-primary)] truncate">
                          {{ accountDisplayName() || 'Hội viên LuxeStay' }}
                        </div>
                      </div>
                    </div>

                    @if (hasVerifiedAccountPhone()) {
                      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                        <i class="pi pi-verified text-xs" aria-hidden="true"></i>
                        <span>SĐT đã xác thực</span>
                      </span>
                    } @else {
                      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">
                        <i class="pi pi-exclamation-circle text-xs" aria-hidden="true"></i>
                        <span>Chưa xác thực SĐT</span>
                      </span>
                    }
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div class="p-2.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                      <span class="block text-[var(--text-muted)] font-medium">Số điện thoại tài khoản</span>
                      <span class="font-bold text-[var(--text-primary)] tabular-nums">
                        {{ accountDisplayPhone() || 'Chưa cập nhật SĐT' }}
                      </span>
                    </div>

                    <div class="p-2.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                      <span class="block text-[var(--text-muted)] font-medium">Email nhận xác nhận</span>
                      @if (accountDisplayEmail()) {
                        <span class="font-bold text-[var(--text-primary)] break-all">{{ accountDisplayEmail() }}</span>
                      } @else {
                        <span class="font-semibold text-[var(--status-warning-fg)]">
                          Chưa có email thực — vui lòng nhập email bên dưới
                        </span>
                      }
                    </div>
                  </div>

                  <div class="pt-1 border-t border-[var(--border-subtle)]">
                    <label
                      for="hold-book-for-other"
                      class="min-h-11 inline-flex items-center gap-2.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none"
                    >
                      <input
                        id="hold-book-for-other"
                        data-testid="hold-book-for-other-toggle"
                        type="checkbox"
                        [checked]="bookingForSomeoneElse()"
                        (change)="toggleBookForSomeoneElse($any($event.target).checked)"
                        [disabled]="isSubmitting() || loading()"
                        class="w-4 h-4 rounded border-[var(--border-strong)] text-[var(--brand-primary)] focus:ring-[var(--focus-ring)] cursor-pointer"
                      />
                      <span>Đặt phòng hộ cho người khác</span>
                    </label>
                  </div>
                </div>
              }

              <div class="space-y-4">
                @if (showGuestInputFields()) {
                  <app-form-field
                    #nameField
                    controlId="hold-name"
                    [label]="bookingForSomeoneElse() ? 'Họ và tên khách nhận phòng' : 'Họ và tên người đại diện'"
                    [required]="true"
                    [error]="fieldError('name', nameControl.touched)"
                  >
                    <input
                      [appFormControl]="nameField"
                      name="name"
                      [(ngModel)]="guestName"
                      (ngModelChange)="markUserInputDirty()"
                      #nameControl="ngModel"
                      [disabled]="isSubmitting() || loading()"
                      required
                      autocomplete="name"
                      [placeholder]="bookingForSomeoneElse() ? 'Nhập họ tên người sẽ nhận phòng' : 'Ví dụ: Nguyễn Văn Hoàng'"
                      class="transition-all duration-150"
                      [class.!border-[var(--control-invalid)]]="fieldError('name', nameControl.touched)"
                    />
                  </app-form-field>

                  <app-form-field
                    #phoneField
                    controlId="hold-phone"
                    [label]="bookingForSomeoneElse() ? 'Số điện thoại khách nhận phòng' : 'Số điện thoại nhận tin nhắn & OTP giữ phòng'"
                    [required]="true"
                    [error]="fieldError('phone', phoneControl.touched)"
                  >
                    <div
                      data-testid="hold-phone-compound-wrapper"
                      class="flex rounded-xl border overflow-hidden bg-[var(--control-bg)] transition-all duration-150 focus-within:ring-2"
                      [ngClass]="fieldError('phone', phoneControl.touched)
                        ? 'border-[var(--control-invalid)] focus-within:ring-[var(--control-invalid)] focus-within:border-[var(--control-invalid)]'
                        : 'border-[var(--border-strong)] focus-within:ring-[var(--focus-ring)] focus-within:border-[var(--focus-ring)]'"
                    >
                      <select
                        [ngModel]="selectedCountryCode()"
                        (ngModelChange)="onCountryCodeChange($event)"
                        name="countryCode"
                        aria-label="Chọn mã quốc gia"
                        class="w-28 sm:w-32 min-h-11 bg-[var(--control-bg)] border-r border-[var(--border-subtle)] px-2.5 py-2 text-xs font-bold text-[var(--text-primary)] outline-none cursor-pointer transition-colors shrink-0"
                      >
                        <optgroup label="Phổ biến">
                          @for (country of popularCountryCodes; track country.dialCode) {
                            <option [value]="country.dialCode" [title]="country.fullNameLabel" [attr.aria-label]="country.fullNameLabel">{{ country.compactLabel }}</option>
                          }
                        </optgroup>
                        <optgroup label="Quốc gia khác">
                          @for (country of otherCountryCodes; track country.dialCode) {
                            <option [value]="country.dialCode" [title]="country.fullNameLabel" [attr.aria-label]="country.fullNameLabel">{{ country.compactLabel }}</option>
                          }
                        </optgroup>
                      </select>
                      <input
                        [appFormControl]="phoneField"
                        id="hold-phone"
                        name="phone"
                        [(ngModel)]="guestPhone"
                        (ngModelChange)="markUserInputDirty()"
                        (blur)="onPhoneInputBlur()"
                        #phoneControl="ngModel"
                        [disabled]="isSubmitting() || loading()"
                        required
                        type="tel"
                        inputmode="tel"
                        maxlength="20"
                        autocomplete="tel"
                        [placeholder]="phonePlaceholder()"
                        class="w-full min-h-11 px-3 py-2 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:opacity-100 outline-none !border-0 !rounded-none !bg-transparent !shadow-none focus:!ring-0 focus:!shadow-none focus-visible:!outline-none"
                      />
                    </div>
                    @if (isPhoneOtpVerified() || isAccountPhoneVerified()) {
                      <div class="flex items-center gap-1.5 text-xs text-[var(--status-success-fg)] font-semibold mt-1.5">
                        <i class="pi pi-check-circle text-xs" aria-hidden="true"></i>
                        <span>
                          @if (bookingForSomeoneElse() && isAccountPhoneVerified()) {
                            Tài khoản của bạn đã xác thực SĐT — đặt phòng hộ không cần xác thực SMS OTP lại
                          } @else if (isPhoneOtpVerified()) {
                            Số điện thoại đã xác thực an toàn qua SMS OTP
                          } @else {
                            Số điện thoại tài khoản đã được xác thực
                          }
                        </span>
                      </div>
                    } @else {
                      <p class="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 mt-1.5 text-pretty">
                        <i class="pi pi-shield text-[var(--brand-primary)] text-xs shrink-0" aria-hidden="true"></i>
                        <span>Mã SMS OTP 6 số sẽ tự động gửi khi bạn bấm tiếp tục giữ&nbsp;phòng</span>
                      </p>
                    }
                  </app-form-field>

                  <app-form-field
                    #emailField
                    controlId="hold-email"
                    [label]="bookingForSomeoneElse() ? 'Email nhận xác nhận cho khách' : 'Email nhận xác nhận đặt chỗ'"
                    [required]="true"
                    [error]="fieldError('email', emailControl.touched)"
                  >
                    <input
                      [appFormControl]="emailField"
                      name="email"
                      [(ngModel)]="guestEmail"
                      (ngModelChange)="markUserInputDirty()"
                      #emailControl="ngModel"
                      [disabled]="isSubmitting() || loading()"
                      required
                      type="email"
                      autocomplete="email"
                      placeholder="hoang.nguyen@example.com"
                      class="transition-all duration-150"
                      [class.!border-[var(--control-invalid)]]="fieldError('email', emailControl.touched)"
                    />
                  </app-form-field>
                }

                <details
                  data-testid="hold-special-requests-details"
                  [open]="specialRequests().trim().length > 0"
                  class="rounded-xl bg-[var(--surface-subtle)] p-3.5 group"
                >
                  <summary class="min-h-11 flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer select-none list-none">
                    <span class="inline-flex items-center gap-2">
                      <i class="pi pi-comment text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                      <span>Yêu cầu đặc biệt <span class="text-[var(--text-muted)] font-normal">(tùy chọn)</span></span>
                    </span>
                    <span class="inline-flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] tabular-nums">
                      <span>{{ specialRequests().length }}/500</span>
                      <i class="pi pi-chevron-down text-xs transition-transform group-open:rotate-180" aria-hidden="true"></i>
                    </span>
                  </summary>
                  <div class="pt-3 space-y-1.5">
                    <label for="hold-special-requests" class="sr-only">Yêu cầu đặc biệt (tùy chọn)</label>
                    <textarea
                      id="hold-special-requests"
                      name="specialRequests"
                      rows="3"
                      maxlength="500"
                      [ngModel]="specialRequests()"
                      (ngModelChange)="specialRequests.set($event); markUserInputDirty()"
                      [disabled]="isSubmitting() || loading()"
                      placeholder="Ví dụ: Nhận phòng trễ sau 21:00, phòng tầng cao yên tĩnh, chuẩn bị thêm gối..."
                      class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--focus-ring)] transition-all resize-y"
                    ></textarea>
                  </div>
                </details>
              </div>

              @if (showVnpay) {
                <section class="space-y-3" aria-labelledby="payment-method-label">
                  <div>
                    <h3 id="payment-method-label" class="text-sm font-bold text-[var(--text-primary)]">Phương thức thanh toán tiền cọc</h3>
                    <p class="text-xs text-[var(--text-muted)] mt-1">Phòng chỉ được xác nhận sau khi hệ thống ghi nhận đủ khoản cọc tự động 24/7.</p>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button type="button" (click)="selectPaymentMethod('VietQR')"
                      [class.ring-2]="selectedPaymentMethod === 'VietQR'" [class.ring-amber-500]="selectedPaymentMethod === 'VietQR'"
                      class="min-h-11 text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 hover:border-amber-400 transition-colors cursor-pointer">
                      <span class="block text-xs font-bold text-[var(--text-primary)]">Chuyển khoản VietQR 24/7 (SePay)</span>
                      <span class="block text-xs text-[var(--text-muted)] mt-1">Tự động xác nhận đặt phòng sau 2–5 giây chuyển khoản.</span>
                    </button>
                    <button type="button" (click)="selectPaymentMethod('VNPay')"
                      [class.ring-2]="selectedPaymentMethod === 'VNPay'" [class.ring-blue-600]="selectedPaymentMethod === 'VNPay'"
                      class="min-h-11 text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 hover:border-blue-400 transition-colors cursor-pointer">
                      <span class="block text-xs font-bold text-[var(--text-primary)]">Thẻ / VNPay-QR</span>
                      <span class="block text-xs text-[var(--text-muted)] mt-1">Thanh toán cọc qua VNPay Sandbox.</span>
                    </button>
                  </div>
                </section>
              }

              @if (quote() && effectiveDepositRequired() > 0 && effectiveDepositRequired() < quoteTotal() && selectedPaymentMethod !== 'PayAtHotel') {
                <fieldset
                  data-testid="hold-payment-scope-selector"
                  class="space-y-2.5"
                >
                  <legend class="text-sm font-bold text-[var(--text-primary)]">
                    Mức thanh toán ngay qua VietQR
                  </legend>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label
                      data-testid="hold-payment-scope-deposit"
                      (click)="selectPaymentScope('deposit')"
                      class="min-h-11 rounded-2xl border p-3.5 cursor-pointer transition-all flex items-start gap-3 select-none"
                      [ngClass]="paymentScope() === 'deposit'
                        ? 'bg-[var(--brand-primary-50)] border-[var(--brand-primary)] ring-1 ring-[var(--brand-primary)]'
                        : 'bg-[var(--surface-card)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'"
                    >
                      <input
                        type="radio"
                        name="holdPaymentScope"
                        value="deposit"
                        [checked]="paymentScope() === 'deposit'"
                        (change)="selectPaymentScope('deposit')"
                        [disabled]="isSubmitting() || loading()"
                        class="mt-1 w-4 h-4 accent-[var(--brand-primary)] cursor-pointer shrink-0 focus:ring-[var(--focus-ring)]"
                      />
                      <div class="min-w-0 flex-1 space-y-1">
                        <div class="flex items-baseline justify-between gap-2 flex-wrap">
                          <span class="text-xs font-bold text-[var(--text-primary)]">
                            Đặt cọc giữ chỗ ({{ effectiveDepositRatePercent() }}%)
                          </span>
                          <span class="font-sans text-sm font-bold text-[var(--brand-primary)] tabular-nums whitespace-nowrap">
                            {{ effectiveDepositRequired() | vndCurrency }}
                          </span>
                        </div>
                        <p class="text-xs text-[var(--text-secondary)] leading-relaxed text-pretty tabular-nums">
                          Thanh toán phần còn lại ({{ (quoteTotal() - effectiveDepositRequired()) | vndCurrency }}) tại lễ tân
                        </p>
                      </div>
                    </label>

                    <label
                      data-testid="hold-payment-scope-full"
                      (click)="selectPaymentScope('full')"
                      class="min-h-11 rounded-2xl border p-3.5 cursor-pointer transition-all flex items-start gap-3 select-none"
                      [ngClass]="paymentScope() === 'full'
                        ? 'bg-[var(--brand-primary-50)] border-[var(--brand-primary)] ring-1 ring-[var(--brand-primary)]'
                        : 'bg-[var(--surface-card)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'"
                    >
                      <input
                        type="radio"
                        name="holdPaymentScope"
                        value="full"
                        [checked]="paymentScope() === 'full'"
                        (change)="selectPaymentScope('full')"
                        [disabled]="isSubmitting() || loading()"
                        class="mt-1 w-4 h-4 accent-[var(--brand-primary)] cursor-pointer shrink-0 focus:ring-[var(--focus-ring)]"
                      />
                      <div class="min-w-0 flex-1 space-y-1">
                        <div class="flex items-baseline justify-between gap-2 flex-wrap">
                          <span class="text-xs font-bold text-[var(--text-primary)]">
                            Thanh toán trước 100%
                          </span>
                          <span class="font-sans text-sm font-bold text-[var(--brand-primary)] tabular-nums whitespace-nowrap">
                            {{ quoteTotal() | vndCurrency }}
                          </span>
                        </div>
                        <p class="text-xs text-[var(--text-secondary)] leading-relaxed text-pretty">
                          Tất toán trọn gói lưu trú, không cần đóng thêm tiền phòng tại quầy
                        </p>
                      </div>
                    </label>
                  </div>
                </fieldset>
              }

              <!-- Compact mobile-only policy reminder above Submit CTA -->
              @if (quote()) {
                <div
                  data-testid="mobile-hold-policy-reminder"
                  class="lg:hidden p-3.5 rounded-2xl bg-[var(--surface-subtle)] text-xs text-[var(--text-secondary)] space-y-1"
                >
                  <div class="flex items-center justify-between gap-2 font-bold text-[var(--text-primary)]">
                    <span>{{ paymentScope() === 'full' ? 'Thanh toán trước 100%:' : 'Đặt cọc giữ chỗ (' + effectiveDepositRatePercent() + '%):' }}</span>
                    <span class="font-sans text-sm text-[var(--brand-primary)] tabular-nums whitespace-nowrap">{{ (paymentScope() === 'full' ? quoteTotal() : effectiveDepositRequired()) | vndCurrency }}</span>
                  </div>
                  <p class="leading-relaxed text-pretty">
                    Miễn phí hủy trước <strong class="text-[var(--text-primary)]">{{ effectiveFreeCancellationHours() }} giờ</strong> &bull; Hủy lượt giữ phòng chưa thanh toán <strong class="text-[var(--status-success-fg)]">0đ</strong> &bull; VietQR SePay xác nhận 2–5&nbsp;giây.
                  </p>
                </div>
              }

              @if (isQuoteExpired()) {
                <button
                  type="button"
                  data-testid="hold-refresh-expired-quote-btn"
                  (click)="loadPreview()"
                  [disabled]="loading() || isSubmitting()"
                  class="w-full min-h-12 px-6 py-3 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-sm sm:text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  <i class="pi pi-refresh text-base" [class.animate-spin]="loading()" aria-hidden="true"></i>
                  <span>Làm mới báo giá phòng</span>
                </button>
              } @else {
                <button
                  type="submit"
                  [disabled]="loading() || isSubmitting() || !quote()"
                  class="w-full min-h-12 px-6 py-3 rounded-xl bg-[var(--brand-cta)] hover:bg-[var(--brand-cta-hover)] text-[var(--brand-cta-fg,#FFFFFF)] font-bold text-sm sm:text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  @if (isSubmitting()) {
                    <i class="pi pi-spin pi-spinner text-base" aria-hidden="true"></i>
                    <span>Đang xử lý giữ phòng…</span>
                  } @else if (!isPhoneOtpVerified() && !isAccountPhoneVerified()) {
                    <i class="pi pi-shield text-base" aria-hidden="true"></i>
                    <span>Tiếp tục xác thực OTP &amp; giữ phòng</span>
                  } @else {
                    <i class="pi pi-check text-base" aria-hidden="true"></i>
                    <span>Xác nhận giữ phòng ngay</span>
                  }
                </button>
              }

              <!-- INLINE ERROR PANEL DƯỚI NÚT XÁC NHẬN GIỮ PHÒNG (KHÔNG TRÙNG TOAST, KHÔNG CHE GIAO DIỆN) -->
              @if (holdError(); as err) {
                <div
                  role="alert"
                  aria-live="assertive"
                  class="p-4 rounded-2xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] shadow-2xs space-y-2 transition-all animate-in fade-in"
                >
                  <div class="flex items-start justify-between gap-3">
                    <div class="flex items-start gap-3 min-w-0">
                      <div class="w-8 h-8 rounded-xl bg-[var(--surface-card)] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                        <i class="pi" [ngClass]="err.type === 'network' ? 'pi-wifi text-xs' : 'pi-exclamation-triangle text-sm'" aria-hidden="true"></i>
                      </div>
                      <div class="min-w-0">
                        <h4 class="text-xs font-bold uppercase tracking-wider">
                          {{ err.title }}
                        </h4>
                        <p class="text-xs mt-0.5 leading-relaxed">
                          {{ err.message }}
                        </p>
                        @if (err.note || err.isRetryable) {
                          <div class="flex items-center gap-1.5 text-xs font-medium mt-1.5 pt-1.5 border-t border-[var(--status-danger-border)]">
                            <i class="pi pi-shield text-xs" aria-hidden="true"></i>
                            <span>{{ err.note || 'Thông tin đã nhập vẫn được giữ lại.' }}</span>
                          </div>
                        }
                      </div>
                    </div>

                    <button
                      type="button"
                      (click)="clearHoldError()"
                      class="min-h-11 min-w-11 flex items-center justify-center hover:opacity-80 p-1 -mr-1 -mt-1 rounded-lg transition-colors cursor-pointer shrink-0"
                      title="Đóng thông báo"
                      aria-label="Đóng thông báo"
                    >
                      <i class="pi pi-times text-xs" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
              }
            </form>

            <!-- Cột Phải: Báo giá & Chi tiết chỗ nghỉ (5 cột) -->
            <section class="lg:col-span-5 bg-[var(--surface-card)] rounded-3xl p-6 sm:p-7 border border-[var(--border-strong)] shadow-md space-y-5 lg:sticky lg:top-24">
              <div class="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
                <div class="w-8 h-8 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success-fg)] flex items-center justify-center font-bold text-sm">
                  <i class="pi pi-receipt" aria-hidden="true"></i>
                </div>
                <div>
                  <h2 class="font-display text-lg font-bold text-[var(--text-primary)]">Tóm tắt Đơn Đặt</h2>
                  <p class="text-xs text-[var(--text-muted)]">Báo giá chính thức từ hệ thống</p>
                </div>
              </div>

              @if (quote(); as price) {
                <div data-testid="hold-summary-groups" class="space-y-4">
                  <!-- Nhóm 1: Cơ sở, Hạng phòng & Lịch lưu trú -->
                  <div data-testid="hold-summary-stay-group" class="p-4 rounded-2xl bg-[var(--surface-subtle)] space-y-2.5 text-xs">
                    <div class="pb-2.5 border-b border-[var(--border-subtle)] space-y-1">
                      <div class="font-bold text-sm text-[var(--text-primary)]">{{ property()?.name }}</div>
                      <div class="text-xs text-[var(--brand-primary)] font-semibold flex items-center gap-1.5">
                        <i class="pi pi-home" aria-hidden="true"></i> {{ price.roomTypeName }}
                      </div>
                    </div>

                    <div class="flex items-center justify-between text-[var(--text-secondary)]">
                      <span>Hình thức thuê:</span>
                      <span class="font-bold text-[var(--text-primary)]">
                        {{ stay()?.rentalType === 'Hourly' ? 'Thuê theo giờ' : (stay()?.rentalType === 'Overnight' ? 'Thuê qua đêm' : 'Thuê theo ngày') }}
                      </span>
                    </div>

                    @if (stay()?.rentalType === 'Hourly') {
                      <div class="flex items-center justify-between text-[var(--text-secondary)]">
                        <span>Thời gian:</span>
                        <span data-testid="hold-stay-date-summary" class="font-bold text-[var(--text-primary)] tabular-nums">
                          {{ formatDisplayDate(stay()?.checkInDate) }} (từ {{ stay()?.checkInTime }}, {{ stay()?.durationHours }}h)
                        </span>
                      </div>
                    } @else {
                      <div class="flex items-center justify-between text-[var(--text-secondary)]">
                        <span>Lịch lưu trú:</span>
                        <span data-testid="hold-stay-date-summary" class="font-bold text-[var(--text-primary)] tabular-nums inline-flex items-center gap-1">
                          <span>{{ formatDisplayDate(stay()?.checkInDate) }}</span>
                          <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                          <span>{{ formatDisplayDate(stay()?.checkOutDate) }} ({{ numberOfNights() }} đêm)</span>
                        </span>
                      </div>
                    }

                    <div class="flex items-center justify-between text-[var(--text-secondary)]">
                      <span>Số lượng khách:</span>
                      <span class="font-bold text-[var(--text-primary)] tabular-nums">{{ stay()?.guests ?? 1 }} khách</span>
                    </div>
                  </div>

                  <!-- Nhóm 2: Chi tiết giá, Ưu đãi, Tổng tiền & Hiệu lực báo giá -->
                  <div data-testid="hold-summary-pricing-group" class="pt-3.5 border-t border-[var(--border-subtle)] space-y-3">
                    <div class="space-y-1.5 text-xs">
                      <div class="font-bold uppercase tracking-wider text-[var(--text-muted)] text-xs">Chi tiết giá &amp; phụ phí</div>
                      @for (line of price.breakdown; track $index) {
                        <div
                          class="flex items-center justify-between py-0.5"
                          [class.text-[var(--status-success-fg)]]="line.amount < 0 || line.category === 'Discount'"
                          [class.font-semibold]="line.amount < 0 || line.category === 'Discount'"
                          [class.text-[var(--text-secondary)]]="line.amount >= 0 && line.category !== 'Discount'"
                        >
                          <span class="min-w-0 break-words pr-2">
                            {{ formatBreakdownDescription(line.description) }}
                            @if (line.promoEligible != null) {
                              <span class="block text-[var(--text-muted)]">{{ line.promoEligible ? 'Thuộc lịch ưu đãi' : 'Ngoài lịch ưu đãi' }}</span>
                            }
                          </span>
                          <span class="font-sans font-semibold shrink-0 tabular-nums">{{ line.amount | vndCurrency }}</span>
                        </div>
                      }
                    </div>

                    <!-- Mã khuyến mãi (Promo Code) -->
                    <details
                      data-testid="hold-promo-details"
                      [open]="!!(appliedPromoCode() || promoError() || promoCodeInput().trim())"
                      class="p-3 rounded-2xl bg-[var(--surface-subtle)] group"
                    >
                      <summary class="min-h-11 flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer select-none list-none">
                        <span class="inline-flex items-center gap-1.5">
                          <i class="pi pi-ticket text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                          <span>Mã khuyến mãi <span class="text-[var(--text-muted)] font-normal">(tùy chọn)</span></span>
                        </span>
                        <span class="inline-flex items-center gap-2">
                          @if (appliedPromoCode(); as applied) {
                            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)] font-mono font-bold text-xs">
                              {{ applied }}
                            </span>
                          }
                          <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] transition-transform group-open:rotate-180" aria-hidden="true"></i>
                        </span>
                      </summary>

                      <div class="pt-2.5 space-y-2.5">
                        <label for="hold-promo-input" class="sr-only">Mã khuyến mãi</label>
                        <div class="flex items-center gap-2">
                          <input
                            id="hold-promo-input"
                            type="text"
                            [ngModel]="promoCodeInput()"
                            (ngModelChange)="promoCodeInput.set($event)"
                            (keyup.enter)="applyPromoCode()"
                            name="promoCode"
                            placeholder="Nhập mã ưu đãi (VD: SUMMER20)"
                            class="min-h-11 flex-1 min-w-0 px-3 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono uppercase focus:outline-hidden focus:border-[var(--focus-ring)]"
                          />
                          @if (appliedPromoCode()) {
                            <button
                              type="button"
                              (click)="clearPromoCode()"
                              [disabled]="isApplyingPromo() || isSubmitting()"
                              class="min-h-11 px-3 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)] text-[var(--text-primary)] font-semibold text-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                            >
                              Bỏ mã
                            </button>
                          }
                          <button
                            type="button"
                            (click)="applyPromoCode()"
                            [disabled]="isApplyingPromo() || isSubmitting()"
                            class="min-h-11 px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                          >
                            {{ isApplyingPromo() ? 'Đang kiểm tra...' : 'Áp dụng' }}
                          </button>
                        </div>

                        @if (promoError()) {
                          <p role="alert" class="text-xs font-medium text-[var(--status-danger-fg)]">
                            {{ promoError() }}
                          </p>
                        } @else if (quoteWithPromo()?.promoDiscountAmount) {
                          <p class="text-xs font-semibold text-[var(--status-success-fg)] tabular-nums">
                            Đã giảm {{ quoteWithPromo()?.promoDiscountAmount | vndCurrency }} từ mã {{ quoteWithPromo()?.promoCode }}.
                          </p>
                        }
                      </div>
                    </details>

                    <!-- Điểm thưởng thành viên (Loyalty Points Redemption) -->
                    @if (activeMembershipForProperty(); as membership) {
                      @if (availableLoyaltyPoints() > 0 && maxRedeemablePoints() > 0) {
                        <div class="p-3 rounded-2xl bg-[var(--status-warning-bg)] space-y-2.5">
                          <div class="flex items-center justify-between gap-2">
                            <label for="hold-use-points" class="flex items-center gap-2 text-xs font-bold text-[var(--status-warning-fg)] cursor-pointer">
                              <input
                                id="hold-use-points"
                                type="checkbox"
                                [ngModel]="useLoyaltyPoints()"
                                (ngModelChange)="toggleUseLoyaltyPoints($event)"
                                [disabled]="isSubmitting() || loading()"
                                class="w-4 h-4 rounded border-[var(--border-strong)] text-[var(--brand-primary)] focus:ring-[var(--focus-ring)] cursor-pointer"
                              />
                              <span>Dùng điểm thưởng thành viên</span>
                            </label>
                            <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--surface-card)] text-[var(--status-warning-fg)] tabular-nums">
                              {{ membership.tier }} • {{ availableLoyaltyPoints() | number }} điểm
                            </span>
                          </div>

                          @if (useLoyaltyPoints()) {
                            <div class="space-y-2 pt-1">
                              <div class="flex items-center gap-2">
                                <input
                                  type="range"
                                  aria-label="Chọn số điểm thưởng quy đổi"
                                  [min]="0"
                                  [max]="maxRedeemablePoints()"
                                  [ngModel]="effectivePointsToRedeem()"
                                  (ngModelChange)="onPointsToRedeemChange($event)"
                                  class="flex-1 accent-[var(--brand-primary)] cursor-pointer"
                                />
                                <input
                                  id="hold-points-input"
                                  type="number"
                                  aria-label="Số điểm thưởng quy đổi"
                                  [min]="0"
                                  [max]="maxRedeemablePoints()"
                                  [ngModel]="effectivePointsToRedeem()"
                                  (ngModelChange)="onPointsToRedeemChange($event)"
                                  class="w-24 min-h-11 px-2.5 py-1 rounded-lg border border-[var(--status-warning-border)] bg-[var(--surface-card)] text-xs font-mono font-bold text-[var(--text-primary)] text-right tabular-nums"
                                />
                              </div>
                              <div class="flex items-center justify-between text-xs text-[var(--status-warning-fg)] tabular-nums">
                                <span>Tối đa {{ maxRedeemablePoints() | number }} điểm (50% đơn)</span>
                                <span class="font-bold text-[var(--status-success-fg)] tabular-nums">-{{ estimatedPointsDiscount() | vndCurrency }}</span>
                              </div>
                            </div>
                          }
                        </div>
                      }
                    }

                    <!-- Tổng tiền lưu trú & Hiệu lực báo giá -->
                    <div class="pt-3 border-t border-[var(--border-strong)] space-y-2">
                      @if (estimatedPointsDiscount() > 0) {
                        <div class="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                          <span>Tạm tính trước điểm thưởng:</span>
                          <span class="font-sans tabular-nums whitespace-nowrap">{{ price.totalAmount | vndCurrency }}</span>
                        </div>
                        <div class="flex items-center justify-between text-xs text-[var(--status-success-fg)] font-semibold">
                          <span>Quy đổi {{ effectivePointsToRedeem() | number }} điểm thưởng:</span>
                          <span class="font-sans tabular-nums whitespace-nowrap">-{{ estimatedPointsDiscount() | vndCurrency }}</span>
                        </div>
                      }
                      <div class="flex items-baseline justify-between gap-2">
                        <span class="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide">Tổng tiền lưu trú:</span>
                        <strong class="text-2xl font-sans font-bold tracking-tight text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                          {{ estimatedFinalTotal() | vndCurrency }}
                        </strong>
                      </div>

                      <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 text-xs tabular-nums">
                        @if (isQuoteExpired()) {
                          <span class="inline-flex items-center gap-1.5 font-semibold text-[var(--status-danger-fg)]">
                            <i class="pi pi-exclamation-circle text-xs" aria-hidden="true"></i>
                            <span>Báo giá đã hết hạn</span>
                          </span>
                        } @else {
                          <span class="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                            <i class="pi pi-clock text-xs" aria-hidden="true"></i>
                            <span>Hiệu lực báo giá: Còn <strong class="font-semibold text-[var(--text-primary)]">{{ formatCountdown(quoteRemainingSeconds()) }}</strong></span>
                          </span>
                        }
                        <button
                          type="button"
                          (click)="loadPreview()"
                          [disabled]="loading() || isSubmitting()"
                          class="min-h-11 px-3 py-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--brand-primary)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <i class="pi pi-refresh text-xs" [class.animate-spin]="loading()" aria-hidden="true"></i>
                          <span>Kiểm tra lại giá phòng</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- Nhóm 3: Chính sách cọc & hủy phòng (không trùng lặp dòng cọc) -->
                  <div
                    data-testid="pre-hold-deposit-policy-box"
                    class="p-3.5 rounded-2xl bg-[var(--surface-subtle)] space-y-1.5 text-xs text-[var(--text-secondary)]"
                  >
                    <div class="flex items-center justify-between gap-2 font-bold text-[var(--text-primary)]">
                      <span class="inline-flex items-center gap-1.5">
                        <i class="pi pi-shield text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                        <span>Chính sách hủy &amp; giữ phòng ({{ effectiveDepositRatePercent() }}% cọc):</span>
                      </span>
                      <span class="font-sans font-bold text-[var(--brand-primary)] tabular-nums whitespace-nowrap">
                        {{ effectiveDepositRequired() | vndCurrency }}
                      </span>
                    </div>
                    <ul class="space-y-0.5 leading-relaxed text-pretty">
                      <li class="text-pretty">&bull; Miễn phí hủy đến <strong class="text-[var(--text-primary)]">{{ effectiveFreeCancellationHours() }}&nbsp;giờ</strong> trước giờ nhận&nbsp;phòng</li>
                      <li class="text-pretty">&bull; Phí hủy muộn sau thời hạn miễn phí: <strong class="text-[var(--text-primary)]">{{ effectiveLateCancellationFeePercent() }}%</strong></li>
                      <li class="text-pretty">&bull; Hủy lượt giữ phòng chưa thanh toán: <strong class="text-[var(--status-success-fg)]">0đ</strong></li>
                    </ul>
                  </div>

                  <!-- Nhóm 4: Phương thức VietQR 24/7 (SePay) -->
                  @if (!showVnpay) {
                    <div
                      data-testid="sepay-vietqr-method-card"
                      class="border-t border-[var(--border-subtle)] pt-4 space-y-1.5"
                    >
                      <div class="flex items-center justify-between gap-2 flex-wrap">
                        <span class="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                          <i class="pi pi-qrcode text-[var(--brand-primary)] text-sm" aria-hidden="true"></i>
                          <span>Thanh toán cọc tự động qua Chuyển khoản VietQR 24/7 (SePay)</span>
                        </span>
                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--status-success-bg)] text-[var(--status-success-fg)]">
                          <i class="pi pi-bolt text-xs" aria-hidden="true"></i>
                          <span>Xác nhận 2–5&nbsp;giây</span>
                        </span>
                      </div>
                      <p class="text-xs text-[var(--text-secondary)] leading-relaxed text-pretty">
                        Hỗ trợ mọi Ngân hàng &amp; Ví điện tử 24/7. Giữ phòng tạm 15&nbsp;phút; xác nhận tự động sau 2–5&nbsp;giây chuyển khoản (cần hỗ trợ hoàn tiền sau hết hạn gọi Hotline&nbsp;1900&nbsp;6868).
                      </p>
                    </div>
                  }
                </div>
              } @else {
                <div class="text-center py-6 text-[var(--text-muted)] text-xs space-y-3">
                  <div>
                    <i class="pi pi-info-circle text-lg mb-1 block" aria-hidden="true"></i>
                    <span>Đang chờ tính giá hoặc chưa có báo giá phòng.</span>
                  </div>
                  <button
                    type="button"
                    (click)="loadPreview()"
                    [disabled]="loading() || isSubmitting()"
                    class="min-h-11 w-full py-2.5 px-4 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <i class="pi pi-refresh text-xs" [class.animate-spin]="loading()" aria-hidden="true"></i>
                    <span>Kiểm tra lại giá phòng</span>
                  </button>
                </div>
              }
            </section>
          </div>
        }
        <!-- MODAL XAC THUC SO DIEN THOAI FIREBASE SMS OTP (DUAL VERIFICATION GATE) -->
        <app-phone-otp-modal
          [visible]="showPhoneOtpModal()"
          (visibleChange)="showPhoneOtpModal.set($event)"
          mode="verify-for-booking"
          [dialCode]="selectedDialPrefix()"
          [initialPhoneNumber]="getNormalizedPhone()"
          [autoSendOnOpen]="true"
          (verified)="onPhoneVerifiedForHold($event)"
        ></app-phone-otp-modal>
      </main>
    </div>
  `,
})
export class BookingHoldPageComponent implements OnInit, OnDestroy, HasUnsavedChanges {
  private readonly publicBookingService = inject(PublicBookingService);
  private readonly alertService = inject(AlertService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly authService = inject(AuthService, { optional: true });
  private readonly guestAccountService = inject(GuestAccountService, { optional: true });

  readonly submitted = signal(false);
  readonly phoneVerifyAttempted = signal(false);
  protected readonly formatBreakdownDescription = formatBreakdownDescription;
  readonly booking = signal<GuestBookingDetailDto | null>(null);
  readonly holdDetail = signal<GuestHoldDto | null>(null);
  readonly property = signal<PublicPropertyDto | null>(null);
  readonly quote = signal<PublicQuoteDto | null>(null);
  readonly stay = signal<PublicStayContext | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly holdError = signal<HoldErrorState | null>(null);
  readonly toast = signal<{ title: string; message: string; type?: 'warning' | 'error' | 'info' } | null>(null);
  readonly remainingSeconds = signal(0);
  readonly secondsRemaining = signal(0);
  readonly isExpired = signal(false);
  readonly isSubmitting = signal(false);
  readonly isCopied = signal(false);
  readonly quoteRemainingSeconds = signal(0);
  readonly isQuoteExpired = signal(false);
  readonly showPhoneOtpModal = signal<boolean>(false);
  readonly verifiedFirebaseIdToken = signal<string | null>(null);
  readonly verifiedE164Phone = signal<string | null>(null);
  readonly isPhoneOtpVerified = signal<boolean>(false);
  readonly promoCodeInput = signal<string>('');
  readonly appliedPromoCode = signal<string | null>(null);
  readonly isApplyingPromo = signal<boolean>(false);
  readonly promoError = signal<string>('');
  readonly specialRequests = signal<string>('');
  readonly guestMe = signal<GuestMeDto | null>(null);
  readonly guestMemberships = signal<GuestLoyaltyMembershipDto[]>([]);
  readonly useLoyaltyPoints = signal<boolean>(false);
  readonly pointsToRedeemInput = signal<number>(0);
  private readonly routeQueryParamsSignal = signal<Params>({});
  private readonly hasQueryEmission = signal<boolean>(false);
  private readonly activeRouteTokenSignal = signal<string>('');
  private readonly guestNameSignal = signal<string>('');
  private readonly guestEmailSignal = signal<string>('');
  private readonly guestPhoneSignal = signal<string>('');
  private readonly authStateVersion = signal<number>(0);
  private readonly authUserSignal = signal<UserDtoWithVerification | null>(
    (this.authService?.currentUser as UserDtoWithVerification | null | undefined) ?? null
  );

  readonly isLoggedIn = computed<boolean>(() => {
    this.authStateVersion();
    return Boolean(this.authService?.isLoggedIn || this.guestMe());
  });
  readonly bookingForSomeoneElse = signal<boolean>(false);
  readonly accountProfileSnapshot = signal<{
    guestName: string;
    guestPhone: string;
    guestEmail: string;
    countryCode: string;
  } | null>(null);

  readonly accountDisplayName = computed<string>(() => {
    this.authStateVersion();
    const me = this.guestMe();
    const user = this.authUserSignal() ?? (this.authService?.currentUser as UserDtoWithVerification | null | undefined);
    return (me?.fullName || user?.fullName || '').trim();
  });

  readonly accountDisplayEmail = computed<string>(() => {
    this.authStateVersion();
    const me = this.guestMe();
    const user = this.authUserSignal() ?? (this.authService?.currentUser as UserDtoWithVerification | null | undefined);
    const meEmail = me?.email?.trim() ?? '';
    if (meEmail && !this.isSyntheticPhoneEmail(meEmail)) return meEmail;
    const userEmail = user?.email?.trim() ?? '';
    if (userEmail && !this.isSyntheticPhoneEmail(userEmail)) return userEmail;
    return '';
  });

  readonly accountDisplayPhone = computed<string>(() => {
    this.authStateVersion();
    const me = this.guestMe();
    const user = this.authUserSignal() ?? (this.authService?.currentUser as UserDtoWithVerification | null | undefined);
    return (me?.phoneNumber || user?.phoneNumber || '').trim();
  });

  readonly hasVerifiedAccountPhone = computed<boolean>(() => {
    this.authStateVersion();
    const me = this.guestMe();
    const user = this.authUserSignal() ?? (this.authService?.currentUser as UserDtoWithVerification | null | undefined);
    return Boolean(
      (user?.isPhoneVerified && user?.phoneNumber?.trim()) ||
      (me?.phoneVerified && me?.phoneNumber?.trim())
    );
  });

  readonly hasCompleteVerifiedProfile = computed<boolean>(
    () =>
      this.isLoggedIn() &&
      this.hasVerifiedAccountPhone() &&
      Boolean(this.accountDisplayName()) &&
      Boolean(this.accountDisplayEmail())
  );

  readonly showGuestInputFields = computed<boolean>(
    () => !this.hasCompleteVerifiedProfile() || this.bookingForSomeoneElse()
  );

  readonly currentHoldReturnUrl = computed<string>(() => {
    this.effectiveQueryParams();
    return this.router?.url || '/booking/hold';
  });

  private readonly effectiveQueryParams = computed<Params>(() =>
    this.hasQueryEmission() ? this.routeQueryParamsSignal() : (this.route.snapshot?.queryParams ?? {})
  );

  readonly propertySlug = computed<string>(() => {
    const queryParams = this.effectiveQueryParams();
    const rawSlug =
      typeof queryParams['propertySlug'] === 'string' && queryParams['propertySlug'].trim()
        ? queryParams['propertySlug'].trim()
        : this.property()?.slug?.trim() ?? '';
    return rawSlug;
  });

  readonly roomTypeId = computed<string>(() => {
    const queryParams = this.effectiveQueryParams();
    const rawRoomId =
      typeof queryParams['roomTypeId'] === 'string' && queryParams['roomTypeId'].trim()
        ? queryParams['roomTypeId'].trim()
        : this.quote()?.roomTypeId?.trim() ?? '';
    return rawRoomId;
  });

  readonly hasRequiredBookingSelection = computed<boolean>(() => {
    if (this.booking() !== null) return true;
    if (this.activeRouteTokenSignal().trim().length > 0) return true;
    const snapToken =
      (typeof this.route.snapshot?.paramMap?.get === 'function' ? this.route.snapshot.paramMap.get('token') : null) ||
      (typeof this.route.snapshot?.queryParams?.['token'] === 'string' ? this.route.snapshot.queryParams['token'] : null);
    if (!this.hasQueryEmission() && typeof snapToken === 'string' && snapToken.trim().length > 0) {
      return true;
    }
    return Boolean(this.propertySlug() && this.roomTypeId());
  });

  navigateToExplore(): void {
    const qp = this.stayQueryParams();
    if (Object.keys(qp).length > 0) {
      void this.router.navigate(['/booking/explore'], { queryParams: qp });
    } else {
      void this.router.navigate(['/booking/explore']);
    }
  }

  readonly stayQueryParams = computed<Params>(() => {
    const queryParams = this.routeQueryParamsSignal();
    const raw: Params =
      Object.keys(queryParams).length > 0 ? queryParams : (this.route.snapshot?.queryParams ?? {});
    const s = this.stay();
    const result: Params = {};

    if (s) {
      result['rentalType'] = s.rentalType;
      result['checkInDate'] = s.checkInDate;
      result['checkOutDate'] = s.checkOutDate;
      if (s.checkInTime) {
        result['checkInTime'] = s.checkInTime;
      }
      if (s.durationHours != null) {
        result['durationHours'] = s.durationHours;
      }
      if (s.guests != null) {
        result['guests'] = s.guests;
      }
    } else {
      if (typeof raw['rentalType'] === 'string' && raw['rentalType'].trim()) {
        result['rentalType'] = raw['rentalType'].trim();
      }
      if (typeof raw['checkInDate'] === 'string' && raw['checkInDate'].trim()) {
        result['checkInDate'] = raw['checkInDate'].trim();
      }
      if (typeof raw['checkOutDate'] === 'string' && raw['checkOutDate'].trim()) {
        result['checkOutDate'] = raw['checkOutDate'].trim();
      }
      if (typeof raw['checkInTime'] === 'string' && raw['checkInTime'].trim()) {
        result['checkInTime'] = raw['checkInTime'].trim();
      }
      const dur = raw['durationHours'] ?? raw['hours'];
      if (dur != null && String(dur).trim() !== '') {
        const parsedDur = Number(dur);
        result['durationHours'] = Number.isFinite(parsedDur) ? parsedDur : String(dur).trim();
      }
      if (raw['guests'] != null && String(raw['guests']).trim() !== '') {
        const parsedGuests = Number(raw['guests']);
        result['guests'] = Number.isFinite(parsedGuests) ? parsedGuests : String(raw['guests']).trim();
      }
    }

    const promo =
      this.appliedPromoCode()?.trim() ||
      (typeof raw['promoCode'] === 'string' ? raw['promoCode'].trim().toUpperCase() : '');
    if (promo) {
      result['promoCode'] = promo;
    }

    return result;
  });
  private readonly hasDirtyUserInput = signal<boolean>(false);
  private holdSubmittedSuccessfully = false;
  private restoredDraftKey: string | null = null;

  onCountryCodeChange(code: string): void {
    this.selectedCountryCode.set(code);
    this.syncPhoneVerificationOnInputChange();
    this.markUserInputDirty();
  }

  onPhoneInputBlur(): void {
    const trimmed = this.guestPhone.trim();
    if (!trimmed || trimmed.startsWith('+')) return;
    const formatted = formatLocalPhoneForDisplay(trimmed, this.selectedCountryCode());
    if (formatted !== this.guestPhone) {
      this.guestPhone = formatted;
    }
  }

  markUserInputDirty(): void {
    this.hasDirtyUserInput.set(true);
    this.saveDraftToSessionStorage();
  }

  private getDraftStorageKey(paramsSource?: Params): string | null {
    const params = paramsSource && Object.keys(paramsSource).length > 0
      ? paramsSource
      : (Object.keys(this.currentQueryParams || {}).length > 0
          ? this.currentQueryParams
          : (this.route.snapshot?.queryParams ?? {}));
    const slug = typeof params?.['propertySlug'] === 'string' && params['propertySlug'].trim()
      ? params['propertySlug'].trim()
      : this.property()?.slug?.trim();
    const roomId = typeof params?.['roomTypeId'] === 'string' && params['roomTypeId'].trim()
      ? params['roomTypeId'].trim()
      : this.quote()?.roomTypeId?.trim();
    if (!slug || !roomId) return null;
    return `luxestay_hold_draft_${slug}_${roomId}`;
  }

  private saveDraftToSessionStorage(): void {
    const key = this.getDraftStorageKey();
    if (!key || typeof sessionStorage === 'undefined' || this.holdSubmittedSuccessfully) return;
    try {
      sessionStorage.setItem(key, JSON.stringify({
        guestName: this.guestName,
        guestPhone: this.guestPhone,
        guestEmail: this.guestEmail,
        selectedCountryCode: this.selectedCountryCode(),
        specialRequests: this.specialRequests(),
      }));
    } catch {
      // Ignore sessionStorage errors in restricted browser contexts
    }
  }

  private restoreDraftFromSessionStorage(paramsSource?: Params): void {
    const key = this.getDraftStorageKey(paramsSource);
    if (!key || this.restoredDraftKey === key || typeof sessionStorage === 'undefined') return;
    this.restoredDraftKey = key;
    try {
      const raw = sessionStorage.getItem(key);
      if (!raw) return;
      const draft = JSON.parse(raw) as Partial<{
        guestName: string;
        guestPhone: string;
        guestEmail: string;
        selectedCountryCode: string;
        specialRequests: string;
      }>;
      if (!draft || typeof draft !== 'object') return;
      if (!(this.hasCompleteVerifiedProfile() && !this.bookingForSomeoneElse())) {
        if (typeof draft.guestName === 'string' && draft.guestName.trim()) {
          this.guestName = draft.guestName;
        }
        if (typeof draft.guestPhone === 'string' && draft.guestPhone.trim()) {
          this.guestPhone = draft.guestPhone;
        }
        if (typeof draft.guestEmail === 'string' && draft.guestEmail.trim()) {
          this.guestEmail = draft.guestEmail;
        }
        if (typeof draft.selectedCountryCode === 'string' && this.countryCodes.some(c => c.dialCode === draft.selectedCountryCode)) {
          this.selectedCountryCode.set(draft.selectedCountryCode);
        }
      }
      if (typeof draft.specialRequests === 'string' && draft.specialRequests) {
        this.specialRequests.set(draft.specialRequests);
      }
    } catch {
      // Ignore malformed draft payloads
    }
  }

  private clearDraftFromSessionStorage(): void {
    const key = this.getDraftStorageKey();
    if (!key || typeof sessionStorage === 'undefined') return;
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Ignore sessionStorage errors
    }
  }

  hasUnsavedChanges(): boolean {
    if (this.booking() || this.holdSubmittedSuccessfully || this.isSubmitting()) {
      return false;
    }
    return this.hasDirtyUserInput();
  }

  readonly countryCodes = SUPPORTED_PHONE_DIAL_CODES;
  readonly popularCountryCodes = this.countryCodes.filter((c) => c.popular);
  readonly otherCountryCodes = this.countryCodes.filter((c) => !c.popular);
  selectedCountryCode = signal('+84');
  readonly selectedDialPrefix = computed<string>(() => {
    const matched = matchDialCodeFromE164(this.guestPhoneSignal());
    return matched?.dialCode ?? this.selectedCountryCode();
  });
  readonly phonePlaceholder = computed<string>(
    () => findPhoneDialCodeOption(this.selectedCountryCode())?.placeholder ?? '912 345 678'
  );

  constructor() {
    effect(() => {
      this.selectedCountryCode();
      this.guestPhoneSignal();
      untracked(() => {
        if (this.verifiedE164Phone() !== null) {
          this.syncPhoneVerificationOnInputChange();
        }
      });
    });

    effect(() => {
      const q = this.quote();
      const dep = this.effectiveDepositRequired();
      const tot = this.quoteTotal();
      untracked(() => {
        if (!q) return;
        if (dep <= 0 || dep >= tot) {
          if (this.paymentScope() !== 'full') {
            this.autoClampedToFull = true;
            this.paymentScope.set('full');
          }
        } else if (this.autoClampedToFull) {
          this.autoClampedToFull = false;
          this.paymentScope.set('deposit');
        }
      });
    });
  }

  readonly isExtendingHold = signal(false);
  readonly extendHoldError = signal('');
  readonly isHoldExpired = computed(() => this.isExpired() || this.booking()?.status === 'Expired');
  readonly isHoldExtended = computed(() => (this.booking()?.holdExtensionCount ?? 0) >= 1);
  readonly isExpiringSoon = computed(() => {
    const b = this.booking();
    return !this.isHoldExpired() && b?.status === 'PendingPayment' && this.secondsRemaining() > 0 && this.secondsRemaining() <= 180;
  });
  readonly canExtendHold = computed(() => this.isExpiringSoon() && !this.isHoldExtended());

  private broadcastChannel?: BroadcastChannel;

  readonly finalGrandTotal = computed(() => this.estimatedFinalTotal() || this.booking()?.totalAmount || 0);
  readonly quoteWithPromo = computed<QuoteWithPromo | null>(() => this.quote() as QuoteWithPromo | null);
  readonly priceAny = computed<QuoteWithPromo | null>(() => this.quote() as QuoteWithPromo | null);

  readonly activeMembershipForProperty = computed<GuestLoyaltyMembershipDto | null>(() => {
    const tenantId = this.property()?.tenantId;
    if (!tenantId) return null;
    return this.guestMemberships().find(m => m.tenantId === tenantId) ?? null;
  });

  readonly availableLoyaltyPoints = computed<number>(() => this.activeMembershipForProperty()?.pointsBalance ?? 0);

  readonly maxRedeemablePoints = computed<number>(() => {
    const balance = this.availableLoyaltyPoints();
    const quoteTotal = this.quote()?.totalAmount ?? 0;
    if (balance <= 0 || quoteTotal <= 0) return 0;
    const maxByHalfTotal = Math.floor(Math.round(quoteTotal * 0.5) / 1000);
    return Math.max(0, Math.min(balance, maxByHalfTotal));
  });

  readonly effectivePointsToRedeem = computed<number>(() => {
    if (!this.useLoyaltyPoints()) return 0;
    const maxPts = this.maxRedeemablePoints();
    const raw = Math.floor(Number(this.pointsToRedeemInput()) || 0);
    return Math.max(0, Math.min(raw, maxPts));
  });

  readonly estimatedPointsDiscount = computed<number>(() => this.effectivePointsToRedeem() * 1000);

  readonly estimatedFinalTotal = computed<number>(() =>
    Math.max(0, (this.quote()?.totalAmount ?? 0) - this.estimatedPointsDiscount())
  );

  readonly quoteTotal = computed<number>(() => this.estimatedFinalTotal());

  readonly paymentScope = signal<'deposit' | 'full'>('deposit');
  private autoClampedToFull = false;

  selectPaymentScope(scope: 'deposit' | 'full'): void {
    if (
      scope === 'deposit' &&
      this.quote() &&
      (this.effectiveDepositRequired() <= 0 || this.effectiveDepositRequired() >= this.quoteTotal())
    ) {
      this.autoClampedToFull = true;
      this.paymentScope.set('full');
      return;
    }
    this.autoClampedToFull = false;
    this.paymentScope.set(scope);
  }

  readonly effectiveDepositRatePercent = computed<number>(
    () => this.quote()?.depositRatePercent ?? 30
  );

  readonly effectiveDepositRequired = computed<number>(() => {
    const q = this.quote();
    if (!q) return 0;
    const rate = q.depositRatePercent ?? 30;
    if (this.estimatedPointsDiscount() > 0) {
      return Math.round(this.estimatedFinalTotal() * (rate / 100));
    }
    if (q.depositRequired !== undefined && q.depositRequired !== null) {
      return q.depositRequired;
    }
    return Math.round(this.estimatedFinalTotal() * (rate / 100));
  });

  readonly effectiveFreeCancellationHours = computed<number>(
    () => this.quote()?.freeCancellationHoursBeforeCheckIn ?? (this.stay()?.rentalType === 'Hourly' ? 2 : 24)
  );

  readonly effectiveLateCancellationFeePercent = computed<number>(
    () => this.quote()?.lateCancellationFeePercent ?? 30
  );

  readonly isAccountPhoneVerified = computed<boolean>(() => this.hasVerifiedAccountPhone());

  readonly numberOfNights = computed(() => {
    const s = this.stay();
    if (!s || s.rentalType === 'Hourly') return 0;
    const start = new Date(`${s.checkInDate}T00:00:00Z`).getTime();
    const end = new Date(`${s.checkOutDate}T00:00:00Z`).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 1;
    return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
  });

  private _guestName = '';
  get guestName(): string {
    return this._guestName;
  }
  set guestName(value: string) {
    this._guestName = value;
    this.guestNameSignal.set(value);
  }

  private _guestPhone = '';
  get guestPhone(): string {
    return this._guestPhone;
  }
  set guestPhone(value: string) {
    this._guestPhone = value;
    this.guestPhoneSignal.set(value);
    this.syncPhoneVerificationOnInputChange();
  }

  private syncPhoneVerificationOnInputChange(): void {
    const verifiedPhone = this.verifiedE164Phone();
    if (verifiedPhone !== null) {
      if (this.getNormalizedPhone() !== verifiedPhone) {
        this.resetPhoneVerification();
      }
      return;
    }
    if (this.isPhoneOtpVerified()) {
      this.resetPhoneVerification();
    }
  }

  private resetPhoneVerification(): void {
    this.isPhoneOtpVerified.set(false);
    this.verifiedFirebaseIdToken.set(null);
    this.verifiedE164Phone.set(null);
  }
  private _guestEmail = '';
  get guestEmail(): string {
    return this._guestEmail;
  }
  set guestEmail(value: string) {
    this._guestEmail = value;
    this.guestEmailSignal.set(value);
  }

  toggleBookForSomeoneElse(checked: boolean): void {
    if (checked) {
      if (!this.bookingForSomeoneElse()) {
        this.accountProfileSnapshot.set({
          guestName: this.guestName,
          guestPhone: this.guestPhone,
          guestEmail: this.guestEmail,
          countryCode: this.selectedCountryCode(),
        });
      }
      this.bookingForSomeoneElse.set(true);
      this.guestName = '';
      this.guestPhone = '';
      this.guestEmail = '';
      this.submitted.set(false);
      this.phoneVerifyAttempted.set(false);
      return;
    }

    const snap = this.accountProfileSnapshot();
    this.bookingForSomeoneElse.set(false);
    if (snap) {
      this.selectedCountryCode.set(snap.countryCode || '+84');
      this.guestName = snap.guestName || this.accountDisplayName();
      this.guestEmail = snap.guestEmail || this.accountDisplayEmail();
      this.guestPhone =
        snap.guestPhone ||
        (this.accountDisplayPhone() ? this.formatPrefilledLocalPhone(this.accountDisplayPhone()) : '');
    } else {
      this.guestName = this.accountDisplayName();
      this.guestEmail = this.accountDisplayEmail();
      this.guestPhone = this.accountDisplayPhone()
        ? this.formatPrefilledLocalPhone(this.accountDisplayPhone())
        : '';
    }
    this.submitted.set(false);
    this.phoneVerifyAttempted.set(false);
  }

  private isSyntheticPhoneEmail(email?: string | null): boolean {
    const trimmed = (email ?? '').trim().toLowerCase();
    return !trimmed || trimmed.endsWith('@phone.hotelsaas.local');
  }
  readonly showVnpay = environment.enableVnpay;
  selectedPaymentMethod: 'VNPay' | 'VietQR' | 'PayAtHotel' | 'BankTransfer' = 'VietQR';

  private timerInterval?: ReturnType<typeof setInterval>;
  private quoteTimerInterval?: ReturnType<typeof setInterval>;
  private toastTimeout?: ReturnType<typeof setTimeout>;
  private copyTimeout?: ReturnType<typeof setTimeout>;
  private copySessionId = 0;
  private isDestroyed = false;
  private currentIdempotencyKey = crypto.randomUUID();
  private lastSubmittedPayloadSig = '';
  private requestGeneration = 0;
  private holdSubmissionGeneration = 0;
  private bookingGeneration = 0;
  private activeRouteToken?: string;
  private currentQueryParams: Params = {};
  private lastPreviewParamsSig = '';
  private hasInitialized = false;

  get idempotencyKey(): string {
    return this.currentIdempotencyKey;
  }

  selectPaymentMethod(method: string | null): void {
    if (method === 'VNPay' && !this.showVnpay) {
      this.selectedPaymentMethod = 'VietQR';
      return;
    }
    if (method === 'VNPay' || method === 'VietQR' || method === 'PayAtHotel' || method === 'BankTransfer') {
      this.selectedPaymentMethod = method;
    }
  }

  paymentMethodActionLabel(): string {
    switch (this.selectedPaymentMethod) {
      case 'VNPay': return 'Tiếp tục thanh toán VNPay';
      case 'VietQR': return 'Mở hướng dẫn VietQR';
      case 'BankTransfer': return 'Xem hướng dẫn chuyển khoản';
      case 'PayAtHotel': return 'Xem hướng dẫn nộp cọc tại quầy';
    }
  }

  private readonly onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      const currentBooking = this.booking();
      if (currentBooking) {
        this.startHoldCountdown(currentBooking.holdExpiresAtUtc, currentBooking.status);
      } else if (this.quote()) {
        this.startQuoteCountdown(this.quote()?.expiresAtUtc);
      }
    }
  };

  clearHoldTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = undefined;
    }
  }

  clearQuoteTimer(): void {
    if (this.quoteTimerInterval) {
      clearInterval(this.quoteTimerInterval);
      this.quoteTimerInterval = undefined;
    }
  }

  ngOnInit(): void {
    if (this.authService?.currentUser$) {
      this.authService.currentUser$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(user => {
        this.authUserSignal.set((user as UserDtoWithVerification | null | undefined) ?? null);
        this.authStateVersion.update(v => v + 1);
      });
    }
    this.loadAuthenticatedGuestContext();
    const queryParamMap$ = this.route.queryParamMap ?? of(this.route.snapshot?.queryParamMap ?? { get: () => null });
    queryParamMap$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.selectPaymentMethod(params.get('paymentMethod'));
      const rawScope = params.get('paymentScope');
      if (rawScope === 'full' || rawScope === 'deposit') {
        this.selectPaymentScope(rawScope);
      }
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }

    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        this.broadcastChannel = new BroadcastChannel('hotelsaas-live-notifications');
        this.broadcastChannel.onmessage = event => {
          const data = event.data;
          const current = this.booking();
          if (!data || !current?.lookupToken) return;
          if (data.senderId === LIVE_CHANNEL_SENDER_ID) return;
          if (
            (data.action === 'extend-hold' || data.action === 'confirm') &&
            (data.lookupToken === current.lookupToken || (data.reservationId && data.reservationId === current.reservationId))
          ) {
            this.loadBooking(current.lookupToken);
          }
        };
      }
    } catch {
      // Bỏ qua nếu không hỗ trợ BroadcastChannel
    }

    const paramMap$ = this.route.paramMap ?? of(this.route.snapshot?.paramMap ?? { get: () => null });
    const queryParams$ = this.route.queryParams ?? of(this.route.snapshot?.queryParams ?? {});

    paramMap$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const token = typeof params.get === 'function' ? params.get('token') : null;
      if (token) {
        this.handleRouteTokenChange(token.trim(), this.currentQueryParams);
      } else if (this.activeRouteToken) {
        this.handleRouteTokenChange('', this.currentQueryParams);
      } else if (!this.hasInitialized) {
        const snapshotQuery = this.route.snapshot?.queryParams as Params | undefined;
        const queryToken = typeof snapshotQuery?.['token'] === 'string' ? snapshotQuery['token'].trim() : undefined;
        if (queryToken) {
          this.handleRouteTokenChange(queryToken, this.currentQueryParams);
        } else {
          this.handleRouteTokenChange('', this.currentQueryParams);
        }
      }
    });

    queryParams$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(query => {
      this.currentQueryParams = (query ?? this.route.snapshot?.queryParams ?? {}) as Params;
      this.routeQueryParamsSignal.set(this.currentQueryParams);
      this.hasQueryEmission.set(true);
      const typedQuery = query as Params | undefined;
      const queryToken = typeof typedQuery?.['token'] === 'string' ? typedQuery['token'].trim() : undefined;
      const paramToken = typeof this.route.snapshot?.paramMap?.get === 'function' ? this.route.snapshot.paramMap.get('token') : null;
      const token = (this.activeRouteToken || paramToken || queryToken || '').trim();
      if (token) {
        this.handleRouteTokenChange(token, this.currentQueryParams);
      } else {
        this.handleRouteTokenChange('', this.currentQueryParams);
      }
    });
  }

  handleRouteTokenChange(token: string, queryParams: Params): void {
    const isFirstRun = !this.hasInitialized;
    this.hasInitialized = true;

    if (token) {
      this.activeRouteTokenSignal.set(token);
      if (token !== this.activeRouteToken) {
        this.activeRouteToken = token;
        this.requestGeneration++;
        this.bookingGeneration++;
        this.holdSubmissionGeneration++;
        this.copySessionId++;
        this.booking.set(null);
        this.holdDetail.set(null);
        this.clearHoldTimer();
        this.clearQuoteTimer();
        this.loading.set(false);
        if (this.copyTimeout) {
          clearTimeout(this.copyTimeout);
          this.copyTimeout = undefined;
        }
        this.isCopied.set(false);
        this.error.set('');
        this.holdError.set(null);
        this.loadBooking(token);
      }
    } else {
      const wasTokenActive = Boolean(this.activeRouteToken);
      this.activeRouteToken = '';
      this.activeRouteTokenSignal.set('');
      if (wasTokenActive) {
        this.bookingGeneration++;
        this.holdSubmissionGeneration++;
        this.copySessionId++;
        this.booking.set(null);
        this.holdDetail.set(null);
        this.clearHoldTimer();
        if (this.copyTimeout) {
          clearTimeout(this.copyTimeout);
          this.copyTimeout = undefined;
        }
        this.isCopied.set(false);
        this.error.set('');
        this.holdError.set(null);
      }

      const incomingPromo = typeof queryParams?.['promoCode'] === 'string'
        ? queryParams['promoCode'].trim().toUpperCase()
        : '';
      if (incomingPromo) {
        this.promoCodeInput.set(incomingPromo);
        this.appliedPromoCode.set(incomingPromo);
      } else if (wasTokenActive) {
        this.promoCodeInput.set('');
        this.appliedPromoCode.set(null);
      }

      this.restoreDraftFromSessionStorage(queryParams);

      const previewSig = JSON.stringify([
        queryParams?.['propertySlug'], queryParams?.['roomTypeId'],
        queryParams?.['checkInDate'], queryParams?.['checkOutDate'],
        queryParams?.['rentalType'], queryParams?.['guests'],
        queryParams?.['checkInTime'],
        queryParams?.['durationHours'] ?? queryParams?.['hours'],
        queryParams?.['roomsCount'],
        incomingPromo || null
      ]);
      if (wasTokenActive || (isFirstRun && previewSig) || (previewSig && previewSig !== this.lastPreviewParamsSig)) {
        this.lastPreviewParamsSig = previewSig;
        this.loadPreview();
      }
    }
  }

  loadPreview(): void {
    if (this.isSubmitting()) return;
    const generation = ++this.requestGeneration;
    this.error.set('');
    this.holdError.set(null);
    this.promoError.set('');
    this.quote.set(null);
    this.isQuoteExpired.set(false);
    this.quoteRemainingSeconds.set(0);
    this.clearQuoteTimer();

    try {
      const params = Object.keys(this.currentQueryParams || {}).length > 0
        ? this.currentQueryParams
        : (this.route.snapshot?.queryParams ?? {});
      const hasExplicitStayParam = Boolean(
        params['rentalType'] ||
        params['checkInDate'] ||
        params['checkOutDate'] ||
        params['checkInTime'] ||
        params['durationHours'] != null ||
        params['hours'] != null ||
        params['guests'] != null
      );
      if (!params['propertySlug'] || !params['roomTypeId']) {
        if (hasExplicitStayParam) {
          try {
            this.stay.set(readPublicStay(params));
          } catch {
            this.stay.set(null);
          }
        } else {
          this.stay.set(null);
        }
        this.loading.set(false);
        this.error.set('');
        return;
      }
      const stay = readPublicStay(params);
      this.stay.set(stay);
      const activePromo = this.appliedPromoCode()?.trim().toUpperCase() || null;
      this.loading.set(true);
      this.publicBookingService.getPropertyBySlug(params['propertySlug']).pipe(
        switchMap(property => {
          if (generation !== this.requestGeneration) throw new Error('Yêu cầu đã thay đổi.');
          this.property.set(property);
          const quotePayload: CalculatePublicQuoteRequest = {
            propertySlug: params['propertySlug'],
            roomTypeId: params['roomTypeId'],
            ...publicStayInterval(stay, property),
            ...(activePromo ? { promoCode: activePromo } : {})
          };
          return this.publicBookingService.calculateQuote(quotePayload);
        }),
        takeUntilDestroyed(this.destroyRef),
      ).subscribe({
        next: price => {
          if (generation !== this.requestGeneration) {
            this.loading.set(false);
            return;
          }
          const typedPrice = price as QuoteWithPromo;
          if (typedPrice.promoCode) {
            this.appliedPromoCode.set(typedPrice.promoCode);
            this.promoCodeInput.set(typedPrice.promoCode);
          }
          this.quote.set(price);
          this.loading.set(false);
          this.startQuoteCountdown(price.expiresAtUtc);
        },
        error: err => {
          if (generation !== this.requestGeneration) {
            this.loading.set(false);
            return;
          }
          if (activePromo && err instanceof HttpErrorResponse && err.status === 400) {
            const msg = this.extractPromoErrorMessage(err);
            this.appliedPromoCode.set(null);
            this.promoError.set(msg);
            const property = this.property();
            if (property) {
              this.publicBookingService.calculateQuote({
                propertySlug: params['propertySlug'],
                roomTypeId: params['roomTypeId'],
                ...publicStayInterval(stay, property)
              }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
                next: fallbackPrice => {
                  if (generation !== this.requestGeneration) return;
                  this.quote.set(fallbackPrice);
                  this.loading.set(false);
                  this.startQuoteCountdown(fallbackPrice.expiresAtUtc);
                },
                error: () => {
                  this.loading.set(false);
                  this.error.set('Chưa kiểm tra được giá. Vui lòng thử lại hoặc chọn lại phòng.');
                }
              });
              return;
            }
          }
          this.loading.set(false);
          this.error.set('Chưa kiểm tra được giá. Vui lòng thử lại hoặc chọn lại phòng.');
        },
      });
    } catch (error) {
      this.loading.set(false);
      this.error.set(error instanceof Error ? error.message : 'Lựa chọn không hợp lệ.');
    }
  }

  applyPromoCode(): void {
    const candidate = this.promoCodeInput().trim().toUpperCase();
    if (!candidate) {
      this.promoError.set('Vui lòng nhập mã khuyến mãi trước khi áp dụng.');
      return;
    }

    this.requoteWithPromo(candidate);
  }

  clearPromoCode(): void {
    this.promoCodeInput.set('');
    this.appliedPromoCode.set(null);
    this.promoError.set('');
    this.requoteWithPromo(null);
  }

  private requoteWithPromo(promoCode: string | null): void {
    const property = this.property();
    const stay = this.stay();
    const params = Object.keys(this.currentQueryParams || {}).length > 0
      ? this.currentQueryParams
      : (this.route.snapshot?.queryParams ?? {});

    if (!property || !stay || !params['propertySlug'] || !params['roomTypeId']) {
      this.promoError.set('Chưa có đủ thông tin phòng để kiểm tra mã khuyến mãi.');
      return;
    }

    const generation = this.requestGeneration;
    this.isApplyingPromo.set(true);
    this.promoError.set('');

    const payload: CalculatePublicQuoteRequest = {
      propertySlug: params['propertySlug'],
      roomTypeId: params['roomTypeId'],
      ...publicStayInterval(stay, property),
      ...(promoCode ? { promoCode } : {})
    };

    this.publicBookingService.calculateQuote(payload).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: price => {
        if (generation !== this.requestGeneration) {
          this.isApplyingPromo.set(false);
          return;
        }
        const typedPrice = price as QuoteWithPromo;
        const resolvedCode = promoCode ? (typedPrice.promoCode || promoCode) : null;
        this.appliedPromoCode.set(resolvedCode);
        if (resolvedCode) {
          this.promoCodeInput.set(resolvedCode);
        }
        this.quote.set(price);
        this.isApplyingPromo.set(false);
        this.isQuoteExpired.set(false);
        this.startQuoteCountdown(price.expiresAtUtc);
        if (resolvedCode) {
          this.showToast(
            'Đã áp dụng mã khuyến mãi',
            `Mã ${resolvedCode} đã được áp dụng vào báo giá chính thức.`,
            'info'
          );
        }
      },
      error: err => {
        this.isApplyingPromo.set(false);
        this.promoError.set(this.extractPromoErrorMessage(err));
      }
    });
  }

  private extractPromoErrorMessage(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { message?: string; title?: string } | null;
      if (body?.message) return body.message;
      if (body?.title) return body.title;
    }
    return 'Mã khuyến mãi không hợp lệ, đã hết hạn hoặc không đủ điều kiện áp dụng.';
  }

  startQuoteCountdown(expiresAtUtc?: string): void {
    this.clearQuoteTimer();

    const expireTime = expiresAtUtc ? new Date(expiresAtUtc).getTime() : NaN;
    if (!Number.isFinite(expireTime)) {
      this.quoteRemainingSeconds.set(0);
      this.isQuoteExpired.set(true);
      return;
    }

    const tickQuote = () => {
      const diff = Math.max(0, Math.floor((expireTime - Date.now()) / 1000));
      this.quoteRemainingSeconds.set(diff);
      if (diff <= 0) {
        this.isQuoteExpired.set(true);
        this.clearQuoteTimer();
      } else {
        this.isQuoteExpired.set(false);
      }
    };

    tickQuote();
    if (this.quoteRemainingSeconds() > 0) {
      this.quoteTimerInterval = setInterval(tickQuote, 1000);
    }
  }

  loadBooking(token: string): void {
    this.clearQuoteTimer();
    this.clearHoldTimer();
    const generation = ++this.bookingGeneration;
    this.loading.set(true);

    this.publicBookingService.getBookingByToken(token).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: detail => {
        if (generation !== this.bookingGeneration) return;
        this.loading.set(false);
        this.booking.set(detail);
        if (
          detail.preferFullPayment === true ||
          (detail.depositRequired ?? 0) <= 0 ||
          (detail.depositRequired ?? 0) >= detail.totalAmount
        ) {
          this.paymentScope.set('full');
        }

        if (detail.status === 'Confirmed' || detail.status === 'CheckedIn') {
          this.router.navigate(['/booking/status', token]);
          return;
        }

        this.startHoldCountdown(detail.holdExpiresAtUtc, detail.status);
      },
      error: () => {
        if (generation !== this.bookingGeneration) return;
        this.loading.set(false);
        this.booking.set(null);
        this.clearHoldTimer();
        this.error.set('Không tìm thấy giữ phòng hoặc không thể tải dữ liệu.');
      },
    });
  }

  startHoldCountdown(holdExpiresAtUtc?: string, status?: string): void {
    this.clearHoldTimer();

    if (status === 'Expired') {
      this.remainingSeconds.set(0);
      this.secondsRemaining.set(0);
      this.isExpired.set(true);
      return;
    }

    const expireTime = holdExpiresAtUtc ? new Date(holdExpiresAtUtc).getTime() : NaN;
    if (!Number.isFinite(expireTime)) {
      this.remainingSeconds.set(0);
      this.secondsRemaining.set(0);
      this.isExpired.set(true);
      return;
    }

    const tickHold = () => {
      if (this.booking()?.status === 'Expired') {
        this.remainingSeconds.set(0);
        this.secondsRemaining.set(0);
        this.isExpired.set(true);
        this.clearHoldTimer();
        return;
      }

      const diff = Math.max(0, Math.floor((expireTime - Date.now()) / 1000));
      this.remainingSeconds.set(diff);
      this.secondsRemaining.set(diff);

      if (diff <= 0) {
        this.isExpired.set(true);
        this.clearHoldTimer();
      } else {
        this.isExpired.set(false);
      }
    };

    tickHold();
    if (this.secondsRemaining() > 0 && !this.isExpired()) {
      this.timerInterval = setInterval(tickHold, 1000);
    }
  }

  extendHold(): void {
    const detail = this.booking();
    if (!detail?.lookupToken || this.isExtendingHold() || this.isHoldExpired() || !this.canExtendHold()) {
      return;
    }

    const token = detail.lookupToken;
    const gen = this.bookingGeneration;
    this.isExtendingHold.set(true);
    this.extendHoldError.set('');

    this.publicBookingService.extendHold(token).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: updated => {
        if (this.isDestroyed || gen !== this.bookingGeneration || this.booking()?.lookupToken !== token) return;
        this.isExtendingHold.set(false);
        this.extendHoldError.set('');
        this.booking.set({
          ...updated,
          holdExtensionCount: updated.holdExtensionCount ?? 1,
          canExtendHold: false
        });
        this.startHoldCountdown(updated.holdExpiresAtUtc, updated.status);
        this.alertService.success('Đã gia hạn thêm 5 phút giữ phòng.', 'Gia hạn thành công');
      },
      error: err => {
        if (this.isDestroyed || gen !== this.bookingGeneration || this.booking()?.lookupToken !== token) return;
        this.isExtendingHold.set(false);
        const serverMsg = typeof err?.error?.message === 'string' && !/failed|exception|stacktrace/i.test(err.error.message)
          ? err.error.message
          : 'Không thể gia hạn thời gian giữ phòng lúc này. Vui lòng hoàn tất đặt phòng hoặc thử lại.';
        this.extendHoldError.set(serverMsg);
        if (err?.status === 409) {
          this.loadBooking(token);
        }
      }
    });
  }

  validateForm(): boolean {
    if (!this.showGuestInputFields() && !this.bookingForSomeoneElse()) {
      const accountPhone = this.accountDisplayPhone();
      const matchedDial = matchDialCodeFromE164(accountPhone);
      if (matchedDial) {
        this.selectedCountryCode.set(matchedDial.dialCode);
      }
      this.guestName = this.accountDisplayName();
      this.guestEmail = this.accountDisplayEmail();
      this.guestPhone = accountPhone ? this.formatPrefilledLocalPhone(accountPhone) : '';
    }
    this.submitted.set(true);
    const invalidField = (['name', 'phone', 'email'] as const).find(field => this.fieldError(field, true));
    if (invalidField) {
      this.element.nativeElement.querySelector<HTMLInputElement>(`#hold-${invalidField}`)?.focus();
      return false;
    }
    return true;
  }

  confirmBooking(): void {
    if (this.isSubmitting() || this.loading() || this.booking() || this.isQuoteExpired()) return;
    if (!this.validateForm()) return;

    const price = this.quote();
    const quoteExpiresMs = price?.expiresAtUtc ? new Date(price.expiresAtUtc).getTime() : NaN;
    if (!price || !Number.isFinite(quoteExpiresMs) || quoteExpiresMs <= Date.now() || this.isQuoteExpired()) {
      this.quote.set(null);
      this.isQuoteExpired.set(true);
      const expiredMsg = 'Giá chưa có hoặc đã hết hiệu lực. Vui lòng kiểm tra lại giá.';
      this.error.set(expiredMsg);
      this.holdError.set({
        title: 'Báo giá đã hết hạn',
        message: 'Mức giá phòng đã hết thời gian hiệu lực. Vui lòng bấm kiểm tra lại giá phòng để cập nhật mức giá mới nhất.',
        type: 'expired',
        isRetryable: false,
      });
      this.toast.set(null);
      return;
    }

    // ── Option A (Strict Gate) Verification Check ──
    const isUserPreVerified = this.isAccountPhoneVerified();

    // If not verified in current session AND not a pre-verified logged-in user matching phone:
    if (!this.verifiedFirebaseIdToken() && !isUserPreVerified) {
      this.showPhoneOtpModal.set(true);
      return;
    }

    this.executeCreateHold(this.verifiedFirebaseIdToken() ?? undefined);
  }

  openPhoneVerifyModal(): void {
    this.phoneVerifyAttempted.set(true);
    if (this.fieldError('phone')) {
      this.element.nativeElement.querySelector<HTMLInputElement>('#hold-phone')?.focus();
      return;
    }
    this.showPhoneOtpModal.set(true);
  }

  toggleUseLoyaltyPoints(enabled: boolean): void {
    this.useLoyaltyPoints.set(enabled);
    if (enabled && this.pointsToRedeemInput() <= 0) {
      this.pointsToRedeemInput.set(this.maxRedeemablePoints());
    } else if (!enabled) {
      this.pointsToRedeemInput.set(0);
    }
  }

  onPointsToRedeemChange(value: number | string): void {
    const parsed = Math.floor(Number(value) || 0);
    const clamped = Math.max(0, Math.min(parsed, this.maxRedeemablePoints()));
    this.pointsToRedeemInput.set(clamped);
  }

  private loadAuthenticatedGuestContext(): void {
    this.authStateVersion.update(v => v + 1);
    if (!this.authService?.isLoggedIn) return;
    const currentUser = this.authService.currentUser as UserDtoWithVerification | null | undefined;
    if (currentUser) {
      this.authUserSignal.set(currentUser);
      if (!this.bookingForSomeoneElse()) {
        if (!this.guestName && currentUser.fullName) this.guestName = currentUser.fullName;
        if (!this.guestEmail && currentUser.email && !this.isSyntheticPhoneEmail(currentUser.email)) {
          this.guestEmail = currentUser.email;
        }
        if (!this.guestPhone && currentUser.phoneNumber) {
          this.guestPhone = this.formatPrefilledLocalPhone(currentUser.phoneNumber);
        }
      }
    }

    if (this.guestAccountService && typeof this.guestAccountService.getMe === 'function') {
      this.guestAccountService.getMe().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (me) => {
          this.guestMe.set(me);
          this.authStateVersion.update(v => v + 1);
          if (!this.bookingForSomeoneElse()) {
            if (!this.guestName && me.fullName) this.guestName = me.fullName;
            if (!this.guestEmail && me.email && !this.isSyntheticPhoneEmail(me.email)) {
              this.guestEmail = me.email;
            }
            if (!this.guestPhone && me.phoneNumber) {
              this.guestPhone = this.formatPrefilledLocalPhone(me.phoneNumber);
            }
          }
        },
        error: () => {}
      });
    }

    if (this.guestAccountService && typeof this.guestAccountService.getLoyaltyProfile === 'function') {
      this.guestAccountService.getLoyaltyProfile().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (profile) => {
          this.guestMemberships.set(profile?.memberships ?? []);
        },
        error: () => {}
      });
    }
  }

  onPhoneVerifiedForHold(event: { success: boolean; phoneNumber: string; firebaseIdToken?: string }): void {
    if (event.success && event.firebaseIdToken) {
      const normalizedCurrent = this.getNormalizedPhone();
      const verifiedE164 = normalizedCurrent || (event.phoneNumber ? this.normalizePhoneSimple(event.phoneNumber) : '');
      this.verifiedE164Phone.set(verifiedE164 || null);
      this.verifiedFirebaseIdToken.set(event.firebaseIdToken);
      this.isPhoneOtpVerified.set(true);
      if (!this.validateForm()) {
        return;
      }
      this.executeCreateHold(event.firebaseIdToken);
    }
  }

  getNormalizedPhone(): string {
    return this.normalizePhoneInput(this.guestPhone, this.selectedCountryCode());
  }

  private formatPrefilledLocalPhone(phone: string): string {
    const cleaned = phone.trim().replace(/[\s.\-]/g, '');
    if (this.selectedCountryCode() === '+84' && cleaned.startsWith('+84') && cleaned.length > 3) {
      return formatLocalPhoneForDisplay(`0${cleaned.slice(3)}`, '+84');
    }
    return cleaned.startsWith('+') ? cleaned : formatLocalPhoneForDisplay(cleaned, this.selectedCountryCode());
  }

  private normalizePhoneInput(phone: string, countryCode: string): string {
    const trimmed = phone.trim();
    if (!trimmed) return '';
    if (!/^\+?[0-9\s.\-]+$/.test(trimmed)) {
      return trimmed;
    }
    const raw = trimmed.replace(/[\s.\-]/g, '');
    if (!raw || raw === '+') return raw;
    if (raw.startsWith('+')) return raw;
    const national = raw.startsWith('0') ? raw.slice(1) : raw;
    if (!national) return '';
    return `${countryCode}${national}`;
  }

  private normalizePhoneSimple(phone: string): string {
    const cleaned = phone.replace(/[\s.\-]/g, '');
    if (cleaned.startsWith('0')) return '+84' + cleaned.substring(1);
    if (!cleaned.startsWith('+')) return '+84' + cleaned;
    return cleaned;
  }

  private executeCreateHold(firebaseIdToken?: string): void {
    const price = this.quote();
    if (!price) return;

    try {
      const params = Object.keys(this.currentQueryParams || {}).length > 0
        ? this.currentQueryParams
        : (this.route.snapshot?.queryParams ?? {});
      const stay = this.stay() ?? readPublicStay(params);
      const property = this.property();
      if (!property) throw new Error('Chưa có dữ liệu cơ sở.');

      const interval = publicStayInterval(stay, property);
      const normalizedPhone = this.getNormalizedPhone();
      const currentUser = this.authService?.currentUser;

      const activePromo = this.quoteWithPromo()?.promoCode?.trim().toUpperCase()
        || this.appliedPromoCode()?.trim().toUpperCase()
        || '';
      const trimmedSpecialRequests = this.specialRequests().trim();
      const pointsToRedeem = this.effectivePointsToRedeem();

      const isFullPaymentScope =
        this.paymentScope() === 'full' ||
        this.effectiveDepositRequired() <= 0 ||
        this.effectiveDepositRequired() >= this.quoteTotal();

      const requestPayload: CreateGuestHoldRequest = {
        propertySlug: params['propertySlug'],
        roomTypeId: params['roomTypeId'],
        rentalType: interval.rentalType,
        startAtUtc: interval.startAtUtc,
        endAtUtc: interval.endAtUtc,
        guestName: this.guestName.trim(),
        guestEmail: this.guestEmail.trim(),
        guestPhone: normalizedPhone,
        numberOfGuests: stay.guests,
        expectedTotalAmount: price.totalAmount,
        firebaseIdToken: firebaseIdToken,
        guestUserId: currentUser?.id,
        paymentMethodPreference: this.selectedPaymentMethod === 'PayAtHotel' ? 'Cash' : this.selectedPaymentMethod,
        preferFullPayment: isFullPaymentScope,
        ...(activePromo ? { promoCode: activePromo } : {}),
        ...(pointsToRedeem > 0 ? { pointsToRedeem } : {}),
        ...(trimmedSpecialRequests ? { specialRequests: trimmedSpecialRequests } : {})
      };

      const payloadSig = JSON.stringify({
        propertySlug: requestPayload.propertySlug,
        roomTypeId: requestPayload.roomTypeId,
        rentalType: requestPayload.rentalType,
        startAtUtc: requestPayload.startAtUtc,
        endAtUtc: requestPayload.endAtUtc,
        guestName: requestPayload.guestName,
        guestEmail: requestPayload.guestEmail,
        guestPhone: requestPayload.guestPhone,
        numberOfGuests: requestPayload.numberOfGuests,
        expectedTotalAmount: requestPayload.expectedTotalAmount,
        paymentMethodPreference: requestPayload.paymentMethodPreference,
        preferFullPayment: requestPayload.preferFullPayment ?? false,
        promoCode: requestPayload.promoCode ?? null,
        pointsToRedeem: requestPayload.pointsToRedeem ?? 0,
        specialRequests: requestPayload.specialRequests ?? null
      });

      if (this.lastSubmittedPayloadSig && this.lastSubmittedPayloadSig !== payloadSig) {
        this.currentIdempotencyKey = crypto.randomUUID();
      }
      this.lastSubmittedPayloadSig = payloadSig;
      requestPayload.idempotencyKey = this.currentIdempotencyKey;

      this.error.set('');
      this.holdError.set(null);
      this.toast.set(null);
      this.isSubmitting.set(true);
      const submissionGen = ++this.holdSubmissionGeneration;

      this.publicBookingService.createHold(requestPayload).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: detail => {
          if (submissionGen !== this.holdSubmissionGeneration) return;
          this.isSubmitting.set(false);
          const trimmedToken = detail?.lookupToken?.trim();
          if (!detail || !trimmedToken) {
            const errState: HoldErrorState = {
              title: 'Chưa thể xác nhận giữ phòng',
              message: 'Hệ thống chưa nhận được mã giữ phòng hợp lệ từ máy chủ. Vui lòng thử lại cùng yêu cầu.',
              note: 'Thông tin đã nhập vẫn được giữ lại.',
              type: 'server',
              isRetryable: true,
            };
            this.holdError.set(errState);
            this.error.set(errState.message);
            this.toast.set(null);
            return;
          }
          this.holdDetail.set(detail);
          this.holdSubmittedSuccessfully = true;
          this.hasDirtyUserInput.set(false);
          this.clearDraftFromSessionStorage();
          this.holdError.set(null);
          this.error.set('');
          this.toast.set(null);
          this.router.navigate(['/booking/status', trimmedToken], {
            queryParams: {
              paymentMethod: this.selectedPaymentMethod,
              paymentScope: isFullPaymentScope ? 'full' : 'deposit',
            }
          });
        },
        error: err => {
          if (submissionGen !== this.holdSubmissionGeneration) return;
          this.isSubmitting.set(false);
          const errorCode = err?.error?.errorCode || err?.error?.code;
          if (errorCode === 'ERR_PHONE_VERIFICATION_REQUIRED' || errorCode === 'ERR_PHONE_MISMATCH') {
            this.showPhoneOtpModal.set(true);
            return;
          }
          const parsed = this.parseHoldError(err);
          this.holdError.set(parsed);
          this.error.set(parsed.message);
          this.toast.set(null);
        },
      });
    } catch (error) {
      this.isSubmitting.set(false);
      const parsed = this.parseHoldError(error);
      this.holdError.set(parsed);
      this.error.set(parsed.message);
      this.toast.set(null);
    }
  }

  onPhoneKeyDown(event: KeyboardEvent): void {
    // Retained for compatibility without blocking valid international characters
  }

  onPhoneInput(event?: Event): void {
    if (event?.target) {
      const input = event.target as HTMLInputElement;
      this.guestPhone = input.value;
    }
  }

  isValidPhoneNumber(phone: string): boolean {
    if (!phone) return false;
    const trimmed = phone.trim();
    if (!/^\+?[0-9\s.\-]+$/.test(trimmed)) {
      return false;
    }
    const cleaned = trimmed.replace(/[\s.\-]/g, '');

    // 0. Support Google Identity Platform / Firebase Test Numbers
    if (cleaned === '+84123456789' || cleaned === '0123456789' || cleaned === '123456789') return true;

    // 1. Vietnamese domestic mobile: 10 digits starting with 03, 05, 07, 08, 09
    const vnDomestic = /^0(3[2-9]|5[25689]|7[06-9]|8[1-9]|9[0-9])[0-9]{7}$/;
    if (vnDomestic.test(cleaned)) return true;

    // 2. Vietnamese international mobile: +84 followed by 9 digits (3, 5, 7, 8, 9)
    const vnIntl = /^\+84(3[2-9]|5[25689]|7[06-9]|8[1-9]|9[0-9])[0-9]{7}$/;
    if (vnIntl.test(cleaned)) return true;

    // 3. International format (E.164): starts with +, country code cannot start with 0, not +84, total 8-15 digits
    const genericIntl = /^\+(?!84)[1-9][0-9]{7,14}$/;
    if (genericIntl.test(cleaned)) return true;

    return false;
  }

  fieldError(field: 'name' | 'phone' | 'email', touched: boolean | null = false): string {
    const shouldValidate =
      this.submitted() ||
      Boolean(touched) ||
      (field === 'phone' && this.phoneVerifyAttempted());
    if (!shouldValidate) return '';
    if (field === 'name') return this.guestName.trim() ? '' : 'Vui lòng nhập họ và tên.';
    if (field === 'phone') {
      const rawPhone = this.guestPhone.trim();
      if (!rawPhone) return 'Vui lòng nhập số điện thoại.';
      const normalized = this.getNormalizedPhone();
      if (!this.isValidPhoneNumber(normalized)) {
        if (!rawPhone.startsWith('+') && this.selectedCountryCode() === '+84') {
          return 'Số điện thoại không hợp lệ. Vui lòng nhập 9–10 chữ số (VD: 912 345 678 hoặc 0912 345 678).';
        }
        return 'Số điện thoại không hợp lệ. Vui lòng kiểm tra lại theo mã quốc gia đã chọn.';
      }
      return '';
    }
    const email = this.guestEmail.trim();
    if (!email) return 'Vui lòng nhập email hợp lệ.';
    return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email) ? '' : 'Vui lòng nhập email hợp lệ.';
  }

  copyToken(token: string): void {
    if (!token || this.isDestroyed) return;
    const currentBooking = this.booking();
    const contextToken = currentBooking?.lookupToken ?? token;
    if (currentBooking && currentBooking.lookupToken !== token) return;

    const opId = ++this.copySessionId;

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(token).then(() => {
        if (this.isDestroyed || opId !== this.copySessionId) return;
        if (this.booking()?.lookupToken !== contextToken) return;

        this.isCopied.set(true);
        if (this.copyTimeout) {
          clearTimeout(this.copyTimeout);
        }
        this.copyTimeout = setTimeout(() => {
          if (!this.isDestroyed && opId === this.copySessionId) {
            this.isCopied.set(false);
          }
          this.copyTimeout = undefined;
        }, 2000);
      }).catch(() => {
        if (this.isDestroyed || opId !== this.copySessionId) return;
        if (this.booking()?.lookupToken !== contextToken) return;

        this.isCopied.set(false);
        this.showToast('Sao chép mã', 'Không thể tự động sao chép mã. Vui lòng chọn và sao chép thủ công.', 'warning');
      });
    } else {
      if (this.isDestroyed || opId !== this.copySessionId) return;
      this.isCopied.set(false);
      this.showToast('Sao chép mã', 'Trình duyệt không hỗ trợ tự động sao chép. Vui lòng chọn và sao chép thủ công.', 'warning');
    }
  }

  clearHoldError(): void {
    this.holdError.set(null);
    this.error.set('');
  }

  parseHoldError(err: unknown): HoldErrorState {
    const httpErr = (err && typeof err === 'object' ? err : {}) as {
      status?: number;
      name?: string;
      message?: string;
      error?: { message?: string } | ProgressEvent;
    };
    const errMsg = httpErr.error && !(httpErr.error instanceof ProgressEvent) ? httpErr.error.message : undefined;
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const isProgressEvent = typeof ProgressEvent !== 'undefined' && httpErr.error instanceof ProgressEvent;
    const status = httpErr.status ?? (isProgressEvent ? 0 : undefined);
    const rawMsg = String(errMsg || httpErr.message || err || '');
    const isNetwork =
      isOffline ||
      status === 0 ||
      httpErr.name === 'TimeoutError' ||
      /failed to fetch|networkerror|network request failed|load failed|connection refused|timeout/i.test(rawMsg);

    if (isNetwork) {
      return {
        title: 'Không thể kết nối máy chủ',
        message: 'Chưa xác định được kết quả giữ phòng. Vui lòng kiểm tra kết nối rồi thử lại.',
        note: 'Thông tin đã nhập vẫn được giữ lại.',
        type: 'network',
        isRetryable: true,
      };
    }

    if (status && status >= 500) {
      return {
        title: 'Hệ thống tạm thời gián đoạn',
        message: 'Máy chủ đang gặp sự cố khi xử lý lệnh giữ phòng. Yêu cầu của bạn chưa được hoàn tất, vui lòng thử lại sau giây lát.',
        note: 'Thông tin đã nhập vẫn được giữ lại.',
        type: 'server',
        isRetryable: true,
      };
    }

    if (status === 409) {
      const serverMsg = typeof errMsg === 'string' && !/failed|exception|error/i.test(errMsg)
        ? errMsg
        : 'Hạng phòng này vừa được khách khác đặt hoặc đang trong phiên giữ chỗ. Vui lòng chọn thời gian hoặc hạng phòng khác.';
      return {
        title: 'Phòng không còn khả dụng',
        message: serverMsg,
        type: 'business',
        isRetryable: false,
      };
    }

    if (status === 400) {
      const serverMsg = typeof errMsg === 'string' && !/failed|exception|error/i.test(errMsg)
        ? errMsg
        : 'Thông tin giữ phòng chưa hợp lệ hoặc đã có thay đổi. Vui lòng kiểm tra lại thông tin.';
      return {
        title: 'Thông tin chưa hợp lệ',
        message: serverMsg,
        type: 'business',
        isRetryable: false,
      };
    }

    const candidateMsg = typeof errMsg === 'string' ? errMsg : '';
    const isClean = candidateMsg && !/failed to fetch|object Object|stacktrace|nullreference/i.test(candidateMsg);
    return {
      title: 'Chưa thể giữ phòng',
      message: isClean
        ? candidateMsg
        : 'Hệ thống chưa thể xử lý yêu cầu giữ phòng lúc này. Vui lòng kiểm tra lại tình trạng phòng hoặc thử lại.',
      type: 'business',
      isRetryable: true,
    };
  }

  showToast(title: string, message: string, type: 'warning' | 'error' | 'info' = 'warning'): void {
    if (type === 'error' && this.holdError()) {
      return;
    }
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
      this.toastTimeout = undefined;
    }
    this.toast.set({ title, message, type });
    this.toastTimeout = setTimeout(() => {
      this.dismissToast();
    }, 4500);
  }

  dismissToast(): void {
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
      this.toastTimeout = undefined;
    }
    this.toast.set(null);
  }

  formatDisplayDate(isoDate?: string | null): string {
    if (!isoDate) return '';
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
    if (!match) return isoDate;
    return `${match[3]}/${match[2]}/${match[1]}`;
  }

  formatCountdown(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  formattedTimeRemaining(): string {
    return this.formatCountdown(this.secondsRemaining());
  }

  statusLabel(status?: string): string {
    if (!status) return 'Đang xử lý';
    const labels: Record<string, string> = {
      'PendingPayment': 'Chờ thanh toán',
      'Confirmed': 'Đã xác nhận',
      'CheckedIn': 'Đang lưu trú',
      'CheckedOut': 'Đã trả phòng',
      'Cancelled': 'Đã hủy',
      'Expired': 'Đã hết hạn'
    };
    return labels[status] ?? status;
  }

  statusBadgeClass(status?: string): string {
    switch (status) {
      case 'PendingPayment':
        return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35';
      case 'Confirmed':
        return 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-[var(--status-success-border)]';
      case 'CheckedIn':
        return 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/35';
      case 'Expired':
      case 'Cancelled':
        return 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[var(--status-danger-border)]';
      default:
        return 'bg-teal-50 text-teal-700 border-teal-100 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/35';
    }
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    this.copySessionId++;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    this.clearHoldTimer();
    this.clearQuoteTimer();
    if (this.copyTimeout) {
      clearTimeout(this.copyTimeout);
      this.copyTimeout = undefined;
    }
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
      this.toastTimeout = undefined;
    }
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.close();
      } catch {
        // ignore
      }
      this.broadcastChannel = undefined;
    }
  }
}
export { BookingHoldPageComponent as BookingHoldPage };
