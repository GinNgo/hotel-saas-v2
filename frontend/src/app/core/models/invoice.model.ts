import type { ListOptions } from '../services/list-query.service';
/** Lifecycle states returned by the invoice API. */
export type InvoiceStatus = 'Draft' | 'Issued' | 'Voided';

/** Optional filters and pagination applied within the authorized scope. */
export interface InvoiceFilters extends ListOptions {
  page: number;
  pageSize: number;
  propertyId?: string | null;
  status?: InvoiceStatus;
  search?: string;
  fromDate?: string;
  toDate?: string;
}

/** Payload for formally issuing an official VAT/receipt invoice for a reservation. */
export interface IssueOfficialInvoiceRequest {
  reservationId: string;
  propertyId?: string | null;
  buyerCompanyName?: string | null;
  buyerTaxCode?: string | null;
  buyerAddress?: string | null;
  buyerEmail?: string | null;
  notes?: string | null;
}

/** Payload for sending or resending an invoice summary email with PDF attachment. */
export interface SendInvoiceEmailRequest {
  invoiceId?: string | null;
  reservationId?: string | null;
  recipientEmail?: string | null;
  propertyId?: string | null;
}

/** Outcome returned by the invoice email dispatch endpoint. */
export interface SendInvoiceEmailResultDto {
  sent: boolean;
  recipientEmail: string;
  invoiceNumber: string;
  hasPdfAttachment: boolean;
  message: string;
}

/** Financial values and reservation identifiers shown in the ledger. */
export interface InvoiceListItemDto {
  id: string;
  propertyId: string;
  reservationId: string;
  invoiceNumber: string;
  guestName: string;
  confirmationCode: string;
  status: InvoiceStatus;
  issuedAtUtc: string | null;
  grandTotal: number;
  paidAmount: number;
  balance: number;
  currency: string;
}

/** One line item on an issued invoice. */
export interface InvoiceItemDto {
  id: string;
  itemCode: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  sortOrder: number;
}

/** Payment transaction linked to the invoice's reservation. */
export interface InvoicePaymentDto {
  id: string;
  method: string;
  status: string;
  amount: number;
  paidAtUtc: string | null;
  createdAtUtc: string;
  transactionRef: string | null;
}

/** Ledger entry with its buyer, line items and reservation payments. */
export interface InvoiceDetailDto extends InvoiceListItemDto {
  subtotal: number;
  taxAmount: number;
  serviceFeeAmount: number;
  discountAmount: number;
  buyerCompanyName: string | null;
  buyerTaxCode: string | null;
  buyerAddress: string | null;
  buyerEmail: string | null;
  items: InvoiceItemDto[];
  payments: InvoicePaymentDto[];
}

/** Accounts receivable metrics for the selected business month. */
export interface MonthlyArSummaryDto {
  year: number;
  month: number;
  totalInvoicedAmount: number;
  totalCollectedAmount: number;
  totalOutstandingBalance: number;
  unpaidInvoicesCount: number;
  issuedInvoicesCount: number;
  voidedInvoicesCount: number;
}
