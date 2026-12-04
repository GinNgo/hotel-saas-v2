import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { AlertService } from '../../core/services/alert.service';
import { GuestBookingDetailDto } from '../../core/models/public-booking.model';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';

export interface LookupErrorState {
  title: string;
  message: string;
  isRetryable?: boolean;
}

@Component({
  selector: 'app-booking-lookup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, VndCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] py-6 sm:py-8 font-sans">
      <div class="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">

        <!-- 1. BREADCRUMB -->
        <nav aria-label="Breadcrumb" class="flex items-center gap-2 text-xs text-[var(--text-muted)] print:hidden">
          <a routerLink="/booking" class="hover:text-[var(--brand-primary)] transition-colors">Trang chủ</a>
          <span>/</span>
          <span class="text-[var(--text-primary)] font-semibold">Tra cứu &amp; Quản lý Đặt phòng</span>
        </nav>

        <!-- 2. KHU VỰC TRA CỨU ĐẶT PHÒNG -->
        <section class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] p-6 sm:p-8 shadow-xs space-y-5 print:hidden">
          <div class="space-y-1.5">
            <h1 class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2.5">
              <i class="pi pi-search text-[var(--brand-primary)] text-lg" aria-hidden="true"></i>
              <span>Tra cứu &amp; Theo dõi đặt phòng</span>
            </h1>
            <p class="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              Nhập mã tra cứu để xem thông tin lưu trú, trạng thái đặt phòng và các khoản thanh toán của bạn.
            </p>
          </div>

          <form (ngSubmit)="onSearch()" class="space-y-3">
            <div>
              <label for="lookup-token-input" class="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                Mã tra cứu đặt phòng <span class="text-rose-500">*</span>
              </label>
              <div class="flex flex-col sm:flex-row gap-3">
                <input
                  id="lookup-token-input"
                  name="lookupToken"
                  type="text"
                  [(ngModel)]="searchToken"
                  (input)="clearInputError()"
                  placeholder="Nhập mã tra cứu được cung cấp khi giữ phòng"
                  class="min-h-11 flex-1 px-4 py-3 rounded-2xl bg-[var(--surface-canvas)] border border-[var(--border-strong)] font-mono text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:bg-[var(--surface-card)] focus:outline-2 focus:outline-[var(--focus-ring)] transition-all"
                  [ngClass]="{
                    'border-rose-400 ring-1 ring-rose-300': tokenError()
                  }"
                  [disabled]="isLoading()"
                  autocomplete="off"
                  required
                />
                <button
                  type="submit"
                  [disabled]="isLoading() || !searchToken.trim()"
                  class="min-h-11 px-6 py-3 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-[var(--brand-primary-fg)] font-bold text-xs sm:text-sm shadow-xs transition-all cursor-pointer shrink-0 flex items-center justify-center gap-2 min-w-[170px]"
                >
                  @if (isLoading()) {
                    <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                    <span>Đang tra cứu...</span>
                  } @else {
                    <i class="pi pi-search text-xs" aria-hidden="true"></i>
                    <span>Tra cứu đặt phòng</span>
                  }
                </button>
              </div>

              <!-- Lỗi inline validation khi token trống -->
              @if (tokenError()) {
                <p id="lookup-token-error" role="alert" class="text-xs text-[var(--status-danger-fg)] font-medium mt-1.5 flex items-center gap-1.5">
                  <i class="pi pi-exclamation-circle text-xs" aria-hidden="true"></i>
                  <span>{{ tokenError() }}</span>
                </p>
              }
              <p class="mt-2 text-xs text-[var(--text-muted)]">
                Mã tra cứu được cấp ngay khi giữ phòng hoặc xác nhận đặt chỗ. Khách thành viên có thể
                <a routerLink="/auth/login" [queryParams]="{ portal: 'guest', returnUrl: '/booking/profile' }" class="font-semibold text-[var(--brand-primary)] hover:underline">đăng nhập tài khoản</a>
                để xem toàn bộ lịch sử đặt phòng.
              </p>
            </div>
          </form>

          <!-- THÔNG BÁO LỖI HỆ THỐNG / TRA CỨU (INLINE PANEL) -->
          @if (searchError(); as err) {
            <div
              role="alert"
              aria-live="assertive"
              class="p-4 rounded-2xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] shadow-2xs space-y-2 transition-all animate-in fade-in"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-start gap-3 min-w-0">
                  <div class="w-8 h-8 rounded-xl bg-[var(--surface-card)] text-[var(--status-danger-fg)] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                    <i class="pi" [ngClass]="err.isRetryable ? 'pi-wifi text-xs' : 'pi-exclamation-triangle text-sm'" aria-hidden="true"></i>
                  </div>
                  <div class="min-w-0">
                    <h4 class="text-xs font-bold uppercase tracking-wider">
                      {{ err.title }}
                    </h4>
                    <p class="text-xs mt-0.5 leading-relaxed">
                      {{ err.message }}
                    </p>
                    @if (err.isRetryable) {
                      <div class="pt-2">
                        <button
                          type="button"
                          (click)="onSearch()"
                          class="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-2xs cursor-pointer transition-colors"
                        >
                          <i class="pi pi-refresh text-xs" aria-hidden="true"></i>
                          <span>Thử lại</span>
                        </button>
                      </div>
                    }
                  </div>
                </div>

                <button
                  type="button"
                  (click)="dismissSearchError()"
                  aria-label="Đóng thông báo lỗi"
                  title="Đóng thông báo"
                  class="min-h-11 min-w-11 flex items-center justify-center text-[var(--status-danger-fg)] hover:opacity-80 p-1 -mr-2 -mt-2 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  <i class="pi pi-times text-xs" aria-hidden="true"></i>
                </button>
              </div>
            </div>
          }
        </section>

        <!-- 3. KẾT QUẢ THEO DÕI ĐẶT PHÒNG -->
        @if (booking(); as detail) {
          <article class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] shadow-sm overflow-hidden space-y-0 animate-in fade-in duration-200 print:hidden">

            <!-- A. HEADER TỔNG QUAN -->
            <div class="p-6 sm:p-8 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--surface-subtle)]">
              <div class="space-y-1.5">
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
                    [class]="getStatusBadgeClass(detail.status)"
                  >
                    <i class="pi text-xs" [class]="getStatusIcon(detail.status)" aria-hidden="true"></i>
                    <span>{{ getStatusLabel(detail.status) }}</span>
                  </span>
                  <span class="text-xs font-mono font-bold text-[var(--text-primary)] bg-[var(--surface-card)] px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] shadow-2xs">
                    Mã đơn: {{ detail.confirmationCode }}
                  </span>
                </div>
                <h2 class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">{{ detail.propertyName }}</h2>
                @if (detail.propertyAddress) {
                  <p class="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                    <i class="pi pi-map-marker text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                    <span>{{ detail.propertyAddress }}</span>
                  </p>
                }
              </div>

              <!-- Nút in thông tin đặt phòng & chỉ đường -->
              <div class="flex flex-wrap items-center gap-2 print:hidden">
                @if (hasValidDirections(detail)) {
                  <a
                    [href]="getDirectionsUrl(detail)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="min-h-11 px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
                  >
                    <i class="pi pi-directions text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                    <span>Chỉ đường</span>
                  </a>
                }
                <button
                  type="button"
                  (click)="printConfirmation()"
                  class="min-h-11 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)] text-xs font-bold text-[var(--text-primary)] flex items-center gap-2 cursor-pointer shadow-2xs transition-colors"
                  [title]="getPrintButtonLabel(detail.status)"
                >
                  <i class="pi pi-print text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                  <span>{{ getPrintButtonLabel(detail.status) }}</span>
                </button>
              </div>
            </div>

            <!-- B. THỜI HẠN GIỮ PHÒNG (NẾU ĐƠN Ở TRẠNG THÁI CHỜ THANH TOÁN & CÓ DEADLINE) -->
            @if (detail.status === 'PendingPayment' && detail.holdExpiresAtUtc) {
              <div class="px-6 sm:px-8 py-4 bg-[var(--status-warning-bg)] border-b border-[var(--status-warning-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[var(--status-warning-fg)]">
                <div class="flex items-center gap-2.5">
                  <div class="w-8 h-8 rounded-xl bg-[var(--surface-card)] text-[var(--status-warning-fg)] flex items-center justify-center shrink-0">
                    <i class="pi pi-clock text-sm" aria-hidden="true"></i>
                  </div>
                  <div>
                    <div class="text-xs font-bold uppercase tracking-wider">Thời hạn giữ phòng tạm thời</div>
                    <p class="text-xs mt-0.5">
                      Vui lòng hoàn tất thanh toán cọc trước khi thời gian giữ chỗ kết thúc để được xác nhận phòng.
                    </p>
                  </div>
                </div>

                <div class="flex items-center gap-2 sm:text-right shrink-0">
                  @if (isHoldExpired()) {
                    <span class="px-3 py-1 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs font-extrabold border border-[var(--status-danger-border)]">
                      Đã hết hạn giữ phòng
                    </span>
                  } @else {
                    <div class="bg-[var(--surface-card)] px-3.5 py-1.5 rounded-xl border border-[var(--status-warning-border)] shadow-2xs font-mono tabular-nums font-black text-[var(--text-primary)] text-sm">
                      {{ formatCountdown(remainingSeconds()) }}
                    </div>
                  }
                </div>
              </div>
            }

            <!-- C. BƯỚC TIẾP THEO THEO TRẠNG THÁI (KHU VỰC HƯỚNG DẪN DUY NHẤT - TRÁNH TRÙNG LẶP) -->
            <div class="p-6 sm:p-8 pb-0">
              <div data-testid="next-steps-box" class="p-4 sm:p-5 rounded-2xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] flex items-start gap-3">
                <div class="w-8 h-8 rounded-xl bg-[var(--surface-card)] text-[var(--status-success-fg)] flex items-center justify-center shrink-0 mt-0.5">
                  <i class="pi pi-compass text-sm" aria-hidden="true"></i>
                </div>
                <div class="space-y-0.5">
                  <div class="text-xs font-bold uppercase tracking-wider text-[var(--status-success-fg)]">Bước tiếp theo</div>
                  <p class="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed font-medium">
                    {{ getNextStepMessage(detail.status) }}
                  </p>
                </div>
              </div>
            </div>

            <!-- D. GRID THÔNG TIN LƯU TRÚ VÀ CHI TIẾT THANH TOÁN -->
            <div class="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">

              <!-- Cột Trái: Thông tin lưu trú -->
              <div class="space-y-4">
                <h3 class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1.5">
                  <i class="pi pi-building text-[var(--text-muted)]" aria-hidden="true"></i>
                  <span>Thông tin lưu trú</span>
                </h3>
                <div class="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-2.5 text-xs">
                  <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Cơ sở lưu trú:</span>
                    <span class="font-bold text-[var(--text-primary)] text-right">{{ detail.propertyName }}</span>
                  </div>
                  <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Hạng phòng:</span>
                    <span class="font-bold text-[var(--text-primary)] text-right">{{ detail.roomTypeName }}</span>
                  </div>
                  <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Hình thức thuê:</span>
                    <span class="font-bold text-[var(--brand-primary)]">{{ getRentalTypeLabel(detail.rentalType) }}</span>
                  </div>
                  <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Nhận phòng (Check-in):</span>
                    <span class="font-bold text-[var(--text-primary)] text-right tabular-nums">
                      {{ formatStayDate(detail.checkInDate, detail.startAtUtc, detail.rentalType) }}
                    </span>
                  </div>
                  <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Trả phòng (Check-out):</span>
                    <span class="font-bold text-[var(--text-primary)] text-right tabular-nums">
                      {{ formatStayDate(detail.checkOutDate, detail.endAtUtc, detail.rentalType) }}
                    </span>
                  </div>
                  <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Số lượng khách:</span>
                    <span class="font-semibold text-[var(--text-primary)] tabular-nums">{{ detail.numberOfGuests }} khách</span>
                  </div>
                  <div class="flex justify-between pt-1 gap-2">
                    <span class="text-[var(--text-muted)]">Khách đặt (Bảo mật PII):</span>
                    <span class="font-semibold text-[var(--text-primary)] text-right">
                      {{ detail.maskedGuestName }}
                      @if (detail.maskedGuestEmail) {
                        <span>({{ detail.maskedGuestEmail }})</span>
                      }
                    </span>
                  </div>
                  @if (detail.maskedGuestPhone) {
                    <div class="flex justify-between pt-1">
                      <span class="text-[var(--text-muted)]">Số điện thoại:</span>
                      <span class="font-semibold text-[var(--text-primary)] font-mono">{{ detail.maskedGuestPhone }}</span>
                    </div>
                  }
                </div>
              </div>

              <!-- Cột Phải: Chi tiết thanh toán (CHỈ HIỂN THỊ CÁC DÒNG TÀI CHÍNH RÕ RÀNG) -->
              <div class="space-y-4">
                <h3 class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1.5">
                  <i class="pi pi-credit-card text-[var(--text-muted)]" aria-hidden="true"></i>
                  <span>Chi tiết thanh toán</span>
                </h3>
                <div data-testid="financial-summary-card" class="p-5 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-2xs space-y-3 text-xs">
                  <div class="flex justify-between text-[var(--text-secondary)]">
                    <span>Tổng tiền lưu trú:</span>
                    <span class="font-bold text-[var(--text-primary)] font-sans text-sm tabular-nums whitespace-nowrap">{{ detail.totalAmount | vndCurrency }}</span>
                  </div>

                  @if (detail.depositRequired > 0) {
                    <div class="flex justify-between text-[var(--text-secondary)]">
                      <span>Khoản đặt cọc yêu cầu:</span>
                      <span class="font-sans font-semibold text-[var(--status-warning-fg)] tabular-nums whitespace-nowrap">{{ detail.depositRequired | vndCurrency }}</span>
                    </div>
                  }

                  <div class="flex justify-between text-[var(--status-success-fg)] font-semibold bg-[var(--status-success-bg)] p-2.5 rounded-xl border border-[var(--status-success-border)]">
                    <span>Số tiền đã thanh toán:</span>
                    <span class="font-sans font-bold tabular-nums whitespace-nowrap">{{ detail.paidAmount | vndCurrency }}</span>
                  </div>

                  <div class="flex justify-between text-[var(--brand-primary)] font-black text-sm pt-2.5 border-t border-[var(--border-subtle)]">
                    <span>Tổng còn phải thanh toán:</span>
                    <span class="font-sans text-base tabular-nums whitespace-nowrap">{{ detail.remainingBalance | vndCurrency }}</span>
                  </div>

                  @if (detail.isFullyPaid) {
                    <div class="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                      <span class="text-[var(--text-muted)]">Tình trạng thanh toán:</span>
                      <span class="font-bold text-[var(--status-success-fg)] flex items-center gap-1">
                        <i class="pi pi-check text-xs" aria-hidden="true"></i>
                        <span>Đã thanh toán đủ 100%</span>
                      </span>
                    </div>
                  } @else if (detail.paidAmount > 0) {
                    <div class="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                      <span class="text-[var(--text-muted)]">Tình trạng thanh toán:</span>
                      <span class="font-semibold text-[var(--status-warning-fg)]">Đã thanh toán một phần</span>
                    </div>
                  }
                </div>

                <!-- Bảng phân rã chi phí nếu có -->
                @if (detail.breakdown && detail.breakdown.length > 0) {
                  <div class="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-2 text-xs">
                    <div class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1">Bảng phân rã chi phí</div>
                    @for (item of detail.breakdown; track item.description) {
                      <div class="flex justify-between text-[var(--text-secondary)] py-0.5">
                        <span>{{ item.description }} @if (item.quantity > 1) { <span class="text-[var(--text-muted)]">(x{{ item.quantity }})</span> }</span>
                        <span class="font-sans font-medium text-[var(--text-primary)] tabular-nums whitespace-nowrap">{{ item.amount | vndCurrency }}</span>
                      </div>
                    }
                  </div>
                }
              </div>

            </div>

            <!-- E. ĐÁNH GIÁ TRẢI NGHIỆM (KHI ĐÃ CHECK-IN HOẶC CHECK-OUT) -->
            @if (detail.status === 'CheckedIn' || detail.status === 'CheckedOut') {
              <section aria-label="Đánh giá trải nghiệm kỳ nghỉ" class="p-6 sm:p-8 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] space-y-3 print:hidden">
                <div class="space-y-1">
                  <h3 class="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider flex items-center gap-2">
                    <i class="pi pi-star-fill text-amber-500 text-sm" aria-hidden="true"></i>
                    <span>Đánh giá trải nghiệm kỳ nghỉ</span>
                  </h3>
                  <p class="text-xs text-[var(--text-muted)] leading-relaxed">
                    {{ detail.status === 'CheckedOut'
                      ? 'Đơn đặt phòng này đã hoàn tất kỳ lưu trú.'
                      : 'Bạn đang trong kỳ lưu trú và đủ điều kiện chia sẻ đánh giá trải nghiệm tại cơ sở.' }}
                  </p>
                </div>

                @if (detail.hasReviewed && detail.existingReview; as existing) {
                  <div class="p-4 sm:p-5 rounded-2xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--status-success-fg)] space-y-3">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div class="space-y-1">
                        <p class="font-bold text-xs sm:text-sm flex items-center gap-2">
                          <i class="pi pi-check-circle" aria-hidden="true"></i>
                          <span>Bạn đã gửi đánh giá xác thực ({{ existing.rating }}/5 sao)</span>
                        </p>
                        @if (existing.comment) {
                          <p class="text-xs leading-relaxed">{{ existing.comment }}</p>
                        }
                      </div>
                      <a
                        [routerLink]="['/booking/status', detail.lookupToken || detail.confirmationCode]"
                        fragment="review-section"
                        class="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors shrink-0"
                      >
                        <i class="pi pi-eye text-xs" aria-hidden="true"></i>
                        <span>Xem đánh giá &amp; phản hồi</span>
                      </a>
                    </div>

                    @if (existing.ownerReply) {
                      <div class="p-3 rounded-xl bg-[var(--surface-card)] border border-[var(--status-success-border)] text-xs space-y-1">
                        <div class="font-bold text-[var(--status-success-fg)] flex items-center gap-1.5">
                          <i class="pi pi-reply text-xs" aria-hidden="true"></i>
                          <span>Phản hồi từ cơ sở lưu trú:</span>
                        </div>
                        <p class="text-[var(--text-secondary)] leading-relaxed">{{ existing.ownerReply }}</p>
                      </div>
                    }
                  </div>
                } @else {
                  <div class="p-4 sm:p-5 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-strong)] text-[var(--text-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div class="flex items-start gap-3">
                      <div class="w-9 h-9 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success-fg)] flex items-center justify-center shrink-0 mt-0.5">
                        <i class="pi pi-star-fill text-sm" aria-hidden="true"></i>
                      </div>
                      <div class="space-y-1">
                        <p class="font-bold text-xs sm:text-sm text-[var(--text-primary)]">Chia sẻ đánh giá kỳ nghỉ của bạn</p>
                        <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                          Gửi đánh giá trực tuyến xác thực để giúp cơ sở hoàn thiện chất lượng dịch vụ.
                        </p>
                      </div>
                    </div>

                    <a
                      [routerLink]="['/booking/status', detail.lookupToken || detail.confirmationCode]"
                      fragment="review-section"
                      class="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold shadow-2xs transition-colors shrink-0"
                    >
                      <i class="pi pi-pencil text-xs" aria-hidden="true"></i>
                      <span>Gửi đánh giá ngay</span>
                    </a>
                  </div>
                }
              </section>
            }

            <!-- F. FOOTER HÀNH ĐỘNG (CHUẨN HÓA PRIMARY & SECONDARY CTA) -->
            <div class="p-6 sm:p-8 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="copyToken(detail.lookupToken)"
                  class="min-h-11 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--surface-card)] border border-[var(--border-strong)] hover:bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                >
                  <i class="pi" [ngClass]="isCopied() ? 'pi-check text-emerald-500' : 'pi-copy'" aria-hidden="true"></i>
                  <span>{{ isCopied() ? 'Đã sao chép mã' : 'Sao chép mã tra cứu' }}</span>
                </button>
              </div>

              <div class="flex items-center gap-3">
                <!-- Secondary CTA: Đặt phòng khác -->
                <a
                  routerLink="/booking"
                  class="min-h-11 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--surface-card)] border border-[var(--border-strong)] hover:bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors cursor-pointer inline-flex items-center shadow-2xs"
                >
                  Đặt phòng khác
                </a>
                <!-- Primary CTA: Xem chi tiết đặt phòng -->
                <a
                  [routerLink]="['/booking/status', detail.lookupToken]"
                  class="min-h-11 px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-colors cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                >
                  <span>Xem chi tiết đặt phòng</span>
                  <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                </a>
              </div>
            </div>

          </article>

          <!-- DEDICATED A4 PRINT SHEET (CHỈ HIỂN THỊ KHI IN) -->
          <div class="hidden print:block bg-white text-slate-900 font-sans print-sheet p-0 m-0">
            <!-- 1. HEADER CHỨNG TỪ -->
            <div class="border-b-2 border-slate-900 pb-3 mb-4 flex justify-between items-start">
              <div>
                <div class="text-[11px] font-black tracking-widest text-slate-500 uppercase">
                  LUXESTAY — XÁC NHẬN ĐẶT PHÒNG
                </div>
                <h1 class="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  {{ getPrintDocumentTitle(detail.status) }}
                </h1>
                <p class="text-[11px] text-slate-600 mt-1 italic max-w-lg leading-normal">
                  {{ getPrintStatusNote(detail.status) }}
                </p>
              </div>
              <div class="text-right shrink-0">
                <div class="text-[11px] font-semibold text-slate-500">Mã đặt phòng</div>
                <div class="text-base font-black font-mono tracking-wider text-slate-900">
                  {{ detail.confirmationCode }}
                </div>
                <div class="mt-1 inline-block px-2 py-0.5 border border-slate-800 text-[10px] font-bold uppercase rounded">
                  {{ getStatusLabel(detail.status) }}
                </div>
                <div class="text-[10px] text-slate-500 mt-1">
                  Ngày in: {{ getCurrentPrintDate() }}
                </div>
              </div>
            </div>

            <!-- 2. THÔNG BÁO QUY ĐỊNH GIỮ PHÒNG (NẾU PENDING PAYMENT) -->
            @if (detail.status === 'PendingPayment' && detail.holdExpiresAtUtc) {
              <div class="mb-4 p-2.5 border border-amber-300 bg-amber-50/50 rounded-lg text-xs text-amber-950">
                <span class="font-bold uppercase tracking-wider text-[10px]">Hạn thanh toán giữ phòng:</span>
                <span class="font-bold ml-1">{{ formatAbsoluteDeadline(detail.holdExpiresAtUtc) }}</span>
                <span class="block text-[11px] text-amber-800 mt-0.5">
                  Vui lòng hoàn tất thanh toán trước thời điểm trên. Sau thời hạn này, phòng sẽ tự động được giải phóng cho khách khác.
                </span>
              </div>
            }

            <!-- 3. HAI CỘT THÔNG TIN: CƠ SỞ LƯU TRÚ & THÔNG TIN LƯU TRÚ -->
            <div class="grid grid-cols-2 gap-4 mb-4 text-xs">
              <!-- Cột trái: Thông tin cơ sở lưu trú -->
              <div class="border border-slate-200 rounded-lg p-3 space-y-2">
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-1">
                  Cơ sở lưu trú & Hạng phòng
                </div>
                <div>
                  <div class="text-[11px] font-semibold text-slate-500">Tên cơ sở:</div>
                  <div class="text-xs font-bold text-slate-900">{{ detail.propertyName || 'Chưa cập nhật' }}</div>
                </div>
                @if (detail.propertyAddress) {
                  <div>
                    <div class="text-[11px] font-semibold text-slate-500">Địa chỉ:</div>
                    <div class="text-[11px] text-slate-700 leading-snug">{{ detail.propertyAddress }}</div>
                  </div>
                }
                <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                  <div>
                    <span class="text-slate-500 text-[10px]">Hạng phòng:</span>
                    <div class="font-bold text-slate-800 text-xs">{{ detail.roomTypeName || 'Tiêu chuẩn' }}</div>
                  </div>
                  <div>
                    <span class="text-slate-500 text-[10px]">Hình thức thuê:</span>
                    <div class="font-bold text-slate-800 text-xs">{{ getRentalTypeLabel(detail.rentalType) }}</div>
                  </div>
                </div>
              </div>

              <!-- Cột phải: Thông tin khách & Lịch lưu trú -->
              <div class="border border-slate-200 rounded-lg p-3 space-y-2">
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-1">
                  Thông tin khách & Lịch lưu trú
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <div class="text-slate-500 text-[10px]">Khách đại diện:</div>
                    <div class="font-bold text-slate-900 text-xs">{{ detail.maskedGuestName || 'Khách lưu trú' }}</div>
                  </div>
                  <div>
                    <div class="text-slate-500 text-[10px]">Số lượng khách:</div>
                    <div class="font-bold text-slate-900 text-xs">{{ detail.numberOfGuests }} khách</div>
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                  <div>
                    <span class="text-slate-500 text-[10px]">Nhận phòng (Check-in):</span>
                    <div class="font-bold text-slate-900 text-xs">
                      {{ formatStayDate(detail.checkInDate, detail.startAtUtc, detail.rentalType) }}
                    </div>
                  </div>
                  <div>
                    <span class="text-slate-500 text-[10px]">Trả phòng (Check-out):</span>
                    <div class="font-bold text-slate-900 text-xs">
                      {{ formatStayDate(detail.checkOutDate, detail.endAtUtc, detail.rentalType) }}
                    </div>
                  </div>
                </div>
                @if (detail.maskedGuestPhone || detail.maskedGuestEmail) {
                  <div class="text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                    <span>Liên hệ: </span>
                    @if (detail.maskedGuestPhone) {
                      <span class="font-medium text-slate-700 mr-2">{{ detail.maskedGuestPhone }}</span>
                    }
                    @if (detail.maskedGuestEmail) {
                      <span class="font-medium text-slate-700">{{ detail.maskedGuestEmail }}</span>
                    }
                  </div>
                }
              </div>
            </div>

            <!-- 4. BẢNG CHI TIẾT TÀI CHÍNH -->
            <div class="mb-4 text-xs break-inside-avoid">
              <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Chi tiết thanh toán & Quyết toán
              </div>
              <table class="w-full border-collapse border border-slate-300 text-left text-xs">
                <thead>
                  <tr class="bg-slate-100 border-b border-slate-300">
                    <th class="py-1.5 px-3 font-bold text-slate-700">Khoản mục</th>
                    <th class="py-1.5 px-3 font-bold text-right text-slate-700 w-44">Số tiền (VNĐ)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">
                  <tr>
                    <td class="py-1.5 px-3 text-slate-800">Tổng tiền lưu trú (Đã bao gồm thuế & phí)</td>
                    <td class="py-1.5 px-3 text-right font-medium text-slate-900 tabular-nums">{{ detail.totalAmount | vndCurrency }}</td>
                  </tr>
                  <tr>
                    <td class="py-1.5 px-3 text-slate-800">Khoản đặt cọc yêu cầu</td>
                    <td class="py-1.5 px-3 text-right font-medium text-slate-900 tabular-nums">{{ detail.depositRequired | vndCurrency }}</td>
                  </tr>
                  <tr>
                    <td class="py-1.5 px-3 text-slate-800">Số tiền đã thanh toán</td>
                    <td class="py-1.5 px-3 text-right font-semibold text-emerald-700 tabular-nums">{{ detail.paidAmount | vndCurrency }}</td>
                  </tr>
                  <tr class="bg-slate-50 font-bold">
                    <td class="py-2 px-3 text-slate-900 uppercase text-[11px]">Tổng còn phải thanh toán</td>
                    <td class="py-2 px-3 text-right text-sm text-slate-900 font-sans tabular-nums font-bold">{{ detail.remainingBalance | vndCurrency }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- 5. PHÂN RÃ CHI PHÍ (NẾU CÓ) -->
            @if (detail.breakdown && detail.breakdown.length > 0) {
              <div class="mb-4 text-xs break-inside-avoid">
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Bảng phân rã chi tiết các khoản mục
                </div>
                <table class="w-full border-collapse border border-slate-200 text-left text-[11px]">
                  <thead>
                    <tr class="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th class="py-1 px-2 font-semibold">Mô tả khoản mục</th>
                      <th class="py-1 px-2 font-semibold text-center w-20">Số lượng</th>
                      <th class="py-1 px-2 font-semibold text-right w-28">Đơn giá</th>
                      <th class="py-1 px-2 font-semibold text-right w-28">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    @for (item of detail.breakdown; track $index) {
                      <tr>
                        <td class="py-1 px-2 text-slate-700">{{ item.description }}</td>
                        <td class="py-1 px-2 text-center text-slate-600">{{ item.quantity }}</td>
                        <td class="py-1 px-2 text-right text-slate-600 tabular-nums">{{ item.unitPrice | vndCurrency }}</td>
                        <td class="py-1 px-2 text-right font-medium text-slate-800 tabular-nums">{{ item.amount | vndCurrency }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }

            <!-- 6. GHI CHÚ CHỨNG TỪ & ĐIỀU KHOẢN -->
            <div class="border-t border-slate-200 pt-2.5 text-[10px] text-slate-500 space-y-1 break-inside-avoid">
              <div class="flex justify-between items-center text-slate-400">
                <span>Hệ thống LuxeStay Hospitality Platform</span>
                <span>Phiếu chứng từ điện tử</span>
              </div>
              <p class="leading-relaxed">
                * Phiếu thông tin này được trích xuất trực tiếp từ hệ thống quản lý đặt phòng LuxeStay. Quý khách vui lòng xuất trình phiếu này kèm giấy tờ tùy thân hợp lệ khi làm thủ tục nhận phòng tại cơ sở lưu trú.
              </p>
            </div>
          </div>
        }

      </div>
    </div>
  `
})
export class BookingLookupPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly publicBookingService = inject(PublicBookingService);
  private readonly alertService = inject(AlertService);

  searchToken = '';
  readonly tokenError = signal<string>('');
  readonly isLoading = signal<boolean>(false);
  readonly booking = signal<GuestBookingDetailDto | null>(null);
  readonly searchError = signal<LookupErrorState | null>(null);

  readonly remainingSeconds = signal<number>(0);
  readonly isHoldExpired = signal<boolean>(false);
  readonly isCopied = signal<boolean>(false);

  private searchGeneration = 0;
  private timerInterval?: ReturnType<typeof setInterval>;
  private copyTimeout?: ReturnType<typeof setTimeout>;
  private copySessionId = 0;
  private isDestroyed = false;
  private lastSearchedToken = '';
  private lastRouteToken: string | undefined = undefined;

  private readonly onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      const b = this.booking();
      if (b && b.status === 'PendingPayment' && b.holdExpiresAtUtc) {
        this.startHoldCountdown(b.holdExpiresAtUtc, b.status);
      }
    }
  };

  ngOnInit(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }

    const queryParams$ = this.route.queryParams ?? of(this.route.snapshot?.queryParams ?? {});
    queryParams$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const token = params?.['token']?.trim();
      if (token) {
        if (token !== this.lastRouteToken) {
          this.lastRouteToken = token;
          this.searchToken = token;
          this.onSearch();
        }
      } else {
        const hadRouteToken = Boolean(this.lastRouteToken);
        this.lastRouteToken = '';
        if (hadRouteToken) {
          this.searchToken = '';
          this.resetToSearch();
        }
      }
    });
  }

  resetToSearch(): void {
    this.searchGeneration++;
    this.copySessionId++;
    this.booking.set(null);
    this.searchError.set(null);
    this.tokenError.set('');
    this.clearTimer();
    if (this.copyTimeout) {
      clearTimeout(this.copyTimeout);
      this.copyTimeout = undefined;
    }
    this.isCopied.set(false);
    this.isLoading.set(false);
    this.searchToken = '';
    this.lastSearchedToken = '';
  }

  clearInputError(): void {
    if (this.tokenError()) {
      this.tokenError.set('');
    }
  }

  dismissSearchError(): void {
    this.searchError.set(null);
  }

  onSearch(): void {
    const token = this.searchToken.trim();
    if (!token) {
      this.tokenError.set('Vui lòng nhập mã tra cứu đặt phòng.');
      this.searchError.set(null);
      this.booking.set(null);
      return;
    }

    this.tokenError.set('');
    this.searchError.set(null);
    this.booking.set(null); // CRITICAL T02: Xóa trạng thái booking cũ ngay khi bắt đầu tra cứu mã mới
    this.clearTimer();
    this.copySessionId++;
    if (this.copyTimeout) {
      clearTimeout(this.copyTimeout);
      this.copyTimeout = undefined;
    }
    this.isCopied.set(false);
    this.isLoading.set(true);
    this.lastSearchedToken = token;

    const currentGen = ++this.searchGeneration;

    this.publicBookingService.getBookingByToken(token).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (b) => {
        if (currentGen !== this.searchGeneration) return; // Guard: request A đến trễ không ghi đè B
        this.isLoading.set(false);
        this.booking.set(b);
        if (b.status === 'PendingPayment' && b.holdExpiresAtUtc) {
          this.startHoldCountdown(b.holdExpiresAtUtc, b.status);
        }
      },
      error: (err) => {
        if (currentGen !== this.searchGeneration) return; // Guard: request A đến trễ không ghi đè B
        this.isLoading.set(false);
        this.booking.set(null);
        this.clearTimer();
        this.searchError.set(this.parseError(err));
      }
    });
  }

  parseError(err: unknown): LookupErrorState {
    const httpErr = err as { status?: number; name?: string; message?: string; error?: { message?: string } | ProgressEvent } | null;
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const isProgressEvent = typeof ProgressEvent !== 'undefined' && httpErr?.error instanceof ProgressEvent;
    const status = httpErr?.status ?? (isProgressEvent ? 0 : undefined);
    const errPayloadMsg = httpErr?.error && !(httpErr.error instanceof ProgressEvent) ? httpErr.error.message : undefined;
    const rawMsg = String(errPayloadMsg || httpErr?.message || err || '');
    const isNetwork =
      isOffline ||
      status === 0 ||
      httpErr?.name === 'TimeoutError' ||
      /failed to fetch|networkerror|network request failed|load failed|connection refused|timeout/i.test(rawMsg);

    if (isNetwork) {
      return {
        title: 'Không thể kết nối máy chủ',
        message: 'Không thể kết nối đến hệ thống. Vui lòng kiểm tra đường truyền mạng rồi thử lại.',
        isRetryable: true
      };
    }

    if (status && status >= 500) {
      return {
        title: 'Hệ thống tạm thời gián đoạn',
        message: 'Máy chủ đang gặp sự cố khi xử lý tra cứu. Vui lòng thử lại sau giây lát.',
        isRetryable: true
      };
    }

    const serverMsg = typeof errPayloadMsg === 'string' && !/failed|exception|error|stacktrace/i.test(errPayloadMsg)
      ? errPayloadMsg
      : '';

    return {
      title: 'Không tìm thấy thông tin đặt phòng',
      message: serverMsg || 'Không tìm thấy đơn đặt phòng với mã tra cứu này. Vui lòng kiểm tra lại mã đã nhập.',
      isRetryable: false
    };
  }

  startHoldCountdown(holdExpiresAtUtc?: string, status?: string): void {
    this.clearTimer();

    if (status === 'Expired') {
      this.remainingSeconds.set(0);
      this.isHoldExpired.set(true);
      return;
    }

    const expireTime = holdExpiresAtUtc ? new Date(holdExpiresAtUtc).getTime() : NaN;
    if (!Number.isFinite(expireTime)) {
      this.remainingSeconds.set(0);
      this.isHoldExpired.set(false);
      return;
    }

    const tick = () => {
      const diff = Math.max(0, Math.floor((expireTime - Date.now()) / 1000));
      this.remainingSeconds.set(diff);
      if (diff <= 0) {
        this.isHoldExpired.set(true);
        this.clearTimer();
      } else {
        this.isHoldExpired.set(false);
      }
    };

    tick();
    if (this.remainingSeconds() > 0 && !this.isHoldExpired()) {
      this.timerInterval = setInterval(tick, 1000);
    }
  }

  clearTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = undefined;
    }
  }

  formatCountdown(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  getStatusLabel(status?: string): string {
    if (!status) return 'Đang cập nhật trạng thái';
    const labels: Record<string, string> = {
      'PendingPayment': 'Chờ thanh toán',
      'Expired': 'Đã hết hạn giữ phòng',
      'Confirmed': 'Đã xác nhận',
      'CheckedIn': 'Đã nhận phòng',
      'CheckedOut': 'Đã trả phòng',
      'Cancelled': 'Đã hủy'
    };
    return labels[status] ?? 'Đang cập nhật trạng thái';
  }

  getStatusBadgeClass(status?: string): string {
    switch (status) {
      case 'PendingPayment':
        return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35';
      case 'Confirmed':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/35';
      case 'CheckedIn':
        return 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/35';
      case 'CheckedOut':
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700/40 dark:text-slate-200 dark:border-slate-600';
      case 'Expired':
      case 'Cancelled':
        return 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/35';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';
    }
  }

  getStatusIcon(status?: string): string {
    switch (status) {
      case 'PendingPayment': return 'pi-clock';
      case 'Confirmed': return 'pi-check-circle';
      case 'CheckedIn': return 'pi-home';
      case 'CheckedOut': return 'pi-check';
      case 'Expired': return 'pi-times-circle';
      case 'Cancelled': return 'pi-ban';
      default: return 'pi-info-circle';
    }
  }

  getNextStepMessage(status?: string): string {
    switch (status) {
      case 'PendingPayment':
        return 'Đơn đang được giữ tạm thời và chưa xác nhận. Vui lòng hoàn tất khoản đặt cọc theo hướng dẫn hợp lệ trước khi thời hạn giữ phòng kết thúc.';
      case 'Confirmed':
        return 'Đặt phòng đã được xác nhận. Vui lòng chuẩn bị giấy tờ tùy thân khi đến nhận phòng.';
      case 'CheckedIn':
        return 'Bạn đã nhận phòng thành công. Chúc bạn có kỳ lưu trú thuận lợi.';
      case 'CheckedOut':
        return 'Bạn đã hoàn tất trả phòng. Cảm ơn bạn đã sử dụng dịch vụ.';
      case 'Expired':
        return 'Thời gian giữ phòng đã kết thúc. Vui lòng kiểm tra lại phòng trống và tạo yêu cầu giữ phòng mới nếu cần.';
      case 'Cancelled':
        return 'Đơn đặt phòng đã được hủy.';
      default:
        return 'Đang cập nhật hướng dẫn từ cơ sở lưu trú.';
    }
  }

  isConfirmedStatus(status?: string): boolean {
    return status === 'Confirmed' || status === 'CheckedIn' || status === 'CheckedOut';
  }

  hasValidDirections(detail?: GuestBookingDetailDto | null): boolean {
    if (!detail) return false;
    const address = detail.propertyAddress?.trim();
    const name = detail.propertyName?.trim();
    return Boolean(address || name);
  }

  getDirectionsUrl(detail?: GuestBookingDetailDto | null): string {
    if (!detail) return '#';
    const address = detail.propertyAddress?.trim();
    const name = detail.propertyName?.trim();
    const query = address ? (name ? `${name}, ${address}` : address) : (name || '');
    if (!query) return '#';
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  getPrintButtonLabel(status?: string): string {
    return this.isConfirmedStatus(status) ? 'In phiếu xác nhận' : 'In thông tin đặt phòng';
  }

  getPrintDocumentTitle(status?: string): string {
    switch (status) {
      case 'PendingPayment':
        return 'THÔNG TIN ĐẶT PHÒNG — CHỜ THANH TOÁN';
      case 'Confirmed':
        return 'PHIẾU XÁC NHẬN ĐẶT PHÒNG';
      case 'CheckedIn':
        return 'THÔNG TIN LƯU TRÚ — ĐÃ NHẬN PHÒNG';
      case 'CheckedOut':
        return 'THÔNG TIN LƯU TRÚ — ĐÃ TRẢ PHÒNG';
      case 'Expired':
        return 'THÔNG TIN ĐẶT PHÒNG — ĐÃ HẾT HẠN';
      case 'Cancelled':
        return 'THÔNG TIN ĐẶT PHÒNG — ĐÃ HỦY';
      default:
        return 'THÔNG TIN ĐẶT PHÒNG';
    }
  }

  getPrintStatusNote(status?: string): string {
    switch (status) {
      case 'PendingPayment':
        return 'Đơn đang được giữ phòng tạm thời và chưa được xác nhận chính thức. Vui lòng hoàn tất các điều kiện đặt cọc theo quy định trước khi thời hạn giữ chỗ kết thúc.';
      case 'Confirmed':
        return 'Đơn đặt phòng đã được xác nhận. Vui lòng chuẩn bị giấy tờ tùy thân khi làm thủ tục nhận phòng.';
      case 'CheckedIn':
        return 'Khách đã hoàn tất thủ tục nhận phòng và đang trong kỳ lưu trú.';
      case 'CheckedOut':
        return 'Khách đã hoàn tất thủ tục trả phòng tại cơ sở lưu trú.';
      case 'Expired':
        return 'Thời gian giữ phòng tạm thời đã kết thúc. Đơn đặt phòng không còn hiệu lực giữ chỗ.';
      case 'Cancelled':
        return 'Đơn đặt phòng đã bị hủy theo yêu cầu hoặc chính sách của cơ sở lưu trú.';
      default:
        return 'Chưa xác định được trạng thái đặt phòng.';
    }
  }

  getCurrentPrintDate(): string {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
  }

  formatAbsoluteDeadline(utcStr?: string): string {
    if (!utcStr) return '';
    const d = new Date(utcStr);
    if (isNaN(d.getTime())) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${min} ngày ${dd}/${mm}/${yyyy}`;
  }

  getRentalTypeLabel(type?: string): string {
    switch (type) {
      case 'Daily': return 'Thuê theo ngày (Đêm)';
      case 'Hourly': return 'Thuê theo giờ';
      case 'Overnight': return 'Thuê qua đêm';
      default: return type || 'Tiêu chuẩn';
    }
  }

  formatStayDate(dateStr?: string, utcStr?: string, rentalType?: string): string {
    if (rentalType === 'Hourly' && utcStr) {
      const d = new Date(utcStr);
      if (!isNaN(d.getTime())) {
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        const hh = String(d.getHours()).padStart(2, '0');
        const min = String(d.getMinutes()).padStart(2, '0');
        return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
      }
    }
    if (dateStr) {
      return dateStr;
    }
    if (utcStr) {
      const d = new Date(utcStr);
      if (!isNaN(d.getTime())) {
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        return `${dd}/${mm}/${yyyy}`;
      }
    }
    return 'Theo giờ thỏa thuận';
  }

  printConfirmation(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  copyToken(token?: string): void {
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
        this.alertService.toastWarning('Không thể tự động sao chép mã. Vui lòng chọn và sao chép thủ công.');
      });
    } else {
      if (this.isDestroyed || opId !== this.copySessionId) return;
      this.isCopied.set(false);
      this.alertService.toastWarning('Trình duyệt không hỗ trợ tự động sao chép. Vui lòng chọn và sao chép thủ công.');
    }
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    this.copySessionId++;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    this.clearTimer();
    if (this.copyTimeout) {
      clearTimeout(this.copyTimeout);
      this.copyTimeout = undefined;
    }
  }
}

export { BookingLookupPageComponent as BookingLookupPage };
