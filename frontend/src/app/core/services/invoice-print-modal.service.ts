import { Injectable, signal } from '@angular/core';

/** Optional metadata passed when opening the in-app invoice print & email preview modal. */
export interface InvoicePrintModalOptions {
  code?: string | null;
  invoiceId?: string | null;
  email?: string | null;
  propertyId?: string | null;
}

/**
 * Coordinates the global A4 Invoice Print Preview Modal so any feature screen can open
 * printable folio previews, PDF downloads, and invoice emails without leaving the current page.
 */
@Injectable({ providedIn: 'root' })
export class InvoicePrintModalService {
  readonly isOpen = signal(false);
  readonly reservationId = signal<string | null>(null);
  readonly lookupCode = signal<string | null>(null);
  readonly invoiceId = signal<string | null>(null);
  readonly defaultEmail = signal<string | null>(null);
  readonly propertyId = signal<string | null>(null);

  /** Opens the preview modal for the given reservation folio or official invoice. */
  open(reservationId: string, options?: InvoicePrintModalOptions): void {
    const cleanId = reservationId?.trim();
    if (!cleanId) {
      return;
    }

    this.reservationId.set(cleanId);
    this.lookupCode.set(options?.code?.trim() || null);
    this.invoiceId.set(options?.invoiceId?.trim() || null);
    this.defaultEmail.set(options?.email?.trim() || null);
    this.propertyId.set(options?.propertyId?.trim() || null);
    this.isOpen.set(true);
  }

  /** Closes the preview modal and clears active context signals. */
  close(): void {
    this.isOpen.set(false);
    this.reservationId.set(null);
    this.lookupCode.set(null);
    this.invoiceId.set(null);
    this.defaultEmail.set(null);
    this.propertyId.set(null);
  }
}
