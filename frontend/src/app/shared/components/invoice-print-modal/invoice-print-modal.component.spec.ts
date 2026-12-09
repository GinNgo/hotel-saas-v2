import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AlertService } from '../../../core/services/alert.service';
import { InvoicePrintModalService } from '../../../core/services/invoice-print-modal.service';
import { InvoiceService } from '../../../core/services/invoice.service';
import { PrintDocumentsService } from '../../../core/services/print-documents.service';
import { PrintInvoiceDto } from '../../../core/models/print-document.model';
import { InvoicePrintModalComponent } from './invoice-print-modal.component';

describe('InvoicePrintModalComponent', () => {
  let fixture: ComponentFixture<InvoicePrintModalComponent>;
  let component: InvoicePrintModalComponent;
  let modalService: InvoicePrintModalService;
  let mockPrintService: { getInvoice: ReturnType<typeof vi.fn> };
  let mockInvoiceService: {
    downloadInvoicePdf: ReturnType<typeof vi.fn>;
    sendInvoiceEmail: ReturnType<typeof vi.fn>;
  };
  let mockAlertService: {
    toastSuccess: ReturnType<typeof vi.fn>;
    toastWarning: ReturnType<typeof vi.fn>;
    toastError: ReturnType<typeof vi.fn>;
  };

  const samplePrintInvoice: PrintInvoiceDto = {
    reservationId: 'res-modal-1',
    invoiceNumber: 'INV-20261129-M01',
    confirmationCode: 'RES-M01',
    issuedDate: '2026-11-29T08:00:00Z',
    headerCompanyName: 'LUXESTAY HOTEL SAIGON',
    headerAddress: '100 Nguyen Hue, Q1',
    taxNumber: '0318889999',
    hotline: '1900 8899',
    logoUrl: null,
    propertyName: 'LuxeStay Saigon',
    guestName: 'Nguyen Van Khach',
    guestEmail: 'khach@example.vn',
    guestPhone: '0909123456',
    roomNumber: '202',
    roomTypeName: 'Deluxe Suite',
    rentalType: 'Daily',
    checkInDate: '2026-11-28',
    checkOutDate: '2026-11-30',
    numberOfGuests: 2,
    subTotal: 2000000,
    vatRate: 8,
    vatAmount: 160000,
    totalAmount: 2160000,
    paidAmount: 2160000,
    remainingAmount: 0,
    status: 'Paid',
    paymentMethod: 'BankTransfer',
    vietQrImageUrl: '',
    showVietQrCode: false,
    bankAccountNumber: '33958647',
    bankAccountHolder: 'NGO VO TUAN ANH',
    bankName: 'ACB',
    checkInPolicyText: 'Nhan phong tu 14:00, tra phong truoc 12:00',
    footerNote: 'Cam on quy khach!',
    items: [
      { description: 'Tien phong 2 dem', quantity: 2, unitPrice: 1000000, amount: 2000000 }
    ]
  };

  beforeEach(() => {
    TestBed.resetTestingModule();

    mockPrintService = {
      getInvoice: vi.fn().mockReturnValue(of(samplePrintInvoice))
    };

    mockInvoiceService = {
      downloadInvoicePdf: vi.fn().mockReturnValue(of(new Blob(['%PDF-1.4'], { type: 'application/pdf' }))),
      sendInvoiceEmail: vi.fn().mockReturnValue(
        of({
          sent: true,
          recipientEmail: 'khach@example.vn',
          invoiceNumber: 'INV-20261129-M01',
          hasPdfAttachment: true,
          message: 'Đã gửi hóa đơn INV-20261129-M01 tới khach@example.vn.'
        })
      )
    };

    mockAlertService = {
      toastSuccess: vi.fn(),
      toastWarning: vi.fn(),
      toastError: vi.fn()
    };

    TestBed.configureTestingModule({
      imports: [InvoicePrintModalComponent],
      providers: [
        InvoicePrintModalService,
        { provide: PrintDocumentsService, useValue: mockPrintService },
        { provide: InvoiceService, useValue: mockInvoiceService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    });

    modalService = TestBed.inject(InvoicePrintModalService);
    fixture = TestBed.createComponent(InvoicePrintModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('fetches and renders A4 invoice preview inside the modal without navigating away', () => {
    modalService.open('res-modal-1');
    fixture.detectChanges();

    expect(mockPrintService.getInvoice).toHaveBeenCalledWith('res-modal-1');
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('INV-20261129-M01');
    expect(fixture.nativeElement.textContent).toContain('LUXESTAY HOTEL SAIGON');
    expect(fixture.nativeElement.textContent).toContain('Nguyen Van Khach');
  });

  it('toggles printing-invoice-modal body class around window.print and cleans up on afterprint', () => {
    modalService.open('res-modal-1');
    fixture.detectChanges();

    let hadClassDuringPrint = false;
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {
      hadClassDuringPrint = document.body.classList.contains('printing-invoice-modal');
    });

    component.printInvoice();

    expect(hadClassDuringPrint).toBe(true);
    window.dispatchEvent(new Event('afterprint'));
    expect(document.body.classList.contains('printing-invoice-modal')).toBe(false);
    printSpy.mockRestore();
  });

  it('sends invoice email with PDF attachment via InvoiceService and closes composer on success', () => {
    modalService.open('res-modal-1', { invoiceId: 'inv-uuid-1' });
    fixture.detectChanges();

    component.toggleEmailComposer();
    fixture.detectChanges();
    expect(component.recipientEmail()).toBe('khach@example.vn');

    component.sendEmail();
    fixture.detectChanges();

    expect(mockInvoiceService.sendInvoiceEmail).toHaveBeenCalledWith({
      invoiceId: 'inv-uuid-1',
      reservationId: 'res-modal-1',
      recipientEmail: 'khach@example.vn',
      propertyId: null
    });
    expect(mockAlertService.toastSuccess).toHaveBeenCalled();
    expect(component.emailBarOpen()).toBe(false);
  });

  it('traps focus inside dialog, restores focus on close, and uses --status-danger-* tokens on retry', async () => {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.textContent = 'Mở hóa đơn';
    document.body.appendChild(trigger);
    trigger.focus();

    mockPrintService.getInvoice.mockReturnValueOnce(throwError(() => new Error('Network error')));
    modalService.open('res-modal-1');
    fixture.detectChanges();
    await fixture.whenStable();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.hasAttribute('cdktrapfocus') || dialog.getAttribute('ng-reflect-auto-capture') !== null || dialog.getAttribute('aria-modal') === 'true').toBe(true);

    const retryBtn = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find(b => b.textContent?.trim() === 'Thử lại');
    expect(retryBtn?.className).toContain('bg-[var(--status-danger-bg)]');
    expect(retryBtn?.className).toContain('text-[var(--status-danger-fg)]');
    expect(retryBtn?.className).not.toContain('bg-rose-600');

    component.close();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });
});
