import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnDestroy, OnInit, computed, inject, isDevMode, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { DatePicker } from 'primeng/datepicker';
import { take } from 'rxjs';
import { GenerateVietQrResult, LIVE_CHANNEL_SENDER_ID, PublicBookingService } from '../../core/services/public-booking.service';
import { AlertService } from '../../core/services/alert.service';
import {
  GuestBookingDetailDto,
  GuestBookingReviewSummaryDto,
  GuestCancellationPreviewDto,
  CancelGuestBookingRequest,
  RescheduleGuestBookingRequest,
  VnpayReturnVerificationDto
} from '../../core/models/public-booking.model';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { BreadcrumbComponent } from '../../shared';
import { ReviewPhotosComponent } from '../../shared/components/review-photos/review-photos.component';
import { ReviewPhotoPickerComponent } from './review-photo-picker.component';
import { BreadcrumbItem } from '../../core/services/breadcrumb.utils';
import { environment } from '../../../environments/environment';
import { formatBreakdownDescription } from './public-booking-display.util';

export interface PolicyTextPart {
  text: string;
  variant: 'plain' | 'penalty' | 'window' | 'free';
}

export interface StatusErrorState {
  title: string;
  message: string;
  isRetryable?: boolean;
}

@Component({
  selector: 'app-booking-status',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, A11yModule, DatePicker, VndCurrencyPipe, BreadcrumbComponent, ReviewPhotoPickerComponent, ReviewPhotosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-[var(--surface-canvas)] py-6 sm:py-8 font-sans text-[var(--text-primary)]">
      <div class="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">

        <!-- 1. BREADCRUMB -->
        <div class="print:hidden">
          <app-breadcrumb [customItems]="breadcrumbItems()" [showBackButton]="showBreadcrumbBackButton()" />
        </div>

        <!-- 2. KHU VỰC NHẬP MÃ TRA CỨU (KHI CHƯA CÓ KẾT QUẢ HOẶC MUỐN TRA CỨU MÃ KHÁC) -->
        @if (!booking() && !isSearching()) {
          <section class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] p-6 sm:p-8 shadow-xs space-y-5 print:hidden">
            <div class="space-y-1.5">
              <h1 class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2.5">
                <i class="pi pi-ticket text-[var(--brand-primary)] text-lg" aria-hidden="true"></i>
                <span>Theo dõi trạng thái đơn đặt phòng</span>
              </h1>
              <p class="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed text-pretty">
                Nhập mã đặt phòng hoặc mã tra cứu bảo mật nhận được khi giữ chỗ để kiểm tra trạng thái thời gian thực.
              </p>
            </div>

            <form (ngSubmit)="onSearch()" novalidate class="space-y-3 pt-1">
              <div>
                <label for="status-token-input" class="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                  Mã đặt phòng hoặc mã tra cứu bảo mật <span class="text-[var(--status-danger-fg)]">*</span>
                </label>
                <div class="flex flex-col sm:flex-row gap-3">
                  <input
                    #statusTokenInput
                    id="status-token-input"
                    type="text"
                    [(ngModel)]="searchToken"
                    name="searchToken"
                    (input)="clearTokenError()"
                    placeholder="Nhập mã LS-2026... hoặc mã tra cứu giữ chỗ"
                    [attr.aria-invalid]="tokenError() ? 'true' : null"
                    [attr.aria-describedby]="tokenError() ? 'status-token-error lookup-token-hint' : 'lookup-token-hint'"
                    class="min-h-11 flex-1 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] font-mono text-xs sm:text-sm text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] bg-[var(--surface-subtle)] focus:bg-[var(--surface-card)] focus:outline-[var(--focus-ring)] transition-all"
                    [ngClass]="{ 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] ring-1 ring-[var(--status-danger-border)]': tokenError() }"
                    autocomplete="off"
                    required
                  />
                  <button
                    type="submit"
                    [disabled]="isSearching()"
                    class="min-h-11 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:border disabled:border-[var(--border-strong)] disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:cursor-not-allowed disabled:opacity-100 disabled:shadow-none transition-colors cursor-pointer shrink-0 flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <i class="pi pi-search text-xs" aria-hidden="true"></i>
                    <span>Tra cứu ngay</span>
                  </button>
                </div>

                @if (tokenError()) {
                  <p id="status-token-error" role="alert" class="text-xs text-[var(--status-danger-fg)] font-medium mt-1.5 flex items-center gap-1.5">
                    <i class="pi pi-exclamation-circle text-xs" aria-hidden="true"></i>
                    <span>{{ tokenError() }}</span>
                  </p>
                }
                <p id="lookup-token-hint" class="mt-2 text-xs text-[var(--text-muted)] leading-relaxed">
                  Nhập mã đặt phòng (VD: <span class="font-mono font-semibold text-[var(--text-secondary)]">LS-2026...</span>) hoặc mã tra cứu bảo mật từ trang xác nhận / email giữ phòng rồi bấm <strong class="text-[var(--text-secondary)]">Tra cứu ngay</strong>.
                </p>
              </div>
            </form>

            <!-- LỖI KHI TÌM BẰNG FORM TRA CỨU -->
            @if (searchError(); as err) {
              <div
                role="alert"
                aria-live="assertive"
                data-testid="status-search-error-banner"
                class="p-4 rounded-2xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] space-y-2 animate-in fade-in"
              >
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-start gap-2.5 min-w-0">
                    <i
                      class="pi shrink-0 mt-0.5"
                      [ngClass]="err.isRetryable ? 'pi-wifi text-sm' : 'pi-exclamation-triangle text-base'"
                      aria-hidden="true"
                    ></i>
                    <div>
                      <h2 class="text-xs font-bold uppercase tracking-wider text-[var(--status-danger-fg)]">{{ err.title }}</h2>
                      <p class="text-xs text-[var(--status-danger-fg)] opacity-90 mt-0.5 leading-relaxed">{{ err.message }}</p>
                      @if (err.isRetryable) {
                        <div class="pt-2">
                          <button
                            type="button"
                            (click)="onSearch()"
                            class="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--status-danger-fg)] hover:opacity-90 text-[var(--surface-card)] text-xs font-semibold cursor-pointer transition-opacity"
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
                    class="min-h-11 min-w-11 inline-flex items-center justify-center text-[var(--status-danger-fg)] opacity-75 hover:opacity-100 p-2 -mr-2 -mt-2 rounded-lg cursor-pointer shrink-0"
                    title="Đóng thông báo"
                    aria-label="Đóng thông báo"
                  >
                    <i class="pi pi-times text-xs" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
            }

            <div data-testid="lookup-help-recovery-strip" class="pt-5 border-t border-[var(--border-subtle)] space-y-3">
              <div class="space-y-1">
                <h2 class="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <i class="pi pi-question-circle text-[var(--brand-primary)] text-sm" aria-hidden="true"></i>
                  <span>Quên hoặc mất mã tra cứu?</span>
                </h2>
                <p class="text-xs text-[var(--text-secondary)] leading-relaxed text-pretty">
                  Tìm lại mã đặt phòng từ email xác nhận hoặc tra cứu nhanh qua tài khoản và tổng đài hỗ&nbsp;trợ&nbsp;24/7:
                </p>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div class="p-4 rounded-2xl bg-[var(--surface-subtle)] flex flex-col justify-between gap-3">
                  <div class="space-y-1.5">
                    <h3 class="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <i class="pi pi-envelope text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                      <span>Tìm trong Email / SMS</span>
                    </h3>
                    <p class="text-xs text-[var(--text-secondary)] leading-relaxed text-pretty">
                      Tìm cụm từ <strong class="font-sans font-semibold text-[var(--text-primary)]">"Xác nhận đặt phòng LuxeStay"</strong> trong Gmail, Outlook hoặc tin&nbsp;nhắn giữ&nbsp;chỗ.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="copy-email-phrase-btn"
                    (click)="copyEmailSearchPhrase()"
                    class="min-h-11 w-full px-3 py-2 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--border-subtle)] border border-[var(--border-strong)] text-xs font-bold text-[var(--brand-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <i class="pi text-xs" [ngClass]="isEmailPhraseCopied() ? 'pi-check' : 'pi-copy'" aria-hidden="true"></i>
                    <span>{{ isEmailPhraseCopied() ? 'Đã sao chép cụm từ!' : 'Sao chép cụm từ tìm email' }}</span>
                  </button>
                </div>

                <div class="p-4 rounded-2xl bg-[var(--surface-subtle)] flex flex-col justify-between gap-3">
                  <div class="space-y-1.5">
                    <h3 class="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <i class="pi pi-user text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                      <span>Đã đăng nhập?</span>
                    </h3>
                    <p class="text-xs text-[var(--text-secondary)] leading-relaxed text-pretty">
                      Đăng nhập tài khoản bằng Email hoặc SĐT để xem toàn bộ đơn đặt phòng và trạng thái VietQR&nbsp;24/7.
                    </p>
                  </div>
                  <a
                    routerLink="/auth/login"
                    [queryParams]="{ portal: 'guest', returnUrl: '/booking/profile' }"
                    data-testid="lookup-login-recovery-link"
                    class="min-h-11 w-full px-3 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <i class="pi pi-sign-in text-xs" aria-hidden="true"></i>
                    <span>Xem đơn theo Email/SĐT</span>
                  </a>
                </div>

                <div class="p-4 rounded-2xl bg-[var(--surface-subtle)] flex flex-col justify-between gap-3">
                  <div class="space-y-1.5">
                    <h3 class="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <i class="pi pi-headphones text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                      <span>Cần hỗ trợ?</span>
                    </h3>
                    <p class="text-xs text-[var(--text-secondary)] leading-relaxed text-pretty">
                      Hỏi Trợ lý AI để được hướng dẫn nhanh hoặc gọi <strong class="tabular-nums text-[var(--text-primary)]">1900&nbsp;6868</strong> tra&nbsp;cứu theo&nbsp;SĐT.
                    </p>
                  </div>
                  <div class="flex flex-col gap-2">
                    <button
                      type="button"
                      data-testid="lookup-ai-concierge-btn"
                      (click)="openAiConcierge()"
                      class="min-h-11 w-full px-3 py-2 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--border-subtle)] border border-[var(--border-strong)] text-xs font-bold text-[var(--brand-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <i class="pi pi-sparkles text-xs" aria-hidden="true"></i>
                      <span>Hỏi Trợ lý AI</span>
                    </button>
                    <a
                      href="tel:19006868"
                      data-testid="lookup-hotline-recovery-link"
                      aria-label="Gọi tổng đài hỗ trợ 1900 6868"
                      class="min-h-11 w-full px-3 py-2 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--border-subtle)] border border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap tabular-nums transition-colors"
                    >
                      <i class="pi pi-phone text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                      <span>Hotline 1900 6868</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section
            id="guest-faq"
            data-testid="guest-faq-section"
            aria-labelledby="guest-faq-heading"
            class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] p-6 sm:p-8 shadow-xs space-y-4 print:hidden"
          >
            <div class="space-y-1">
              <h2 id="guest-faq-heading" class="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight text-balance">
                Câu hỏi thường gặp về Đặt phòng, VietQR &amp; Hoàn hủy
              </h2>
              <p class="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed text-pretty">
                Giải đáp nhanh các quy định giữ chỗ, đối soát thanh toán tự động và chính sách nhận&nbsp;phòng.
              </p>
            </div>

            <div class="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
              <details class="group py-3.5 last:pb-0">
                <summary class="min-h-11 flex items-center justify-between gap-3 cursor-pointer list-none font-semibold text-xs sm:text-sm text-[var(--text-primary)] hover:text-[var(--brand-primary)] transition-colors">
                  <span>1. Thời gian giữ phòng tạm thời là bao lâu và có thể gia hạn không?</span>
                  <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] shrink-0 transition-transform duration-200 group-open:rotate-180" aria-hidden="true"></i>
                </summary>
                <p class="pt-2 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed text-pretty">
                  Mỗi yêu cầu được giữ phòng tạm thời trong <strong class="font-semibold text-[var(--text-primary)] tabular-nums">15 phút</strong> để hoàn tất đặt cọc. Khi thời gian còn dưới 3 phút, bạn có thể bấm gia hạn thêm <strong class="font-semibold text-[var(--text-primary)] tabular-nums">+5 phút</strong> (tối đa 1 lần cho mỗi&nbsp;đơn).
                </p>
              </details>

              <details class="group py-3.5 last:pb-0">
                <summary class="min-h-11 flex items-center justify-between gap-3 cursor-pointer list-none font-semibold text-xs sm:text-sm text-[var(--text-primary)] hover:text-[var(--brand-primary)] transition-colors">
                  <span>2. Chuyển khoản cọc qua SePay VietQR bao lâu thì được xác nhận?</span>
                  <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] shrink-0 transition-transform duration-200 group-open:rotate-180" aria-hidden="true"></i>
                </summary>
                <p class="pt-2 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed text-pretty">
                  Khi quét đúng mã VietQR hoặc giữ nguyên nội dung chuyển khoản trên trang giữ chỗ, hệ thống SePay VietQR tự động đối soát trong <strong class="font-semibold text-[var(--text-primary)] tabular-nums">2–5 giây</strong> và cập nhật đơn sang trạng thái <strong class="font-semibold text-[var(--text-primary)]">Đã xác nhận</strong> ngay lập&nbsp;tức.
                </p>
              </details>

              <details class="group py-3.5 last:pb-0">
                <summary class="min-h-11 flex items-center justify-between gap-3 cursor-pointer list-none font-semibold text-xs sm:text-sm text-[var(--text-primary)] hover:text-[var(--brand-primary)] transition-colors">
                  <span>3. Nhận phòng Theo giờ / Qua đêm cần xuất trình giấy tờ gì?</span>
                  <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] shrink-0 transition-transform duration-200 group-open:rotate-180" aria-hidden="true"></i>
                </summary>
                <p class="pt-2 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed text-pretty">
                  Dù đặt phòng Theo giờ, Qua đêm hay Theo ngày, tất cả khách lưu trú cần xuất trình <strong class="font-semibold text-[var(--text-primary)]">CCCD gắn chip / VNeID định danh mức 2</strong> hoặc Hộ chiếu còn hạn kèm Mã đặt phòng tại quầy lễ&nbsp;tân.
                </p>
              </details>

              <details class="group py-3.5 last:pb-0">
                <summary class="min-h-11 flex items-center justify-between gap-3 cursor-pointer list-none font-semibold text-xs sm:text-sm text-[var(--text-primary)] hover:text-[var(--brand-primary)] transition-colors">
                  <span>4. Chính sách hủy phòng và thời gian hoàn tiền được xử lý thế nào?</span>
                  <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] shrink-0 transition-transform duration-200 group-open:rotate-180" aria-hidden="true"></i>
                </summary>
                <p class="pt-2 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed text-pretty">
                  Lượt giữ phòng chưa thanh toán được hủy miễn phí <strong class="font-semibold text-[var(--text-primary)] tabular-nums">0đ</strong>. Với đơn đã đặt cọc, hệ thống hiển thị trước mức phí hủy theo khung giờ miễn phí của cơ sở; khoản hoàn dự kiến được cơ sở đối soát và chuyển trả trong <strong class="font-semibold text-[var(--text-primary)] tabular-nums">3–7 ngày</strong> làm&nbsp;việc.
                </p>
              </details>
            </div>
          </section>
        }

        <!-- LOADING SKELETON -->
        @if (isSearching()) {
          <div role="status" data-testid="status-loading-skeleton" class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] overflow-hidden shadow-xs">
            <div class="p-6 sm:p-8 bg-[var(--surface-subtle)] border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="space-y-2.5 flex-1">
                <div class="flex items-center gap-2">
                  <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--brand-primary)]">
                    <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                    <span>Đang đối soát trạng thái đơn đặt phòng thời gian thực...</span>
                  </span>
                </div>
                <div class="h-7 w-2/3 max-w-sm rounded-xl bg-[var(--surface-card)] animate-pulse motion-reduce:animate-none"></div>
                <div class="h-4 w-1/2 max-w-xs rounded-lg bg-[var(--surface-card)] animate-pulse motion-reduce:animate-none"></div>
              </div>
              <div class="flex items-center gap-2">
                <div class="h-11 w-32 rounded-xl bg-[var(--surface-card)] animate-pulse motion-reduce:animate-none"></div>
                <div class="h-11 w-36 rounded-xl bg-[var(--surface-card)] animate-pulse motion-reduce:animate-none"></div>
              </div>
            </div>
            <div class="p-6 sm:p-8 space-y-6">
              <div class="h-28 rounded-2xl bg-[var(--surface-subtle)] animate-pulse motion-reduce:animate-none"></div>
              <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div class="h-40 rounded-2xl bg-[var(--surface-subtle)] animate-pulse motion-reduce:animate-none"></div>
                <div class="h-40 rounded-2xl bg-[var(--surface-subtle)] animate-pulse motion-reduce:animate-none"></div>
              </div>
            </div>
          </div>
        }

        <!-- KẾT QUẢ XÁC THỰC VNPAY RETURN -->
        @if (isVerifyingVnpay()) {
          <div role="status" class="bg-[var(--status-info-bg)] border border-[var(--status-info-border)] text-[var(--status-info-fg)] rounded-2xl p-4 flex items-center gap-3 text-xs font-semibold print:hidden">
            <i class="pi pi-spin pi-spinner text-base"></i>
            <span>Đang xác thực chữ ký giao dịch VNPay từ máy chủ...</span>
          </div>
        } @else if (vnpayReturnResult(); as vnpRes) {
          <div
            [attr.role]="vnpRes.success ? 'status' : 'alert'"
            class="rounded-2xl border p-4 sm:p-5 flex items-start justify-between gap-3 text-xs shadow-2xs print:hidden"
            [ngClass]="vnpRes.success ? 'bg-[var(--status-success-bg)] border-[var(--status-success-border)] text-[var(--status-success-fg)]' : 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-fg)]'"
          >
            <div class="flex items-start gap-3">
              <div
                class="w-9 h-9 rounded-xl bg-[var(--surface-card)] border flex items-center justify-center shrink-0"
                [ngClass]="vnpRes.success ? 'border-[var(--status-success-border)] text-[var(--status-success-fg)]' : 'border-[var(--status-danger-border)] text-[var(--status-danger-fg)]'"
              >
                <i class="pi text-base" [ngClass]="vnpRes.success ? 'pi-check-circle' : 'pi-times-circle'"></i>
              </div>
              <div class="space-y-1">
                <div class="font-bold text-sm">
                  {{ vnpRes.success ? 'Thanh toán VNPay hợp lệ' : 'Kết quả thanh toán VNPay chưa thành công' }}
                </div>
                <p class="leading-relaxed">{{ vnpRes.message }}</p>
                @if (vnpRes.txnRef || vnpRes.transactionNo) {
                  <div class="font-mono text-xs opacity-90 flex flex-wrap gap-3 pt-0.5">
                    @if (vnpRes.txnRef) { <span>Mã GD: {{ vnpRes.txnRef }}</span> }
                    @if (vnpRes.transactionNo) { <span>VNPay No: {{ vnpRes.transactionNo }}</span> }
                    @if (vnpRes.amount) { <span class="font-sans tabular-nums">Số tiền: {{ vnpRes.amount | vndCurrency }}</span> }
                  </div>
                }
              </div>
            </div>
            <button
              type="button"
              (click)="vnpayReturnResult.set(null)"
              aria-label="Đóng thông báo VNPay"
              class="min-h-11 min-w-11 inline-flex items-center justify-center p-2 -mr-2 -mt-2 rounded-lg opacity-75 hover:opacity-100 cursor-pointer shrink-0"
            >
              <i class="pi pi-times text-xs"></i>
            </button>
          </div>
        } @else if (vnpayVerifyError()) {
          <div role="alert" class="bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] text-[var(--status-warning-fg)] rounded-2xl p-4 flex items-center justify-between gap-3 text-xs font-medium print:hidden">
            <div class="flex items-center gap-2.5">
              <i class="pi pi-exclamation-triangle"></i>
              <span>{{ vnpayVerifyError() }}</span>
            </div>
            <button type="button" (click)="vnpayVerifyError.set('')" aria-label="Đóng cảnh báo VNPay" class="min-h-11 min-w-11 inline-flex items-center justify-center p-2 -mr-2 rounded-lg cursor-pointer shrink-0">
              <i class="pi pi-times text-xs"></i>
            </button>
          </div>
        }

        <!-- 3. KẾT QUẢ THEO DÕI ĐẶT PHÒNG -->
        @if (booking(); as detail) {
          <article class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] shadow-sm overflow-hidden space-y-0 animate-in fade-in duration-200 print:hidden">

            <!-- A. HEADER & TRẠNG THÁI TỔNG QUAN -->
            <div class="p-6 sm:p-8 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] rounded-t-3xl shadow-xs">
              <div class="space-y-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="inline-flex rounded-full bg-[var(--surface-card)] shadow-2xs">
                    <span [class]="getStatusBadgeClass(detail.status)" class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full border">
                      <i class="pi text-xs" [class]="getStatusIcon(detail.status)"></i>
                      <span>{{ getStatusLabel(detail.status) }}</span>
                    </span>
                  </span>
                  @if (detail.status !== 'Confirmed') {
                    <span class="text-xs text-[var(--brand-primary-fg)] font-mono font-bold bg-black/15 dark:bg-white/25 px-3 py-1 rounded-lg border border-current/25 backdrop-blur-xs">
                      Mã đơn: {{ detail.confirmationCode }}
                    </span>
                  }
                </div>
                <h1 class="font-display text-2xl sm:text-3xl font-bold text-[var(--brand-primary-fg)] tracking-tight">{{ detail.propertyName }}</h1>
                @if (detail.propertyAddress) {
                  <p class="text-xs text-[var(--brand-primary-fg)] opacity-95 flex items-center gap-1.5 font-medium">
                    <i class="pi pi-map-marker text-[var(--brand-primary-fg)] text-xs"></i>
                    <span>{{ detail.propertyAddress }}</span>
                  </p>
                }
              </div>

              <!-- Action buttons -->
              <div class="flex flex-wrap items-center gap-2 print:hidden">
                @if (hasValidDirections(detail)) {
                  <a
                    [href]="getDirectionsUrl()"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="min-h-11 px-3.5 py-2.5 rounded-xl border border-current/30 bg-black/10 dark:bg-white/15 hover:bg-black/20 dark:hover:bg-white/25 text-xs font-semibold text-[var(--brand-primary-fg)] flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <i class="pi pi-directions text-xs" aria-hidden="true"></i>
                    <span>Chỉ đường</span>
                  </a>
                }

                <button
                  type="button"
                  (click)="printConfirmation()"
                  class="min-h-11 px-4 py-2.5 rounded-xl border border-current/30 bg-black/10 dark:bg-white/15 hover:bg-black/20 dark:hover:bg-white/25 text-xs font-semibold text-[var(--brand-primary-fg)] flex items-center gap-2 cursor-pointer transition-colors"
                  [title]="getPrintButtonLabel(detail.status)"
                >
                  <i class="pi pi-print text-xs" aria-hidden="true"></i>
                  <span>{{ getPrintButtonLabel(detail.status) }}</span>
                </button>

                @if (detail.status === 'Confirmed' || detail.status === 'CheckedIn' || detail.status === 'CheckedOut') {
                  <a
                    [routerLink]="['/print/voucher', detail.lookupToken || detail.confirmationCode]"
                    class="min-h-11 px-4 py-2.5 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] border border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
                  >
                    <i class="pi pi-file text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                    <span>In phiếu xác nhận (Voucher)</span>
                  </a>
                }
              </div>
            </div>

            <!-- B. BOOKING STATUS HERO (DUY NHẤT 1 CARD CHÍNH THEO TRẠNG THÁI NGHIỆP VỤ) -->
            @if (detail.status === 'PendingPayment') {
              <!-- GIỮ PHÒNG TẠM THỜI — DUY NHẤT 1 HERO CARD VÀ 1 ĐỒNG HỒ COUNTDOWN -->
              <div class="mx-6 sm:mx-8 my-6 p-6 sm:p-7 bg-[var(--brand-primary-50)] rounded-2xl text-[var(--text-primary)] space-y-5">
                <!-- Hàng trên: Thông tin giữ phòng & Countdown Timer -->
                <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <!-- Cột trái: Badges, Title, Mô tả, Tiền cọc -->
                  <div class="space-y-2.5 max-w-2xl flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--surface-card)] text-[var(--brand-primary)] border border-[var(--border-subtle)]">
                        <i class="pi pi-clock text-xs" aria-hidden="true"></i>
                        <span>Chờ thanh toán</span>
                      </span>
                      @if (isExpiringSoon()) {
                        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)] animate-pulse">
                          <i class="pi pi-exclamation-triangle text-xs" aria-hidden="true"></i>
                          <span>Sắp hết hạn</span>
                        </span>
                      }
                      @if (isHoldExtended() && !isHoldExpired()) {
                        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                          <i class="pi pi-history text-xs" aria-hidden="true"></i>
                          <span>Đã gia hạn (+5 phút)</span>
                        </span>
                      }
                    </div>

                    <h2 class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                      Phòng của bạn đang được giữ tạm thời
                    </h2>

                    <p class="text-xs sm:text-sm text-[var(--text-secondary)] font-medium leading-relaxed text-pretty">
                      Vui lòng hoàn tất đặt cọc trước khi thời hạn giữ phòng kết thúc để xác nhận đặt phòng ngay.
                    </p>

                    @if (detail.depositRequired > 0) {
                      <div class="pt-1 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                        <span class="text-[var(--text-secondary)] font-semibold">Khoản đặt cọc yêu cầu:</span>
                        <span class="font-sans font-bold text-[var(--brand-primary)] text-sm sm:text-base bg-[var(--surface-card)] px-3 py-1 rounded-xl tabular-nums">
                          {{ detail.depositRequired | vndCurrency }}
                        </span>
                        @if (getRemainingDeposit(detail) > 0 && detail.paidAmount > 0) {
                          <span class="text-[var(--text-secondary)] font-medium text-xs tabular-nums">
                            (Còn thiếu: <strong class="font-sans tabular-nums font-bold text-[var(--text-primary)]">{{ getRemainingDeposit(detail) | vndCurrency }}</strong>)
                          </span>
                        }
                      </div>
                    }
                  </div>

                  <!-- Cột phải: Countdown Box cố định kích thước, không bị chèn ép -->
                  @if (detail.holdExpiresAtUtc) {
                    <div class="shrink-0 self-start lg:self-center">
                      @if (isHoldExpired()) {
                        <div class="px-6 py-4 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs font-extrabold text-center min-w-[200px]">
                          <i class="pi pi-exclamation-triangle text-lg block mb-1" aria-hidden="true"></i>
                          <span>Đã hết hạn giữ phòng</span>
                        </div>
                      } @else {
                        <div
                          class="px-6 py-4 rounded-xl text-center flex flex-col items-center justify-center min-w-[200px] transition-all"
                          [ngClass]="isExpiringSoon() ? 'bg-[var(--status-danger-bg)] ring-1 ring-[var(--status-danger-border)]' : 'bg-[var(--surface-card)]'"
                        >
                          <span
                            class="text-xs uppercase font-bold tracking-wider block"
                            [ngClass]="isExpiringSoon() ? 'text-[var(--status-danger-fg)]' : 'text-[var(--text-secondary)]'"
                          >
                            Thời gian giữ phòng còn lại
                          </span>
                          <span
                            class="font-sans text-3xl font-black block mt-1 tracking-wider tabular-nums"
                            [ngClass]="isExpiringSoon() ? 'text-[var(--status-danger-fg)]' : 'text-[var(--brand-primary)]'"
                          >
                            {{ formatCountdown(remainingSeconds()) }}
                          </span>
                          <span
                            class="text-xs font-semibold mt-0.5"
                            [ngClass]="isExpiringSoon() ? 'text-[var(--status-danger-fg)] opacity-85' : 'text-[var(--text-muted)]'"
                          >
                            phút : giây
                          </span>
                        </div>
                      }
                    </div>
                  }
                </div>

                <!-- Hàng dưới: Cảnh báo sắp hết hạn (Full width, phân tách rõ ràng) -->
                @if (detail.holdExpiresAtUtc && !isHoldExpired()) {
                  @if (isExpiringSoon()) {
                    <div
                      role="alert"
                      class="w-full p-4 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div class="flex items-center gap-3 min-w-0">
                        <div class="w-10 h-10 rounded-xl bg-[var(--surface-card)] text-[var(--status-danger-fg)] flex items-center justify-center shrink-0">
                          <i class="pi pi-exclamation-triangle text-base" aria-hidden="true"></i>
                        </div>
                        <div>
                          <div class="text-xs font-bold uppercase tracking-wider text-[var(--status-danger-fg)]">Cảnh báo sắp hết hạn</div>
                          <p class="text-xs sm:text-sm font-semibold text-[var(--status-danger-fg)] mt-0.5 leading-snug">
                            Thời gian giữ phòng sắp hết. Vui lòng hoàn tất đặt phòng để tránh mất phòng.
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
                          <span class="text-xs font-bold text-[var(--brand-primary)] bg-[var(--surface-card)] px-3 py-1.5 rounded-xl">
                            <i class="pi pi-check text-xs mr-1" aria-hidden="true"></i>Đã sử dụng 1/1 lượt gia hạn
                          </span>
                        }
                      </div>
                    </div>
                  }

                  @if (extendHoldError()) {
                    <div role="alert" class="w-full p-3.5 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs font-semibold flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2">
                        <i class="pi pi-exclamation-circle shrink-0" aria-hidden="true"></i>
                        <span>{{ extendHoldError() }}</span>
                      </div>
                      <button type="button" (click)="extendHoldError.set('')" class="min-h-11 min-w-11 inline-flex items-center justify-center opacity-75 hover:opacity-100 p-2 -mr-2 rounded-lg cursor-pointer shrink-0" aria-label="Đóng thông báo lỗi gia hạn">
                        <i class="pi pi-times text-xs" aria-hidden="true"></i>
                      </button>
                    </div>
                  }
                }

                @if (isHoldExpired()) {
                  <div role="alert" class="w-full p-4 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="flex items-center gap-2.5">
                      <i class="pi pi-clock text-base" aria-hidden="true"></i>
                      <span>Thời gian giữ phòng đã hết. Vui lòng tìm và chọn phòng lại để thực hiện đặt chỗ mới.</span>
                    </div>
                    <a routerLink="/booking" class="min-h-11 inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[var(--status-danger-fg)] hover:opacity-90 text-[var(--surface-card)] text-xs font-bold text-center shrink-0 transition-opacity">
                      Tìm phòng lại
                    </a>
                  </div>
                }
              </div>

              <!-- B1. CỔNG THANH TOÁN SEPAY VIETQR ƯU TIÊN ĐẦU TRANG (KHI PENDING PAYMENT) -->
              <section
                data-testid="pending-payment-hub"
                aria-label="Thanh toán đặt cọc SePay VietQR"
                class="mx-6 sm:mx-8 mb-6 print:hidden"
              >
                <div class="p-5 sm:p-6 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-5 text-[var(--text-primary)]">
                  <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <div class="w-9 h-9 rounded-xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] flex items-center justify-center font-bold text-sm shrink-0">
                        <i class="pi pi-credit-card" aria-hidden="true"></i>
                      </div>
                      <div class="min-w-0">
                        <h3 class="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">
                          {{ showVnpay ? 'Thanh toán qua VietQR NAPAS 24/7 hoặc VNPay' : 'Thanh toán qua VietQR NAPAS 24/7 (SePay)' }}
                        </h3>
                        <p class="text-xs text-[var(--text-secondary)]">
                          Hệ thống tự động xác nhận trong 2–5 giây sau khi chuyển khoản thành công qua SePay
                        </p>
                      </div>
                    </div>
                    <span class="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] shrink-0">
                      <i class="pi pi-shield text-xs" aria-hidden="true"></i> An Toàn 100%
                    </span>
                  </div>

                  <div class="grid grid-cols-1 gap-4">
                    @if (showVnpay) {
                      <!-- Option 1: Cổng VNPAY (chỉ hiện khi bật cờ enableVnpay) -->
                      <div class="p-4 sm:p-5 rounded-xl bg-[var(--status-info-bg)] transition-all space-y-3"
                        [class.ring-2]="selectedPaymentMethod() === 'VNPay'" [class.ring-blue-600]="selectedPaymentMethod() === 'VNPay'">
                        <div class="flex items-center justify-between">
                          <span class="px-2 py-0.5 rounded-md bg-blue-700 text-white text-xs font-black uppercase tracking-wider">
                            {{ devMode ? 'VNPAY SANDBOX' : 'VNPAY' }}
                          </span>
                          <span class="text-xs font-semibold text-[var(--status-info-fg)]">Tự động xác nhận (IPN)</span>
                        </div>
                        <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                          Thẻ ATM nội địa (NCB, Vietcombank...), Thẻ quốc tế Visa/Mastercard hoặc VNPAY-QR.
                        </p>
                        @if (devMode) {
                          <div class="p-2 rounded-lg bg-[var(--surface-card)] text-xs text-[var(--text-secondary)] space-y-0.5" data-testid="vnpay-sandbox-test-card">
                            <div>Thẻ test: <strong class="text-[var(--text-primary)]">NCB</strong> &bull; Số: <strong class="font-mono tabular-nums text-[var(--text-primary)]">9704198526191432198</strong></div>
                            <div>Tên: <strong class="text-[var(--text-primary)]">NGUYEN VAN A</strong> &bull; OTP: <strong class="font-mono tabular-nums text-[var(--text-primary)]">123456</strong></div>
                          </div>
                        }
                        <button
                          type="button"
                          (click)="payWithVnpay()"
                          [disabled]="isVnpayRedirecting()"
                          class="w-full min-h-11 py-2.5 px-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors disabled:opacity-50"
                        >
                          @if (isVnpayRedirecting()) {
                            <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                            <span>Đang chuyển hướng VNPay…</span>
                          } @else {
                            <i class="pi pi-external-link text-xs" aria-hidden="true"></i>
                            <span>Thanh toán Cổng VNPAY</span>
                          }
                        </button>
                      </div>
                    }

                    <!-- Option 2: VietQR NAPAS 24/7 / Chuyển khoản ngân hàng (SePay tự động xác nhận) -->
                    <div
                      class="p-4 sm:p-5 rounded-xl bg-[var(--surface-subtle)] transition-all space-y-4"
                      [class.ring-1]="selectedPaymentMethod() === 'VietQR' || selectedPaymentMethod() === 'BankTransfer'"
                      [class.ring-[var(--brand-primary)]]="selectedPaymentMethod() === 'VietQR' || selectedPaymentMethod() === 'BankTransfer'"
                    >
                      <div class="flex items-center justify-between gap-2 flex-wrap">
                        <span class="px-2.5 py-1 rounded-full bg-[var(--brand-primary-50)] text-[var(--brand-primary)] text-xs font-bold uppercase tracking-wider">
                          {{ selectedPaymentMethod() === 'BankTransfer' ? 'CHUYỂN KHOẢN / VIETQR' : 'VIETQR 24/7 (SEPAY)' }}
                        </span>
                        <span class="text-xs font-semibold text-[var(--status-success-fg)] inline-flex items-center gap-1.5">
                          <i class="pi pi-check-circle text-xs" aria-hidden="true"></i>
                          <span>Tự động xác nhận (2–5s)</span>
                        </span>
                      </div>

                      @if (getRemainingDeposit(detail) > 0 && getRemainingDeposit(detail) < detail.remainingBalance) {
                        <fieldset
                          data-testid="status-payment-scope-selector"
                          class="space-y-2"
                        >
                          <legend class="text-xs font-bold text-[var(--text-secondary)]">
                            Chọn mức thanh toán VietQR
                          </legend>
                          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <label
                              data-testid="status-payment-scope-deposit"
                              (click)="selectPaymentScope('deposit')"
                              class="min-h-11 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 select-none"
                              [ngClass]="paymentScope() === 'deposit'
                                ? 'bg-[var(--brand-primary-50)] border-[var(--brand-primary)] ring-1 ring-[var(--brand-primary)]'
                                : 'bg-[var(--surface-card)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'"
                            >
                              <span class="inline-flex items-center gap-2.5 min-w-0">
                                <input
                                  type="radio"
                                  name="statusPaymentScope"
                                  value="deposit"
                                  [checked]="paymentScope() === 'deposit'"
                                  (change)="selectPaymentScope('deposit')"
                                  class="w-4 h-4 accent-[var(--brand-primary)] cursor-pointer shrink-0 focus:ring-[var(--focus-ring)]"
                                />
                                <span class="text-xs font-bold text-[var(--text-primary)]">Đặt cọc giữ chỗ</span>
                              </span>
                              <span class="font-sans tabular-nums text-xs sm:text-sm font-bold text-[var(--brand-primary)] whitespace-nowrap">
                                {{ getRemainingDeposit(detail) | vndCurrency }}
                              </span>
                            </label>

                            <label
                              data-testid="status-payment-scope-full"
                              (click)="selectPaymentScope('full')"
                              class="min-h-11 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 select-none"
                              [ngClass]="paymentScope() === 'full'
                                ? 'bg-[var(--brand-primary-50)] border-[var(--brand-primary)] ring-1 ring-[var(--brand-primary)]'
                                : 'bg-[var(--surface-card)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'"
                            >
                              <span class="inline-flex items-center gap-2.5 min-w-0">
                                <input
                                  type="radio"
                                  name="statusPaymentScope"
                                  value="full"
                                  [checked]="paymentScope() === 'full'"
                                  (change)="selectPaymentScope('full')"
                                  class="w-4 h-4 accent-[var(--brand-primary)] cursor-pointer shrink-0 focus:ring-[var(--focus-ring)]"
                                />
                                <span class="text-xs font-bold text-[var(--text-primary)]">Thanh toán toàn bộ 100%</span>
                              </span>
                              <span class="font-sans tabular-nums text-xs sm:text-sm font-bold text-[var(--brand-primary)] whitespace-nowrap">
                                {{ detail.remainingBalance | vndCurrency }}
                              </span>
                            </label>
                          </div>
                        </fieldset>
                      }

                      <div class="p-4 bg-[var(--surface-card)] rounded-xl flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5">
                        @if (vietQr(); as qr) {
                          <div class="bg-[#ffffff] p-2 rounded-lg border border-[var(--border-strong)] shrink-0 shadow-2xs">
                            <img
                              [src]="qr.qrImageUrl"
                              alt="Mã thanh toán VietQR"
                              width="176"
                              height="176"
                              loading="eager"
                              class="w-40 h-40 sm:w-44 sm:h-44 object-contain rounded-xl"
                            />
                          </div>
                        } @else {
                          <div role="status" class="w-40 h-40 sm:w-44 sm:h-44 bg-[var(--surface-subtle)] flex items-center justify-center shrink-0 rounded-xl text-[var(--text-muted)]">
                            <i class="pi text-2xl" [class.pi-spin]="isVietQrLoading()" [class.pi-spinner]="isVietQrLoading()" [class.pi-credit-card]="!isVietQrLoading()" aria-hidden="true"></i>
                          </div>
                        }
                        <div class="text-xs space-y-1.5 min-w-0 flex-1 w-full">
                          <div class="font-bold text-sm text-[var(--text-primary)] truncate">
                            {{ vietQr()?.bankName || (vietQrError() ? 'Chưa cấu hình ngân hàng' : 'Đang tạo thông tin thanh toán…') }}
                          </div>
                          <div class="text-[var(--text-secondary)] text-xs">
                            CTK: <strong class="text-[var(--text-primary)]">{{ vietQr()?.accountName || '—' }}</strong>
                          </div>
                          @if (vietQr(); as qrAmountInfo) {
                            @if (qrAmountInfo.isDemoOverride && qrAmountInfo.targetAmount) {
                              <div data-testid="vietqr-demo-amount" class="font-sans tabular-nums text-[var(--brand-primary)] font-bold text-sm">
                                Số tiền quét thử (Demo): {{ qrAmountInfo.amount | vndCurrency }}
                              </div>
                              <div
                                data-testid="vietqr-demo-override-pill"
                                class="inline-flex items-start sm:items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--status-info-bg)] border border-[var(--status-info-border)] text-[var(--status-info-fg)] text-xs font-semibold font-sans tabular-nums leading-snug"
                              >
                                <i class="pi pi-info-circle text-xs shrink-0 mt-0.5 sm:mt-0" aria-hidden="true"></i>
                                <span>Chế độ Demo Đồ án: quét {{ qrAmountInfo.amount | vndCurrency }} tự động đối soát tròn {{ qrAmountInfo.targetAmount | vndCurrency }} ({{ paymentScope() === 'full' ? '100% đơn' : 'tiền cọc' }})</span>
                              </div>
                            } @else {
                              <div class="font-sans tabular-nums text-[var(--brand-primary)] font-bold text-sm">
                                Số tiền: {{ qrAmountInfo.amount | vndCurrency }}
                              </div>
                            }
                          } @else {
                            <div class="font-sans tabular-nums text-[var(--brand-primary)] font-bold text-sm">
                              Số tiền: {{ getSelectedTargetAmount(detail) | vndCurrency }}
                            </div>
                          }
                          <div class="text-[var(--text-primary)] font-mono font-bold text-xs bg-[var(--surface-subtle)] px-2.5 py-1.5 rounded-lg break-all">
                            CK: {{ vietQr()?.description || getExpectedTransferDescription(detail) }}
                          </div>
                          @if (vietQr(); as qr) {
                            <div class="flex items-center flex-wrap gap-2 pt-1.5">
                              <button
                                type="button"
                                data-testid="vietqr-download-btn"
                                (click)="downloadVietQr(qr, detail)"
                                class="min-h-11 px-3.5 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                              >
                                <i class="pi pi-download text-xs" aria-hidden="true"></i>
                                <span>Tải mã QR</span>
                              </button>
                              <button
                                type="button"
                                (click)="copyPaymentAccount(qr.accountNumber)"
                                class="min-h-11 px-3 py-2 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] font-semibold inline-flex items-center cursor-pointer transition-colors"
                              >
                                Sao chép STK {{ qr.accountNumber }}
                              </button>
                              @if (qr.description) {
                                <button
                                  type="button"
                                  (click)="copyTransferContent(qr.description)"
                                  class="min-h-11 px-3 py-2 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] font-semibold inline-flex items-center cursor-pointer transition-colors"
                                >
                                  Sao chép nội dung CK
                                </button>
                              }
                            </div>
                          } @else if (vietQrError()) {
                            <div class="flex items-center justify-between gap-2 flex-wrap pt-1.5">
                              <p role="alert" class="text-xs text-[var(--status-danger-fg)] font-medium">{{ vietQrError() }}</p>
                              <button
                                type="button"
                                data-testid="vietqr-retry-btn"
                                (click)="loadVietQr(detail)"
                                [disabled]="isVietQrLoading()"
                                class="min-h-11 px-3 rounded-lg inline-flex items-center text-xs font-bold text-[var(--status-danger-fg)] underline hover:bg-[var(--status-danger-bg)] cursor-pointer shrink-0 disabled:opacity-50"
                              >
                                Tải lại mã QR
                              </button>
                            </div>
                          }
                        </div>
                      </div>
                      <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                        Hệ thống tự động xác nhận trong 2–5 giây sau khi chuyển khoản thành công qua SePay. Vui lòng giữ đúng số tiền và nội dung chuyển khoản (tự động kiểm tra mỗi 5 giây).
                      </p>
                      @if (devMode) {
                        <div class="pt-2 border-t border-[var(--border-subtle)]">
                          <button
                            type="button"
                            data-testid="sepay-dev-simulate-btn"
                            (click)="simulateSepayPayment(detail)"
                            [disabled]="isSimulatingSepay()"
                            class="w-full min-h-11 py-2 px-3 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs transition-colors disabled:opacity-50"
                          >
                            @if (isSimulatingSepay()) {
                              <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                              <span>Đang giả lập Webhook SePay…</span>
                            } @else {
                              <i class="pi pi-send text-xs" aria-hidden="true"></i>
                              <span>Giả lập đã chuyển khoản SePay (Dev Mode)</span>
                            }
                          </button>
                        </div>
                      }
                    </div>
                  </div>
                </div>
              </section>
            } @else if (detail.status === 'Confirmed') {
              <!-- ĐÃ XÁC NHẬN: CONFIRMATION HERO (MÃ ĐẶT PHÒNG NỔI BẬT & GIAO DIỆN TỐI GIẢN) -->
              <div class="mx-6 sm:mx-8 my-6 p-6 sm:p-7 bg-[var(--status-success-bg)] border border-[var(--status-success-border)] rounded-2xl sm:rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
                <div class="flex items-start gap-4 flex-1 min-w-0">
                  <div class="w-12 h-12 rounded-2xl bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                    <i class="pi pi-check text-xl font-bold"></i>
                  </div>
                  <div class="space-y-1.5">
                    <h2 class="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
                      Đặt phòng đã được xác nhận
                    </h2>
                    <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-xl">
                      Vui lòng xuất trình mã đặt phòng và giấy tờ tùy thân (CCCD/Hộ chiếu) tại quầy lễ tân để làm thủ tục nhận phòng và nhận chìa khóa / thẻ phòng.
                    </p>
                  </div>
                </div>

                <!-- Box Mã đặt phòng nổi bật bên phải -->
                <div class="bg-[var(--surface-card)] rounded-2xl border border-[var(--status-success-border)] p-5 text-center shrink-0 lg:min-w-[260px] shadow-xs">
                  <div class="flex items-center justify-center mb-1">
                    <button
                      id="btn-copy-confirmation-code"
                      type="button"
                      (click)="copyConfirmationCode(detail.confirmationCode)"
                      class="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-[var(--status-success-fg)] uppercase tracking-wider hover:bg-[var(--status-success-bg)] transition-colors cursor-pointer group"
                      title="Sao chép mã đặt phòng"
                      aria-label="Sao chép mã đặt phòng"
                    >
                      <span>MÃ ĐẶT PHÒNG</span>
                      <i class="pi text-xs transition-transform group-hover:scale-110" [ngClass]="isCodeCopied() ? 'pi-check' : 'pi-copy'"></i>
                    </button>
                  </div>
                  <button
                    type="button"
                    (click)="copyConfirmationCode(detail.confirmationCode)"
                    class="min-h-11 w-full font-mono text-2xl sm:text-3xl font-extrabold text-[var(--brand-primary)] tracking-wider py-1 select-all cursor-pointer hover:text-[var(--brand-primary-hover)] transition-colors text-center"
                    title="Nhấp để sao chép mã đặt phòng"
                    aria-label="Sao chép mã đặt phòng {{ detail.confirmationCode }}"
                  >
                    {{ detail.confirmationCode }}
                  </button>
                  <p class="text-xs text-[var(--text-muted)] font-medium mt-0.5">
                    Vui lòng cung cấp mã này tại quầy lễ tân
                  </p>
                </div>
              </div>
            } @else if (detail.status === 'CheckedIn') {
              <!-- ĐÃ NHẬN PHÒNG -->
              <div class="mx-6 sm:mx-8 my-6 p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-[var(--status-info-bg)] border border-[var(--status-info-border)] text-[var(--status-info-fg)] flex items-start gap-4 shadow-xs">
                <div class="w-10 h-10 rounded-2xl bg-[var(--surface-card)] border border-[var(--status-info-border)] text-[var(--status-info-fg)] flex items-center justify-center shrink-0 mt-0.5">
                  <i class="pi pi-home text-lg"></i>
                </div>
                <div class="space-y-1">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-[var(--surface-card)] border border-[var(--status-info-border)] text-[var(--status-info-fg)]">
                    Bạn đang trong kỳ lưu trú
                  </span>
                  <h2 class="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">Quý khách đang trong kỳ lưu trú</h2>
                  <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Thủ tục nhận phòng đã hoàn tất thành công. Chúc Quý khách có kỳ nghỉ thoải mái. Nếu cần hỗ trợ thêm bất kỳ dịch vụ nào, vui lòng liên hệ trực tiếp quầy Lễ tân.
                  </p>
                </div>
              </div>
            } @else if (detail.status === 'CheckedOut') {
              <!-- ĐÃ TRẢ PHÒNG -->
              <div class="mx-6 sm:mx-8 my-6 p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] space-y-4 shadow-xs">
                <div class="flex items-start gap-4">
                  <div class="w-10 h-10 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] flex items-center justify-center shrink-0 mt-0.5">
                    <i class="pi pi-check text-lg"></i>
                  </div>
                  <div class="space-y-1">
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                      Kỳ lưu trú đã hoàn tất
                    </span>
                    <h2 class="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">Kỳ lưu trú đã kết thúc</h2>
                    <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                      Quý khách đã hoàn tất trả phòng. Cảm ơn Quý khách đã sử dụng dịch vụ tại {{ detail.propertyName }}. Hẹn gặp lại Quý khách ở những chuyến đi tiếp theo!
                    </p>
                  </div>
                </div>
              </div>
            } @else if (detail.status === 'Expired') {
              <!-- ĐÃ HẾT HẠN GIỮ PHÒNG -->
              <div class="mx-6 sm:mx-8 my-6 p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] flex items-start gap-4 shadow-xs">
                <div class="w-10 h-10 rounded-2xl bg-[var(--surface-card)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] flex items-center justify-center shrink-0 mt-0.5">
                  <i class="pi pi-times-circle text-lg"></i>
                </div>
                <div class="space-y-1">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-[var(--surface-card)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)]">
                    Đã hết hạn giữ phòng
                  </span>
                  <h2 class="font-display text-sm sm:text-base font-bold text-[var(--status-danger-fg)]">Thời gian giữ phòng đã hết hạn</h2>
                  <p class="text-xs text-[var(--status-danger-fg)] opacity-90 leading-relaxed">
                    Thời gian giữ phòng đã hết. Vui lòng tìm và chọn phòng lại. Yêu cầu giữ chỗ này đã hết hiệu lực và không còn khả dụng để làm thủ tục nhận phòng. Quý khách vui lòng kiểm tra phòng trống và đặt lại đơn mới nếu vẫn có nhu cầu lưu trú.
                  </p>
                </div>
              </div>
            } @else if (detail.status === 'Cancelled') {
              <!-- ĐÃ HỦY (T04-B GUEST CANCELLATION STATE) -->
              <div class="mx-6 sm:mx-8 my-6 p-6 sm:p-7 rounded-2xl sm:rounded-3xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] space-y-4 shadow-xs">
                <div class="flex items-start gap-4">
                  <div class="w-12 h-12 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--status-danger-fg)] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                    <i class="pi pi-ban text-xl font-bold"></i>
                  </div>
                  <div class="space-y-1.5 flex-1 min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold uppercase bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-strong)]">
                        Đơn đặt phòng đã hủy
                      </span>
                      @if (detail.cancelledAtUtc) {
                        <span class="text-xs text-[var(--text-muted)] font-medium">
                          Thời điểm hủy: <strong class="text-[var(--text-primary)] font-sans tabular-nums">{{ formatVietnamFullDateTime(detail.cancelledAtUtc) }}</strong>
                        </span>
                      }
                    </div>
                    <h2 class="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
                      Đơn đặt phòng đã được hủy trên hệ thống
                    </h2>
                    <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
                      Yêu cầu hủy đặt phòng đã được ghi nhận. Mã đơn này đã ngừng hiệu lực và không còn khả dụng để làm thủ tục nhận phòng.
                    </p>
                  </div>
                </div>

                @if (detail.cancellationReason) {
                  <div class="p-3.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] space-y-1">
                    <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">Lý do hủy đặt phòng:</span>
                    <p class="font-medium text-[var(--text-primary)]">{{ detail.cancellationReason }}</p>
                  </div>
                }

                @if (detail.cancellationFee !== undefined && detail.cancellationFee !== null) {
                  <div class="p-4 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs space-y-2">
                    <div class="flex justify-between items-center text-[var(--text-secondary)]">
                      <span>Phí hủy phòng áp dụng:</span>
                      <span class="font-sans font-bold text-[var(--text-primary)] tabular-nums">{{ detail.cancellationFee | vndCurrency }}</span>
                    </div>

                    @if (detail.refundableAmount && detail.refundableAmount > 0) {
                      <div class="pt-2 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span class="font-bold text-[var(--status-success-fg)] flex items-center gap-1.5">
                          <i class="pi pi-wallet"></i>
                          <span>Khoản tiền hoàn dự kiến:</span>
                        </span>
                        <div class="flex items-center gap-2">
                          <span class="font-sans font-black text-sm text-[var(--status-success-fg)] tabular-nums">{{ detail.refundableAmount | vndCurrency }}</span>
                          @if (detail.refundStatus === 'Refunded') {
                            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                              <i class="pi pi-check text-xs"></i>
                              Đã hoàn tiền (Đã chi trả)
                            </span>
                          } @else {
                            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">
                              <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                              Chờ đối soát & duyệt hoàn tiền
                            </span>
                          }
                        </div>
                      </div>
                      <p class="text-xs text-[var(--text-muted)] italic">
                        @if (detail.refundStatus === 'Refunded') {
                          * Khách sạn đã xác nhận chi trả khoản hoàn tiền cho quý khách theo phương thức hoàn tiền được xác nhận.
                        } @else {
                          * Lưu ý: Khoản hoàn tiền đang chờ khách sạn kiểm tra, xác nhận và chưa được chuyển trả thực tế. Quản lý khách sạn sẽ đối soát và thực hiện chi trả theo quy định.
                        }
                      </p>
                    } @else {
                      <div class="pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                        Đơn đặt phòng không có khoản tiền hoàn dư theo chính sách hủy đã áp dụng.
                      </div>
                    }
                  </div>
                }

                <div class="pt-2 flex flex-wrap items-center gap-3">
                  <a
                    routerLink="/booking"
                    class="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold transition-colors shadow-2xs"
                  >
                    <i class="pi pi-search text-xs"></i>
                    <span>Tìm và đặt phòng khác</span>
                  </a>
                </div>
              </div>
            }

            <!-- B2. THANH TIẾN TRÌNH ĐẶT PHÒNG 3 BƯỚC (ĐÃ XÁC NHẬN -> NHẬN PHÒNG -> ĐANG LƯU TRÚ) -->
            @if (detail.status === 'Confirmed' || detail.status === 'CheckedIn' || detail.status === 'CheckedOut') {
              <section aria-label="Tiến trình đặt phòng" class="mx-6 sm:mx-8 mb-6 p-4 sm:p-5 bg-[var(--surface-card)] rounded-2xl sm:rounded-3xl border border-[var(--border-subtle)] shadow-xs print:hidden">
                <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-2">

                  <!-- Bước 1: Đã xác nhận -->
                  <div class="flex items-center gap-3 shrink-0">
                    <div class="w-9 h-9 rounded-full bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center shrink-0 shadow-2xs">
                      <i class="pi pi-check text-sm font-bold"></i>
                    </div>
                    <div>
                      <span class="text-xs sm:text-sm font-bold text-[var(--text-primary)] block leading-tight">Đã xác nhận</span>
                      <span class="text-xs text-[var(--text-muted)] leading-tight">Đặt phòng thành công</span>
                    </div>
                  </div>

                  <!-- Đường nối 1-2 -->
                  <div class="hidden sm:block flex-1 h-[2px] mx-3" [ngClass]="(detail.status === 'CheckedIn' || detail.status === 'CheckedOut') ? 'bg-[var(--brand-primary)]' : 'bg-[var(--border-subtle)]'"></div>

                  <!-- Bước 2: Nhận phòng -->
                  <div class="flex items-center gap-3 shrink-0">
                    <div
                      class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-2xs transition-colors"
                      [ngClass]="(detail.status === 'CheckedIn' || detail.status === 'CheckedOut')
                        ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]'
                        : 'bg-[var(--surface-subtle)] border-2 border-[var(--border-strong)] text-[var(--text-muted)]'"
                    >
                      @if (detail.status === 'CheckedIn' || detail.status === 'CheckedOut') {
                        <i class="pi pi-check text-sm font-bold"></i>
                      } @else {
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10m0-4h18m0-6v10M7 10a2 2 0 11-4 0 2 2 0 014 0zm14 0a2 2 0 11-4 0 2 2 0 014 0z"/>
                        </svg>
                      }
                    </div>
                    <div>
                      <span class="text-xs sm:text-sm font-bold text-[var(--text-primary)] block leading-tight">
                        {{ (detail.status === 'CheckedIn' || detail.status === 'CheckedOut') ? 'Đã nhận phòng' : 'Nhận phòng' }}
                      </span>
                      <span class="text-xs text-[var(--text-muted)] leading-tight">
                        {{ (detail.status === 'CheckedIn' || detail.status === 'CheckedOut') ? 'Đã làm thủ tục' : 'Làm thủ tục tại lễ tân' }}
                      </span>
                    </div>
                  </div>

                  <!-- Đường nối 2-3 -->
                  <div class="hidden sm:block flex-1 h-[2px] mx-3" [ngClass]="detail.status === 'CheckedOut' ? 'bg-[var(--brand-primary)]' : (detail.status === 'CheckedIn' ? 'bg-[var(--brand-primary)]' : 'bg-[var(--border-subtle)]')"></div>

                  <!-- Bước 3: Đang lưu trú -->
                  <div class="flex items-center gap-3 shrink-0">
                    <div
                      class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-2xs transition-colors"
                      [ngClass]="detail.status === 'CheckedIn'
                        ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] ring-2 ring-[var(--focus-ring)]'
                        : (detail.status === 'CheckedOut'
                          ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]'
                          : 'bg-[var(--surface-subtle)] border-2 border-[var(--border-strong)] text-[var(--text-muted)]')"
                    >
                      @if (detail.status === 'CheckedOut') {
                        <i class="pi pi-check text-sm font-bold"></i>
                      } @else {
                        <i class="pi pi-home text-sm"></i>
                      }
                    </div>
                    <div>
                      <span class="text-xs sm:text-sm font-bold text-[var(--text-primary)] block leading-tight">
                        {{ detail.status === 'CheckedOut' ? 'Đã trả phòng' : 'Đang lưu trú' }}
                      </span>
                      <span class="text-xs text-[var(--text-muted)] leading-tight">
                        {{ detail.status === 'CheckedOut' ? 'Hoàn tất kỳ lưu trú' : (detail.status === 'CheckedIn' ? 'Đang trong kỳ lưu trú' : 'Sử dụng phòng') }}
                      </span>
                    </div>
                  </div>

                </div>
              </section>
            }

            <!-- B3. KHU VỰC ĐÁNH GIÁ TRỰC TUYẾN (CHECKED-IN HOẶC CHECKED-OUT — ĐỒNG BỘ F5/RELOAD) -->
            @if (detail.status === 'CheckedIn' || detail.status === 'CheckedOut') {
              <div id="review-section" class="mx-6 sm:mx-8 mb-6 print:hidden">
                @if (isAlreadyReviewed()) {
                  @let existing = activeExistingReview();
                  @let displayRating = existing?.rating ?? reviewRating();
                  <section aria-label="Đánh giá đã gửi" class="p-6 rounded-2xl sm:rounded-3xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[var(--text-primary)] space-y-4 shadow-xs">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
                          <i class="pi pi-check"></i>
                        </div>
                        <div>
                          <h3 class="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">Cảm ơn bạn đã gửi đánh giá!</h3>
                          <p class="text-xs text-[var(--status-success-fg)]">
                            Đánh giá của bạn đã được đối soát xác thực cho kỳ lưu trú tại {{ detail.propertyName }}.
                          </p>
                        </div>
                      </div>
                      @if (existing?.createdAtUtc) {
                        <span class="text-xs font-sans tabular-nums text-[var(--status-success-fg)] bg-[var(--surface-card)] px-2.5 py-1 rounded-lg border border-[var(--status-success-border)] self-start sm:self-center">
                          {{ formatVietnamFullDateTime(existing?.createdAtUtc) }}
                        </span>
                      }
                    </div>

                    <div class="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--status-success-border)] text-xs text-[var(--text-primary)]">
                      <span class="font-semibold">Điểm bạn đã đánh giá:</span>
                      <div class="flex items-center text-amber-500">
                        @for (s of [1,2,3,4,5]; track s) {
                          <i class="pi" [ngClass]="s <= displayRating ? 'pi-star-fill' : 'pi-star text-[var(--border-strong)]'"></i>
                        }
                      </div>
                      <span class="font-bold">({{ displayRating }}/5 sao - {{ getRatingLabel(displayRating) }})</span>
                    </div>

                    @if (existing && (existing.cleanlinessRating || existing.locationRating || existing.serviceRating || existing.valueRating)) {
                      <div class="flex flex-wrap items-center gap-2 text-xs">
                        @if (existing.cleanlinessRating) {
                          <span class="px-2.5 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--status-success-border)] text-[var(--status-success-fg)] font-semibold">
                            Vệ sinh: {{ existing.cleanlinessRating }}/5
                          </span>
                        }
                        @if (existing.locationRating) {
                          <span class="px-2.5 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--status-success-border)] text-[var(--status-success-fg)] font-semibold">
                            Vị trí: {{ existing.locationRating }}/5
                          </span>
                        }
                        @if (existing.serviceRating) {
                          <span class="px-2.5 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--status-success-border)] text-[var(--status-success-fg)] font-semibold">
                            Dịch vụ: {{ existing.serviceRating }}/5
                          </span>
                        }
                        @if (existing.valueRating) {
                          <span class="px-2.5 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--status-success-border)] text-[var(--status-success-fg)] font-semibold">
                            Đáng giá: {{ existing.valueRating }}/5
                          </span>
                        }
                      </div>
                    }

                    @if (existing?.comment) {
                      <div class="p-3.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
                        {{ existing?.comment }}
                      </div>
                    }

                    @if (existing?.photoIds; as photoIds) {
                      <app-review-photos [photoIds]="photoIds" />
                    }

                    @if (existing?.ownerReply) {
                      <div class="p-4 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-2xs space-y-1.5">
                        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span class="font-bold text-[var(--brand-primary)] flex items-center gap-1.5">
                            <i class="pi pi-reply"></i>
                            <span>Phản hồi từ cơ sở lưu trú</span>
                          </span>
                          @if (existing?.repliedAtUtc) {
                            <span class="text-xs font-sans tabular-nums text-[var(--text-muted)]">
                              {{ formatVietnamFullDateTime(existing?.repliedAtUtc ?? undefined) }}
                            </span>
                          }
                        </div>
                        <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">{{ existing?.ownerReply }}</p>
                      </div>
                    }
                  </section>
                } @else {
                  <section aria-label="Đánh giá kỳ nghỉ" class="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-2xs space-y-5">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                      <div class="space-y-0.5">
                        <h3 class="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                          <i class="pi pi-star-fill text-amber-500"></i>
                          <span>Đánh giá kỳ nghỉ của bạn</span>
                        </h3>
                        <p class="text-xs text-[var(--text-muted)]">
                          Chia sẻ cảm nhận thực tế để hỗ trợ cơ sở hoàn thiện chất lượng và giúp cộng đồng du khách.
                        </p>
                      </div>
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)] shrink-0 self-start sm:self-auto">
                        <i class="pi pi-shield text-xs"></i>
                        <span>Đánh giá xác thực 100%</span>
                      </span>
                    </div>

                    <fieldset class="min-w-0 space-y-5" [disabled]="reviewSubmitting()" aria-label="Nội dung đánh giá">
                    <!-- 1. Overall Rating -->
                    <div class="space-y-2">
                      <label class="block text-xs font-bold text-[var(--text-secondary)]">
                        Đánh giá tổng quan <span class="text-[var(--status-danger-fg)]">*</span>
                      </label>
                      <div class="flex flex-wrap items-center gap-3">
                        <div class="flex items-center gap-1 text-2xl cursor-pointer" role="radiogroup" aria-label="Số sao">
                          @for (star of [1,2,3,4,5]; track star) {
                            <button
                              type="button"
                              role="radio"
                              [attr.aria-checked]="reviewRating() === star"
                              (click)="setReviewRating(star)"
                              class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-amber-400 hover:text-amber-500 hover:scale-110 active:scale-95 transition-all p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg"
                              [title]="star + ' sao'"
                              [attr.aria-label]="star + ' sao'"
                            >
                              <i class="pi text-2xl" [ngClass]="star <= reviewRating() ? 'pi-star-fill text-amber-500' : 'pi-star text-[var(--border-strong)]'"></i>
                            </button>
                          }
                        </div>
                        <span class="text-xs font-bold px-3 py-1 rounded-lg bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">
                          {{ reviewRating() }}/5 sao — {{ getRatingLabel(reviewRating()) }}
                        </span>
                      </div>
                    </div>

                    <!-- 2. Sub-criteria Ratings Progressive Disclosure -->
                    <details
                      data-testid="review-subcriteria-details"
                      class="group rounded-2xl bg-[var(--surface-subtle)] px-4 py-3"
                    >
                      <summary class="min-h-11 flex items-center justify-between gap-2 cursor-pointer list-none text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--brand-primary)] transition-colors">
                        <span class="inline-flex items-center gap-1.5">
                          <i class="pi pi-sliders-h text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                          <span>Chấm điểm chi tiết từng hạng mục (tùy chọn)</span>
                        </span>
                        <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] shrink-0 transition-transform duration-200 group-open:rotate-180" aria-hidden="true"></i>
                      </summary>
                      <div class="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <!-- Cleanliness -->
                        <div class="p-3 rounded-xl bg-[var(--surface-card)] flex items-center justify-between gap-3">
                          <div class="text-xs">
                            <span class="font-bold text-[var(--text-primary)] block">Vệ sinh &amp; Sạch sẽ</span>
                            <span class="text-xs text-[var(--text-muted)]">Phòng ốc, drap giường, phòng tắm</span>
                          </div>
                          <div class="flex items-center gap-0.5" role="radiogroup" aria-label="Vệ sinh">
                            @for (s of [1,2,3,4,5]; track s) {
                              <button
                                type="button"
                                role="radio"
                                [attr.aria-checked]="reviewCleanliness() === s"
                                (click)="setSubRating('cleanliness', s)"
                                [attr.aria-label]="'Vệ sinh ' + s + ' sao'"
                                class="min-w-11 min-h-11 inline-flex items-center justify-center text-xs cursor-pointer hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg"
                              >
                                <i class="pi text-sm" [ngClass]="s <= reviewCleanliness() ? 'pi-star-fill text-amber-500' : 'pi-star text-[var(--border-strong)]'"></i>
                              </button>
                            }
                          </div>
                        </div>

                        <!-- Location -->
                        <div class="p-3 rounded-xl bg-[var(--surface-card)] flex items-center justify-between gap-3">
                          <div class="text-xs">
                            <span class="font-bold text-[var(--text-primary)] block">Vị trí &amp; Cảnh quan</span>
                            <span class="text-xs text-[var(--text-muted)]">Thuận tiện đi lại, gần điểm đến</span>
                          </div>
                          <div class="flex items-center gap-0.5" role="radiogroup" aria-label="Vị trí">
                            @for (s of [1,2,3,4,5]; track s) {
                              <button
                                type="button"
                                role="radio"
                                [attr.aria-checked]="reviewLocation() === s"
                                (click)="setSubRating('location', s)"
                                [attr.aria-label]="'Vị trí ' + s + ' sao'"
                                class="min-w-11 min-h-11 inline-flex items-center justify-center text-xs cursor-pointer hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg"
                              >
                                <i class="pi text-sm" [ngClass]="s <= reviewLocation() ? 'pi-star-fill text-amber-500' : 'pi-star text-[var(--border-strong)]'"></i>
                              </button>
                            }
                          </div>
                        </div>

                        <!-- Service -->
                        <div class="p-3 rounded-xl bg-[var(--surface-card)] flex items-center justify-between gap-3">
                          <div class="text-xs">
                            <span class="font-bold text-[var(--text-primary)] block">Dịch vụ &amp; Nhân viên</span>
                            <span class="text-xs text-[var(--text-muted)]">Thái độ tiếp đón, hỗ trợ lễ tân</span>
                          </div>
                          <div class="flex items-center gap-0.5" role="radiogroup" aria-label="Dịch vụ">
                            @for (s of [1,2,3,4,5]; track s) {
                              <button
                                type="button"
                                role="radio"
                                [attr.aria-checked]="reviewService() === s"
                                (click)="setSubRating('service', s)"
                                [attr.aria-label]="'Dịch vụ ' + s + ' sao'"
                                class="min-w-11 min-h-11 inline-flex items-center justify-center text-xs cursor-pointer hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg"
                              >
                                <i class="pi text-sm" [ngClass]="s <= reviewService() ? 'pi-star-fill text-amber-500' : 'pi-star text-[var(--border-strong)]'"></i>
                              </button>
                            }
                          </div>
                        </div>

                        <!-- Value -->
                        <div class="p-3 rounded-xl bg-[var(--surface-card)] flex items-center justify-between gap-3">
                          <div class="text-xs">
                            <span class="font-bold text-[var(--text-primary)] block">Đáng giá tiền</span>
                            <span class="text-xs text-[var(--text-muted)]">Mức giá so với chất lượng nhận được</span>
                          </div>
                          <div class="flex items-center gap-0.5" role="radiogroup" aria-label="Đáng giá tiền">
                            @for (s of [1,2,3,4,5]; track s) {
                              <button
                                type="button"
                                role="radio"
                                [attr.aria-checked]="reviewValue() === s"
                                (click)="setSubRating('value', s)"
                                [attr.aria-label]="'Đáng giá ' + s + ' sao'"
                                class="min-w-11 min-h-11 inline-flex items-center justify-center text-xs cursor-pointer hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg"
                              >
                                <i class="pi text-sm" [ngClass]="s <= reviewValue() ? 'pi-star-fill text-amber-500' : 'pi-star text-[var(--border-strong)]'"></i>
                              </button>
                            }
                          </div>
                        </div>
                      </div>
                    </details>

                    <!-- 3. Review Comment Textarea -->
                    <div class="space-y-1.5">
                      <div class="flex justify-between items-center text-xs">
                        <label for="review-comment-textarea" class="font-bold text-[var(--text-secondary)]">
                          Nhận xét chi tiết (tùy chọn)
                        </label>
                        <span class="text-[var(--text-muted)] font-sans text-xs tabular-nums">
                          {{ reviewComment().length }}/1500 ký tự
                        </span>
                      </div>
                      <textarea
                        id="review-comment-textarea"
                        rows="3"
                        maxlength="1500"
                        [ngModel]="reviewComment()"
                        (ngModelChange)="reviewComment.set($event)"
                        placeholder="Hãy chia sẻ điều bạn ưng ý nhất hoặc góp ý chân thành để cơ sở cải thiện tốt hơn..."
                        class="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] bg-[var(--surface-subtle)] focus:bg-[var(--surface-card)] focus:outline-[var(--focus-ring)] transition-all resize-y"
                      ></textarea>
                    </div>

                    <app-review-photo-picker #picker [busy]="reviewSubmitting()" />
                    </fieldset>

                    <!-- Error Alert -->
                    @if (reviewError()) {
                      <div role="alert" class="p-3 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] text-xs flex items-start gap-2">
                        <i class="pi pi-exclamation-circle mt-0.5 shrink-0"></i>
                        <span>{{ reviewError() }}</span>
                      </div>
                    }

                    <!-- Submit Action Button -->
                    <div class="flex items-center justify-end gap-3 pt-1">
                      <button
                        type="button"
                        (click)="submitGuestReview()"
                        [disabled]="reviewSubmitting() || !!picker.error()"
                        class="min-h-[44px] px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed shadow-xs transition-colors cursor-pointer flex items-center gap-2"
                      >
                        @if (reviewSubmitting()) {
                          <i class="pi pi-spin pi-spinner text-xs"></i>
                          <span>Đang gửi đánh giá...</span>
                        } @else {
                          <i class="pi pi-send text-xs"></i>
                          <span>Gửi đánh giá xác thực</span>
                        }
                      </button>
                    </div>
                  </section>
                }
              </div>
            }

            <!-- D. BODY DETAILS: THÔNG TIN LƯU TRÚ VÀ CHI TIẾT THANH TOÁN (2 CỘT DESKTOP) -->
            <div class="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">

              <!-- Cột Trái: Thông tin lưu trú -->
              <div class="space-y-4">
                <h3 class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1.5">
                  <i class="pi pi-building text-[var(--text-muted)]"></i>
                  <span>Thông tin lưu trú</span>
                </h3>
                <div class="bg-[var(--surface-card)] rounded-2xl p-5 border border-[var(--border-subtle)] shadow-xs space-y-3 text-xs">
                  <div class="flex justify-between items-center py-1.5 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Cơ sở lưu trú:</span>
                    <span class="font-bold text-[var(--text-primary)] text-right">{{ detail.propertyName }}</span>
                  </div>
                  <div class="flex justify-between items-center py-1.5 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Hạng phòng:</span>
                    <span class="font-bold text-[var(--text-primary)] text-right">{{ detail.roomTypeName }}</span>
                  </div>
                  <div class="flex justify-between items-center py-1.5 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Hình thức thuê:</span>
                    <span class="font-bold text-[var(--brand-primary)]">{{ getRentalTypeLabel(detail.rentalType) }}</span>
                  </div>
                  <div class="flex justify-between items-center py-1.5 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Nhận phòng (Check-in):</span>
                    <span class="font-bold text-[var(--text-primary)] text-right font-sans tabular-nums">
                      {{ formatStayDate(detail.checkInDate, detail.startAtUtc, detail.rentalType) }}
                    </span>
                  </div>
                  <div class="flex justify-between items-center py-1.5 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Trả phòng (Check-out):</span>
                    <span class="font-bold text-[var(--text-primary)] text-right font-sans tabular-nums">
                      {{ formatStayDate(detail.checkOutDate, detail.endAtUtc, detail.rentalType) }}
                    </span>
                  </div>
                  <div class="flex justify-between items-center py-1.5 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Số lượng khách:</span>
                    <span class="font-semibold text-[var(--text-primary)] tabular-nums">{{ detail.numberOfGuests }} khách</span>
                  </div>
                  <div class="flex justify-between items-center py-1.5 border-b border-[var(--border-subtle)]">
                    <span class="text-[var(--text-muted)]">Khách lưu trú (đã che một phần thông tin):</span>
                    <span class="font-semibold text-[var(--text-primary)] text-right">
                      {{ detail.maskedGuestName }}
                      @if (detail.maskedGuestEmail) {
                        <span class="text-[var(--text-muted)] font-normal">({{ detail.maskedGuestEmail }})</span>
                      }
                    </span>
                  </div>
                  @if (detail.maskedGuestPhone) {
                    <div class="flex justify-between items-center pt-1">
                      <span class="text-[var(--text-muted)]">Số điện thoại:</span>
                      <div class="flex items-center gap-2">
                        <span class="font-semibold text-[var(--text-primary)] font-mono tabular-nums">{{ detail.maskedGuestPhone }}</span>
                        @if (detail.isPhoneVerified) {
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                            <i class="pi pi-check-circle text-xs"></i> Đã xác thực OTP</span>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>

              <!-- Cột Phải: Hóa đơn, Chi tiết thanh toán & Bảng phân rã chi phí -->
              <div class="space-y-6">
                <div class="space-y-4">
                  <h3 class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1.5">
                    <i class="pi pi-credit-card text-[var(--text-muted)]"></i>
                    <span>Chi tiết thanh toán</span>
                  </h3>
                  <div data-testid="financial-summary-card" class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] p-5 shadow-xs space-y-3 text-xs">
                    <div class="flex justify-between items-center text-[var(--text-secondary)]">
                      <span>Tổng tiền lưu trú:</span>
                      <span class="font-bold text-[var(--text-primary)] font-sans text-sm tabular-nums">{{ detail.totalAmount | vndCurrency }}</span>
                    </div>

                    @if (detail.depositRequired > 0) {
                      <div class="flex justify-between items-center text-[var(--text-secondary)]">
                        <span>Khoản đặt cọc yêu cầu:</span>
                        <span class="font-sans font-semibold text-[var(--status-warning-fg)] tabular-nums">{{ detail.depositRequired | vndCurrency }}</span>
                      </div>
                    }

                    <div class="flex justify-between items-center text-[var(--status-success-fg)] bg-[var(--status-success-bg)] rounded-xl p-2.5 border border-[var(--status-success-border)] font-semibold">
                      <span>Số tiền đã thanh toán:</span>
                      <span class="font-sans font-bold tabular-nums">{{ detail.paidAmount | vndCurrency }}</span>
                    </div>

                    @if (detail.status === 'PendingPayment' && getRemainingDeposit(detail) > 0) {
                      <div class="flex justify-between items-center text-[var(--status-warning-fg)] bg-[var(--status-warning-bg)] rounded-xl p-2.5 border border-[var(--status-warning-border)] font-semibold">
                        <span class="flex items-center gap-1.5">
                          <i class="pi pi-exclamation-circle text-xs"></i>
                          <span>Cọc còn thiếu để xác nhận:</span>
                        </span>
                        <span class="font-sans font-bold tabular-nums">{{ getRemainingDeposit(detail) | vndCurrency }}</span>
                      </div>
                    }

                    <div class="flex justify-between items-center text-[var(--brand-primary)] font-black text-sm pt-2.5 border-t border-[var(--border-subtle)]">
                      <span>Tổng còn phải thanh toán:</span>
                      <span class="font-sans text-base tabular-nums">{{ detail.remainingBalance | vndCurrency }}</span>
                    </div>

                    @if (detail.isFullyPaid) {
                      <div class="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                        <span class="text-[var(--text-muted)]">Tình trạng thanh toán:</span>
                        <span class="font-bold text-[var(--status-success-fg)] flex items-center gap-1">
                          <i class="pi pi-check text-xs"></i>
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
                </div>

                <!-- BẢNG PHÂN RÃ CHI PHÍ (GỌN GÀNG DƯỚI CHI TIẾT THANH TOÁN) -->
                @if (detail.breakdown && detail.breakdown.length > 0) {
                  <div class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] p-5 shadow-xs space-y-2 text-xs">
                    <div class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1.5 mb-2">
                      <i class="pi pi-list text-[var(--text-muted)]"></i>
                      <span>Bảng phân rã chi phí</span>
                    </div>
                    <div class="divide-y divide-[var(--border-subtle)]">
                      @for (item of detail.breakdown; track $index) {
                        <div class="flex justify-between items-center text-[var(--text-secondary)] py-2">
                          <span>{{ formatBreakdownDescription(item.description) }} @if (item.quantity > 1) { <span class="text-[var(--text-muted)] font-sans tabular-nums">(x{{ item.quantity }})</span> }</span>
                          <span class="font-sans font-medium text-[var(--text-primary)] tabular-nums">{{ item.amount | vndCurrency }}</span>
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>

            </div>

            <!-- G. FOOTER HÀNH ĐỘNG (CHUẨN HÓA THỨ TỰ ƯU TIÊN THEO TRẠNG THÁI) -->
            <div data-testid="booking-status-footer" class="p-6 sm:p-8 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="copyToken(detail.lookupToken)"
                  class="min-h-11 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--surface-card)] border border-[var(--border-strong)] hover:bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                >
                  <i class="pi" [ngClass]="isCopied() ? 'pi-check text-[var(--status-success-fg)]' : 'pi-copy'" aria-hidden="true"></i>
                  <span>{{ isCopied() ? 'Đã sao chép mã' : 'Sao chép mã tra cứu' }}</span>
                </button>
              </div>

              @if (detail.status === 'PendingPayment') {
                <div class="flex flex-wrap items-center justify-center sm:justify-end gap-x-3 gap-y-1">
                  @if (canReschedule(detail)) {
                    <button
                      type="button"
                      (click)="openRescheduleModal()"
                      class="min-h-11 px-2.5 py-2 rounded-lg text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--surface-card)] hover:underline underline-offset-2 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <i class="pi pi-calendar text-xs" aria-hidden="true"></i>
                      <span>Đổi lịch lưu trú</span>
                    </button>
                  }

                  @if (canRequestCancellation(detail)) {
                    <button
                      type="button"
                      (click)="openCancelModal()"
                      class="min-h-11 px-2.5 py-2 rounded-lg text-xs font-semibold text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] hover:underline underline-offset-2 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      [title]="isUnpaidHold(detail) ? 'Hủy lượt giữ phòng này' : 'Yêu cầu hủy đặt phòng và xem trước chính sách hoàn tiền'"
                    >
                      <i class="pi pi-times text-xs" aria-hidden="true"></i>
                      <span>{{ isUnpaidHold(detail) ? 'Hủy giữ phòng' : 'Yêu cầu hủy đặt phòng' }}</span>
                    </button>
                  }

                  <a
                    routerLink="/booking"
                    class="min-h-11 px-2.5 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline underline-offset-2 transition-colors cursor-pointer inline-flex items-center justify-center"
                  >
                    Tra cứu / Đặt khác
                  </a>
                </div>
              } @else {
                <div class="flex flex-wrap items-center gap-3">
                  @if (canReschedule(detail)) {
                    <button
                      type="button"
                      (click)="openRescheduleModal()"
                      class="min-h-11 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[var(--brand-primary-200)] bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)] text-[var(--brand-primary)] transition-colors cursor-pointer shadow-2xs flex items-center gap-1.5"
                    >
                      <i class="pi pi-calendar text-xs" aria-hidden="true"></i>
                      <span>Đổi lịch lưu trú</span>
                    </button>
                  }

                  @if (canRequestCancellation(detail)) {
                    <button
                      type="button"
                      (click)="openCancelModal()"
                      class="min-h-11 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[var(--status-danger-border)] bg-[var(--surface-card)] hover:bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] transition-colors cursor-pointer shadow-2xs flex items-center gap-1.5"
                      [title]="isUnpaidHold(detail) ? 'Hủy lượt giữ phòng này' : 'Yêu cầu hủy đặt phòng và xem trước chính sách hoàn tiền'"
                    >
                      <i class="pi pi-times text-xs" aria-hidden="true"></i>
                      <span>{{ isUnpaidHold(detail) ? 'Hủy giữ phòng' : 'Yêu cầu hủy đặt phòng' }}</span>
                    </button>
                  }

                  <button
                    type="button"
                    (click)="resetToSearch()"
                    class="min-h-11 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors cursor-pointer shadow-2xs inline-flex items-center justify-center"
                  >
                    Tra cứu mã khác
                  </button>

                  @if (detail.status === 'Expired' || detail.status === 'Cancelled') {
                    <a
                      routerLink="/booking"
                      class="min-h-11 inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-colors cursor-pointer shadow-xs"
                    >
                      Đặt phòng khác
                    </a>
                  } @else if (detail.status !== 'Confirmed') {
                    <a
                      routerLink="/booking"
                      class="min-h-11 inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:bg-[var(--surface-canvas)] text-[var(--text-secondary)] transition-colors cursor-pointer shadow-2xs"
                    >
                      Đặt phòng khác
                    </a>
                  }
                </div>
              }
            </div>

          </article>

          <!-- DEDICATED A4 PRINT SHEET (CHỈ HIỂN THỊ KHI IN) -->
          <div class="hidden print:block bg-white text-slate-900 font-sans print-sheet p-0 m-0">
            <!-- 1. HEADER CHỨNG TỪ -->
            <div class="border-b-2 border-slate-900 pb-3 mb-4 flex justify-between items-start">
              <div>
                <div class="text-xs font-black tracking-widest text-slate-500 uppercase">
                  LUXESTAY — XÁC NHẬN ĐẶT PHÒNG
                </div>
                <h1 class="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  {{ getPrintDocumentTitle(detail.status) }}
                </h1>
                <p class="text-xs text-slate-600 mt-1 italic max-w-lg leading-normal">
                  {{ getPrintStatusNote(detail.status) }}
                </p>
              </div>
              <div class="text-right shrink-0">
                <div class="text-xs font-semibold text-slate-500">Mã đặt phòng</div>
                <div class="text-base font-black font-mono tracking-wider text-slate-900">
                  {{ detail.confirmationCode }}
                </div>
                <div class="mt-1 inline-block px-2 py-0.5 border border-slate-800 text-xs font-bold uppercase rounded">
                  {{ getStatusLabel(detail.status) }}
                </div>
                <div class="text-xs text-slate-500 mt-1">
                  Ngày in: {{ getCurrentPrintDate() }}
                </div>
              </div>
            </div>

            <!-- 2. THÔNG BÁO QUY ĐỊNH GIỮ PHÒNG (NẾU PENDING PAYMENT) -->
            @if (detail.status === 'PendingPayment' && detail.holdExpiresAtUtc) {
              <div class="mb-4 p-2.5 border border-amber-300 bg-amber-50/50 rounded-lg text-xs text-amber-950">
                <span class="font-bold uppercase tracking-wider text-xs">Hạn thanh toán giữ phòng:</span>
                <span class="font-bold ml-1">{{ formatAbsoluteDeadline(detail.holdExpiresAtUtc) }}</span>
                <span class="block text-xs text-amber-800 mt-0.5">
                  Vui lòng hoàn tất thanh toán trước thời điểm trên. Sau thời hạn này, phòng sẽ tự động được giải phóng cho khách khác.
                </span>
              </div>
            }

            <!-- 3. HAI CỘT THÔNG TIN: CƠ SỞ LƯU TRÚ & THÔNG TIN LƯU TRÚ -->
            <div class="grid grid-cols-2 gap-4 mb-4 text-xs">
              <!-- Cột trái: Thông tin cơ sở lưu trú -->
              <div class="border border-slate-200 rounded-lg p-3 space-y-2">
                <div class="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-1">
                  Cơ sở lưu trú & Hạng phòng
                </div>
                <div>
                  <div class="text-xs font-semibold text-slate-500">Tên cơ sở:</div>
                  <div class="text-xs font-bold text-slate-900">{{ detail.propertyName || 'Chưa cập nhật' }}</div>
                </div>
                @if (detail.propertyAddress) {
                  <div>
                    <div class="text-xs font-semibold text-slate-500">Địa chỉ:</div>
                    <div class="text-xs text-slate-700 leading-snug">{{ detail.propertyAddress }}</div>
                  </div>
                }
                <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                  <div>
                    <span class="text-slate-500 text-xs">Hạng phòng:</span>
                    <div class="font-bold text-slate-800 text-xs">{{ detail.roomTypeName || 'Tiêu chuẩn' }}</div>
                  </div>
                  <div>
                    <span class="text-slate-500 text-xs">Hình thức thuê:</span>
                    <div class="font-bold text-slate-800 text-xs">{{ getRentalTypeLabel(detail.rentalType) }}</div>
                  </div>
                </div>
              </div>

              <!-- Cột phải: Thông tin khách & Lịch lưu trú -->
              <div class="border border-slate-200 rounded-lg p-3 space-y-2">
                <div class="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-1">
                  Thông tin khách & Lịch lưu trú
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <div class="text-slate-500 text-xs">Khách đại diện:</div>
                    <div class="font-bold text-slate-900 text-xs">{{ detail.maskedGuestName || 'Khách lưu trú' }}</div>
                  </div>
                  <div>
                    <div class="text-slate-500 text-xs">Số lượng khách:</div>
                    <div class="font-bold text-slate-900 text-xs">{{ detail.numberOfGuests }} khách</div>
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                  <div>
                    <span class="text-slate-500 text-xs">Nhận phòng (Check-in):</span>
                    <div class="font-bold text-slate-900 text-xs">
                      {{ formatStayDate(detail.checkInDate, detail.startAtUtc, detail.rentalType) }}
                    </div>
                  </div>
                  <div>
                    <span class="text-slate-500 text-xs">Trả phòng (Check-out):</span>
                    <div class="font-bold text-slate-900 text-xs">
                      {{ formatStayDate(detail.checkOutDate, detail.endAtUtc, detail.rentalType) }}
                    </div>
                  </div>
                </div>
                @if (detail.maskedGuestPhone || detail.maskedGuestEmail) {
                  <div class="text-xs text-slate-500 pt-1 border-t border-slate-100">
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
              <div class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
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
                    <td class="py-1.5 px-3 text-right font-semibold text-[var(--status-success-fg)] tabular-nums">{{ detail.paidAmount | vndCurrency }}</td>
                  </tr>
                  <tr class="bg-slate-50 font-bold">
                    <td class="py-2 px-3 text-slate-900 uppercase text-xs">Tổng còn phải thanh toán</td>
                    <td class="py-2 px-3 text-right text-sm text-slate-900 font-sans tabular-nums font-bold">{{ detail.remainingBalance | vndCurrency }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- 5. PHÂN RÃ CHI PHÍ (NẾU CÓ) -->
            @if (detail.breakdown && detail.breakdown.length > 0) {
              <div class="mb-4 text-xs break-inside-avoid">
                <div class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Bảng phân rã chi tiết các khoản mục
                </div>
                <table class="w-full border-collapse border border-slate-200 text-left text-xs">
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
                        <td class="py-1 px-2 text-slate-700">{{ formatBreakdownDescription(item.description) }}</td>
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
            <div class="border-t border-slate-200 pt-2.5 text-xs text-slate-500 space-y-1 break-inside-avoid">
              <div class="flex justify-between items-center text-slate-400">
                <span>Hệ thống đặt phòng LuxeStay</span>
                <span>Phiếu chứng từ điện tử</span>
              </div>
              <p class="leading-relaxed">
                * Phiếu thông tin này được trích xuất trực tiếp từ hệ thống quản lý đặt phòng LuxeStay. Quý khách vui lòng xuất trình phiếu này kèm giấy tờ tùy thân hợp lệ khi làm thủ tục nhận phòng tại cơ sở lưu trú.
              </p>
            </div>
          </div>
        }


    <!-- MODAL YÊU CẦU HỦY ĐẶT PHÒNG & XEM TRƯỚC PHÍ HỦY/HOÀN TIỀN (T04-B) -->
    @if (isCancelModalOpen()) {
      <div
        class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-cancel-title"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="closeCancelModal()"
        (click)="closeCancelModal()"
      >
        <div
          (click)="$event.stopPropagation()"
          class="bg-[var(--surface-card)] text-[var(--text-primary)] rounded-3xl border border-[var(--border-subtle)] max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-200"
        >
          <!-- Modal Header -->
          <div class="p-5 sm:p-6 border-b border-[var(--border-subtle)] flex items-start justify-between gap-4 bg-[var(--status-danger-bg)] shrink-0">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-2xl bg-[var(--surface-card)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] flex items-center justify-center shrink-0 shadow-2xs">
                <i class="pi pi-exclamation-circle text-lg"></i>
              </div>
              <div>
                <h2 id="modal-cancel-title" class="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
                  {{ isUnpaidHold() ? 'Xác nhận hủy giữ phòng' : 'Xác nhận yêu cầu hủy đặt phòng' }}
                </h2>
                <p class="text-xs text-[var(--text-muted)] mt-0.5">
                  Mã đơn: <strong class="font-mono text-[var(--text-primary)]">{{ booking()?.confirmationCode }}</strong> • {{ booking()?.propertyName }}
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="closeCancelModal()"
              [disabled]="isCancelling()"
              class="min-h-11 min-w-11 inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] p-2 rounded-xl hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Đóng cửa sổ"
            >
              <i class="pi pi-times text-base"></i>
            </button>
          </div>

          <!-- Modal Body (Scrollable) -->
          <div class="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 min-h-0 text-xs">
            @if (isLoadingCancelPreview()) {
              <div class="p-10 text-center space-y-3">
                <div class="animate-spin w-8 h-8 border-4 border-[var(--status-danger-fg)] border-t-transparent rounded-full mx-auto"></div>
                <p class="font-semibold text-[var(--text-secondary)]">Đang đối soát chính sách hủy và tính toán số tiền hoàn dự kiến...</p>
              </div>
            } @else if (cancelPreviewError()) {
              <div class="p-4 rounded-2xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] space-y-2">
                <div class="flex items-center gap-2 font-bold">
                  <i class="pi pi-exclamation-triangle"></i>
                  <span>Không thể tải chính sách hủy</span>
                </div>
                <p>{{ cancelPreviewError() }}</p>
                <button
                  type="button"
                  (click)="loadCancelPreview()"
                  class="mt-2 min-h-11 inline-flex items-center px-4 py-2 rounded-lg bg-[var(--status-danger-fg)] text-[var(--surface-card)] font-bold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            } @else if (cancelPreview(); as prev) {
              <!-- A. Hold expired notice while modal is open -->
              @if (booking()?.status === 'PendingPayment' && isHoldExpired()) {
                <div class="p-4 rounded-2xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] text-[var(--status-warning-fg)] space-y-1.5">
                  <div class="flex items-center gap-2 font-bold">
                    <i class="pi pi-clock"></i>
                    <span>Thời gian giữ phòng đã hết hạn</span>
                  </div>
                  <p class="opacity-90 leading-relaxed">
                    Thời gian giữ phòng đã hết hạn. Lượt giữ phòng đã tự động được giải phóng.
                  </p>
                </div>
              } @else if (!prev.canCancel) {
                <div class="p-4 rounded-2xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] text-[var(--status-warning-fg)] space-y-1.5">
                  <div class="flex items-center gap-2 font-bold">
                    <i class="pi pi-lock"></i>
                    <span>Không thể thực hiện hủy phòng trực tuyến</span>
                  </div>
                  <p class="opacity-90 leading-relaxed">
                    {{ prev.ineligibilityReason || 'Đơn đặt phòng này hiện không đủ điều kiện hủy trực tuyến theo chính sách của khách sạn. Vui lòng liên hệ trực tiếp quầy Lễ tân để được hỗ trợ.' }}
                  </p>
                </div>
              }

              <!-- A2. Notice for unpaid hold -->
              @if (isUnpaidHold()) {
                <div class="p-3.5 rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] text-[var(--status-warning-fg)] text-xs flex items-start gap-2.5">
                  <i class="pi pi-info-circle text-sm mt-0.5 shrink-0"></i>
                  <div class="leading-relaxed">
                    Đơn của bạn chưa được xác nhận và chưa phát sinh thanh toán. Bạn có thể hủy lượt giữ phòng này.
                  </div>
                </div>
              }

              <!-- 1. Mốc thời gian đối soát hủy phòng & nhận phòng (Item 1) -->
              <div class="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-2.5">
                <div class="flex items-center justify-between pb-1.5 border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <span class="font-bold uppercase tracking-wider text-xs flex items-center gap-1.5">
                    <i class="pi pi-calendar-clock text-[var(--text-muted)]"></i>
                    Mốc thời gian đối soát
                  </span>
                  <span class="text-xs font-medium text-[var(--text-muted)]">Múi giờ Việt Nam (GMT+7)</span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[var(--text-secondary)]">
                  <div class="flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-2xs">
                    <div class="w-8 h-8 rounded-lg bg-[var(--brand-primary-50)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                      <i class="pi pi-sign-in text-sm"></i>
                    </div>
                    <div class="min-w-0">
                      <div class="text-xs text-[var(--text-muted)] font-semibold uppercase tracking-wider">Nhận phòng:</div>
                      <div class="font-bold text-[var(--text-primary)] truncate font-sans tabular-nums text-xs">
                        {{ formatTimelineDateTime(prev.startAtUtc || booking()?.startAtUtc) }}
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-2xs">
                    <div class="w-8 h-8 rounded-lg bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] flex items-center justify-center shrink-0">
                      <i class="pi pi-clock text-sm"></i>
                    </div>
                    <div class="min-w-0">
                      <div class="text-xs text-[var(--text-muted)] font-semibold uppercase tracking-wider">Yêu cầu hủy:</div>
                      <div class="font-bold text-[var(--text-primary)] truncate font-sans tabular-nums text-xs">
                        {{ formatTimelineDateTime(cancelRequestTime()) }}
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Phân tích quy định thời gian áp dụng phí -->
                <div
                  class="p-2.5 rounded-xl text-xs font-semibold flex items-center gap-2"
                  [ngClass]="prev.isFreeCancellation ? 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]' : 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)]'"
                >
                  <i class="pi text-sm shrink-0" [ngClass]="prev.isFreeCancellation ? 'pi-check-circle' : 'pi-info-circle'"></i>
                  <span class="leading-relaxed">
                    @if (isUnpaidHold()) {
                      Lượt giữ phòng chưa phát sinh thanh toán — <strong class="font-bold">Miễn phí hủy 100%</strong>.
                    } @else if (prev.hoursUntilCheckIn > 0) {
                      @if (prev.isFreeCancellation) {
                        Còn <strong class="font-bold underline decoration-[var(--brand-primary)] underline-offset-2">{{ prev.hoursUntilCheckIn }} giờ trước nhận phòng</strong> — Áp dụng <strong class="font-bold">Miễn phí hủy 100%</strong>.
                      } @else {
                        Còn <strong class="font-bold underline decoration-[var(--status-danger-border)] underline-offset-2">{{ prev.hoursUntilCheckIn }} giờ trước nhận phòng</strong> — Áp dụng <strong class="font-bold bg-[var(--surface-card)] px-1.5 py-0.5 rounded border border-[var(--status-danger-border)]">phí hủy {{ getCancellationFeePercent(prev) }}%</strong>.
                      }
                    } @else {
                      <strong class="font-bold">Đã qua thời điểm nhận phòng</strong> — Áp dụng <strong class="font-bold bg-[var(--surface-card)] px-1.5 py-0.5 rounded border border-[var(--status-danger-border)]">phí hủy {{ getCancellationFeePercent(prev) }}%</strong>.
                    }
                  </span>
                </div>
              </div>

              @if (booking(); as original) {
                @if (original.promoCode && prev.canCancel) {
                  <p data-testid="cancel-voucher" class="p-3 rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)] break-words leading-relaxed">
                    <strong>Voucher {{ original.promoCode }}</strong>
                    @if (isVoucherExpired(original)) {
                      đã hết hạn vào {{ formatTimelineDateTime(original.promoEndsAtUtc) }}. Bạn không thể dùng lại mã sau khi hủy.
                    } @else if (!isUnpaidHold(original) && (!prev.isFreeCancellation || prev.cancellationFee > 0)) {
                      không được hoàn lượt khi hủy có phí.
                    } @else {
                      chỉ được dùng lại nếu mã còn hạn khi hủy miễn phí.
                      @if (original.promoEndsAtUtc) {
                        Hạn dùng vẫn là {{ formatTimelineDateTime(original.promoEndsAtUtc) }}.
                      }
                    }
                  </p>
                }
              }

              <!-- B. Financial breakdown card -->
              <div class="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
                <div class="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                  <span class="font-bold text-[var(--text-secondary)] uppercase tracking-wider text-xs">Đối soát tài chính &amp; Hoàn trả</span>
                  @if (prev.isFreeCancellation) {
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                      Miễn phí hủy phòng
                    </span>
                  }
                </div>

                <div class="space-y-2 text-[var(--text-secondary)] tabular-nums">
                  <div class="flex justify-between items-center">
                    <span>Tổng tiền phòng:</span>
                    <span class="font-sans font-semibold text-[var(--text-primary)]">{{ prev.totalAmount | vndCurrency }}</span>
                  </div>
                  <div class="flex justify-between items-center">
                    <span>Số tiền khách đã thanh toán:</span>
                    <span class="font-sans font-semibold text-[var(--text-primary)]">{{ prev.paidAmount | vndCurrency }}</span>
                  </div>
                  <div class="flex justify-between items-center text-[var(--status-danger-fg)]">
                    <span class="font-semibold">
                      Phí hủy áp dụng
                      @if (prev.cancellationFee > 0 && prev.totalAmount > 0) {
                        <strong class="font-bold">({{ getCancellationFeePercent(prev) }}%)</strong>
                      }:
                    </span>
                    <span class="font-sans font-bold">{{ prev.cancellationFee | vndCurrency }}</span>
                  </div>
                  @if (prev.pointsRefundable > 0) {
                    <div class="flex justify-between items-center text-[var(--brand-primary)]">
                      <span>Điểm Loyalty hoàn lại:</span>
                      <span class="font-sans tabular-nums font-bold">+{{ prev.pointsRefundable | number:'1.0-0' }} điểm</span>
                    </div>
                  }
                </div>

                <!-- Highlight Refundable Amount -->
                <div class="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between font-black text-sm text-[var(--status-success-fg)] bg-[var(--status-success-bg)] -mx-4 -mb-4 p-4 rounded-b-2xl tabular-nums">
                  <span>Khoản tiền dự kiến hoàn trả:</span>
                  <span class="font-sans text-base">{{ prev.refundableAmount | vndCurrency }}</span>
                </div>
              </div>

              <!-- C. Consolidated Policy & Refund Process Card (F12) -->
              <div data-testid="cancel-policy-refund-card" class="p-4 rounded-2xl bg-[var(--status-info-bg)] border border-[var(--status-info-border)] text-[var(--status-info-fg)] text-xs space-y-3">
                <div class="space-y-1">
                  <div class="font-bold flex items-center gap-1.5">
                    <i class="pi pi-info-circle" aria-hidden="true"></i>
                    <span>Chính sách hủy áp dụng:</span>
                  </div>
                  <p class="leading-relaxed text-xs text-[var(--text-primary)]">
                    @for (part of getPolicyDescriptionParts(prev.policyDescription); track $index) {@if (part.variant === 'penalty') {<strong class="font-bold text-[var(--status-danger-fg)] bg-[var(--status-danger-bg)] px-1.5 py-0.5 rounded border border-[var(--status-danger-border)]">{{ part.text }}</strong>} @else if (part.variant === 'window') {<strong class="font-bold text-[var(--text-primary)] underline decoration-amber-400 underline-offset-2">{{ part.text }}</strong>} @else if (part.variant === 'free') {<strong class="font-bold text-[var(--text-primary)] underline decoration-blue-400 underline-offset-2">{{ part.text }}</strong>} @else {<ng-container>{{ part.text }}</ng-container>}}
                  </p>
                </div>

                @if (prev.refundableAmount > 0) {
                  <div class="pt-2.5 border-t border-[var(--status-info-border)] space-y-1 text-[var(--status-warning-fg)]">
                    <div class="font-bold flex items-center gap-1.5">
                      <i class="pi pi-exclamation-triangle" aria-hidden="true"></i>
                      <span>Quy trình hủy phòng &amp; hoàn tiền:</span>
                    </div>
                    <p class="leading-relaxed text-xs font-medium text-[var(--text-primary)]">
                      Đặt phòng sẽ được hủy sau khi bạn xác nhận. Khoản hoàn dự kiến <strong class="font-bold font-sans tabular-nums">{{ prev.refundableAmount | vndCurrency }}</strong> sẽ được khách sạn kiểm tra và xử lý theo quy trình hoàn tiền. Đây chưa phải khoản tiền đã được hoàn. Khoản hoàn dự kiến sẽ được khách sạn đối soát và xử lý theo phương thức hoàn tiền được xác nhận.
                    </p>
                  </div>
                }
              </div>

              <!-- D. Cancellation Reason (Optional) -->
              <div class="space-y-1.5">
                <label for="cancel-reason-input" class="block font-bold text-[var(--text-secondary)] text-xs">
                  Lý do hủy phòng (Tùy chọn):
                </label>
                <textarea
                  id="cancel-reason-input"
                  [(ngModel)]="cancelReason"
                  rows="2"
                  placeholder="Ví dụ: Thay đổi lịch trình chuyến đi, bận việc đột xuất..."
                  class="w-full min-h-11 p-3 rounded-xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--status-danger-fg)] focus:ring-2 focus:ring-[var(--status-danger-border)] bg-[var(--surface-subtle)]"
                ></textarea>
              </div>

              <!-- E. Verification Email / Phone (Optional) -->
              <div class="space-y-1.5">
                <label for="cancel-verification-input" class="block font-bold text-[var(--text-secondary)] text-xs">
                  Email hoặc Số điện thoại đối chiếu (Tùy chọn):
                </label>
                <input
                  id="cancel-verification-input"
                  type="text"
                  [(ngModel)]="cancelVerification"
                  placeholder="Nhập email hoặc số điện thoại đã dùng để đặt phòng"
                  class="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--status-danger-fg)] focus:ring-2 focus:ring-[var(--status-danger-border)] bg-[var(--surface-subtle)]"
                />
                <p class="text-xs text-[var(--text-muted)]">
                  Dùng để đối chiếu thông tin người đặt nếu bạn muốn kiểm tra chéo.
                </p>
              </div>

              <!-- Error message on submit -->
              @if (cancelError()) {
                <div role="alert" class="p-3.5 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] text-xs flex items-start gap-2">
                  <i class="pi pi-exclamation-triangle mt-0.5 shrink-0"></i>
                  <span>{{ cancelError() }}</span>
                </div>
              }
            }
          </div>

          <!-- Modal Footer Actions -->
          <div class="p-4 sm:p-5 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              (click)="closeCancelModal()"
              [disabled]="isCancelling()"
              class="min-h-11 inline-flex items-center px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)] text-[var(--text-primary)] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Giữ lại đặt phòng
            </button>
            <button
              type="button"
              data-testid="confirm-cancel-booking-btn"
              (click)="confirmCancellation()"
              [disabled]="isCancelling() || isLoadingCancelPreview() || !cancelPreview()?.canCancel || (booking()?.status === 'PendingPayment' && isHoldExpired())"
              class="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--status-danger-fg)] hover:opacity-90 active:opacity-80 disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none text-[var(--surface-card)] font-bold text-xs transition-all shadow-sm cursor-pointer disabled:cursor-not-allowed"
            >
              @if (isCancelling()) {
                <i class="pi pi-spin pi-spinner text-xs"></i>
                <span>{{ isUnpaidHold() ? 'Đang hủy giữ phòng...' : 'Đang hủy đặt phòng...' }}</span>
              } @else {
                <i class="pi pi-check text-xs"></i>
                <span>{{ isUnpaidHold() ? 'Xác nhận hủy giữ phòng' : 'Xác nhận hủy đặt phòng' }}</span>
              }
            </button>
          </div>
        </div>
      </div>
    }

    <!-- MODAL ĐỔI LỊCH LƯU TRÚ (G0-05 RESCHEDULE) -->
    @if (isRescheduleModalOpen()) {
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reschedule-modal-title"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="closeRescheduleModal()"
        (click)="closeRescheduleModal()"
        class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150 print:hidden"
      >
        <div
          (click)="$event.stopPropagation()"
          class="bg-[var(--surface-card)] text-[var(--text-primary)] rounded-3xl border border-[var(--border-subtle)] shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]"
        >
          <div class="p-5 sm:p-6 bg-[var(--brand-primary-50)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                <i class="pi pi-calendar text-base"></i>
              </div>
              <div>
                <h3 id="reschedule-modal-title" class="font-display text-base font-bold text-[var(--text-primary)]">Đổi lịch lưu trú</h3>
                <p class="text-xs text-[var(--text-muted)]">Lịch hiện tại được giữ nguyên đến khi bạn xác nhận.</p>
              </div>
            </div>
            <button
              type="button"
              (click)="closeRescheduleModal()"
              [disabled]="isRescheduling()"
              aria-label="Đóng hộp thoại đổi lịch"
              class="min-h-[44px] min-w-[44px] rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-card)] flex items-center justify-center cursor-pointer transition-colors"
            >
              <i class="pi pi-times text-sm"></i>
            </button>
          </div>

          <div class="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs">
            @if (reschedulePreview(); as preview) {
              @let original = preview.original;
              @let quote = preview.quote;
              @let difference = quote.totalAmount - original.totalAmount;
              @let balance = quote.totalAmount - quote.paidAmount;
              <section data-testid="reschedule-preview" aria-live="polite" class="space-y-3 text-sm tabular-nums break-words">
                <h4 class="font-bold">Kiểm tra báo giá mới</h4>
                <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <dt class="text-[var(--text-muted)]">Lịch hiện tại</dt>
                    <dd>{{ formatTimelineDateTime(original.startAtUtc) }}<br>đến {{ formatTimelineDateTime(original.endAtUtc) }}</dd>
                  </div>
                  <div>
                    <dt class="text-[var(--text-muted)]">Lịch mới</dt>
                    <dd>{{ formatTimelineDateTime(quote.startAtUtc) }}<br>đến {{ formatTimelineDateTime(quote.endAtUtc) }}</dd>
                  </div>
                </dl>
                <dl class="space-y-2 p-3 rounded-xl bg-[var(--surface-subtle)]">
                  <div class="flex flex-wrap justify-between gap-1">
                    <dt>Tổng tiền hiện tại</dt><dd>{{ original.totalAmount | vndCurrency }}</dd>
                  </div>
                  @if (original.promoCode) {
                    <div class="flex flex-wrap justify-between gap-1">
                      <dt class="min-w-0">Voucher {{ original.promoCode }} hiện giảm</dt>
                      <dd>{{ original.promoDiscountAmount | vndCurrency }}</dd>
                    </div>
                    <div class="flex flex-wrap justify-between gap-1 text-[var(--brand-primary)]">
                      <dt>Giảm theo lịch mới</dt><dd>{{ quote.promoDiscountAmount | vndCurrency }}</dd>
                    </div>
                  }
                  <div class="flex flex-wrap justify-between gap-1 font-bold">
                    <dt>Tổng tiền mới</dt><dd>{{ quote.totalAmount | vndCurrency }}</dd>
                  </div>
                  <div class="flex flex-wrap justify-between gap-1">
                    <dt>Chênh lệch</dt>
                    <dd>{{ difference > 0 ? '+' : '' }}{{ difference | vndCurrency }}</dd>
                  </div>
                  <div class="flex flex-wrap justify-between gap-1">
                    <dt>Đã thanh toán</dt><dd>{{ quote.paidAmount | vndCurrency }}</dd>
                  </div>
                  <div class="flex flex-wrap justify-between gap-1 border-t border-[var(--border-subtle)] pt-2 font-bold">
                    <dt>{{ balance < 0 ? 'Đã trả dư, chờ đối soát' : 'Còn phải trả' }}</dt>
                    <dd>{{ (balance < 0 ? -balance : balance) | vndCurrency }}</dd>
                  </div>
                  @if (quote.status === 'PendingPayment' && quote.depositRequired > quote.paidAmount) {
                    <div class="flex flex-wrap justify-between gap-1">
                      <dt>Cần đặt cọc thêm</dt><dd>{{ (quote.depositRequired - quote.paidAmount) | vndCurrency }}</dd>
                    </div>
                  }
                </dl>
                @if (original.promoCode && !quote.promoDiscountAmount) {
                  <p data-testid="reschedule-voucher-loss" class="p-3 rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] leading-relaxed">
                    Lịch mới không đủ điều kiện áp dụng voucher {{ original.promoCode }}.
                    @if (isVoucherExpired(original)) {
                      Mã đã hết hạn. Nếu xác nhận, bạn sẽ mất khoản giảm và không thể dùng lại mã.
                    } @else {
                      Nếu xác nhận, bạn chỉ được hoàn một lượt khi mã vẫn còn hạn. Hạn dùng không thay đổi.
                    }
                  </p>
                }
                @if (quote.breakdown && quote.breakdown.length) {
                  <h5 class="font-semibold">Chi tiết giá theo lịch mới</h5>
                  <ul class="space-y-2 text-xs">
                    @for (item of quote.breakdown; track $index) {
                      <li class="flex flex-wrap justify-between gap-1">
                        <span>
                          {{ formatBreakdownDescription(item.description) }}
                          @if (original.promoCode && item.promoEligible != null) {
                            <span class="block text-[var(--text-muted)]">{{ item.promoEligible ? 'Thuộc lịch ưu đãi' : 'Ngoài lịch ưu đãi' }}</span>
                          }
                        </span>
                        <span>{{ item.amount | vndCurrency }}</span>
                      </li>
                    }
                  </ul>
                }
              </section>
            } @else {
            <fieldset [attr.inert]="isPreviewingReschedule() ? '' : null" [disabled]="isPreviewingReschedule()" class="min-w-0 space-y-4">
            @if (booking()?.rentalType === 'Hourly') {
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label for="reschedule-hourly-date" class="block font-bold text-[var(--text-secondary)] mb-1">Ngày lưu trú</label>
                  <p-datepicker
                    inputId="reschedule-hourly-date"
                    name="rescheduleDate"
                    [ngModel]="isoToDate(rescheduleDate)"
                    (ngModelChange)="rescheduleDate = dateToIso($event)"
                    dateFormat="dd/mm/yy"
                    [showIcon]="false"
                    [minDate]="rescheduleMinDate"
                    [touchUI]="isMobileViewport()"
                    appendTo="body"
                    [firstDayOfWeek]="1"
                    placeholder="dd/mm/yyyy"
                    ariaLabel="Ngày lưu trú"
                    styleClass="w-full"
                    [inputStyle]="{ paddingInlineStart: '0.875rem', paddingInlineEnd: '0.875rem' }"
                    inputStyleClass="w-full min-h-11 h-11 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text-primary)] tabular-nums cursor-pointer"
                  />
                  <p data-testid="reschedule-hourly-date-preview" class="mt-1 text-xs font-medium text-[var(--text-muted)] tabular-nums">
                    Định dạng: {{ formatIsoToDisplayDate(rescheduleDate) }}
                  </p>
                </div>
                <div>
                  <label for="reschedule-hourly-time" class="block font-bold text-[var(--text-secondary)] mb-1">Giờ nhận phòng</label>
                  <div class="relative">
                    <select
                      id="reschedule-hourly-time"
                      name="rescheduleStartTime"
                      [(ngModel)]="rescheduleStartTime"
                      aria-label="Giờ nhận phòng"
                      class="w-full min-h-11 h-11 pl-8 pr-7 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:border-[var(--brand-primary)] cursor-pointer appearance-none shadow-2xs transition-colors tabular-nums"
                    >
                      @if (rescheduleStartTime && !isStandardRescheduleSlot(rescheduleStartTime)) {
                        <option [value]="rescheduleStartTime">{{ rescheduleStartTime }}</option>
                      }
                      @for (group of rescheduleTimeSlotGroups; track group.label) {
                        <optgroup [label]="group.label">
                          @for (slot of group.slots; track slot) {
                            <option [value]="slot">{{ slot }}</option>
                          }
                        </optgroup>
                      }
                    </select>
                    <i class="pi pi-clock absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--brand-primary)] pointer-events-none text-sm z-10" aria-hidden="true"></i>
                    <i class="pi pi-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none text-xs z-10" aria-hidden="true"></i>
                  </div>
                </div>
                <div>
                  <label for="reschedule-hourly-hours" class="block font-bold text-[var(--text-secondary)] mb-1">Số giờ thuê</label>
                  <div class="relative">
                    <select
                      id="reschedule-hourly-hours"
                      name="rescheduleHours"
                      [(ngModel)]="rescheduleHours"
                      aria-label="Số giờ thuê"
                      class="w-full min-h-11 h-11 pl-8 pr-7 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:border-[var(--brand-primary)] cursor-pointer appearance-none shadow-2xs transition-colors tabular-nums"
                    >
                      @for (group of rescheduleDurationGroups; track group.label) {
                        <optgroup [label]="group.label">
                          @for (h of group.hours; track h) {
                            <option [ngValue]="h">{{ h }} giờ</option>
                          }
                        </optgroup>
                      }
                    </select>
                    <i class="pi pi-hourglass absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--brand-primary)] pointer-events-none text-sm z-10" aria-hidden="true"></i>
                    <i class="pi pi-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none text-xs z-10" aria-hidden="true"></i>
                  </div>
                </div>
              </div>
            } @else {
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="reschedule-checkin-date" class="block font-bold text-[var(--text-secondary)] mb-1">Ngày nhận phòng mới</label>
                  <p-datepicker
                    inputId="reschedule-checkin-date"
                    name="rescheduleCheckInDate"
                    [ngModel]="isoToDate(rescheduleCheckInDate)"
                    (ngModelChange)="onRescheduleCheckInChange($event)"
                    dateFormat="dd/mm/yy"
                    [showIcon]="false"
                    [minDate]="rescheduleMinDate"
                    [touchUI]="isMobileViewport()"
                    appendTo="body"
                    [firstDayOfWeek]="1"
                    placeholder="dd/mm/yyyy"
                    ariaLabel="Ngày nhận phòng mới"
                    styleClass="w-full"
                    [inputStyle]="{ paddingInlineStart: '0.875rem', paddingInlineEnd: '0.875rem' }"
                    inputStyleClass="w-full min-h-11 h-11 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text-primary)] tabular-nums cursor-pointer"
                  />
                  <p data-testid="reschedule-checkin-date-preview" class="mt-1 text-xs font-medium text-[var(--text-muted)] tabular-nums">
                    Định dạng: {{ formatIsoToDisplayDate(rescheduleCheckInDate) }}
                  </p>
                </div>
                <div>
                  <label for="reschedule-checkout-date" class="block font-bold text-[var(--text-secondary)] mb-1">Ngày trả phòng mới</label>
                  <p-datepicker
                    inputId="reschedule-checkout-date"
                    name="rescheduleCheckOutDate"
                    [ngModel]="isoToDate(rescheduleCheckOutDate)"
                    (ngModelChange)="rescheduleCheckOutDate = dateToIso($event)"
                    dateFormat="dd/mm/yy"
                    [showIcon]="false"
                    [minDate]="isoToDate(rescheduleCheckInDate) || rescheduleMinDate"
                    [touchUI]="isMobileViewport()"
                    appendTo="body"
                    [firstDayOfWeek]="1"
                    placeholder="dd/mm/yyyy"
                    ariaLabel="Ngày trả phòng mới"
                    styleClass="w-full"
                    [inputStyle]="{ paddingInlineStart: '0.875rem', paddingInlineEnd: '0.875rem' }"
                    inputStyleClass="w-full min-h-11 h-11 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text-primary)] tabular-nums cursor-pointer"
                  />
                  <p data-testid="reschedule-checkout-date-preview" class="mt-1 text-xs font-medium text-[var(--text-muted)] tabular-nums">
                    Định dạng: {{ formatIsoToDisplayDate(rescheduleCheckOutDate) }}
                  </p>
                </div>
              </div>
            }

            <div class="space-y-1">
              <label for="reschedule-reason-input" class="block font-bold text-[var(--text-secondary)]">Lý do đổi lịch (tùy chọn)</label>
              <textarea
                id="reschedule-reason-input"
                rows="2"
                maxlength="500"
                [(ngModel)]="rescheduleReason"
                name="rescheduleReason"
                placeholder="Ví dụ: Thay đổi lịch trình công tác, dời chuyến bay..."
                class="w-full min-h-11 p-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--focus-ring)]"
              ></textarea>
            </div>

            </fieldset>
            <div data-testid="reschedule-policy-note" class="p-3 rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] text-[var(--status-warning-fg)] text-xs leading-relaxed">
              Lưu ý: Chỉ hỗ trợ đổi lịch trong phạm vi 365 ngày kể từ hôm nay và tùy thuộc tình trạng trống của phòng hiện tại. Tổng tiền và {{ depositPercent() ? 'mức đặt cọc (' + depositPercent() + '%)' : 'mức đặt cọc theo chính sách cơ sở' }} sẽ được tính lại theo bảng giá ngày mới.
            </div>

            }
            @if (!canReschedule(booking())) {
              <p role="alert">Đơn không còn đủ điều kiện đổi lịch. Vui lòng kiểm tra lại trạng thái đơn.</p>
            } @else if (rescheduleError()) {
              <div role="alert" class="p-3 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] text-xs flex items-start gap-2">
                <i class="pi pi-exclamation-circle mt-0.5 shrink-0"></i>
                <span>{{ rescheduleError() }}</span>
              </div>
            }
          </div>

          <div class="p-4 sm:p-5 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] flex items-center justify-end gap-3">
            <button
              type="button"
              (click)="reschedulePreview() && canReschedule(booking()) ? resetReschedulePreview() : closeRescheduleModal()"
              [disabled]="isRescheduling()"
              class="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)] text-[var(--text-primary)] text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {{ reschedulePreview() && canReschedule(booking()) ? 'Sửa lịch' : 'Đóng' }}
            </button>
            <button
              type="button"
              (click)="submitReschedule()"
              [disabled]="isRescheduling() || isPreviewingReschedule() || !canReschedule(booking())"
              data-testid="reschedule-submit"
              class="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed text-[var(--brand-primary-fg)] text-xs font-bold cursor-pointer inline-flex items-center gap-2"
            >
              @if (isRescheduling()) {
                <i class="pi pi-spin pi-spinner text-xs"></i>
                <span>Đang cập nhật lịch...</span>
              } @else if (isPreviewingReschedule()) {
                <span>Đang tính giá…</span>
              } @else if (reschedulePreview()) {
                <i class="pi pi-check text-xs"></i>
                <span>Xác nhận đổi lịch</span>
              } @else {
                <span>Xem báo giá mới</span>
              }
            </button>
          </div>
        </div>
      </div>
    }
      </div>
    </div>
  `
})
export class BookingStatusPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly publicBookingService = inject(PublicBookingService);
  private readonly alertService = inject(AlertService);
  private readonly vndCurrency = new VndCurrencyPipe();
  private readonly statusTokenInput = viewChild<ElementRef<HTMLInputElement>>('statusTokenInput');

  readonly devMode = isDevMode();
  readonly showVnpay = environment.enableVnpay;
  searchToken: string = '';
  readonly tokenError = signal<string>('');
  readonly booking = signal<GuestBookingDetailDto | null>(null);
  readonly activeRouteToken = signal<string>('');
  readonly showBreadcrumbBackButton = computed<boolean>(() =>
    Boolean(this.booking() || this.activeRouteToken())
  );
  readonly breadcrumbItems = computed<BreadcrumbItem[]>(() => {
    const detail = this.booking();
    const routeTok = this.activeRouteToken();
    if (detail || routeTok) {
      return [
        { label: 'Trang chủ', url: '/booking', icon: 'pi pi-home', isLast: false },
        { label: 'Tra cứu', url: '/booking/lookup', icon: 'pi pi-search', isLast: false },
        { label: 'Trạng thái đặt phòng', url: `/booking/status/${detail?.lookupToken || detail?.confirmationCode || routeTok || 'detail'}`, isLast: true },
      ];
    }
    return [
      { label: 'Trang chủ', url: '/booking', icon: 'pi pi-home', isLast: false },
      { label: 'Tra cứu đặt phòng', url: '/booking/lookup', isLast: true },
    ];
  });
  readonly isSearching = signal<boolean>(false);
  readonly isLoading = this.isSearching;
  readonly isEmailPhraseCopied = signal<boolean>(false);
  readonly searchError = signal<StatusErrorState | null>(null);
  readonly selectedPaymentMethod = signal<'VNPay' | 'VietQR' | 'PayAtHotel' | 'BankTransfer'>(
    environment.enableVnpay ? 'VNPay' : 'VietQR'
  );
  readonly paymentScope = signal<'deposit' | 'full'>('deposit');
  private queryPaymentScope: 'deposit' | 'full' | null = null;
  private initializedScopeForReservationId = '';
  readonly isSimulatingSepay = signal<boolean>(false);
  readonly isVerifyingVnpay = signal<boolean>(false);
  readonly vnpayReturnResult = signal<VnpayReturnVerificationDto | null>(null);
  readonly vnpayVerifyError = signal<string>('');
  private lastVnpayReturnKey = '';

  readonly remainingSeconds = signal<number>(0);
  readonly isHoldExpired = signal<boolean>(false);
  readonly isCopied = signal<boolean>(false);
  readonly isCodeCopied = signal<boolean>(false);
  readonly vietQr = signal<GenerateVietQrResult | null>(null);
  readonly isVietQrLoading = signal(false);
  readonly vietQrError = signal('');
  readonly isExtendingHold = signal<boolean>(false);
    readonly extendHoldError = signal<string>('');

  // T04-B: Cancellation signals
  readonly isCancelModalOpen = signal<boolean>(false);
  readonly isLoadingCancelPreview = signal<boolean>(false);
  readonly cancelPreview = signal<GuestCancellationPreviewDto | null>(null);
  readonly cancelPreviewError = signal<string>('');
  readonly cancelRequestTime = signal<Date>(new Date());
  cancelReason: string = '';
  cancelVerification: string = '';
  readonly isCancelling = signal<boolean>(false);
  readonly cancelError = signal<string>('');

  // G0-05: Reschedule modal signals
  readonly isRescheduleModalOpen = signal<boolean>(false);
  readonly isRescheduling = signal<boolean>(false);
  readonly isPreviewingReschedule = signal(false);
  readonly reschedulePreview = signal<{
    original: GuestBookingDetailDto;
    request: RescheduleGuestBookingRequest;
    quote: GuestBookingDetailDto;
  } | null>(null);
  private rescheduleSession = 0;
  readonly rescheduleError = signal<string>('');
  rescheduleCheckInDate = '';
  rescheduleCheckOutDate = '';
  rescheduleDate = '';
  rescheduleStartTime = '14:00';
  rescheduleHours = 2;
  rescheduleReason = '';
  readonly rescheduleMinDate = new Date();
  readonly isMobileViewport = signal<boolean>(this.detectMobileViewport());
  readonly depositPercent = computed<number | null>(() => {
    const b = this.booking() as (GuestBookingDetailDto & { depositRatePercent?: number }) | null;
    if (!b) return null;
    if (typeof b.depositRatePercent === 'number' && Number.isFinite(b.depositRatePercent) && b.depositRatePercent > 0) {
      return Math.round(b.depositRatePercent);
    }
    if (b.totalAmount > 0 && b.depositRequired > 0) {
      const pct = Math.round((b.depositRequired / b.totalAmount) * 100);
      return pct > 0 && pct <= 100 ? pct : null;
    }
    return null;
  });

  readonly rescheduleTimeSlotGroups: ReadonlyArray<{ label: string; slots: readonly string[] }> = [
    {
      label: 'Sáng sớm',
      slots: ['00:00', '00:30', '01:00', '01:30', '02:00', '02:30', '03:00', '03:30', '04:00', '04:30', '05:00', '05:30', '06:00', '06:30'],
    },
    {
      label: 'Buổi sáng',
      slots: ['07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30'],
    },
    {
      label: 'Buổi chiều',
      slots: ['12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'],
    },
    {
      label: 'Buổi tối',
      slots: ['18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30', '23:00', '23:30'],
    },
  ];

  readonly rescheduleDurationGroups: ReadonlyArray<{ label: string; hours: readonly number[] }> = [
    { label: 'Gói phổ biến (1–4 giờ)', hours: [1, 2, 3, 4] },
    { label: 'Lưu trú dài hơn (5–12 giờ)', hours: [5, 6, 7, 8, 9, 10, 11, 12] },
  ];

  constructor() {
    this.registerViewportListeners();
  }

  private detectMobileViewport(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(max-width: 767px)').matches;
    }
    return window.innerWidth < 768;
  }

  private registerViewportListeners(): void {
    if (typeof window === 'undefined') {
      return;
    }
    if (typeof window.matchMedia === 'function') {
      const mediaQuery = window.matchMedia('(max-width: 767px)');
      const handleMediaChange = (event: MediaQueryListEvent) => {
        this.isMobileViewport.set(event.matches);
      };
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleMediaChange);
        this.destroyRef.onDestroy(() => mediaQuery.removeEventListener('change', handleMediaChange));
      }
    }
    const handleResize = () => {
      this.isMobileViewport.set(this.detectMobileViewport());
    };
    window.addEventListener('resize', handleResize, { passive: true });
    this.destroyRef.onDestroy(() => window.removeEventListener('resize', handleResize));
  }

  isStandardRescheduleSlot(slot: string): boolean {
    return this.rescheduleTimeSlotGroups.some(group => group.slots.includes(slot));
  }

  readonly isExpiringSoon = computed(() => {
    const b = this.booking();
    return !this.isHoldExpired() && b?.status === 'PendingPayment' && this.remainingSeconds() > 0 && this.remainingSeconds() <= 180;
  });
  readonly isHoldExtended = computed(() => (this.booking()?.holdExtensionCount ?? 0) >= 1);
  readonly canExtendHold = computed(() => this.isExpiringSoon() && !this.isHoldExtended());

  private broadcastChannel?: BroadcastChannel;
  private vietQrGeneration = 0;

  // GUEST REVIEWS & RATINGS SIGNALS
  readonly reviewRating = signal<number>(5);
  readonly reviewCleanliness = signal<number>(5);
  readonly reviewLocation = signal<number>(5);
  readonly reviewService = signal<number>(5);
  readonly reviewValue = signal<number>(5);
  private readonly editedSubRatings = new Set<'cleanliness' | 'location' | 'service' | 'value'>();
  readonly reviewPhotoPicker = viewChild(ReviewPhotoPickerComponent);
  readonly reviewComment = signal<string>('');
  readonly reviewSubmitting = signal<boolean>(false);
  readonly reviewSubmitted = signal<boolean>(false);
  readonly reviewError = signal<string>('');
  readonly submittedReview = signal<GuestBookingReviewSummaryDto | null>(null);
  readonly activeExistingReview = computed<GuestBookingReviewSummaryDto | null>(
    () => this.submittedReview() ?? this.booking()?.existingReview ?? null
  );
  readonly isAlreadyReviewed = computed<boolean>(() => {
    const b = this.booking();
    return this.reviewSubmitted() || Boolean(b?.hasReviewed) || Boolean(b?.existingReview);
  });

  private fetchGeneration = 0;
  private timerInterval?: ReturnType<typeof setInterval>;
  private pollingInterval?: ReturnType<typeof setInterval>;
  private copyTimeout?: ReturnType<typeof setTimeout>;
  private copyCodeTimeout?: ReturnType<typeof setTimeout>;
  private copyTokenSessionId = 0;
  private copyCodeSessionId = 0;
  private lastBroadcastSyncAt = 0;
  private isDestroyed = false;
  private lastFetchedToken = '';
  private lastRouteToken: string | undefined = undefined;
  private lastQueryLookup = '';

  private readonly onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      const b = this.booking();
      const token = this.searchToken.trim() || this.lastFetchedToken.trim();
      if (token && b && b.status === 'PendingPayment') {
        const gen = this.fetchGeneration;
        this.publicBookingService.getBookingByToken(token).pipe(
          take(1),
          takeUntilDestroyed(this.destroyRef)
        ).subscribe({
          next: (fresh) => {
            if (this.isDestroyed || gen !== this.fetchGeneration) return;
            this.applyBookingDetail(fresh);
            if (fresh.status === 'PendingPayment' && fresh.holdExpiresAtUtc && !this.isHoldExpired()) {
              this.startHoldCountdown(fresh.holdExpiresAtUtc, fresh.status);
              this.startPolling(token);
            } else {
              this.clearTimer();
              this.remainingSeconds.set(0);
              if (fresh.status !== 'PendingPayment') {
                this.isHoldExpired.set(fresh.status === 'Expired');
              }
              this.stopPolling();
            }
          },
          error: () => {
            if (b.holdExpiresAtUtc) {
              this.startHoldCountdown(b.holdExpiresAtUtc, b.status);
            }
          }
        });
      }
    }
  };

  ngOnInit(): void {
    if (this.route.queryParamMap) {
      this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
        const record: Record<string, string> = {};
        for (const key of params.keys ?? []) {
          const val = params.get(key);
          if (val !== null) {
            record[key] = val;
          }
        }
        this.handleQueryParams(record);
      });
    } else if (this.route.queryParams) {
      this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
        const record: Record<string, string> = {};
        for (const [key, val] of Object.entries(params ?? {})) {
          if (val !== undefined && val !== null) {
            record[key] = String(val);
          }
        }
        this.handleQueryParams(record);
      });
    } else if (this.route.snapshot?.queryParamMap) {
      const snap = this.route.snapshot.queryParamMap;
      const record: Record<string, string> = {};
      for (const key of snap.keys ?? []) {
        const val = snap.get(key);
        if (val !== null) {
          record[key] = val;
        }
      }
      this.handleQueryParams(record);
    } else if (this.route.snapshot?.queryParams) {
      const record: Record<string, string> = {};
      for (const [key, val] of Object.entries(this.route.snapshot.queryParams ?? {})) {
        if (val !== undefined && val !== null) {
          record[key] = String(val);
        }
      }
      this.handleQueryParams(record);
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
    this.initBroadcastSync();

    if (this.route.paramMap) {
      this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
        const token = params.get('token')?.trim();
        this.activeRouteToken.set(token ?? '');
        if (token) {
          if (token !== this.lastRouteToken) {
            this.lastRouteToken = token;
            this.searchToken = token;
            this.fetchBooking(token);
          }
        } else {
          const hadRouteToken = Boolean(this.lastRouteToken);
          this.lastRouteToken = '';
          if (hadRouteToken) {
            this.searchToken = '';
            this.resetToSearch(false);
          }
        }
      });
    } else if (this.route.snapshot?.paramMap) {
      const token = this.route.snapshot.paramMap.get('token')?.trim();
      this.activeRouteToken.set(token ?? '');
      if (token && token !== this.lastRouteToken) {
        this.lastRouteToken = token;
        this.searchToken = token;
        this.fetchBooking(token);
      }
    }

    if (this.route.fragment) {
      this.route.fragment.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(frag => {
        if ((frag === 'review-section' || frag === 'guest-faq') && typeof document !== 'undefined' && !this.isDestroyed) {
          setTimeout(() => {
            if (!this.isDestroyed) {
              document.getElementById(frag)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }, 100);
        }
      });
    }
  }

  private handleQueryParams(params: Record<string, string>): void {
    const method = params['paymentMethod'];
    if (method === 'VNPay' && !this.showVnpay) {
      this.selectedPaymentMethod.set('VietQR');
    } else if (method === 'VNPay' || method === 'VietQR' || method === 'PayAtHotel' || method === 'BankTransfer') {
      this.selectedPaymentMethod.set(method);
    }

    const rawScope = params['paymentScope'];
    if (rawScope === 'full' || rawScope === 'deposit') {
      this.queryPaymentScope = rawScope;
      const currentDetail = this.booking();
      const resolvedScope: 'deposit' | 'full' =
        rawScope === 'full' || (currentDetail ? this.getRemainingDeposit(currentDetail) <= 0 : false)
          ? 'full'
          : 'deposit';
      const changed = this.paymentScope() !== resolvedScope;
      this.paymentScope.set(resolvedScope);
      if (changed && currentDetail && currentDetail.status === 'PendingPayment') {
        this.loadVietQr(currentDetail);
      }
    }

    const queryLookup = (params['token'] || params['lookupToken'] || params['code'] || '').trim();
    const hasRouteToken = Boolean(this.lastRouteToken || this.route.snapshot?.paramMap?.get('token')?.trim());
    if (queryLookup && !hasRouteToken && queryLookup !== this.lastFetchedToken) {
      this.lastQueryLookup = queryLookup;
      this.searchToken = queryLookup;
      this.fetchBooking(queryLookup);
    } else if (!queryLookup && this.lastQueryLookup && !hasRouteToken && !this.lastVnpayReturnKey) {
      this.lastQueryLookup = '';
      this.resetToSearch(false);
    }

    const vnpEntries = Object.entries(params).filter(([key]) => key.startsWith('vnp_'));
    if (vnpEntries.length > 0 && (params['vnp_ResponseCode'] !== undefined || params['vnp_TxnRef'] !== undefined)) {
      const vnpRecord = Object.fromEntries(vnpEntries);
      const cacheKey = JSON.stringify(vnpRecord);
      if (cacheKey !== this.lastVnpayReturnKey) {
        this.lastVnpayReturnKey = cacheKey;
        this.verifyVnpayCallback(vnpRecord);
      }
    }
  }

  private verifyVnpayCallback(vnpParams: Record<string, string>): void {
    if (typeof this.publicBookingService.verifyVnpayReturn !== 'function') {
      return;
    }

    this.isVerifyingVnpay.set(true);
    this.vnpayVerifyError.set('');

    this.publicBookingService
      .verifyVnpayReturn(vnpParams)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.isVerifyingVnpay.set(false);
          this.vnpayReturnResult.set(result);
          const activeToken =
            this.lastFetchedToken.trim() ||
            this.searchToken.trim() ||
            this.route.snapshot?.paramMap?.get('token')?.trim() ||
            '';
          const fallbackRef = (result.txnRef || vnpParams['vnp_TxnRef'] || '').trim();

          if (result.success) {
            this.alertService.toastSuccess(result.message || 'Giao dịch thanh toán thành công.');
            if (activeToken) {
              this.syncHoldStateFromServer(activeToken);
            } else if (fallbackRef && !this.booking()) {
              this.searchToken = fallbackRef;
              this.loadBookingForVnpayReturn(fallbackRef);
            }
          } else {
            this.alertService.toastWarning(
              result.message || 'Giao dịch thanh toán VNPay không thành công hoặc chữ ký không hợp lệ.'
            );
            if (!activeToken && fallbackRef && !this.booking()) {
              this.searchToken = fallbackRef;
              this.loadBookingForVnpayReturn(fallbackRef);
            }
          }
        },
        error: () => {
          this.isVerifyingVnpay.set(false);
          const fallbackRef = (vnpParams['vnp_TxnRef'] || '').trim();
          if (!this.searchToken.trim() && fallbackRef && !this.lastRouteToken) {
            this.searchToken = fallbackRef;
          }
          this.vnpayVerifyError.set(
            'Không thể xác thực kết quả VNPay lúc này. Hệ thống vẫn hiển thị trạng thái mới nhất từ máy chủ.'
          );
        }
      });
  }

  private loadBookingForVnpayReturn(tokenOrCode: string): void {
    if (!tokenOrCode || this.isDestroyed || typeof this.publicBookingService.getBookingByToken !== 'function') {
      return;
    }
    this.resetReviewState();
    const gen = ++this.fetchGeneration;
    this.publicBookingService.getBookingByToken(tokenOrCode).pipe(
      take(1),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (fresh) => {
        if (this.isDestroyed || gen !== this.fetchGeneration) return;
        const resolvedToken = fresh.lookupToken || tokenOrCode;
        this.lastFetchedToken = resolvedToken;
        this.applyBookingDetail(fresh);
        if (fresh.status === 'PendingPayment') {
          this.loadVietQr(fresh);
          if (fresh.holdExpiresAtUtc) {
            this.startHoldCountdown(fresh.holdExpiresAtUtc, fresh.status);
            this.startPolling(resolvedToken);
          }
        } else {
          this.clearTimer();
          this.stopPolling();
          this.remainingSeconds.set(0);
          this.isHoldExpired.set(fresh.status === 'Expired');
        }
      },
      error: () => {
        // Giữ nguyên banner VNPay và form tra cứu nếu vnp_TxnRef không phải mã tra cứu hợp lệ
      }
    });
  }

  clearTokenError(): void {
    if (this.tokenError()) {
      this.tokenError.set('');
    }
  }

  dismissSearchError(): void {
    this.searchError.set(null);
  }

  resetToSearch(syncUrl = true): void {
    this.fetchGeneration++;
    this.copyTokenSessionId++;
    this.copyCodeSessionId++;
    this.booking.set(null);
    this.activeRouteToken.set('');
    this.searchError.set(null);
    this.tokenError.set('');
    this.clearTimer();
    this.stopPolling();
    if (this.copyTimeout) {
      clearTimeout(this.copyTimeout);
      this.copyTimeout = undefined;
    }
    if (this.copyCodeTimeout) {
      clearTimeout(this.copyCodeTimeout);
      this.copyCodeTimeout = undefined;
    }
    this.isCopied.set(false);
    this.isCodeCopied.set(false);
    this.isSearching.set(false);
    this.searchToken = '';
    this.lastFetchedToken = '';
    this.lastQueryLookup = '';
    this.initializedScopeForReservationId = '';
    this.queryPaymentScope = null;
    this.paymentScope.set('deposit');
    this.isVerifyingVnpay.set(false);
    this.vnpayReturnResult.set(null);
    this.vnpayVerifyError.set('');
    // Reset review state
    this.resetReviewState();

    // Reset cancel & reschedule modal state
    this.isCancelModalOpen.set(false);
    this.cancelPreview.set(null);
    this.cancelPreviewError.set('');
    this.cancelError.set('');
    this.cancelReason = '';
    this.cancelVerification = '';
    this.isCancelling.set(false);
    this.isRescheduleModalOpen.set(false);
    this.isRescheduling.set(false);
    this.resetReschedulePreview();
    this.rescheduleReason = '';

    if (syncUrl && this.router && this.router.config?.length) {
      const currentPath = this.router.url.split('?')[0].split('#')[0];
      if (currentPath === '/booking/lookup' || currentPath.startsWith('/booking/status/')) {
        this.lastRouteToken = '';
        this.activeRouteToken.set('');
        void this.router.navigate(['/booking/lookup'], { replaceUrl: true }).catch(() => {});
      }
    }
  }

  onSearch(): void {
    const token = this.searchToken.trim();
    if (!token) {
      this.tokenError.set('Vui lòng nhập mã tra cứu đặt phòng.');
      this.focusTokenInput();
      return;
    }
    this.tokenError.set('');
    this.fetchBooking(token);
    this.syncUrlOnLookup(token);
  }

  private focusTokenInput(): void {
    const el =
      this.statusTokenInput()?.nativeElement ??
      (typeof document !== 'undefined' ? (document.getElementById('status-token-input') as HTMLInputElement | null) : null);
    el?.focus();
  }

  private syncUrlOnLookup(token: string): void {
    if (!this.router || !this.router.config?.length) return;
    const currentPath = this.router.url.split('?')[0].split('#')[0];
    if (this.lastRouteToken && this.lastRouteToken !== token) {
      this.lastRouteToken = '';
      this.activeRouteToken.set('');
      this.lastQueryLookup = token;
      void this.router.navigate(['/booking/lookup'], {
        queryParams: { token },
        replaceUrl: true
      }).catch(() => {});
      return;
    }
    if (!this.lastRouteToken && currentPath === '/booking/lookup') {
      this.lastQueryLookup = token;
      void this.router.navigate(['/booking/lookup'], {
        queryParams: { token },
        queryParamsHandling: 'merge',
        replaceUrl: true
      }).catch(() => {});
    }
  }

  fetchBooking(token: string): void {
    if (!token) return;

    this.booking.set(null); // CRITICAL T02: Xóa booking cũ ngay khi bắt đầu tra cứu mã mới
    this.initializedScopeForReservationId = '';
    this.searchError.set(null);
    this.tokenError.set('');
    this.clearTimer();
    this.stopPolling();
    this.copyTokenSessionId++;
    this.copyCodeSessionId++;
    if (this.copyTimeout) {
      clearTimeout(this.copyTimeout);
      this.copyTimeout = undefined;
    }
    if (this.copyCodeTimeout) {
      clearTimeout(this.copyCodeTimeout);
      this.copyCodeTimeout = undefined;
    }
    this.isCopied.set(false);
    this.isCodeCopied.set(false);
    this.isSearching.set(true);
    this.lastFetchedToken = token;

    // Reset review state for new booking lookup
    this.resetReviewState();

    const currentGen = ++this.fetchGeneration;

    this.publicBookingService.getBookingByToken(token).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (b) => {
        if (currentGen !== this.fetchGeneration) return; // Guard: request A đến trễ không đè B
        this.isSearching.set(false);
        this.applyBookingDetail(b);
        this.loadVietQr(b);
        if (b.status === 'PendingPayment' && b.holdExpiresAtUtc && !this.isHoldExpired()) {
          this.startHoldCountdown(b.holdExpiresAtUtc, b.status);
          this.startPolling(token);
        } else {
          this.clearTimer();
          this.remainingSeconds.set(0);
          if (b.status !== 'PendingPayment') {
            this.isHoldExpired.set(b.status === 'Expired');
          }
          this.stopPolling();
        }
      },
      error: (err) => {
        if (currentGen !== this.fetchGeneration) return; // Guard: request A đến trễ không đè B
        this.isSearching.set(false);
        this.booking.set(null);
        this.clearTimer();
        this.stopPolling();
        this.searchError.set(this.parseError(err));
      }
    });
  }

  parseError(err: unknown): StatusErrorState {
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
        message: 'Không thể kết nối đến hệ thống. Vui lòng kiểm tra kết nối mạng rồi thử lại.',
        isRetryable: true
      };
    }

    if (status && status >= 500) {
      return {
        title: 'Hệ thống tạm thời gián đoạn',
        message: 'Máy chủ đang gặp sự cố khi tải dữ liệu đơn. Vui lòng thử lại sau giây lát.',
        isRetryable: true
      };
    }

    const serverMsg = typeof errMsg === 'string' && !/failed|exception|error|stacktrace/i.test(errMsg)
      ? errMsg
      : '';

    return {
      title: 'Không tìm thấy thông tin đặt phòng',
      message: serverMsg || 'Không tìm thấy thông tin đặt phòng với mã tra cứu này. Vui lòng kiểm tra lại mã đã nhập.',
      isRetryable: false
    };
  }

  startHoldCountdown(holdExpiresAtUtc?: string, status?: string): void {
    this.clearTimer();

    // Dừng countdown ngay lập tức nếu trạng thái đã được xác nhận hoặc không phải PendingPayment
    if (status !== 'PendingPayment') {
      this.remainingSeconds.set(0);
      this.isHoldExpired.set(status === 'Expired');
      this.stopPolling();
      return;
    }

    const expireTime = holdExpiresAtUtc ? new Date(holdExpiresAtUtc).getTime() : NaN;
    if (!Number.isFinite(expireTime)) {
      this.remainingSeconds.set(0);
      this.isHoldExpired.set(false);
      this.stopPolling();
      return;
    }

    let hadPositiveTime = false;
    const tick = () => {
      // Authoritative state check: nếu đơn đã được xác nhận (Confirmed/CheckedIn) thì dừng countdown ngay
      const current = this.booking();
      if (current && current.status !== 'PendingPayment') {
        this.clearTimer();
        this.remainingSeconds.set(0);
        this.isHoldExpired.set(current.status === 'Expired');
        this.stopPolling();
        return;
      }

      const diff = Math.max(0, Math.floor((expireTime - Date.now()) / 1000));
      this.remainingSeconds.set(diff);
      if (diff <= 0) {
        this.isHoldExpired.set(true);
        this.clearTimer();
        this.stopPolling();
        if (hadPositiveTime) {
          this.verifyHoldStatusOnZero();
        }
      } else {
        hadPositiveTime = true;
        this.isHoldExpired.set(false);
      }
    };

    tick();
    if (this.remainingSeconds() > 0 && !this.isHoldExpired()) {
      this.timerInterval = setInterval(tick, 1000);
    }
  }

  private startPolling(token: string): void {
    this.stopPolling();
    // Đồng bộ trạng thái tự động với PMS/Cashier mỗi 5 giây khi đơn đang Chờ thanh toán
    this.pollingInterval = setInterval(() => {
      const b = this.booking();
      if (this.isDestroyed || !b || b.status !== 'PendingPayment' || this.isHoldExpired()) {
        this.stopPolling();
        return;
      }

      const pollGen = this.fetchGeneration;
      this.publicBookingService.getBookingByToken(token).pipe(
        take(1),
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: (updated) => {
          if (this.isDestroyed || pollGen !== this.fetchGeneration) return;
          if (updated.status !== 'PendingPayment') {
            this.booking.set(updated);
            this.stopPolling();
            this.clearTimer();
            this.remainingSeconds.set(0);
            this.isHoldExpired.set(updated.status === 'Expired');
          } else if (
            updated.paidAmount !== b.paidAmount ||
            updated.remainingBalance !== b.remainingBalance ||
            updated.holdExpiresAtUtc !== b.holdExpiresAtUtc ||
            updated.holdExtensionCount !== b.holdExtensionCount
          ) {
            this.booking.set(updated);
            if (updated.holdExpiresAtUtc && updated.holdExpiresAtUtc !== b.holdExpiresAtUtc) {
              this.startHoldCountdown(updated.holdExpiresAtUtc, updated.status);
            }
          }
        },
        error: () => {
          // Bỏ qua lỗi polling mạng nhất thời để không làm gián đoạn giao diện khách
        }
      });
    }, 5000);
  }

  private stopPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = undefined;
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

  getStatusBadgeClass(status?: string): string {
    switch (status) {
      case 'Pending':
      case 'PendingPayment':
        return 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]';
      case 'Confirmed':
        return 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]';
      case 'CheckedIn':
        return 'bg-[var(--status-info-bg)] text-[var(--status-info-fg)] border border-[var(--status-info-border)]';
      case 'CheckedOut':
        return 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]';
      case 'NoShow':
      case 'Expired':
      case 'Cancelled':
        return 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)]';
      default:
        return 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]';
    }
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
        return 'Đặt phòng đã được xác nhận. Vui lòng xuất trình mã đặt phòng và giấy tờ tùy thân (CCCD/Hộ chiếu) tại quầy lễ tân để làm thủ tục nhận phòng và nhận chìa khóa / thẻ phòng.';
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
        return 'Đơn đặt phòng đã được xác nhận. Vui lòng xuất trình mã đặt phòng và giấy tờ tùy thân (CCCD/Hộ chiếu) tại quầy lễ tân để làm thủ tục nhận phòng và nhận chìa khóa / thẻ phòng.';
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

  getDirectionsUrl(): string {
    const b = this.booking();
    if (!b) return '#';
    const address = b.propertyAddress?.trim();
    const name = b.propertyName?.trim();
    const query = address ? (name ? `${name}, ${address}` : address) : (name || '');
    if (!query) return '#';
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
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

  getRemainingDeposit(detail?: GuestBookingDetailDto | null): number {
    if (!detail) return 0;
    return Math.max(0, (detail.depositRequired || 0) - (detail.paidAmount || 0));
  }

  getSelectedTargetAmount(detail?: GuestBookingDetailDto | null): number {
    if (!detail) return 0;
    const deposit = this.getRemainingDeposit(detail);
    const fullAmount = detail.remainingBalance || detail.totalAmount || 0;
    if (this.paymentScope() === 'full' || deposit <= 0) {
      return fullAmount;
    }
    return deposit;
  }

  getExpectedTransferDescription(detail: GuestBookingDetailDto): string {
    const code = detail.confirmationCode || detail.lookupToken;
    const isFull = this.paymentScope() === 'full' || this.getRemainingDeposit(detail) <= 0;
    return isFull ? `THANHTOAN ${code}` : `DATCOC ${code}`;
  }

  selectPaymentScope(scope: 'deposit' | 'full'): void {
    const detail = this.booking();
    const normalized: 'deposit' | 'full' =
      scope === 'deposit' && detail && this.getRemainingDeposit(detail) <= 0
        ? 'full'
        : scope;
    if (this.paymentScope() === normalized) return;
    this.paymentScope.set(normalized);
    if (detail && detail.status === 'PendingPayment') {
      this.loadVietQr(detail);
    }
  }

  private resolveInitialPaymentScope(detail: GuestBookingDetailDto): 'deposit' | 'full' {
    if (this.getRemainingDeposit(detail) <= 0) {
      return 'full';
    }
    const snapScope =
      this.queryPaymentScope ??
      this.route.snapshot?.queryParamMap?.get?.('paymentScope') ??
      (typeof this.route.snapshot?.queryParams?.['paymentScope'] === 'string'
        ? this.route.snapshot.queryParams['paymentScope']
        : null);
    if (snapScope === 'full') {
      return 'full';
    }
    if (snapScope === 'deposit') {
      return 'deposit';
    }
    if (detail.preferFullPayment === true) {
      return 'full';
    }
    return 'deposit';
  }

  readonly isVnpayRedirecting = signal<boolean>(false);

  loadVietQr(detail: GuestBookingDetailDto): void {
    const generation = ++this.vietQrGeneration;
    this.vietQr.set(null);
    this.vietQrError.set('');
    if (detail.status !== 'PendingPayment') return;
    if (typeof this.publicBookingService.generateVietQr !== 'function') return;
    const deposit = this.getRemainingDeposit(detail);
    if (deposit <= 0 && this.paymentScope() !== 'full') {
      this.paymentScope.set('full');
    }
    const isFull = this.paymentScope() === 'full' || deposit <= 0;
    const fullAmount = detail.remainingBalance || detail.totalAmount || 0;
    const amount = isFull ? fullAmount : (deposit > 0 ? deposit : fullAmount);
    const code = detail.confirmationCode || detail.lookupToken;
    const description = isFull ? `THANHTOAN ${code}` : `DATCOC ${code}`;
    this.isVietQrLoading.set(true);
    this.publicBookingService.generateVietQr({
      amount,
      confirmationCode: code,
      reservationId: detail.reservationId,
      description,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: qr => {
        if (generation !== this.vietQrGeneration || this.booking()?.reservationId !== detail.reservationId) return;
        this.vietQr.set(qr);
        this.isVietQrLoading.set(false);
      },
      error: (err) => {
        if (generation !== this.vietQrGeneration) return;
        this.isVietQrLoading.set(false);
        const serverMsg = err?.error?.message;
        this.vietQrError.set(
          typeof serverMsg === 'string' && serverMsg.trim().length > 0
            ? serverMsg
            : this.showVnpay
              ? 'Chưa tạo được mã VietQR. Cơ sở lưu trú có thể chưa cấu hình tài khoản ngân hàng, vui lòng chọn cổng VNPay hoặc thanh toán tại quầy.'
              : 'Chưa tạo được mã VietQR. Cơ sở lưu trú có thể chưa cấu hình tài khoản ngân hàng, vui lòng liên hệ lễ tân hoặc thanh toán tại quầy.'
        );
      }
    });
  }

  copyPaymentAccount(accountNumber: string): void {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      this.alertService.toastWarning('Trình duyệt không hỗ trợ sao chép tự động.');
      return;
    }
    navigator.clipboard.writeText(accountNumber).then(
      () => this.alertService.toastSuccess('Đã sao chép số tài khoản.'),
      () => this.alertService.toastWarning('Không thể sao chép số tài khoản.')
    );
  }

  downloadVietQr(qr: { qrImageUrl: string; confirmationCode?: string }, detail: GuestBookingDetailDto): void {
    const url = qr?.qrImageUrl?.trim();
    if (!url || typeof document === 'undefined') return;
    const fileCode = (qr.confirmationCode || detail.confirmationCode || 'LuxeStay').replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `VietQR-${fileCode}.png`;

    if (typeof fetch !== 'function' || typeof URL?.createObjectURL !== 'function') {
      window.open(url, '_blank', 'noopener,noreferrer');
      this.alertService.toastSuccess('Đã mở ảnh mã VietQR trong tab mới.');
      return;
    }

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = fileName;
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        this.alertService.toastSuccess('Đã tải ảnh mã VietQR.');
      })
      .catch(() => {
        window.open(url, '_blank', 'noopener,noreferrer');
        this.alertService.toastSuccess('Đã mở ảnh mã VietQR trong tab mới để lưu.');
      });
  }

  copyTransferContent(content: string): void {
    if (!content) return;
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      this.alertService.toastWarning('Trình duyệt không hỗ trợ sao chép tự động.');
      return;
    }
    navigator.clipboard.writeText(content).then(
      () => this.alertService.toastSuccess('Đã sao chép nội dung chuyển khoản.'),
      () => this.alertService.toastWarning('Không thể sao chép nội dung chuyển khoản.')
    );
  }

  simulateSepayPayment(detail: GuestBookingDetailDto): void {
    if (!this.devMode || !detail || this.isSimulatingSepay()) return;
    if (typeof this.publicBookingService.simulateSepayWebhook !== 'function') return;

    const amount = this.getSelectedTargetAmount(detail);
    this.isSimulatingSepay.set(true);

    this.publicBookingService
      .simulateSepayWebhook({
        confirmationCode: detail.confirmationCode,
        amount
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          this.isSimulatingSepay.set(false);
          if (res?.success) {
            this.alertService.toastSuccess(
              res.message || 'Đã giả lập nhận tiền SePay thành công! Đang đồng bộ trạng thái & mã PIN...'
            );
            if (detail.lookupToken) {
              this.syncHoldStateFromServer(detail.lookupToken);
            }
          } else {
            this.alertService.toastWarning(res?.message || 'Không thể giả lập giao dịch SePay.');
          }
        },
        error: err => {
          this.isSimulatingSepay.set(false);
          this.alertService.toastWarning(
            err?.error?.message || 'Endpoint giả lập SePay chỉ hoạt động ở môi trường Development.'
          );
        }
      });
  }

  payWithVnpay(): void {
    // T03: Kiểm tra điều kiện gate — chưa có bằng chứng phê duyệt cấu hình sandbox từ An, không phát request thanh toán
    const detail = this.booking();
    if (!detail || this.isVnpayRedirecting()) return;

    this.isVnpayRedirecting.set(true);
    const returnUrl = typeof window !== 'undefined' ? `${window.location.origin}/booking/status/${detail.lookupToken}` : undefined;
    const targetAmount = this.getSelectedTargetAmount(detail);

    this.publicBookingService.createVnpayPaymentUrl(
      detail.reservationId,
      detail.confirmationCode || detail.lookupToken,
      returnUrl,
      targetAmount
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (res) => {
        if (res?.paymentUrl && typeof window !== 'undefined') {
          window.location.href = res.paymentUrl;
        } else {
          this.isVnpayRedirecting.set(false);
          this.alertService.toastWarning('Không thể tạo liên kết thanh toán VNPay. Vui lòng thử quét mã VietQR chuyển khoản.');
        }
      },
      error: () => {
        this.isVnpayRedirecting.set(false);
        this.alertService.toastWarning('Kết nối cổng VNPay tạm thời gián đoạn. Vui lòng quét mã VietQR để chuyển khoản trực tiếp.');
      }
    });
  }

  copyConfirmationCode(code?: string): void {
    if (!code || this.isDestroyed) return;
    const currentBooking = this.booking();
    if (currentBooking && currentBooking.confirmationCode !== code) return;

    const opId = ++this.copyCodeSessionId;

    const onSuccess = () => {
      if (this.isDestroyed || opId !== this.copyCodeSessionId) return;
      if (this.booking()?.confirmationCode !== code) return;

      this.isCodeCopied.set(true);
      if (this.copyCodeTimeout) {
        clearTimeout(this.copyCodeTimeout);
      }
      this.copyCodeTimeout = setTimeout(() => {
        if (!this.isDestroyed && opId === this.copyCodeSessionId) {
          this.isCodeCopied.set(false);
        }
        this.copyCodeTimeout = undefined;
      }, 2000);

      this.alertService.success('Mã đặt phòng đã được sao chép.', 'Sao chép thành công');
    };

    const tryExecCommandFallback = () => {
      if (this.isDestroyed || opId !== this.copyCodeSessionId) return;
      if (this.booking()?.confirmationCode !== code) return;

      if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
        const previousActive = document.activeElement as HTMLElement | null;
        let textarea: HTMLTextAreaElement | null = null;
        try {
          textarea = document.createElement('textarea');
          textarea.value = code;
          textarea.setAttribute('readonly', '');
          textarea.style.position = 'fixed';
          textarea.style.left = '-9999px';
          textarea.style.top = '0';
          document.body.appendChild(textarea);
          textarea.focus();
          textarea.select();
          const successful = document.execCommand('copy');
          if (successful) {
            onSuccess();
            return;
          }
        } catch {
          // ignore
        } finally {
          textarea?.remove();
          if (previousActive && previousActive.isConnected && typeof previousActive.focus === 'function') {
            previousActive.focus();
          }
        }
      }
      if (this.isDestroyed || opId !== this.copyCodeSessionId) return;
      if (this.booking()?.confirmationCode !== code) return;

      this.isCodeCopied.set(false);
      this.alertService.toastWarning('Không thể tự động sao chép mã đặt phòng. Vui lòng chọn và sao chép thủ công.');
    };

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        onSuccess();
      }).catch(() => {
        tryExecCommandFallback();
      });
    } else {
      tryExecCommandFallback();
    }
  }

  copyToken(token?: string): void {
    if (!token || this.isDestroyed) return;
    const currentBooking = this.booking();
    const contextToken = currentBooking?.lookupToken ?? token;
    if (currentBooking && currentBooking.lookupToken !== token) return;

    const opId = ++this.copyTokenSessionId;

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(token).then(() => {
        if (this.isDestroyed || opId !== this.copyTokenSessionId) return;
        if (this.booking()?.lookupToken !== contextToken) return;

        this.isCopied.set(true);
        if (this.copyTimeout) {
          clearTimeout(this.copyTimeout);
        }
        this.copyTimeout = setTimeout(() => {
          if (!this.isDestroyed && opId === this.copyTokenSessionId) {
            this.isCopied.set(false);
          }
          this.copyTimeout = undefined;
        }, 2000);
      }).catch(() => {
        if (this.isDestroyed || opId !== this.copyTokenSessionId) return;
        if (this.booking()?.lookupToken !== contextToken) return;

        this.isCopied.set(false);
        this.alertService.toastWarning('Không thể tự động sao chép mã tra cứu. Vui lòng chọn và sao chép thủ công.');
      });
    } else {
      if (this.isDestroyed || opId !== this.copyTokenSessionId) return;
      this.isCopied.set(false);
      this.alertService.toastWarning('Trình duyệt không hỗ trợ tự động sao chép. Vui lòng chọn và sao chép thủ công.');
    }
  }

  setReviewRating(stars: number): void {
    const previousOverall = this.reviewRating();
    this.reviewRating.set(stars);
    if (!this.editedSubRatings.has('cleanliness') && this.reviewCleanliness() === previousOverall) {
      this.reviewCleanliness.set(stars);
    }
    if (!this.editedSubRatings.has('location') && this.reviewLocation() === previousOverall) {
      this.reviewLocation.set(stars);
    }
    if (!this.editedSubRatings.has('service') && this.reviewService() === previousOverall) {
      this.reviewService.set(stars);
    }
    if (!this.editedSubRatings.has('value') && this.reviewValue() === previousOverall) {
      this.reviewValue.set(stars);
    }
  }

  setSubRating(criterion: 'cleanliness' | 'location' | 'service' | 'value', stars: number): void {
    this.editedSubRatings.add(criterion);
    switch (criterion) {
      case 'cleanliness':
        this.reviewCleanliness.set(stars);
        break;
      case 'location':
        this.reviewLocation.set(stars);
        break;
      case 'service':
        this.reviewService.set(stars);
        break;
      case 'value':
        this.reviewValue.set(stars);
        break;
    }
  }

  getRatingLabel(rating: number): string {
    switch (rating) {
      case 5: return 'Xuất sắc tuyệt vời';
      case 4: return 'Rất hài lòng';
      case 3: return 'Bình thường, tạm ổn';
      case 2: return 'Cần cải thiện chất lượng';
      case 1: return 'Rất thất vọng';
      default: return '';
    }
  }

  private resetReviewState(): void {
    this.editedSubRatings.clear();
    this.reviewRating.set(5);
    this.reviewCleanliness.set(5);
    this.reviewLocation.set(5);
    this.reviewService.set(5);
    this.reviewValue.set(5);
    this.reviewPhotoPicker()?.reset();
    this.reviewComment.set('');
    this.reviewSubmitting.set(false);
    this.reviewSubmitted.set(false);
    this.reviewError.set('');
    this.submittedReview.set(null);
  }

  submitGuestReview(): void {
    const b = this.booking();
    const picker = this.reviewPhotoPicker();
    if (!b || this.reviewSubmitting() || this.isAlreadyReviewed() || picker?.error()) return;
    const generation = this.fetchGeneration;
    const rating = this.reviewRating();
    if (rating < 1 || rating > 5) {
      this.reviewError.set('Vui lòng chọn số sao từ 1 đến 5.');
      return;
    }

    this.reviewSubmitting.set(true);
    this.reviewError.set('');

    this.publicBookingService.submitReview({
      lookupToken: b.lookupToken,
      rating: this.reviewRating(),
      cleanlinessRating: this.reviewCleanliness(),
      locationRating: this.reviewLocation(),
      serviceRating: this.reviewService(),
      valueRating: this.reviewValue(),
      comment: this.reviewComment().trim() || undefined
    }, picker?.photos().map(photo => photo.file)).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (createdReview) => {
        if (generation !== this.fetchGeneration || b.reservationId !== this.booking()?.reservationId) return;
        picker?.reset();
        this.reviewSubmitting.set(false);
        this.reviewSubmitted.set(true);
        const createdObj = createdReview as unknown as {
          createdAtUtc?: string;
          repliedAtUtc?: string | null;
        } | null;
        const summary: GuestBookingReviewSummaryDto = {
          id: createdReview?.id ?? '',
          photoIds: createdReview?.photoIds,
          rating: createdReview?.rating ?? this.reviewRating(),
          cleanlinessRating: createdReview?.cleanlinessRating ?? this.reviewCleanliness(),
          locationRating: createdReview?.locationRating ?? this.reviewLocation(),
          serviceRating: createdReview?.serviceRating ?? this.reviewService(),
          valueRating: createdReview?.valueRating ?? this.reviewValue(),
          comment: createdReview?.comment ?? (this.reviewComment().trim() || null),
          ownerReply: createdReview?.ownerReply ?? null,
          repliedAtUtc: createdObj?.repliedAtUtc ?? createdReview?.repliedAt ?? null,
          createdAtUtc: createdObj?.createdAtUtc ?? createdReview?.createdAt ?? new Date().toISOString()
        };
        this.submittedReview.set(summary);
        this.booking.update(curr => (curr ? { ...curr, hasReviewed: true, existingReview: summary } : curr));
        this.alertService.success('Đánh giá của bạn đã được ghi nhận thành công! Cảm ơn bạn đã phản hồi.', 'Gửi đánh giá thành công');
      },
      error: (err) => {
        if (generation !== this.fetchGeneration || b.reservationId !== this.booking()?.reservationId) return;
        this.reviewSubmitting.set(false);
        const errorCode = err?.error?.errorCode || err?.error?.code;
        const msg = err?.status === 413
          ? 'Dung lượng ảnh quá lớn. Hãy giảm kích thước hoặc chọn ít ảnh hơn rồi thử lại.'
          : err?.error?.message || err?.message || 'Không thể gửi đánh giá. Vui lòng thử lại sau.';
        this.reviewError.set(msg);
        if (errorCode === 'ERR_ALREADY_REVIEWED' || /đã được gửi đánh giá/i.test(String(msg))) {
          this.reviewSubmitted.set(true);
          this.syncHoldStateFromServer(b.lookupToken || this.lastFetchedToken);
        }
        this.alertService.error(msg, 'Gửi đánh giá thất bại');
      }
    });
  }

  private applyBookingDetail(detail: GuestBookingDetailDto): void {
    if (this.initializedScopeForReservationId !== detail.reservationId) {
      this.initializedScopeForReservationId = detail.reservationId;
      this.paymentScope.set(this.resolveInitialPaymentScope(detail));
    } else if (this.getRemainingDeposit(detail) <= 0 && this.paymentScope() !== 'full') {
      this.paymentScope.set('full');
    }
    this.booking.set(detail);
    if (detail.hasReviewed || detail.existingReview) {
      this.submittedReview.set(detail.existingReview ?? null);
      this.reviewSubmitted.set(true);
      if (detail.existingReview?.rating) {
        this.reviewRating.set(detail.existingReview.rating);
      }
    } else {
      this.submittedReview.set(null);
      this.reviewSubmitted.set(false);
    }
  }

  printConfirmation(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  extendHold(): void {
    const detail = this.booking();
    if (!detail?.lookupToken || this.isExtendingHold() || this.isHoldExpired() || !this.canExtendHold()) {
      return;
    }

    const token = detail.lookupToken;
    const gen = this.fetchGeneration;
    this.isExtendingHold.set(true);
    this.extendHoldError.set('');

    this.publicBookingService.extendHold(token).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: updated => {
        if (this.isDestroyed || gen !== this.fetchGeneration || this.booking()?.lookupToken !== token) return;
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
        if (this.isDestroyed || gen !== this.fetchGeneration || this.booking()?.lookupToken !== token) return;
        this.isExtendingHold.set(false);
        const serverMsg = typeof err?.error?.message === 'string' && !/failed|exception|stacktrace/i.test(err.error.message)
          ? err.error.message
          : 'Không thể gia hạn thời gian giữ phòng lúc này. Vui lòng hoàn tất đặt phòng hoặc thử lại.';
        this.extendHoldError.set(serverMsg);
        if (err?.status === 409) {
          this.syncHoldStateFromServer(token);
        }
      }
    });
  }

  verifyHoldStatusOnZero(): void {
    const current = this.booking();
    if (!current?.lookupToken || this.isDestroyed || typeof this.publicBookingService.getBookingByToken !== 'function') return;
    const token = current.lookupToken;
    const gen = this.fetchGeneration;

    this.publicBookingService.getBookingByToken(token).pipe(
      take(1),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: fresh => {
        if (this.isDestroyed || gen !== this.fetchGeneration || this.booking()?.lookupToken !== token) return;
        if (fresh.status !== 'PendingPayment') {
          this.booking.set(fresh);
          this.clearTimer();
          this.stopPolling();
          this.remainingSeconds.set(0);
          this.isHoldExpired.set(fresh.status === 'Expired');
          return;
        }
        const freshExpireMs = fresh.holdExpiresAtUtc ? new Date(fresh.holdExpiresAtUtc).getTime() : NaN;
        if (Number.isFinite(freshExpireMs) && freshExpireMs > Date.now()) {
          this.booking.set(fresh);
          this.startHoldCountdown(fresh.holdExpiresAtUtc, fresh.status);
          this.startPolling(token);
        } else {
          this.booking.set({ ...fresh, status: 'Expired' });
          this.remainingSeconds.set(0);
          this.isHoldExpired.set(true);
        }
      },
      error: () => {
        // Giữ nguyên trạng thái hết hạn cục bộ
      }
    });
  }

  syncHoldStateFromServer(token: string): void {
    if (!token || this.isDestroyed || typeof this.publicBookingService.getBookingByToken !== 'function') return;
    const gen = this.fetchGeneration;
    this.publicBookingService.getBookingByToken(token).pipe(
      take(1),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: fresh => {
        if (this.isDestroyed || gen !== this.fetchGeneration || this.booking()?.lookupToken !== token) return;
        this.applyBookingDetail(fresh);
        if (fresh.status === 'PendingPayment' && fresh.holdExpiresAtUtc) {
          this.startHoldCountdown(fresh.holdExpiresAtUtc, fresh.status);
          this.startPolling(token);
        } else {
          this.clearTimer();
          this.stopPolling();
          this.remainingSeconds.set(0);
          this.isHoldExpired.set(fresh.status === 'Expired');
        }
      },
      error: () => {
        // Bỏ qua lỗi đồng bộ nền
      }
    });
  }

  private initBroadcastSync(): void {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        this.broadcastChannel = new BroadcastChannel('hotelsaas-live-notifications');
        this.broadcastChannel.onmessage = (event: MessageEvent) => {
          if (this.isDestroyed) return;
          const data = event?.data;
          const current = this.booking();
          if (!data || !current?.lookupToken) return;
          if (data.senderId === LIVE_CHANNEL_SENDER_ID) return;
          if (
            (data.action === 'extend-hold' || data.action === 'confirm' || data.action === 'reschedule') &&
            (data.lookupToken === current.lookupToken || (data.reservationId && data.reservationId === current.reservationId))
          ) {
            const now = Date.now();
            if (now - this.lastBroadcastSyncAt < 1500) return;
            this.lastBroadcastSyncAt = now;
            this.syncHoldStateFromServer(current.lookupToken);
          }
        };
      }
    } catch {
      // Bỏ qua nếu không hỗ trợ BroadcastChannel
    }
  }


  isUnpaidHold(detail?: GuestBookingDetailDto | null): boolean {
    const d = detail !== undefined ? detail : this.booking();
    return d?.status === 'PendingPayment' && (d?.paidAmount ?? 0) === 0;
  }

  canRequestCancellation(detail?: GuestBookingDetailDto | null): boolean {
    if (!detail) return false;
    if (detail.status !== 'PendingPayment' && detail.status !== 'Confirmed') return false;
    if (detail.status === 'PendingPayment' && this.isHoldExpired()) return false;
    return true;
  }

  canReschedule(detail?: GuestBookingDetailDto | null): boolean {
    if (!detail) return false;
    if (detail.status !== 'PendingPayment' && detail.status !== 'Confirmed') return false;
    if (detail.status === 'PendingPayment' && this.isHoldExpired()) return false;
    return true;
  }

  openRescheduleModal(): void {
    const detail = this.booking();
    if (!detail || !this.canReschedule(detail)) return;

    this.resetReschedulePreview();
    this.rescheduleReason = '';

    const startDate = detail.startAtUtc ? new Date(detail.startAtUtc) : null;
    const endDate = detail.endAtUtc ? new Date(detail.endAtUtc) : null;

    if (detail.rentalType === 'Hourly') {
      if (startDate && Number.isFinite(startDate.getTime())) {
        const vnParts = this.toVietnamDateAndTime(startDate);
        this.rescheduleDate = vnParts.date;
        this.rescheduleStartTime = vnParts.time;
      }
      if (startDate && endDate && Number.isFinite(startDate.getTime()) && Number.isFinite(endDate.getTime())) {
        const diffH = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 3600000));
        this.rescheduleHours = Math.min(12, diffH);
      } else {
        this.rescheduleHours = 2;
      }
    } else {
      this.rescheduleCheckInDate = detail.checkInDate || (startDate ? this.toVietnamDateAndTime(startDate).date : '');
      this.rescheduleCheckOutDate = detail.checkOutDate || (endDate ? this.toVietnamDateAndTime(endDate).date : '');
    }

    this.isRescheduleModalOpen.set(true);
  }

  closeRescheduleModal(): void {
    if (this.isRescheduling()) return;
    this.resetReschedulePreview();
    this.isRescheduleModalOpen.set(false);
  }

  resetReschedulePreview(): void {
    this.rescheduleSession++;
    this.reschedulePreview.set(null);
    this.isPreviewingReschedule.set(false);
    this.rescheduleError.set('');
  }

  isVoucherExpired(detail: GuestBookingDetailDto): boolean {
    return !!detail.promoEndsAtUtc && Date.parse(detail.promoEndsAtUtc) < Date.now();
  }

  private isCurrentSchedule(original: GuestBookingDetailDto): boolean {
    const current = this.booking();
    return !!current && this.canReschedule(current) &&
      current.lookupToken === original.lookupToken &&
      current.reservationId === original.reservationId &&
      current.status === original.status &&
      current.startAtUtc === original.startAtUtc && current.endAtUtc === original.endAtUtc &&
      current.paidAmount === original.paidAmount && current.totalAmount === original.totalAmount &&
      current.promoCode === original.promoCode && current.promoDiscountAmount === original.promoDiscountAmount;
  }

  submitReschedule(): void {
    const detail = this.booking();
    if (!detail?.lookupToken || !this.isRescheduleModalOpen() || !this.canReschedule(detail) ||
        this.isRescheduling() || this.isPreviewingReschedule()) return;
    if (typeof this.publicBookingService.rescheduleBooking !== 'function') {
      this.rescheduleError.set('Chức năng đổi lịch chưa sẵn sàng.');
      return;
    }

    const preview = this.reschedulePreview();
    if (preview) {
      if (!this.isCurrentSchedule(preview.original)) {
        this.resetReschedulePreview();
        this.rescheduleError.set('Đơn đã thay đổi. Vui lòng xem lại báo giá mới.');
        return;
      }
      this.sendReschedule(detail, {
        ...preview.request,
        previewOnly: false,
        expectedTotalAmount: preview.quote.totalAmount,
        expectedPromoDiscountAmount: preview.quote.promoDiscountAmount ?? 0
      });
      return;
    }

    let request: RescheduleGuestBookingRequest;
    const nowMs = Date.now();
    const maxFutureMs = nowMs + 365 * 24 * 60 * 60 * 1000;

    if (detail.rentalType === 'Hourly') {
      const hours = Number(this.rescheduleHours);
      if (!this.rescheduleDate || !this.rescheduleStartTime || !Number.isFinite(hours) || hours < 1) {
        this.rescheduleError.set('Vui lòng chọn ngày, giờ nhận phòng và số giờ thuê hợp lệ.');
        return;
      }
      const start = new Date(`${this.rescheduleDate}T${this.rescheduleStartTime}:00+07:00`);
      if (!Number.isFinite(start.getTime())) {
        this.rescheduleError.set('Ngày hoặc giờ nhận phòng mới không hợp lệ.');
        return;
      }
      const end = new Date(start.getTime() + hours * 3600000);
      if (start.getTime() <= nowMs) {
        this.rescheduleError.set('Thời gian nhận phòng mới phải nằm ở tương lai.');
        return;
      }
      if (start.getTime() > maxFutureMs) {
        this.rescheduleError.set('Chỉ hỗ trợ đổi lịch lưu trú trong phạm vi 365 ngày tới.');
        return;
      }
      request = {
        newStartAtUtc: start.toISOString(),
        newEndAtUtc: end.toISOString(),
        reason: this.rescheduleReason.trim() || undefined
      };
    } else {
      if (!this.rescheduleCheckInDate || !this.rescheduleCheckOutDate || this.rescheduleCheckOutDate <= this.rescheduleCheckInDate) {
        this.rescheduleError.set('Ngày trả phòng mới phải sau ngày nhận phòng mới.');
        return;
      }
      const startClock = detail.startAtUtc && Number.isFinite(new Date(detail.startAtUtc).getTime())
        ? this.toVietnamDateAndTime(new Date(detail.startAtUtc)).time
        : '14:00';
      const endClock = detail.endAtUtc && Number.isFinite(new Date(detail.endAtUtc).getTime())
        ? this.toVietnamDateAndTime(new Date(detail.endAtUtc)).time
        : '12:00';

      const start = new Date(`${this.rescheduleCheckInDate}T${startClock}:00+07:00`);
      const end = new Date(`${this.rescheduleCheckOutDate}T${endClock}:00+07:00`);
      if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
        this.rescheduleError.set('Khoảng thời gian lưu trú mới không hợp lệ.');
        return;
      }
      if (start.getTime() <= nowMs) {
        this.rescheduleError.set('Ngày nhận phòng mới phải nằm ở tương lai.');
        return;
      }
      if (start.getTime() > maxFutureMs) {
        this.rescheduleError.set('Chỉ hỗ trợ đổi lịch lưu trú trong phạm vi 365 ngày tới.');
        return;
      }

      request = {
        newStartAtUtc: start.toISOString(),
        newEndAtUtc: end.toISOString(),
        newCheckInDate: this.rescheduleCheckInDate,
        newCheckOutDate: this.rescheduleCheckOutDate,
        reason: this.rescheduleReason.trim() || undefined
      };
    }

    this.sendReschedule(detail, { ...request, previewOnly: true });
  }

  private sendReschedule(detail: GuestBookingDetailDto, request: RescheduleGuestBookingRequest): void {
    const session = ++this.rescheduleSession;
    this.isPreviewingReschedule.set(!!request.previewOnly);
    this.isRescheduling.set(!request.previewOnly);
    this.rescheduleError.set('');

    this.publicBookingService.rescheduleBooking(detail.lookupToken, request).pipe(
      take(1),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (updated) => {
        if (session !== this.rescheduleSession) return;
        this.isRescheduling.set(false);
        this.isPreviewingReschedule.set(false);
        if (this.booking()?.lookupToken !== detail.lookupToken || updated?.reservationId !== detail.reservationId ||
            (request.previewOnly && (!this.isCurrentSchedule(detail) || updated.paidAmount !== detail.paidAmount ||
              updated.status !== detail.status || !Number.isFinite(updated.totalAmount)))) {
          this.resetReschedulePreview();
          this.rescheduleError.set('Thông tin đơn đã thay đổi. Vui lòng tải lại đơn và xem lại báo giá.');
          return;
        }
        if (request.previewOnly) {
          this.reschedulePreview.set({ original: detail, quote: updated, request });
          return;
        }
        this.resetReschedulePreview();
        this.isRescheduleModalOpen.set(false);
        this.applyBookingDetail(updated);
        if (updated.status === 'PendingPayment') {
          this.loadVietQr(updated);
          if (updated.holdExpiresAtUtc) {
            this.startHoldCountdown(updated.holdExpiresAtUtc, updated.status);
          }
        }
        this.alertService.toastSuccess('Đã cập nhật lịch lưu trú mới thành công.');
      },
      error: (err) => {
        if (session !== this.rescheduleSession) return;
        this.resetReschedulePreview();
        this.isRescheduling.set(false);
        const serverMsg = typeof err?.error?.message === 'string' && !/exception|stacktrace/i.test(err.error.message)
          ? err.error.message
          : 'Không thể đổi lịch lưu trú cho khung thời gian đã chọn. Vui lòng thử lại.';
        this.rescheduleError.set(serverMsg);
      }
    });
  }

  isoToDate(iso?: string | null): Date | null {
    if (!iso) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
    if (!match) return null;
    const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isFinite(d.getTime()) ? d : null;
  }

  dateToIso(date: Date | string | null): string {
    if (!date) return '';
    if (typeof date === 'string') {
      const trimmed = date.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
      const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
      if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
      return '';
    }
    if (!Number.isFinite(date.getTime())) return '';
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  onRescheduleCheckInChange(date: Date | string | null): void {
    const iso = this.dateToIso(date);
    this.rescheduleCheckInDate = iso;
    if (iso && (!this.rescheduleCheckOutDate || this.rescheduleCheckOutDate <= iso)) {
      const d = this.isoToDate(iso);
      if (d) {
        d.setDate(d.getDate() + 1);
        this.rescheduleCheckOutDate = this.dateToIso(d);
      }
    }
  }

  formatIsoToDisplayDate(isoDate?: string | null): string {
    if (!isoDate) return 'dd/MM/yyyy';
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
    if (!match) return 'dd/MM/yyyy';
    return `${match[3]}/${match[2]}/${match[1]}`;
  }

  formatBreakdownDescription(description?: string | null): string {
    return formatBreakdownDescription(description);
  }

  private toVietnamDateAndTime(date: Date): { date: string; time: string } {
    try {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      const parts = formatter.formatToParts(date);
      const y = parts.find(p => p.type === 'year')?.value ?? '2026';
      const m = parts.find(p => p.type === 'month')?.value ?? '01';
      const d = parts.find(p => p.type === 'day')?.value ?? '01';
      const hh = parts.find(p => p.type === 'hour')?.value ?? '14';
      const mm = parts.find(p => p.type === 'minute')?.value ?? '00';
      return { date: `${y}-${m}-${d}`, time: `${hh === '24' ? '00' : hh}:${mm}` };
    } catch {
      return {
        date: date.toISOString().slice(0, 10),
        time: date.toISOString().slice(11, 16)
      };
    }
  }

  openCancelModal(): void {
    const b = this.booking();
    if (!b || !this.canRequestCancellation(b)) return;
    this.cancelRequestTime.set(new Date());
    this.isCancelModalOpen.set(true);
    this.cancelError.set('');
    this.cancelReason = '';
    this.cancelVerification = '';
    this.loadCancelPreview();
  }

  closeCancelModal(): void {
    if (this.isCancelling()) return;
    this.isCancelModalOpen.set(false);
  }

  loadCancelPreview(): void {
    const b = this.booking();
    if (!b?.lookupToken) return;

    this.isLoadingCancelPreview.set(true);
    this.cancelPreviewError.set('');
    this.cancelPreview.set(null);

    this.publicBookingService.getCancellationPreview(b.lookupToken).pipe(
      take(1),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: preview => {
        this.isLoadingCancelPreview.set(false);
        this.cancelPreview.set(preview);
      },
      error: err => {
        this.isLoadingCancelPreview.set(false);
        const serverMsg = typeof err?.error?.message === 'string' && !/failed|exception|stacktrace/i.test(err.error.message)
          ? err.error.message
          : 'Không thể tải chính sách hủy đặt phòng vào lúc này. Vui lòng thử lại.';
        this.cancelPreviewError.set(serverMsg);
      }
    });
  }

  confirmCancellation(): void {
    const b = this.booking();
    const prev = this.cancelPreview();
    if (!b?.lookupToken || !prev?.canCancel || this.isCancelling()) return;

    if (b.status === 'PendingPayment' && this.isHoldExpired()) {
      this.cancelError.set('Thời gian giữ phòng đã hết hạn. Lượt giữ phòng đã tự động được giải phóng.');
      return;
    }

    this.isCancelling.set(true);
    this.cancelError.set('');

    const isHold = this.isUnpaidHold(b);

    const request: CancelGuestBookingRequest = {
      reason: this.cancelReason.trim() || undefined,
      verificationEmailOrPhone: this.cancelVerification.trim() || undefined,
      idempotencyKey: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : ('cancel-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9))
    };

    this.publicBookingService.cancelBooking(b.lookupToken, request).pipe(
      take(1),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: updated => {
        this.isCancelling.set(false);
        this.isCancelModalOpen.set(false);
        this.booking.set(updated);
        this.clearTimer();
        this.stopPolling();

        if (isHold) {
          this.alertService.toastSuccess('Lượt giữ phòng đã được hủy thành công.');
        } else {
          const refAmount = updated.refundableAmount ?? prev.refundableAmount ?? 0;
          if (refAmount > 0) {
            const formattedAmount = this.vndCurrency.transform(refAmount);
            this.alertService.toastSuccess(
              `Đặt phòng đã được hủy thành công. Khoản tiền hoàn dự kiến ${formattedAmount} đã được ghi nhận và đang chờ khách sạn đối soát, xử lý theo phương thức hoàn tiền được xác nhận (chưa chi trả thực tế).`
            );
          } else {
            this.alertService.toastSuccess('Đặt phòng đã được hủy thành công.');
          }
        }
      },
      error: err => {
        this.isCancelling.set(false);
        let errorMsg = 'Không thể hủy đặt phòng lúc này. Vui lòng liên hệ trực tiếp khách sạn.';
        if (err?.status === 400 && typeof err?.error?.message === 'string') {
          errorMsg = err.error.message;
        } else if (err?.status === 401 || err?.status === 403) {
          errorMsg = 'Thông tin xác nhận email hoặc số điện thoại không trùng khớp với hồ sơ đặt phòng.';
        } else if (err?.status === 409) {
          errorMsg = 'Trạng thái đơn đặt phòng đã thay đổi trên hệ thống. Vui lòng kiểm tra lại.';
          this.syncHoldStateFromServer(b.lookupToken);
        } else if (typeof err?.error?.message === 'string' && !/failed|exception|stacktrace/i.test(err.error.message)) {
          errorMsg = err.error.message;
        }
        this.cancelError.set(errorMsg);
      }
    });
  }

  formatVietnamFullDateTime(utcStr?: string): string {
    if (!utcStr) return '';
    const d = new Date(utcStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  formatTimelineDateTime(dateOrUtcStr?: string | Date | null): string {
    if (!dateOrUtcStr) return '';
    const d = typeof dateOrUtcStr === 'string' ? new Date(dateOrUtcStr) : dateOrUtcStr;
    if (isNaN(d.getTime())) return '';
    try {
      const formatter = new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      const parts = formatter.formatToParts(d);
      const day = parts.find(p => p.type === 'day')?.value ?? '';
      const month = parts.find(p => p.type === 'month')?.value ?? '';
      const year = parts.find(p => p.type === 'year')?.value ?? '';
      const hour = parts.find(p => p.type === 'hour')?.value ?? '00';
      const minute = parts.find(p => p.type === 'minute')?.value ?? '00';
      return `${day}/${month}/${year} — ${hour}:${minute}`;
    } catch {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} — ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
  }

  getCancellationFeePercent(prev?: GuestCancellationPreviewDto | null): number {
    if (!prev || !prev.totalAmount || prev.totalAmount <= 0) return 30;
    return Math.round((prev.cancellationFee / prev.totalAmount) * 100);
  }

  getCancellationTimelineMessage(prev: GuestCancellationPreviewDto): string {
    if (this.isUnpaidHold()) {
      return 'Lượt giữ phòng chưa phát sinh thanh toán — Miễn phí hủy 100%.';
    }

    const hours = prev.hoursUntilCheckIn;
    const penaltyPercent = this.getCancellationFeePercent(prev);

    if (hours > 0) {
      if (prev.isFreeCancellation) {
        return `Còn ${hours} giờ trước nhận phòng — Miễn phí hủy 100%.`;
      }
      return `Còn ${hours} giờ trước nhận phòng — Áp dụng phí hủy ${penaltyPercent}%.`;
    } else {
      return `Đã đến hoặc qua thời điểm nhận phòng — Áp dụng phí hủy ${penaltyPercent}%.`;
    }
  }

  copyEmailSearchPhrase(): void {
    const phrase = 'Xác nhận đặt phòng LuxeStay';
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(phrase).then(() => {
        if (this.isDestroyed) return;
        this.isEmailPhraseCopied.set(true);
        this.alertService.toastSuccess('Đã sao chép cụm từ tìm email.');
        setTimeout(() => {
          if (!this.isDestroyed) {
            this.isEmailPhraseCopied.set(false);
          }
        }, 2000);
      }).catch(() => {
        if (this.isDestroyed) return;
        this.alertService.toastWarning('Không thể tự động sao chép. Vui lòng tìm kiếm: Xác nhận đặt phòng LuxeStay');
      });
    } else {
      this.alertService.toastWarning('Vui lòng tìm kiếm trong hộp thư: Xác nhận đặt phòng LuxeStay');
    }
  }

  openAiConcierge(): void {
    if (typeof document === 'undefined') return;
    const headerTrigger = document.querySelector<HTMLButtonElement>('[data-testid="header-ai-concierge-btn"]');
    if (headerTrigger) {
      headerTrigger.click();
      return;
    }
    const fabTrigger = document.querySelector<HTMLButtonElement>('[data-testid="ai-fab"]');
    fabTrigger?.click();
  }

  getCancellationTimelineFormattedHtml(prev: GuestCancellationPreviewDto): string {
    if (this.isUnpaidHold()) {
      return 'Lượt giữ phòng chưa phát sinh thanh toán — <strong class="font-bold text-[var(--status-success-fg)]">Miễn phí hủy 100%</strong>.';
    }

    const hours = prev.hoursUntilCheckIn;
    const penaltyPercent = this.getCancellationFeePercent(prev);

    if (hours > 0) {
      if (prev.isFreeCancellation) {
        return `Còn <strong class="font-bold underline decoration-[var(--brand-primary)] underline-offset-2">${hours} giờ trước nhận phòng</strong> — Áp dụng <strong class="font-bold text-[var(--status-success-fg)]">Miễn phí hủy 100%</strong>.`;
      }
      return `Còn <strong class="font-bold text-[var(--status-danger-fg)] underline decoration-[var(--status-danger-border)] underline-offset-2">${hours} giờ trước nhận phòng</strong> — Áp dụng <strong class="font-bold text-[var(--status-danger-fg)] bg-[var(--status-danger-bg)] px-1.5 py-0.5 rounded border border-[var(--status-danger-border)]">phí hủy ${penaltyPercent}%</strong>.`;
    } else {
      return `<strong class="font-bold text-[var(--status-danger-fg)]">Đã qua thời điểm nhận phòng</strong> — Áp dụng <strong class="font-bold text-[var(--status-danger-fg)] bg-[var(--status-danger-bg)] px-1.5 py-0.5 rounded border border-[var(--status-danger-border)]">phí hủy ${penaltyPercent}%</strong>.`;
    }
  }

  formatPolicyDescription(text?: string | null): string {
    if (!text) return '';
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    let res = escaped;
    // 1. Mức phí phạt (in đậm có nền nhẹ và viền)
    res = res.replace(
      /(phí phạt 30% tổng giá trị đơn đặt phòng|phí phạt \d+%|phí hủy \d+%|phí hủy [\d.,]+\s*₫?)/gi,
      '<strong class="font-bold text-[var(--status-danger-fg)] bg-[var(--status-danger-bg)] px-1.5 py-0.5 rounded border border-[var(--status-danger-border)]">$1</strong>'
    );
    // 2. Thời điểm bị tính phí (in đậm và gạch chân màu amber)
    res = res.replace(
      /(trong vòng \d+\s*(?:giờ|h)(?:\s*trước giờ nhận phòng)?)/gi,
      '<strong class="font-bold text-[var(--text-primary)] underline decoration-amber-400 underline-offset-2">$1</strong>'
    );
    // 3. Thời hạn hủy miễn phí (in đậm và gạch chân màu xanh)
    res = res.replace(
      /(trước (?:ngày|giờ) nhận phòng ít nhất \d+\s*(?:giờ|h)|trước \d+\s*(?:giờ|h) nhận phòng)/gi,
      '<strong class="font-bold text-[var(--text-primary)] underline decoration-blue-400 underline-offset-2">$1</strong>'
    );
    return res;
  }

  getPolicyDescriptionParts(text?: string | null): PolicyTextPart[] {
    if (!text) return [];
    const combinedPattern =
      /(phí phạt 30% tổng giá trị đơn đặt phòng|phí phạt \d+%|phí hủy \d+%|phí hủy [\d.,]+\s*₫?|trong vòng \d+\s*(?:giờ|h)(?:\s*trước giờ nhận phòng)?|trước (?:ngày|giờ) nhận phòng ít nhất \d+\s*(?:giờ|h)|trước \d+\s*(?:giờ|h) nhận phòng)/gi;
    const parts: PolicyTextPart[] = [];
    let lastIndex = 0;

    for (const match of text.matchAll(combinedPattern)) {
      const idx = match.index ?? 0;
      if (idx > lastIndex) {
        parts.push({ text: text.slice(lastIndex, idx), variant: 'plain' });
      }
      const matchedText = match[0];
      let variant: PolicyTextPart['variant'] = 'free';
      if (/^phí/i.test(matchedText)) {
        variant = 'penalty';
      } else if (/^trong vòng/i.test(matchedText)) {
        variant = 'window';
      }
      parts.push({ text: matchedText, variant });
      lastIndex = idx + matchedText.length;
    }

    if (lastIndex < text.length) {
      parts.push({ text: text.slice(lastIndex), variant: 'plain' });
    }
    return parts;
  }

  ngOnDestroy(): void {
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.close();
      } catch {
        // ignore
      }
      this.broadcastChannel = undefined;
    }
    this.isDestroyed = true;
    this.copyTokenSessionId++;
    this.copyCodeSessionId++;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    this.clearTimer();
    this.stopPolling();
    if (this.copyTimeout) {
      clearTimeout(this.copyTimeout);
      this.copyTimeout = undefined;
    }
    if (this.copyCodeTimeout) {
      clearTimeout(this.copyCodeTimeout);
      this.copyCodeTimeout = undefined;
    }
  }
}

export { BookingStatusPage as BookingStatusPageComponent };
