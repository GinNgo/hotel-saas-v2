import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResult } from '../models/api-response.model';
import {
  InvoiceDetailDto,
  InvoiceFilters,
  InvoiceListItemDto,
  IssueOfficialInvoiceRequest,
  MonthlyArSummaryDto,
  SendInvoiceEmailRequest,
  SendInvoiceEmailResultDto
} from '../models/invoice.model';

/** Retrieves invoices and accounts receivable data using the verified tenant/property scope. */
@Injectable({ providedIn: 'root' })
export class InvoiceService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/invoices`;

  /** Lists invoices matching the given filters and page. */
  getInvoices(filters: InvoiceFilters): Observable<PagedResult<InvoiceListItemDto>> {
    let params = new HttpParams({ fromObject: { page: filters.page, pageSize: filters.pageSize } });
    if (filters.propertyId) params = params.set('propertyId', filters.propertyId);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);

    return this.http
      .get<ApiResponse<PagedResult<InvoiceListItemDto>>>(this.apiUrl, { params })
      .pipe(map(requireInvoiceData));
  }

  /** Retrieves the invoice lines and associated reservation payments. */
  getInvoiceById(id: string, propertyId?: string | null): Observable<InvoiceDetailDto> {
    let params = new HttpParams();
    if (propertyId) params = params.set('propertyId', propertyId);

    return this.http
      .get<ApiResponse<InvoiceDetailDto>>(`${this.apiUrl}/${encodeURIComponent(id)}`, { params })
      .pipe(map(requireInvoiceData));
  }

  /** Gets AR totals for the selected month, defaulting to the current business month. */
  getMonthlyArSummary(year?: number, month?: number, propertyId?: string | null): Observable<MonthlyArSummaryDto> {
    let params = new HttpParams();
    if (year !== undefined) params = params.set('year', year);
    if (month !== undefined) params = params.set('month', month);
    if (propertyId) params = params.set('propertyId', propertyId);

    return this.http
      .get<ApiResponse<MonthlyArSummaryDto>>(`${this.apiUrl}/ar-summary`, { params })
      .pipe(map(requireInvoiceData));
  }

  /** Issues an official invoice for an eligible reservation and returns its detail breakdown. */
  issueOfficialInvoice(request: IssueOfficialInvoiceRequest): Observable<InvoiceDetailDto> {
    return this.http
      .post<ApiResponse<InvoiceDetailDto>>(`${this.apiUrl}/issue`, request)
      .pipe(map(requireInvoiceData));
  }

  /** Dispatches an invoice summary email with an attached PDF to the specified or default recipient. */
  sendInvoiceEmail(request: SendInvoiceEmailRequest): Observable<SendInvoiceEmailResultDto> {
    return this.http
      .post<ApiResponse<SendInvoiceEmailResultDto>>(`${this.apiUrl}/send-email`, request)
      .pipe(map(requireInvoiceData));
  }

  /** Downloads the reservation PDF with the current authorization headers. */
  downloadInvoicePdf(reservationId: string): Observable<Blob> {
    return this.http.get(
      `${environment.apiUrl}/reports/reservations/${encodeURIComponent(reservationId)}/invoice.pdf`,
      { responseType: 'blob' }
    );
  }
}

function requireInvoiceData<T>(response: ApiResponse<T>): T {
  if (!response.success || response.data === null) {
    throw new Error(response.message ?? 'Phản hồi hóa đơn không có dữ liệu.');
  }

  return response.data;
}
