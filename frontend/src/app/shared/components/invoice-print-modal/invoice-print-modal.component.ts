import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  HostListener,
  inject,
  signal,
  untracked
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AlertService } from '../../../core/services/alert.service';
import { InvoicePrintModalService } from '../../../core/services/invoice-print-modal.service';
import { InvoiceService } from '../../../core/services/invoice.service';
import { PrintDocumentsService } from '../../../core/services/print-documents.service';
import {
  InvoicePrintSheetComponent,
  PrintableInvoiceView
} from '../invoice-print-sheet/invoice-print-sheet.component';

/**
 * Global in-app A4 Invoice Preview Modal supporting direct browser printing
 * (`printing-invoice-modal` print isolation), PDF export, and invoice email delivery.
 */
@Component({
  selector: 'app-invoice-print-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, InvoicePrintSheetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (modalService.isOpen()) {
      <div
        id="invoice-print-modal-backdrop"
        class="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6"
        (click)="close()"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="invoice-print-modal-title"
          class="w-full max-w-4xl max-h-[92vh] bg-slate-100 rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
          (click)="$event.stopPropagation()"
        >
          <!-- Modal Action Chrome (Hidden during window.print()) -->
          <div class="invoice-modal-chrome px-4 sm:px-6 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                <i class="pi pi-receipt text-base" aria-hidden="true"></i>
              </div>
              <div class="min-w-0">
                <h2 id="invoice-print-modal-title" class="text-sm sm:text-base font-bold text-slate-900 truncate">
                  Xem trước &amp; In Hóa đơn {{ invoice()?.invoiceNumber ?? '' }}
                </h2>
                <p class="text-[11px] text-slate-500 truncate">
                  Kiểm tra thông tin trước khi in A4, tải PDF hoặc gửi email cho khách
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="modal-toggle-email-btn"
                [disabled]="!invoice() || isLoading()"
                (click)="toggleEmailComposer()"
                class="min-h-10 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <i class="pi pi-envelope text-xs text-indigo-600" aria-hidden="true"></i>
                <span>Gửi Email</span>
              </button>

              <button
                type="button"
                data-testid="modal-download-pdf-btn"
                [disabled]="!invoice() || isDownloadingPdf()"
                (click)="downloadPdf()"
                class="min-h-10 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                @if (isDownloadingPdf()) {
                  <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                } @else {
                  <i class="pi pi-file-pdf text-xs" aria-hidden="true"></i>
                }
                <span>Tải PDF</span>
              </button>

              <button
                type="button"
                data-testid="modal-print-invoice-btn"
                [disabled]="!invoice() || isLoading()"
                (click)="printInvoice()"
                class="min-h-10 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <i class="pi pi-print text-xs" aria-hidden="true"></i>
                <span>In hóa đơn</span>
              </button>

              <button
                type="button"
                (click)="close()"
                aria-label="Đóng xem trước hóa đơn"
                class="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
              >
                <i class="pi pi-times text-xs" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <!-- Inline Send Email Form -->
          @if (emailBarOpen()) {
            <form
              (ngSubmit)="sendEmail()"
              class="invoice-modal-chrome px-4 sm:px-6 py-3 bg-indigo-50/70 border-b border-indigo-200/80 flex flex-wrap items-center gap-2.5 shrink-0"
            >
              <label for="invoice-modal-email-input" class="text-xs font-bold text-indigo-900">
                Email nhận hóa đơn (kèm PDF):
              </label>
              <input
                id="invoice-modal-email-input"
                type="email"
                name="recipientEmail"
                [ngModel]="recipientEmail()"
                (ngModelChange)="recipientEmail.set($event); emailError.set(null)"
                placeholder="khachhang@congty.vn"
                class="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                data-testid="modal-send-email-submit"
                [disabled]="isSendingEmail()"
                class="min-h-9 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                @if (isSendingEmail()) {
                  <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                  <span>Đang gửi...</span>
                } @else {
                  <i class="pi pi-send text-xs" aria-hidden="true"></i>
                  <span>Xác nhận gửi</span>
                }
              </button>
              @if (emailError()) {
                <span role="alert" class="w-full text-[11px] font-semibold text-rose-700">
                  {{ emailError() }}
                </span>
              }
            </form>
          }

          <!-- Printable Content Scroll Container -->
          <div id="invoice-print-modal-body" class="flex-1 overflow-y-auto p-4 sm:p-6">
            @if (isLoading()) {
              <div class="bg-white rounded-2xl p-12 text-center text-slate-500 space-y-2">
                <i class="pi pi-spin pi-spinner text-3xl text-indigo-600" aria-hidden="true"></i>
                <div class="text-xs font-medium">Đang tải bản xem trước hóa đơn A4...</div>
              </div>
            } @else if (loadError(); as err) {
              <div role="alert" class="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3">
                <i class="pi pi-exclamation-triangle text-3xl text-rose-500" aria-hidden="true"></i>
                <div class="text-sm font-semibold text-rose-700">{{ err }}</div>
                <button
                  type="button"
                  (click)="reload()"
                  class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            } @else if (invoice(); as inv) {
              <div id="invoice-print-modal-sheet" class="max-w-4xl mx-auto">
                <app-invoice-print-sheet [invoice]="inv" />
              </div>
            }
          </div>
        </div>
      </div>
    }
  `
})
export class InvoicePrintModalComponent {
  readonly modalService = inject(InvoicePrintModalService);
  private readonly printService = inject(PrintDocumentsService);
  private readonly invoiceService = inject(InvoiceService);
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly invoice = signal<PrintableInvoiceView | null>(null);
  readonly isLoading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly isDownloadingPdf = signal(false);

  readonly emailBarOpen = signal(false);
  readonly recipientEmail = signal('');
  readonly isSendingEmail = signal(false);
  readonly emailError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const open = this.modalService.isOpen();
      const reservationId = this.modalService.reservationId();
      const code = this.modalService.lookupCode();

      untracked(() => {
        if (!open || !reservationId) {
          this.resetState();
          return;
        }
        this.fetchPreview(reservationId, code);
      });
    });
  }

  /** Closes the preview dialog when the user presses Escape. */
  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.modalService.isOpen()) {
      this.close();
    }
  }

  /** Closes the preview modal and clears any active print class. */
  close(): void {
    this.cleanupPrintBodyClass();
    this.modalService.close();
  }

  /** Re-fetches the printable invoice document after a load error. */
  reload(): void {
    const reservationId = this.modalService.reservationId();
    if (!reservationId) {
      return;
    }
    this.fetchPreview(reservationId, this.modalService.lookupCode());
  }

  /** Prints strictly `#invoice-print-modal-sheet` via `@media print` body class isolation. */
  printInvoice(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !this.invoice()) {
      return;
    }

    document.body.classList.add('printing-invoice-modal');
    const cleanup = () => this.cleanupPrintBodyClass();
    window.addEventListener('afterprint', cleanup, { once: true });
    // Safety fallback for environments or browsers that suppress afterprint callbacks.
    window.setTimeout(cleanup, 1500);
    window.print();
  }

  /** Downloads the backend-rendered PDF invoice for the active reservation. */
  downloadPdf(): void {
    const inv = this.invoice();
    const reservationId = inv?.reservationId || this.modalService.reservationId();
    if (!reservationId) {
      return;
    }

    this.isDownloadingPdf.set(true);
    this.invoiceService
      .downloadInvoicePdf(reservationId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: blob => {
          this.isDownloadingPdf.set(false);
          const url = window.URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = `${inv?.invoiceNumber || 'HoaDon'}.pdf`;
          document.body.appendChild(anchor);
          anchor.click();
          document.body.removeChild(anchor);
          window.URL.revokeObjectURL(url);
          this.alertService.toastSuccess(`Đã tải xuống ${inv?.invoiceNumber || 'hóa đơn'}.pdf.`, 'Xuất PDF thành công');
        },
        error: () => {
          this.isDownloadingPdf.set(false);
          this.alertService.toastError('Không thể tải file PDF hóa đơn lúc này.', 'Lỗi tải PDF');
        }
      });
  }

  /** Toggles the inline email recipient composer, prefilling guest/buyer email. */
  toggleEmailComposer(): void {
    const nextOpen = !this.emailBarOpen();
    this.emailBarOpen.set(nextOpen);
    this.emailError.set(null);

    if (nextOpen && !this.recipientEmail().trim()) {
      const prefill = this.modalService.defaultEmail() || this.invoice()?.guestEmail || '';
      this.recipientEmail.set(prefill);
    }
  }

  /** Validates recipient email and calls `POST /api/invoices/send-email` with PDF attachment. */
  sendEmail(): void {
    const inv = this.invoice();
    const reservationId = inv?.reservationId || this.modalService.reservationId();
    if (!reservationId) {
      return;
    }

    const email = this.recipientEmail().trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.emailError.set('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    this.emailError.set(null);
    this.isSendingEmail.set(true);

    this.invoiceService
      .sendInvoiceEmail({
        invoiceId: this.modalService.invoiceId(),
        reservationId,
        recipientEmail: email,
        propertyId: this.modalService.propertyId()
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          this.isSendingEmail.set(false);
          if (res.sent) {
            this.alertService.toastSuccess(res.message, 'Đã gửi email hóa đơn');
            this.emailBarOpen.set(false);
          } else {
            this.alertService.toastWarning(res.message, 'Chưa thể gửi email SMTP');
          }
        },
        error: err => {
          this.isSendingEmail.set(false);
          const msg = err?.error?.message || 'Không thể gửi email hóa đơn. Vui lòng thử lại.';
          this.emailError.set(msg);
          this.alertService.toastError(msg, 'Lỗi gửi email');
        }
      });
  }

  private fetchPreview(reservationId: string, code: string | null): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.invoice.set(null);
    this.emailBarOpen.set(false);
    this.emailError.set(null);
    this.recipientEmail.set(this.modalService.defaultEmail() ?? '');

    const request$ = code
      ? this.printService.getInvoice(reservationId, code)
      : this.printService.getInvoice(reservationId);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => {
        this.invoice.set(data);
        if (!this.recipientEmail() && data.guestEmail) {
          this.recipientEmail.set(data.guestEmail);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.loadError.set('Không tìm thấy dữ liệu hóa đơn hoặc bạn không có quyền xem chứng từ này.');
      }
    });
  }

  private resetState(): void {
    this.invoice.set(null);
    this.isLoading.set(false);
    this.loadError.set(null);
    this.emailBarOpen.set(false);
    this.recipientEmail.set('');
    this.emailError.set(null);
    this.isDownloadingPdf.set(false);
    this.isSendingEmail.set(false);
  }

  private cleanupPrintBodyClass(): void {
    if (typeof document !== 'undefined') {
      document.body.classList.remove('printing-invoice-modal');
    }
  }
}
