import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PrintInvoiceDto } from '../../../core/models/print-document.model';
import { BusinessDatePipe } from '../../pipes/business-date.pipe';
import { VndCurrencyPipe } from '../../pipes/vnd-currency.pipe';

/** View model for printable invoice sheets with optional fee/discount breakdowns. */
export type PrintableInvoiceView = PrintInvoiceDto;

/**
 * Reusable A4 printable electronic invoice & VietQR folio sheet used by both
 * standalone `/print/invoice/:id` and the global in-app Print Preview Modal.
 */
@Component({
  selector: 'app-invoice-print-sheet',
  standalone: true,
  imports: [CommonModule, BusinessDatePipe, VndCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (invoice(); as inv) {
      <div class="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 sm:p-10 print:shadow-none print:border-none print:p-0 text-slate-800 font-sans">
        <!-- Header Hotel Info -->
        <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6 pb-6 border-b-2 border-slate-900">
          <div class="space-y-1">
            <div class="flex items-center gap-3">
              @if (inv.logoUrl) {
                <img [src]="inv.logoUrl" alt="Hotel Logo" width="48" height="48" class="h-12 w-auto object-contain rounded-lg border border-slate-200" />
              }
              <div>
                <h1 class="text-xl sm:text-2xl font-black text-slate-900 tracking-tight uppercase">
                  {{ inv.headerCompanyName }}
                </h1>
                <p class="text-xs text-slate-500 font-medium">Hệ thống khách sạn &amp; nghỉ dưỡng cao cấp</p>
              </div>
            </div>
            <div class="text-xs text-slate-600 pt-2 space-y-0.5">
              @if (inv.headerAddress) {
                <div><span class="font-semibold text-slate-700">Địa chỉ:</span> {{ inv.headerAddress }}</div>
              }
              <div class="flex flex-wrap gap-4">
                @if (inv.taxNumber) {
                  <span><span class="font-semibold text-slate-700">Mã số thuế:</span> {{ inv.taxNumber }}</span>
                }
                @if (inv.hotline) {
                  <span><span class="font-semibold text-slate-700">Hotline:</span> {{ inv.hotline }}</span>
                }
              </div>
            </div>
          </div>

          <!-- Invoice Code & Date -->
          <div class="sm:text-right space-y-1 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
            <div class="inline-block px-3 py-1 rounded-lg bg-slate-900 text-white font-mono font-bold text-sm tracking-wider uppercase">
              HÓA ĐƠN DỊCH VỤ
            </div>
            <div class="text-xs text-slate-500 font-mono mt-1">Số: <span class="font-bold text-slate-900">{{ inv.invoiceNumber }}</span></div>
            <div class="text-xs text-slate-500 font-mono">Mã đặt phòng: <span class="font-semibold text-slate-800">{{ inv.confirmationCode }}</span></div>
            <div class="text-xs text-slate-500">Ngày in: <span class="font-semibold text-slate-700 tabular-nums">{{ inv.issuedDate | businessDate }}</span></div>
            @if (inv.remainingAmount <= 0) {
              <div class="text-xs text-[var(--status-success-fg)] font-semibold flex sm:justify-end items-center gap-1">
                <i class="pi pi-check-circle text-xs" aria-hidden="true"></i> {{ getStatusLabel(inv.status) }} ({{ getPaymentMethodLabel(inv.paymentMethod) }})
              </div>
            } @else {
              <div class="text-xs text-[var(--status-warning-fg)] font-semibold flex sm:justify-end items-center gap-1">
                <i class="pi pi-clock text-xs" aria-hidden="true"></i> {{ getStatusLabel(inv.status) }} — Còn lại: <span class="tabular-nums">{{ inv.remainingAmount | vndCurrency }}</span>
              </div>
            }
          </div>
        </div>

        <!-- Customer & Stay Info -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-b border-slate-200 text-xs">
          <div class="space-y-1.5 p-3 rounded-xl bg-slate-50/70 border border-slate-100">
            <div class="font-bold text-slate-900 uppercase tracking-wider text-xs mb-1">Thông tin Khách hàng</div>
            <div><span class="text-slate-500">Họ và tên:</span> <span class="font-bold text-slate-900 text-sm ml-1">{{ inv.guestName }}</span></div>
            <div><span class="text-slate-500">Số điện thoại:</span> <span class="font-semibold text-slate-800 ml-1">{{ inv.guestPhone || '—' }}</span></div>
            @if (inv.guestEmail) {
              <div><span class="text-slate-500">Email:</span> <span class="font-semibold text-slate-800 ml-1"><span class="[overflow-wrap:anywhere]">{{ inv.guestEmail }}</span></span></div>
            }
            <div><span class="text-slate-500">Cơ sở chi nhánh:</span> <span class="font-semibold text-slate-800 ml-1">{{ inv.propertyName || inv.headerCompanyName }}</span></div>
          </div>

          <div class="space-y-1.5 p-3 rounded-xl bg-slate-50/70 border border-slate-100">
            <div class="font-bold text-slate-900 uppercase tracking-wider text-xs mb-1">Thông tin Phòng lưu trú</div>
            <div class="flex flex-wrap justify-between gap-x-3 gap-y-1">
              <div><span class="text-slate-500">Số phòng:</span> <span class="font-extrabold text-[var(--brand-primary)] text-sm ml-1">{{ inv.roomNumber || '—' }}</span></div>
              <div><span class="text-slate-500">Hạng:</span> <span class="font-semibold text-slate-800 ml-1">{{ inv.roomTypeName || '—' }}</span></div>
            </div>
            <div><span class="text-slate-500">Thời gian ở:</span> <span class="font-semibold text-slate-800 ml-1 tabular-nums">{{ inv.checkInDate | businessDate }} — {{ inv.checkOutDate | businessDate }}</span></div>
            <div><span class="text-slate-500">Chế độ thuê / Số khách:</span> <span class="font-semibold text-slate-800 ml-1">{{ getRentalTypeLabel(inv.rentalType) }} ({{ inv.numberOfGuests }} khách)</span></div>
          </div>
        </div>

        <!-- Charges Breakdown Table -->
        <div class="py-6">
          <div class="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Chi tiết tiền phòng &amp; dịch vụ</div>
          <div class="max-w-full overflow-x-auto print:overflow-visible focus-visible:outline-2" role="region" aria-label="Chi tiết tiền phòng và dịch vụ" tabindex="0">
            <table class="w-full min-w-[32rem] print:min-w-0 text-xs text-left border border-slate-200 rounded-xl overflow-hidden">
              <thead class="bg-slate-100 text-slate-700 font-bold uppercase text-xs">
                <tr>
                  <th class="py-2.5 px-3">STT</th>
                  <th class="py-2.5 px-3">Nội dung thanh toán</th>
                  <th class="py-2.5 px-3 text-center">Số lượng</th>
                  <th class="py-2.5 px-3 text-right">Đơn giá</th>
                  <th class="py-2.5 px-3 text-right">Thành tiền (VND)</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (item of inv.items; track $index) {
                  <tr>
                    <td class="py-2.5 px-3 text-slate-500 text-center">{{ $index + 1 }}</td>
                    <td class="py-2.5 px-3">
                      <div class="font-semibold text-slate-900">{{ item.description }}</div>
                    </td>
                    <td class="py-2.5 px-3 text-center tabular-nums">{{ item.quantity }}</td>
                    <td class="py-2.5 px-3 text-right tabular-nums">{{ item.unitPrice | vndCurrency }}</td>
                    <td class="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">{{ item.amount | vndCurrency }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Totals and VietQR Section -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 pb-6 border-b border-slate-200">
          <!-- Left: VietQR Instant Transfer -->
          <div class="flex items-start gap-4 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
            @if (inv.remainingAmount <= 0) {
              <div class="text-xs space-y-1 text-[var(--status-success-fg)]">
                <div class="font-bold flex items-center gap-1.5">
                  <i class="pi pi-check-circle" aria-hidden="true"></i> Đã hoàn tất thanh toán
                </div>
                <div class="text-slate-600">Toàn bộ công nợ cho hóa đơn {{ inv.invoiceNumber }} đã được thanh toán đầy đủ.</div>
              </div>
            } @else if (inv.bankAccountNumber) {
              @if (inv.vietQrImageUrl && inv.showVietQrCode) {
                <img [src]="inv.vietQrImageUrl" alt="VietQR" width="112" height="112" loading="lazy" class="w-28 h-28 object-contain rounded-lg border border-slate-200 bg-white p-1" />
              }
              <div class="text-xs space-y-1">
                <div class="font-bold text-slate-900 flex items-center gap-1.5">
                  <i class="pi pi-qrcode text-[var(--brand-primary)]" aria-hidden="true"></i> Thanh toán VietQR 24/7
                </div>
                <div class="text-slate-600">Ngân hàng: <strong class="text-slate-900">{{ inv.bankName }}</strong></div>
                <div class="text-slate-600">STK: <strong class="text-[var(--brand-primary)] font-mono">{{ inv.bankAccountNumber }}</strong></div>
                @if (inv.bankAccountHolder) {
                  <div class="text-slate-600">Chủ TK: <strong class="text-slate-900">{{ inv.bankAccountHolder }}</strong></div>
                }
                <div class="text-xs text-slate-500 pt-1">Quét mã bằng app ngân hàng bất kỳ để thanh toán phần còn lại.</div>
              </div>
            } @else {
              <div class="text-xs space-y-1 text-slate-600">
                <div class="font-bold text-slate-800 flex items-center gap-1.5">
                  <i class="pi pi-info-circle text-amber-600" aria-hidden="true"></i> Chưa cấu hình tài khoản VietQR
                </div>
                <div>Cơ sở chưa cấu hình tài khoản ngân hàng nhận chuyển khoản. Vui lòng thanh toán tại quầy lễ tân.</div>
              </div>
            }
          </div>

          <!-- Right: Subtotal, VAT, Grand Total -->
          <div class="space-y-2 text-xs">
            <div class="flex flex-wrap justify-between gap-x-3 gap-y-1 py-1 text-slate-600">
              <span>Tiền phòng &amp; Dịch vụ (trước thuế):</span>
              <span class="font-semibold text-slate-800 tabular-nums whitespace-nowrap">{{ inv.subTotal | vndCurrency }}</span>
            </div>
            <div class="flex flex-wrap justify-between gap-x-3 gap-y-1 py-1 text-slate-600 border-t border-slate-100">
              <span>Thuế GTGT (VAT {{ inv.vatRate }}%):</span>
              <span class="font-semibold text-slate-800 tabular-nums whitespace-nowrap">{{ inv.vatAmount | vndCurrency }}</span>
            </div>
            @if ((inv.serviceFeeAmount ?? 0) > 0) {
              <div class="flex flex-wrap justify-between gap-x-3 gap-y-1 py-1 text-slate-600 border-t border-slate-100" data-testid="invoice-service-fee-row">
                <span>Phí dịch vụ:</span>
                <span class="font-semibold text-slate-800 tabular-nums whitespace-nowrap">{{ inv.serviceFeeAmount | vndCurrency }}</span>
              </div>
            }
            @if ((inv.promoDiscountAmount ?? 0) > 0) {
              <div class="flex flex-wrap justify-between gap-2 py-1 text-[var(--status-success-fg)] border-t border-slate-100" data-testid="invoice-promo-row">
                <span class="break-all">Voucher {{ inv.promoCode }}</span>
                <span class="font-semibold whitespace-nowrap tabular-nums">-{{ inv.promoDiscountAmount | vndCurrency }}</span>
              </div>
            }
            @if ((inv.pointsDiscountAmount ?? 0) > 0) {
              <div class="flex flex-wrap justify-between gap-2 py-1 text-[var(--status-success-fg)] border-t border-slate-100" data-testid="invoice-points-row">
                <span>Đổi {{ inv.pointsUsed || '' }} điểm thưởng</span>
                <span class="font-semibold whitespace-nowrap tabular-nums">-{{ inv.pointsDiscountAmount | vndCurrency }}</span>
              </div>
            }
            @if ((inv.otherDiscountAmount ?? 0) > 0) {
              <div class="flex flex-wrap justify-between gap-2 py-1 text-[var(--status-success-fg)] border-t border-slate-100" data-testid="invoice-other-discount-row">
                <span>Giảm giá khác</span>
                <span class="font-semibold whitespace-nowrap tabular-nums">-{{ inv.otherDiscountAmount | vndCurrency }}</span>
              </div>
            } @else if (!inv.promoDiscountAmount && !inv.pointsDiscountAmount && (inv.discountAmount ?? 0) > 0) {
              <div class="flex flex-wrap justify-between py-1 text-[var(--status-success-fg)] border-t border-slate-100" data-testid="invoice-discount-row">
                <span>Giảm giá / Điểm thưởng:</span>
                <span class="font-semibold text-[var(--status-success-fg)] tabular-nums whitespace-nowrap">-{{ inv.discountAmount | vndCurrency }}</span>
              </div>
            }
            <div class="flex flex-wrap justify-between gap-x-3 gap-y-1 py-2 text-sm border-t-2 border-slate-900 font-black">
              <span class="text-slate-900 uppercase">TỔNG THANH TOÁN:</span>
              <span class="text-[var(--brand-primary)] text-base tabular-nums whitespace-nowrap">{{ inv.totalAmount | vndCurrency }}</span>
            </div>
            <div class="flex flex-wrap justify-between gap-x-3 gap-y-1 py-1 text-slate-600">
              <span>Đã thanh toán:</span>
              <span class="font-bold text-[var(--status-success-fg)] tabular-nums whitespace-nowrap">{{ inv.paidAmount | vndCurrency }}</span>
            </div>
            @if (inv.remainingAmount > 0) {
              <div class="flex flex-wrap justify-between gap-x-3 gap-y-1 py-1 text-[var(--status-danger-fg)] font-bold">
                <span>Còn lại cần thanh toán:</span>
                <span class="tabular-nums whitespace-nowrap">{{ inv.remainingAmount | vndCurrency }}</span>
              </div>
            }
          </div>
        </div>

        <!-- Policies and Footer Note -->
        <div class="pt-4 pb-8 border-b border-slate-200 text-xs text-slate-500 space-y-1">
          @if (inv.checkInPolicyText) {
            <div><strong class="text-slate-700">Quy định cơ sở:</strong> {{ inv.checkInPolicyText }}</div>
          }
          @if (inv.footerNote) {
            <div class="italic">{{ inv.footerNote }}</div>
          }
        </div>

        <!-- Signatures Section -->
        <div class="grid grid-cols-2 gap-8 pt-8 text-center text-xs">
          <div>
            <div class="font-bold text-slate-900 uppercase tracking-wider">Khách Hàng</div>
            <div class="text-xs text-slate-500 italic">(Ký và ghi rõ họ tên)</div>
            <div class="h-20"></div>
            <div class="font-semibold text-slate-800">{{ inv.guestName }}</div>
          </div>

          <div>
            <div class="font-bold text-slate-900 uppercase tracking-wider">Đại Diện Khách Sạn</div>
            <div class="text-xs text-slate-500 italic">(Ký xác nhận &amp; đóng dấu)</div>
            <div class="h-20 flex items-center justify-center">
              @if (inv.remainingAmount <= 0) {
                <div class="border-2 border-dashed border-[var(--status-success-border)] rounded-full px-4 py-1 text-[var(--status-success-fg)] font-bold uppercase text-xs rotate-[-5deg]">
                  ĐÃ XÁC NHẬN THANH TOÁN
                </div>
              } @else {
                <div class="border border-dashed border-[var(--status-warning-border)] rounded-full px-4 py-1 text-[var(--status-warning-fg)] font-semibold uppercase text-xs">
                  CHỜ THANH TOÁN ĐỦ
                </div>
              }
            </div>
            <div class="font-semibold text-slate-800">Bộ phận Thu Ngân / Lễ Tân</div>
          </div>
        </div>
      </div>
    }
  `
})
export class InvoicePrintSheetComponent {
  /** Normalized printable invoice payload rendered onto the A4 sheet. */
  readonly invoice = input.required<PrintableInvoiceView>();

  /** Maps backend payment status token to a Vietnamese label. */
  getStatusLabel(status?: string | null): string {
    switch ((status || '').toLowerCase()) {
      case 'confirmed': return 'Đã xác nhận';
      case 'paid': return 'Đã thanh toán';
      case 'partiallypaid': return 'Thanh toán một phần';
      case 'pending':
      case 'pendingpayment':
      case 'unpaid': return 'Chờ thanh toán';
      case 'refunded': return 'Đã hoàn tiền';
      case 'cancelled': return 'Đã hủy';
      default: return status || 'Đang xử lý';
    }
  }

  /** Maps payment method token to a Vietnamese label. */
  getPaymentMethodLabel(method?: string | null): string {
    switch ((method || '').toLowerCase()) {
      case 'cash': return 'Tiền mặt';
      case 'banktransfer':
      case 'transfer': return 'Chuyển khoản / QR';
      case 'creditcard':
      case 'card': return 'Thẻ tín dụng';
      case 'vnpay': return 'VNPay';
      case 'pending': return 'Chưa thu';
      default: return method || 'Khác';
    }
  }

  /** Maps rental stay type to a Vietnamese label. */
  getRentalTypeLabel(rentalType?: string | null): string {
    switch ((rentalType || '').toLowerCase()) {
      case 'overnight': return 'Qua đêm';
      case 'daily': return 'Theo ngày';
      case 'hourly': return 'Theo giờ';
      default: return rentalType || 'Lưu trú';
    }
  }
}
