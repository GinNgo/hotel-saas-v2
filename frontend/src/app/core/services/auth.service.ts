import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiEnvelope, ApiResponse, unwrapApiEnvelope } from '../models/api-response.model';
import {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  ConfirmEmailResponse,
  PartnerRegisterRequest,
  PartnerRegisterResponse,
  RefreshTokenRequest,
  UserDto,
  UserMembershipDto,
  SwitchContextRequest,
  SwitchContextResponse,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ResetPasswordByPhoneRequest,
  UpdateDisplayNameRequest,
  VerifyPhoneFirebaseRequest,
  ChangePasswordRequest,
  ResendConfirmationRequest,
  SocialAccountsResponseDto,
  SocialIdentityDto,
  LinkSocialAccountRequest
} from '../models/auth.model';
import { TokenStorageService } from './token-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly destroyRef = inject(DestroyRef, { optional: true });
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  private currentUserSubject = new BehaviorSubject<UserDto | null>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  private membershipsSubject = new BehaviorSubject<UserMembershipDto[]>([]);
  memberships$ = this.membershipsSubject.asObservable();

  readonly activePropertyId = signal<string | null>(null);
  readonly activePropertyName = signal<string | null>(null);
  readonly activePropertyCode = signal<string | null>(null);
  get activeStaffRole(): string | undefined {
    return this.tokenStorage.getDecodedToken()?.staffRole;
  }

  readonly activeRoleName = signal<string | null>(null);

  constructor() {
    this.initializeUser();
  }

  get isLoggedIn(): boolean {
    return !!this.tokenStorage.getAccessToken() && !this.tokenStorage.isTokenExpired();
  }

  get currentUser(): UserDto | null {
    return this.currentUserSubject.value;
  }

  get memberships(): UserMembershipDto[] {
    return this.membershipsSubject.value;
  }

  get isTenantWide(): boolean {
    const decoded = this.tokenStorage.getDecodedToken();
    if (decoded?.scope === 'TenantWide') return true;
    return this.memberships.some(m => m.isTenantWide && !m.propertyId && m.tenantId === decoded?.tenantId);
  }

  register(request: RegisterRequest): Observable<ApiResponse<RegisterResponse>> {
    return this.http.post<ApiResponse<RegisterResponse>>(`${this.apiUrl}/register`, request);
  }

  confirmEmail(token: string): Observable<ApiResponse<ConfirmEmailResponse>> {
    return this.http.post<ApiResponse<ConfirmEmailResponse>>(`${this.apiUrl}/confirm-email`, { token });
  }

  partnerRegister(request: PartnerRegisterRequest): Observable<ApiResponse<PartnerRegisterResponse>> {
    return this.http.post<ApiResponse<PartnerRegisterResponse>>(`${this.apiUrl}/partner-register`, request);
  }

  /**
   * Đăng nhập một chạm bằng Google OAuth (Google Identity Services / Firebase Google Provider).
   * Cổng quản lý chỉ chấp nhận tài khoản đã được cấp quyền.
   */
  googleLogin(idToken: string, rememberMe = true, managementOnly = false): Observable<LoginResponse> {
    const request = { idToken, rememberMe, ...(managementOnly ? { managementOnly: true } : {}) };
    return this.http
      .post<ApiEnvelope<LoginResponse> | LoginResponse>(`${this.apiUrl}/google-login`, request)
      .pipe(
        map(res => this.unwrapLoginPayload(res)),
        tap(data => this.applyAuthenticatedSession(data, rememberMe))
      );
  }

  /**
   * Đăng nhập hoặc liên kết tài khoản bằng SĐT qua Firebase Phone Auth (Google Identity Platform).
   * Kèm token idToken do Firebase cấp sau khi nhập đúng SMS OTP.
   */
  verifyPhoneFirebase(request: VerifyPhoneFirebaseRequest): Observable<LoginResponse> {
    const rememberMe = request.rememberMe ?? true;
    const payload: VerifyPhoneFirebaseRequest = {
      firebaseIdToken: request.firebaseIdToken,
      ...(request.fullName ? { fullName: request.fullName } : {}),
      rememberMe
    };
    return this.http
      .post<ApiEnvelope<LoginResponse> | LoginResponse>(`${this.apiUrl}/verify-phone-firebase`, payload)
      .pipe(
        map(res => this.unwrapLoginPayload(res)),
        tap(data => this.applyAuthenticatedSession(data, rememberMe))
      );
  }

  /**
   * Đăng nhập hệ thống:
   * Backend trả trực tiếp LoginResponse ở root: { accessToken, refreshToken, expiresAtUtc, user, memberships, isNewUser }
   * Gửi đồng thời cả email và identifier để tương thích ngược tuyệt đối.
   */
  login(request: LoginRequest): Observable<LoginResponse> {
    const rawIdentifier = (request.identifier ?? request.email ?? '').trim();
    const rememberMe = request.rememberMe ?? true;
    const payload = {
      email: rawIdentifier,
      identifier: rawIdentifier,
      password: request.password,
      rememberMe
    };

    return this.http
      .post<ApiEnvelope<LoginResponse> | LoginResponse>(`${this.apiUrl}/login`, payload)
      .pipe(
        map(res => this.unwrapLoginPayload(res)),
        tap(data => this.applyAuthenticatedSession(data, rememberMe))
      );
  }

  private applyAuthenticatedSession(data: LoginResponse | null | undefined, rememberMe: boolean): void {
    if (!data?.accessToken) {
      return;
    }

    this.clearPropertyContext();
    this.tokenStorage.clearContextMode?.();
    this.tokenStorage.setTokens(data.accessToken, data.refreshToken, rememberMe);
    this.currentUserSubject.next(data.user);

    const memberships = data.memberships || [];
    this.tokenStorage.setMemberships(memberships);
    this.membershipsSubject.next(memberships);

    if (
      data.user.globalRole === 'Customer' ||
      data.user.globalRole === 'Guest' ||
      data.user.globalRole === 'SuperAdmin'
    ) {
      this.clearPropertyContext();
      return;
    }

    const decoded = this.tokenStorage.getDecodedToken();
    const propId = decoded?.propertyId || decoded?.pid;
    if (propId) {
      const matched = memberships.find(m => m.propertyId?.toLowerCase() === propId.toLowerCase());
      this.setActivePropertyContext(propId, matched?.propertyName, matched?.propertyCode, matched?.roleName);
    }
  }

  /**
   * Chuyển ngữ cảnh chi nhánh làm việc:
   * Gọi POST /api/auth/switch-context với { propertyId }
   * Cập nhật access token + refresh token mới, lưu active property và reload signal.
   */
  switchContext(propertyId: string): Observable<SwitchContextResponse> {
    const originalToken = this.tokenStorage.getAccessToken();
    const request: SwitchContextRequest = { propertyId };
    return this.http
      .post<SwitchContextResponse | ApiResponse<SwitchContextResponse>>(`${this.apiUrl}/switch-context`, request)
      .pipe(
        map(res => ('accessToken' in res ? res : res.data) as SwitchContextResponse),
        tap(payload => {
          if (this.tokenStorage.getAccessToken() !== originalToken || !payload?.accessToken ||
              payload.currentContext?.propertyId?.toLowerCase() !== propertyId.toLowerCase()) {
            throw new Error('Phiên hoặc chi nhánh đã thay đổi. Hãy đăng nhập lại.');
          }
          if (payload.accessToken) {
            this.tokenStorage.setTokens(payload.accessToken, payload.refreshToken);

            // Tìm tên và mã chi nhánh từ memberships
            const matched = this.memberships.find(m => m.propertyId?.toLowerCase() === propertyId.toLowerCase());
            const propName = matched?.propertyName || 'Chi nhánh ' + (matched?.propertyCode || '');
            const propCode = matched?.propertyCode || '';
            const roleName = payload.currentContext?.roleName || matched?.roleName || '';

            this.setActivePropertyContext(propertyId, propName, propCode, roleName);
          }
        })
      );
  }

  /**
   * Chuyển ngữ cảnh về chế độ Tổng quan Toàn chuỗi (Tenant-Wide HQ):
   * Gọi POST /api/auth/switch-context với { propertyId: null }
   * Lưu cặp token mới, xóa active property context và cập nhật vai trò nếu có.
   */
  switchToChainHq(): Observable<SwitchContextResponse> {
    const originalToken = this.tokenStorage.getAccessToken();
    const request: SwitchContextRequest = { propertyId: null };
    return this.http
      .post<SwitchContextResponse | ApiResponse<SwitchContextResponse>>(`${this.apiUrl}/switch-context`, request)
      .pipe(
        map(res => ('accessToken' in res ? res : res.data) as SwitchContextResponse),
        tap(payload => {
          if (this.tokenStorage.getAccessToken() !== originalToken || !payload?.accessToken ||
              payload.currentContext?.propertyId || payload.currentContext?.scope !== 'TenantWide') {
            throw new Error('Không thể xác nhận quyền toàn chuỗi.');
          }
          if (payload.accessToken) {
            const previousRoleName = this.activeRoleName();
            this.tokenStorage.setTokens(payload.accessToken, payload.refreshToken);
            this.clearPropertyContext();
            this.tokenStorage.setContextMode?.('hq');
            const tenantWideRole = this.memberships.find(m => m.isTenantWide || !m.propertyId)?.roleName || null;
            const nextRoleName = payload.currentContext?.roleName || previousRoleName || tenantWideRole;
            if (nextRoleName) {
              this.activeRoleName.set(nextRoleName);
            }
          }
        })
      );
  }

  /**
   * Lấy danh sách memberships của user hiện tại từ GET /api/auth/me/memberships
   */
  fetchMyMemberships(): Observable<UserMembershipDto[]> {
    const originalToken = this.tokenStorage.getAccessToken();
    return this.http
      .get<ApiEnvelope<UserMembershipDto[]> | UserMembershipDto[]>(`${this.apiUrl}/me/memberships`)
      .pipe(
        map(res => (Array.isArray(res) ? res : (res?.data ?? []))),
        tap(list => {
          if (this.tokenStorage.getAccessToken() !== originalToken) {
            throw new Error('Phiên đăng nhập đã thay đổi.');
          }
          this.tokenStorage.setMemberships(list);
          this.membershipsSubject.next(list);
        })
      );
  }

  refreshToken(): Observable<LoginResponse> {
    const originalToken = this.tokenStorage.getAccessToken();
    const request: RefreshTokenRequest = {
      accessToken: this.tokenStorage.getAccessToken() || '',
      refreshToken: this.tokenStorage.getRefreshToken() || ''
    };
    return this.http
      .post<ApiEnvelope<LoginResponse> | LoginResponse>(`${this.apiUrl}/refresh-token`, request)
      .pipe(
        map(res => this.unwrapLoginPayload(res)),
        tap(data => {
          if (this.tokenStorage.getAccessToken() !== originalToken) {
            throw new Error('Phiên đã thay đổi trong lúc làm mới.');
          }
          if (data?.accessToken) {
            this.tokenStorage.setTokens(data.accessToken, data.refreshToken);
            this.currentUserSubject.next(data.user);
          }
        })
      );
  }

  updateCurrentUser(partial: Partial<UserDto>): void {
    const current = this.currentUserSubject.value;
    if (current) {
      this.currentUserSubject.next({ ...current, ...partial });
    }
  }

  logout(): void {
    // A late logout from a stale view must never revoke the new tab's refresh token.
    if (this.tokenStorage.sessionChangedInAnotherTab?.()) return;
    const role = this.currentUser?.globalRole;
    const refreshToken = this.tokenStorage.getRefreshToken();
    if (refreshToken) {
      this.pipeDestroy(
        this.http.post<ApiEnvelope<unknown> | void>(`${this.apiUrl}/revoke-token`, { refreshToken })
      ).subscribe({
        error: () => { /* Không chặn logout nếu revoke lỗi */ }
      });
    }
    this.tokenStorage.clearTokens();
    this.currentUserSubject.next(null);
    this.membershipsSubject.next([]);
    this.activePropertyId.set(null);
    this.activePropertyName.set(null);
    this.activePropertyCode.set(null);
    this.activeRoleName.set(null);
    if (role === 'TenantStaff' || role === 'SuperAdmin') {
      void this.router.navigate(['/auth/login'], { queryParams: { portal: 'admin' } });
    } else {
      void this.router.navigate(['/login']);
    }
  }

  /** Khởi tạo user và context từ token/storage khi app reload */
  initializeUser(): void {
    const decoded = this.tokenStorage.getDecodedToken();
    if (decoded && !this.tokenStorage.isTokenExpired()) {
      this.currentUserSubject.next({
        id: decoded.sub,
        email: decoded.email,
        fullName: decoded.fullName,
        globalRole: decoded.globalRole,
        tenantId: decoded.tenantId || null
      });

      if (
        decoded.globalRole === 'Customer' ||
        decoded.globalRole === 'Guest' ||
        decoded.globalRole === 'SuperAdmin'
      ) {
        this.membershipsSubject.next([]);
        this.tokenStorage.setMemberships([]);
        this.clearPropertyContext();
        return;
      }

      const cachedMemberships = this.tokenStorage.getMemberships();
      this.membershipsSubject.next(cachedMemberships);

      const savedContextMode = this.tokenStorage.getContextMode?.();
      const claimed = decoded.propertyId || decoded.pid;
      if (savedContextMode === 'hq' && !claimed && decoded.scope === 'TenantWide') {
        this.clearPropertyContext();
        this.tokenStorage.setContextMode?.('hq');
        const tenantWideRole = cachedMemberships.find(m => m.isTenantWide || !m.propertyId)?.roleName || null;
        if (tenantWideRole) {
          this.activeRoleName.set(tenantWideRole);
        }
        return;
      }

      // A scoped JWT wins over any unrelated branch left in browser storage.
      const savedPropId = claimed || this.tokenStorage.getActivePropertyId();
      const matched = cachedMemberships.find(m =>
        m.propertyId?.toLowerCase() === savedPropId?.toLowerCase() &&
        (!decoded.tenantId || m.tenantId === decoded.tenantId));
      if (savedPropId && (claimed || (decoded.scope === 'TenantWide' && matched))) {
        this.setActivePropertyContext(savedPropId, matched?.propertyName, matched?.propertyCode, matched?.roleName);
      } else {
        this.clearPropertyContext();
        this.tokenStorage.clearContextMode?.();
      }
    }
  }

  private pipeDestroy<T>(source: Observable<T>): Observable<T> {
    return this.destroyRef ? source.pipe(takeUntilDestroyed(this.destroyRef)) : source;
  }

  private unwrapLoginPayload(res: ApiEnvelope<LoginResponse> | LoginResponse): LoginResponse {
    if (res && typeof res === 'object' && 'accessToken' in res && typeof res.accessToken === 'string' && res.accessToken) {
      return res;
    }
    return unwrapApiEnvelope(res);
  }

  hasPermission(functionCode: string, action: number = 1): boolean {
    return this.tokenStorage.hasPermission(functionCode, action);
  }

  private clearPropertyContext(): void {
    this.tokenStorage.clearActiveProperty();
    this.activePropertyId.set(null);
    this.activePropertyName.set(null);
    this.activePropertyCode.set(null);
    this.activeRoleName.set(null);
  }

  setActivePropertyContext(propertyId: string, propertyName?: string | null, propertyCode?: string | null, roleName?: string | null): void {
    this.tokenStorage.setActiveProperty(propertyId, propertyName, propertyCode);
    this.tokenStorage.setContextMode?.('branch');
    this.activePropertyId.set(propertyId);
    this.activePropertyName.set(propertyName || null);
    this.activePropertyCode.set(propertyCode || null);
    if (roleName) {
      this.activeRoleName.set(roleName);
    }
  }

  forgotPassword(request: ForgotPasswordRequest): Observable<ApiResponse<unknown>> {
    const payload: ForgotPasswordRequest = {
      ...request,
      appUrl: request.appUrl || (typeof window !== 'undefined' ? window.location.origin : undefined)
    };
    return this.http.post<ApiResponse<unknown>>(`${this.apiUrl}/forgot-password`, payload);
  }

  resetPassword(request: ResetPasswordRequest): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${this.apiUrl}/reset-password`, request);
  }

  resetPasswordByPhone(firebaseIdToken: string, newPassword: string): Observable<ApiResponse<unknown>> {
    const payload: ResetPasswordByPhoneRequest = { firebaseIdToken, newPassword };
    return this.http.post<ApiResponse<unknown>>(`${this.apiUrl}/reset-password-phone`, payload);
  }

  updateDisplayName(fullName: string): Observable<ApiResponse<unknown>> {
    const trimmed = fullName.trim();
    const payload: UpdateDisplayNameRequest = { fullName: trimmed };
    return this.http
      .patch<ApiResponse<unknown>>(`${this.apiUrl}/me/display-name`, payload)
      .pipe(
        tap(() => {
          if (trimmed) {
            this.updateCurrentUser({ fullName: trimmed });
          }
        })
      );
  }

  changePassword(request: ChangePasswordRequest): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${this.apiUrl}/change-password`, request);
  }

  resendConfirmation(request: ResendConfirmationRequest): Observable<ApiResponse<unknown>> {
    const payload: ResendConfirmationRequest = {
      ...request,
      appUrl: request.appUrl || (typeof window !== 'undefined' ? window.location.origin : undefined)
    };
    return this.http.post<ApiResponse<unknown>>(`${this.apiUrl}/resend-confirmation`, payload);
  }

  getSocialAccounts(): Observable<SocialAccountsResponseDto> {
    return this.http
      .get<ApiResponse<SocialAccountsResponseDto>>(`${this.apiUrl}/social-accounts`)
      .pipe(map(res => res.data ?? { hasPassword: true, accounts: [] }));
  }

  linkSocialAccount(request: LinkSocialAccountRequest): Observable<SocialIdentityDto> {
    return this.http
      .post<ApiResponse<SocialIdentityDto>>(`${this.apiUrl}/social-accounts/link`, {
        idToken: request.idToken,
        provider: request.provider || 'Google'
      })
      .pipe(map(res => res.data as SocialIdentityDto));
  }

  unlinkSocialAccount(provider: string): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.apiUrl}/social-accounts/${encodeURIComponent(provider)}`);
  }
}
