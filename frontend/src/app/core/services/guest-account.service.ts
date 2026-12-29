import { Injectable, inject, signal } from '@angular/core';
import { ListQueryService, ListOptions, DEFAULT_PAGE_SIZE } from './list-query.service';
import { HttpClient, HttpParams } from '@angular/common/http';
import { defer, finalize, Observable, shareReplay, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { highestGuestTier, LoyaltyTier } from '../utils/guest-identity';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  AuthActionResponseDto,
  ChangePasswordRequest,
  GuestMeDto,
  GuestPagedBookingsDto,
  GuestProfileResponseDto,
  GuestLoyaltyMembershipDto,
  LoyaltyPointLedgerItemDto,
  GuestInvoiceRecordDto,
  LinkSocialAccountRequest,
  ResendConfirmationRequest,
  SocialAccountItemDto,
  SocialAccountsResponseDto,
  UpdateGuestVatProfileRequest,
} from '../models/guest-account.model';

interface ApiResponse<T> {
  success: boolean;
  message?: string | null;
  errorCode?: string | null;
  data: T;
  errors?: string[];
}

function requireGuestData<T>(response: ApiResponse<T>): T {
  if (response?.success === false || response?.data == null) {
    throw new Error('Guest account data unavailable');
  }
  return response.data;
}

@Injectable({ providedIn: 'root' })
export class GuestAccountService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/guest`;
  private readonly authUrl = `${environment.apiUrl}/auth`;

  private readonly auth = inject(AuthService);
  private readonly badgeTier = signal<LoyaltyTier | null>(null);
  readonly currentTier = this.badgeTier.asReadonly();

  // The shell and the routed page can request the same data on initial navigation.
  // Share only pending reads, never a completed profile or another session's response.
  private readonly pending = new Map<string, Observable<unknown>>();
  private read<T>(path: string, apply: (data: T) => void): Observable<T> {
    return defer(() => {
      const userId = this.auth.currentUser?.id;
      const key = userId + '/' + path;
      const existing = this.pending.get(key);
      if (existing) return existing as Observable<T>;
      const request = this.http.get<ApiResponse<T>>(`${this.apiUrl}/${path}`).pipe(
        map(res => requireGuestData(res)),
        tap(data => {
          if (data && userId && this.auth.currentUser?.id === userId && this.pending.get(key) === request) apply(data);
        }),
        finalize(() => {
          if (this.pending.get(key) === request) this.pending.delete(key);
        }),
        shareReplay({ bufferSize: 1, refCount: true }),
      );
      this.pending.set(key, request);
      return request;
    });
  }

  resetBadge(): void {
    this.pending.clear();
    this.badgeTier.set(null);
  }

  getMe(): Observable<GuestMeDto> {
    return this.read<GuestMeDto>('me', me => {
      const current = this.auth.currentUser;
      if (!current || current.id !== me.id) return;
      const avatarUrl = me.avatarUrl === undefined ? current.avatarUrl : me.avatarUrl;
      if (current.fullName !== me.fullName || current.avatarUrl !== avatarUrl) {
        this.auth.updateCurrentUser({ fullName: me.fullName, avatarUrl });
      }
    });
  }

  updateMe(fullName: string, avatarUrl?: string | null): Observable<GuestMeDto> {
    return this.http
      .patch<ApiResponse<GuestMeDto>>(`${this.apiUrl}/me`, { fullName, avatarUrl })
      .pipe(map((res) => requireGuestData(res)), tap(me => this.pending.delete(me.id + '/me')));
  }

  getBookings(page = 1, pageSize = DEFAULT_PAGE_SIZE, options: ListOptions = {}): Observable<GuestPagedBookingsDto> {
    const params = ListQueryService.params({ ...options, page, pageSize });

    return this.http
      .get<ApiResponse<GuestPagedBookingsDto>>(`${this.apiUrl}/bookings`, { params })
      .pipe(map((res) => requireGuestData(res)));
  }

  getLoyaltyProfile(): Observable<GuestProfileResponseDto> {
    return this.read<GuestProfileResponseDto>('profile', data => {
      if (this.auth.currentUser?.id === data.userId) this.badgeTier.set(highestGuestTier(data.memberships));
    });
  }

  getLoyaltyLedger(filterType?: string): Observable<LoyaltyPointLedgerItemDto[]> {
    let params = new HttpParams();
    if (filterType?.trim()) {
      params = params.set('filterType', filterType.trim());
    }

    return this.http
      .get<ApiResponse<LoyaltyPointLedgerItemDto[]>>(`${this.apiUrl}/loyalty-ledger`, { params })
      .pipe(map((res) => requireGuestData(res)));
  }

  getInvoices(): Observable<GuestInvoiceRecordDto[]> {
    return this.http
      .get<ApiResponse<GuestInvoiceRecordDto[]>>(`${this.apiUrl}/invoices`)
      .pipe(map((res) => requireGuestData(res)));
  }

  getInvoicePrintView(invoiceOrReservationId: string): Observable<GuestInvoiceRecordDto> {
    return this.http
      .get<ApiResponse<GuestInvoiceRecordDto>>(`${this.apiUrl}/invoices/${encodeURIComponent(invoiceOrReservationId)}/print`)
      .pipe(map((res) => res.data));
  }

  updateVatProfile(request: UpdateGuestVatProfileRequest): Observable<boolean> {
    return this.http
      .put<ApiResponse<boolean>>(`${this.apiUrl}/vat-profile`, request)
      .pipe(map((res) => Boolean(res.data)));
  }

  enrollMembership(propertyId: string): Observable<GuestLoyaltyMembershipDto> {
    return this.http
      .post<ApiResponse<GuestLoyaltyMembershipDto>>(`${this.apiUrl}/memberships/enroll`, { propertyId })
      .pipe(map((res) => res.data));
  }

  resendVerificationEmail(email?: string | null): Observable<AuthActionResponseDto> {
    const appUrl = typeof window !== 'undefined' ? window.location.origin : null;
    const payload: ResendConfirmationRequest = {
      email: email?.trim() || null,
      appUrl,
    };
    return this.http
      .post<ApiResponse<null>>(`${this.authUrl}/resend-confirmation`, payload)
      .pipe(
        map((res) => ({
          success: Boolean(res?.success ?? true),
          message: res?.message ?? null,
          errorCode: res?.errorCode ?? null,
        }))
      );
  }

  changePassword(request: ChangePasswordRequest): Observable<AuthActionResponseDto> {
    return this.http
      .post<ApiResponse<null>>(`${this.authUrl}/change-password`, request)
      .pipe(
        map((res) => ({
          success: Boolean(res?.success ?? true),
          message: res?.message ?? null,
          errorCode: res?.errorCode ?? null,
        }))
      );
  }

  getSocialAccounts(): Observable<SocialAccountsResponseDto> {
    return this.http
      .get<ApiResponse<SocialAccountsResponseDto>>(`${this.authUrl}/social-accounts`)
      .pipe(
        map((res) => ({
          hasPassword: Boolean(res?.data?.hasPassword),
          accounts: res?.data?.accounts ?? [],
        }))
      );
  }

  linkGoogleAccount(idToken: string): Observable<SocialAccountItemDto> {
    const payload: LinkSocialAccountRequest = { idToken, provider: 'Google' };
    return this.http
      .post<ApiResponse<SocialAccountItemDto>>(`${this.authUrl}/social-accounts/link`, payload)
      .pipe(map((res) => res.data));
  }

  unlinkSocialAccount(provider: string): Observable<AuthActionResponseDto> {
    return this.http
      .delete<ApiResponse<null>>(`${this.authUrl}/social-accounts/${encodeURIComponent(provider)}`)
      .pipe(
        map((res) => ({
          success: Boolean(res?.success ?? true),
          message: res?.message ?? null,
          errorCode: res?.errorCode ?? null,
        }))
      );
  }
}
