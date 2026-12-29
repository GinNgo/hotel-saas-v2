import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AlertService } from '../../../../core/services/alert.service';
import { InvoiceService } from '../../../../core/services/invoice.service';
import {
  InvoiceDetailDto,
  InvoiceListItemDto,
  MonthlyArSummaryDto
} from '../../../../core/models/invoice.model';
import { PagedResult } from '../../../../core/models/api-response.model';
import { InvoiceLedgerComponent } from './invoice-ledger.component';

describe('InvoiceLedgerComponent', () => {
  let fixture: ComponentFixture<InvoiceLedgerComponent>;
  let component: InvoiceLedgerComponent;
  let mockInvoiceService: {
    getInvoices: ReturnType<typeof vi.fn>;
    getMonthlyArSummary: ReturnType<typeof vi.fn>;
    getInvoiceById: ReturnType<typeof vi.fn>;
    downloadInvoicePdf: ReturnType<typeof vi.fn>;
  };
  let mockAlertService: {
    toastSuccess: ReturnType<typeof vi.fn>;
    toastError: ReturnType<typeof vi.fn>;
  };

  const sampleInvoices: PagedResult<InvoiceListItemDto> = {
    items: [
      {
        id: 'inv-1',
        propertyId: 'prop-1',
        reservationId: 'res-1',
        invoiceNumber: 'INV-20261110-LUX1',
        guestName: 'Nguyen Van An',
        confirmationCode: 'LUX1',
        status: 'Issued',
        issuedAtUtc: '2026-11-10T04:00:00Z',
        grandTotal: 2500000,
        paidAmount: 1500000,
        balance: 1000000,
        currency: 'VND'
      }
    ],
    totalCount: 1,
    page: 1,
    pageSize: 10,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false
  };

  const sampleArSummary: MonthlyArSummaryDto = {
    year: 2026,
    month: 11,
    totalInvoicedAmount: 12000000,
    totalCollectedAmount: 9000000,
    totalOutstandingBalance: 3000000,
    unpaidInvoicesCount: 2,
    issuedInvoicesCount: 6,
    voidedInvoicesCount: 1
  };

  const sampleDetail: InvoiceDetailDto = {
    ...sampleInvoices.items[0],
    subtotal: 2500000,
    taxAmount: 0,
    serviceFeeAmount: 0,
    discountAmount: 0,
    buyerCompanyName: 'Cong Ty TNHH Sao Mai',
    buyerTaxCode: '0311223344',
    buyerAddress: '88 Nguyen Hue, Q1',
    buyerEmail: 'ketoan@saomai.vn',
    items: [
      {
        id: 'item-1',
        itemCode: 'ROOM',
        description: 'Deluxe Suite (10/11/2026 - 12/11/2026)',
        quantity: 2,
        unitPrice: 1250000,
        amount: 2500000,
        sortOrder: 1
      }
    ],
    payments: [
      {
        id: 'pay-1',
        method: 'VNPay',
        status: 'Completed',
        amount: 1500000,
        paidAtUtc: '2026-11-10T03:00:00Z',
        createdAtUtc: '2026-11-10T02:58:00Z',
        transactionRef: 'VNP-9988'
      }
    ]
  };

  beforeEach(() => {
    TestBed.resetTestingModule();

    mockInvoiceService = {
      getInvoices: vi.fn().mockReturnValue(of(sampleInvoices)),
      getMonthlyArSummary: vi.fn().mockReturnValue(of(sampleArSummary)),
      getInvoiceById: vi.fn().mockReturnValue(of(sampleDetail)),
      downloadInvoicePdf: vi.fn().mockReturnValue(of(new Blob(['%PDF-1.4'], { type: 'application/pdf' })))
    };

    mockAlertService = {
      toastSuccess: vi.fn(),
      toastError: vi.fn()
    };

    TestBed.configureTestingModule({
      imports: [InvoiceLedgerComponent],
      providers: [
        provideRouter([]),
        { provide: InvoiceService, useValue: mockInvoiceService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    });

    fixture = TestBed.createComponent(InvoiceLedgerComponent);
    component = fixture.componentInstance;
  });

  it('defaults to the Vietnam accounting month across UTC year boundaries', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-12-31T17:05:00Z'));
      const ledger = TestBed.createComponent(InvoiceLedgerComponent);
      expect(ledger.componentInstance.selectedMonthValue()).toBe('2027-01');
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses the reservation ID for the PDF and clears loading when saving fails', () => {
    vi.stubGlobal('URL', class extends URL {
      static override createObjectURL(): never { throw new Error('blocked'); }
    });
    try {
      component.downloadPdf('res-1', 'INV-20261110-LUX1');
      expect(mockInvoiceService.downloadInvoicePdf).toHaveBeenCalledWith('res-1');
      expect(component.downloadingReservationId()).toBeNull();
      expect(mockAlertService.toastError).toHaveBeenCalled();
      expect(mockAlertService.toastSuccess).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('loads monthly AR summary and ledger invoices on initialization', () => {
    fixture.detectChanges();

    expect(mockInvoiceService.getInvoices).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, pageSize: 10 })
    );
    expect(mockInvoiceService.getMonthlyArSummary).toHaveBeenCalled();
    expect(component.invoices().length).toBe(1);
    expect(component.arSummary()?.totalOutstandingBalance).toBe(3000000);
    expect(fixture.nativeElement.textContent).toContain('INV-20261110-LUX1');
    expect(fixture.nativeElement.textContent).toContain('Nguyen Van An');

    component.onPageChange(2);
    fixture.detectChanges();
    expect(component.page()).toBe(2);
    expect(mockInvoiceService.getInvoices).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2, pageSize: 10 })
    );
  });

  it('opens the detail drawer with buyer VAT metadata, line items, and payments', () => {
    fixture.detectChanges();

    component.openInvoiceDetail('inv-1');
    fixture.detectChanges();

    expect(mockInvoiceService.getInvoiceById).toHaveBeenCalledWith('inv-1', null);
    expect(component.drawerOpen()).toBe(true);
    expect(component.selectedInvoice()?.buyerTaxCode).toBe('0311223344');
    expect(fixture.nativeElement.textContent).toContain('Cong Ty TNHH Sao Mai');
    expect(fixture.nativeElement.textContent).toContain('VNP-9988');
  });

  it('handles Escape only inside the detail drawer and stops it reaching other dialogs', () => {
    fixture.detectChanges();
    component.openInvoiceDetail('inv-1');
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const escape = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
    document.dispatchEvent(escape());
    expect(component.drawerOpen()).toBe(true);

    const onParentKey = vi.fn();
    host.addEventListener('keydown', onParentKey);
    host.querySelector<HTMLElement>('[role="dialog"] button')!.dispatchEvent(escape());
    fixture.detectChanges();
    expect(onParentKey).not.toHaveBeenCalled();
    expect(host.querySelector('[role="dialog"]')).toBeNull();
    expect(component.selectedInvoiceId()).toBeNull();
    expect(component.selectedInvoice()).toBeNull();
  });

  it('discards a pending invoice response after Escape', () => {
    const pending = new Subject<InvoiceDetailDto>();
    mockInvoiceService.getInvoiceById.mockReturnValueOnce(pending);
    fixture.detectChanges();
    component.openInvoiceDetail('inv-1');
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[role="dialog"] button')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    pending.next(sampleDetail);
    expect(component.isLoadingDetail()).toBe(false);
    expect(component.drawerOpen()).toBe(false);
    expect(component.selectedInvoice()).toBeNull();
  });

  it('applies status and search filters starting from page 1', () => {
    fixture.detectChanges();
    component.page.set(3);
    component.searchTerm.set('LUX1');

    component.onStatusFilterChange('Issued');

    expect(component.page()).toBe(1);
    expect(mockInvoiceService.getInvoices).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        status: 'Issued',
        search: 'LUX1'
      })
    );
  });

  it('sorts within the report dates and branch without dropping the pending monthly totals', () => {
    const totals = new Subject<MonthlyArSummaryDto>();
    mockInvoiceService.getMonthlyArSummary.mockReturnValueOnce(totals);
    fixture.componentRef.setInput('propertyId', 'prop-1');
    fixture.componentRef.setInput('fromDate', '2026-11-01');
    fixture.componentRef.setInput('toDate', '2026-11-30');
    fixture.detectChanges();
    component.page.set(4);
    component.list.setSort('grandTotal', 'desc');
    component.loadInvoices();

    expect(mockInvoiceService.getInvoices).toHaveBeenLastCalledWith(expect.objectContaining({
      propertyId: 'prop-1', fromDate: '2026-11-01', toDate: '2026-11-30',
      sortBy: 'grandTotal', sortDirection: 'desc', page: 1
    }));
    totals.next(sampleArSummary);
    totals.complete();
    expect(component.arSummary()).toEqual(sampleArSummary);
    component.resetFilters();
    expect(component.list.sortBy()).toBeNull();
  });

  it('rejects outstanding AR and detail responses after switching branches', () => {
    const totals = new Subject<MonthlyArSummaryDto>();
    const details = new Subject<InvoiceDetailDto>();
    mockInvoiceService.getMonthlyArSummary.mockReturnValueOnce(totals);
    mockInvoiceService.getInvoiceById.mockReturnValueOnce(details);
    fixture.detectChanges();
    component.openInvoiceDetail('inv-1');
    fixture.componentRef.setInput('propertyId', 'prop-2');
    fixture.detectChanges();
    totals.next({ ...sampleArSummary, totalInvoicedAmount: 1 });
    details.next(sampleDetail);
    expect(component.arSummary()).toEqual(sampleArSummary);
    expect(component.selectedInvoice()).toBeNull();
    expect(component.drawerOpen()).toBe(false);
  });

  it('shows error banner when ledger loading fails and recovers on retry', () => {
    mockInvoiceService.getInvoices.mockReturnValueOnce(throwError(() => new Error('Network failure')));
    fixture.detectChanges();

    expect(component.listError()).toContain('Không thể tải');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();

    mockInvoiceService.getInvoices.mockReturnValueOnce(of(sampleInvoices));
    component.loadInvoices();
    fixture.detectChanges();

    expect(component.listError()).toBeNull();
    expect(component.invoices().length).toBe(1);
  });
});
