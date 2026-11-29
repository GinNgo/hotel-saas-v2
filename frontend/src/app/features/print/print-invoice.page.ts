import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { PrintDocumentsService } from '../../core/services/print-documents.service';
import { TokenStorageService } from '../../core/services/token-storage.service';
import { PrintInvoiceDto } from '../../core/models/print-document.model';
import {
  InvoicePrintSheetComponent,
  PrintableInvoiceView
} from '../../shared/components/invoice-print-sheet/invoice-print-sheet.component';

@Component({
  selector: 'app-print-invoice-page',
  standalone: true,
  imports: [CommonModule, RouterModule, InvoicePrintSheetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-slate-100 p-4 sm:p-8 print:p-0 print:bg-white text-slate-800 font-sans">
      <!-- Action Toolbar (Hidden during print) -->
      <div class="max-w-4xl mx-auto mb-6 flex items-center justify-between print:hidden">
        <a
          [routerLink]="backRoute"
          data-testid="print-invoice-back-link"
          class="inline-flex items-center gap-2 min-h-11 text-sm font-medium text-slate-600 hover:text-slate-900 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-2xs"
        >
          <i class="pi pi-arrow-left" aria-hidden="true"></i> Quay lại
        </a>

        <div class="flex items-center gap-3">
          <button
            type="button"
            (click)="windowPrint()"
            class="inline-flex items-center gap-2 min-h-11 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm cursor-pointer"
          >
            <i class="pi pi-print" aria-hidden="true"></i> In Hóa Đơn (Ctrl + P)
          </button>
        </div>
      </div>

      <!-- Printable Invoice Sheet -->
      @if (invoice(); as inv) {
        <div class="max-w-4xl mx-auto print:max-w-none">
          <app-invoice-print-sheet [invoice]="inv" />
        </div>
      } @else if (isLoading()) {
        <div class="max-w-4xl mx-auto bg-white rounded-2xl p-12 text-center text-slate-500">
          <i class="pi pi-spin pi-spinner text-3xl mb-3 text-indigo-600"></i>
          <div>Đang khởi tạo phiếu in hóa đơn điện tử...</div>
        </div>
      } @else {
        <div class="max-w-4xl mx-auto bg-white rounded-2xl p-12 text-center text-rose-500">
          <i class="pi pi-exclamation-triangle text-3xl mb-3"></i>
          <div>Không tìm thấy hóa đơn hoặc mã đặt phòng không hợp lệ.</div>
        </div>
      }
    </div>
  `,
  styles: [`
    @media print {
      body {
        background: white !important;
        color: black !important;
      }
      .print\\:hidden {
        display: none !important;
      }
    }
  `]
})
export class PrintInvoicePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly printService = inject(PrintDocumentsService);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly invoice = signal<PrintableInvoiceView | null>(null);
  readonly isLoading = signal(true);

  get backRoute(): string {
    if (this.tokenStorage.isTokenExpired()) {
      return '/booking/lookup';
    }
    const decoded = this.tokenStorage.getDecodedToken();
    if (!decoded) {
      return '/booking/lookup';
    }
    if (decoded.globalRole === 'Customer' || decoded.globalRole === 'Guest') {
      return '/booking/profile';
    }
    return '/reservations';
  }

  ngOnInit(): void {
    const reservationId = this.route.snapshot.paramMap.get('id');
    const code = this.route.snapshot.queryParamMap?.get('code') ?? undefined;
    if (reservationId) {
      const request$ = code
        ? this.printService.getInvoice(reservationId, code)
        : this.printService.getInvoice(reservationId);
      request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: data => {
          this.invoice.set(data);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
    } else {
      this.isLoading.set(false);
    }
  }

  isPaidInFull(inv: PrintInvoiceDto): boolean {
    return inv.remainingAmount <= 0;
  }

  getStatusLabel(status?: string | null): string {
    switch ((status || '').toLowerCase()) {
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

  getRentalTypeLabel(rentalType?: string | null): string {
    switch ((rentalType || '').toLowerCase()) {
      case 'overnight': return 'Qua đêm';
      case 'daily': return 'Theo ngày';
      case 'hourly': return 'Theo giờ';
      default: return rentalType || 'Lưu trú';
    }
  }

  windowPrint(): void {
    window.print();
  }
}
