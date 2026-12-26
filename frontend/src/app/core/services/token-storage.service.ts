import { Injectable, signal, untracked } from '@angular/core';
import { jwtDecode } from 'jwt-decode';
import { UserMembershipDto } from '../models/auth.model';

export interface JwtPayload {
  sub: string;
  email: string;
  fullName: string;
  globalRole: string;
  tenantId?: string;
  propertyId?: string;
  pid?: string;
  scope?: string;
  roleName?: string;
  staffRole?: string;
  permissions?: string;
  exp: number;
}

@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly ACCESS_TOKEN_KEY = 'hotel_saas_access_token';
  private readonly REFRESH_TOKEN_KEY = 'hotel_saas_refresh_token';
  private readonly ACTIVE_PROPERTY_ID_KEY = 'hotel_saas_active_property_id';
  private readonly ACTIVE_PROPERTY_NAME_KEY = 'hotel_saas_active_property_name';
  private readonly ACTIVE_PROPERTY_CODE_KEY = 'hotel_saas_active_property_code';
  private readonly MEMBERSHIPS_KEY = 'hotel_saas_memberships';
  private readonly CONTEXT_MODE_KEY = 'hotelsaas_context_mode';
  private readonly tokenRevision = signal(0);
  // Persistent credentials are shared across tabs. A form rendered for A must never submit as B.
  private tabToken = this.getAccessToken();

  sessionChangedInAnotherTab(): boolean {
    return this.tabToken !== this.getAccessToken();
  }

  private readonly ALL_KEYS = [
    this.ACCESS_TOKEN_KEY,
    this.REFRESH_TOKEN_KEY,
    this.ACTIVE_PROPERTY_ID_KEY,
    this.ACTIVE_PROPERTY_NAME_KEY,
    this.ACTIVE_PROPERTY_CODE_KEY,
    this.MEMBERSHIPS_KEY,
    this.CONTEXT_MODE_KEY
  ] as const;

  private getStorageSafe(kind: 'local' | 'session'): Storage | null {
    try {
      const storage = kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage;
      return storage ?? null;
    } catch {
      return null;
    }
  }

  private resolveActiveStorage(): Storage | null {
    const session = this.getStorageSafe('session');
    const local = this.getStorageSafe('local');
    if (session?.getItem(this.ACCESS_TOKEN_KEY)) {
      return session;
    }
    if (local?.getItem(this.ACCESS_TOKEN_KEY)) {
      return local;
    }
    return local ?? session;
  }

  private clearStorageKeys(storage: Storage | null): void {
    if (!storage) return;
    for (const key of this.ALL_KEYS) {
      storage.removeItem(key);
    }
  }

  isPersistentSession(): boolean {
    const session = this.getStorageSafe('session');
    if (session?.getItem(this.ACCESS_TOKEN_KEY)) {
      return false;
    }
    return Boolean(this.getStorageSafe('local')?.getItem(this.ACCESS_TOKEN_KEY));
  }

  getAccessToken(): string | null {
    return this.resolveActiveStorage()?.getItem(this.ACCESS_TOKEN_KEY) ?? null;
  }

  getRefreshToken(): string | null {
    return this.resolveActiveStorage()?.getItem(this.REFRESH_TOKEN_KEY) ?? null;
  }

  /**
   * Persists the active token pair and invalidates reactive permission checks. A refreshed token
   * can change the granted actions without changing the current user, property, or role name.
   * When rememberMe is specified, stores in localStorage (true) or sessionStorage (false) and
   * clears the opposite storage so stale credentials never linger.
   * @param accessToken Access token holding the currently granted permissions.
   * @param refreshToken Refresh token paired with the access token.
   * @param rememberMe Optional persistence flag; omits to preserve the active session storage.
   * @returns Nothing.
   */
  setTokens(accessToken: string, refreshToken: string, rememberMe?: boolean): void {
    const local = this.getStorageSafe('local');
    const session = this.getStorageSafe('session');
    let target: Storage | null;

    if (rememberMe === true) {
      this.clearStorageKeys(session);
      target = local ?? session;
    } else if (rememberMe === false) {
      this.clearStorageKeys(local);
      target = session ?? local;
    } else {
      target = this.resolveActiveStorage();
    }

    target?.setItem(this.ACCESS_TOKEN_KEY, accessToken);
    target?.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
    this.tabToken = this.getAccessToken();
    this.tokenRevision.set(untracked(this.tokenRevision) + 1);
  }

  /**
   * Clears stored session and property context from both localStorage and sessionStorage,
   * then invalidates reactive permission checks so views stop using grants from the cleared session.
   * @returns Nothing.
   */
  clearTokens(): void {
    this.clearStorageKeys(this.getStorageSafe('local'));
    this.clearStorageKeys(this.getStorageSafe('session'));
    this.tabToken = null;
    this.tokenRevision.set(untracked(this.tokenRevision) + 1);
  }

  getContextMode(): 'hq' | 'branch' | null {
    const mode = this.resolveActiveStorage()?.getItem(this.CONTEXT_MODE_KEY);
    return mode === 'hq' || mode === 'branch' ? mode : null;
  }

  setContextMode(mode: 'hq' | 'branch'): void {
    this.resolveActiveStorage()?.setItem(this.CONTEXT_MODE_KEY, mode);
  }

  clearContextMode(): void {
    this.getStorageSafe('local')?.removeItem(this.CONTEXT_MODE_KEY);
    this.getStorageSafe('session')?.removeItem(this.CONTEXT_MODE_KEY);
  }

  getActivePropertyId(): string | null {
    if (this.getContextMode() === 'hq') {
      return null;
    }
    const stored = this.resolveActiveStorage()?.getItem(this.ACTIVE_PROPERTY_ID_KEY);
    if (stored) return stored;
    // Fallback to token claim if present
    const decoded = this.getDecodedToken();
    return decoded?.propertyId || decoded?.pid || null;
  }

  getActivePropertyName(): string | null {
    return this.resolveActiveStorage()?.getItem(this.ACTIVE_PROPERTY_NAME_KEY) ?? null;
  }

  getActivePropertyCode(): string | null {
    return this.resolveActiveStorage()?.getItem(this.ACTIVE_PROPERTY_CODE_KEY) ?? null;
  }

  setActiveProperty(propertyId: string, propertyName?: string | null, propertyCode?: string | null): void {
    const storage = this.resolveActiveStorage();
    storage?.setItem(this.ACTIVE_PROPERTY_ID_KEY, propertyId);
    this.setContextMode('branch');
    if (propertyName) {
      storage?.setItem(this.ACTIVE_PROPERTY_NAME_KEY, propertyName);
    }
    if (propertyCode) {
      storage?.setItem(this.ACTIVE_PROPERTY_CODE_KEY, propertyCode);
    }
  }

  clearActiveProperty(): void {
    for (const storage of [this.getStorageSafe('local'), this.getStorageSafe('session')]) {
      storage?.removeItem(this.ACTIVE_PROPERTY_ID_KEY);
      storage?.removeItem(this.ACTIVE_PROPERTY_NAME_KEY);
      storage?.removeItem(this.ACTIVE_PROPERTY_CODE_KEY);
    }
  }

  getMemberships(): UserMembershipDto[] {
    const raw = this.resolveActiveStorage()?.getItem(this.MEMBERSHIPS_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as UserMembershipDto[];
    } catch {
      return [];
    }
  }

  setMemberships(memberships: UserMembershipDto[]): void {
    this.resolveActiveStorage()?.setItem(this.MEMBERSHIPS_KEY, JSON.stringify(memberships));
  }

  isTokenExpired(): boolean {
    const token = this.getAccessToken();
    if (!token) return true;
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      return decoded.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  getDecodedToken(): JwtPayload | null {
    const token = this.getAccessToken();
    if (!token) return null;
    try {
      return jwtDecode<JwtPayload>(token);
    } catch {
      return null;
    }
  }

  /**
   * Returns the stored token's permission entries for callers that need to inspect the claims.
   * Authorization decisions use hasPermission to enforce tenant and platform role boundaries.
   * @returns The decoded permission entries, or an empty array for an unreadable claim.
   */
  getUserPermissions(): string[] {
    return this.parsePermissionClaim(this.getDecodedToken()?.permissions);
  }

  /**
   * Evaluates the active token's tenant permission bitmask. SuperAdmin is authorized separately
   * by platformAdminGuard and the shared audit route's platform exception. This keeps platform
   * sessions out of PMS features even if their token carries tenant permission entries.
   * @param functionCode Tenant feature whose permissions are being checked.
   * @param action Required action bits for that feature.
   * @returns Whether the token grants every required action bit for the tenant feature.
   */
  hasPermission(functionCode: string, action: number): boolean {
    // Keep localStorage authoritative while invalidating computed grants after in-app token updates.
    this.tokenRevision();
    const decoded = this.getDecodedToken();
    if (!decoded || decoded.globalRole === 'SuperAdmin') {
      return false;
    }

    const permissions = this.parsePermissionClaim(decoded.permissions);
    for (const permission of permissions) {
      const [grantedFunctionCode, grantedActionMask] = permission.split(':');
      if (grantedFunctionCode !== functionCode) {
        continue;
      }

      const grantedActions = Number.parseInt(grantedActionMask, 10);
      if ((grantedActions & action) === action) {
        return true;
      }
    }

    return false;
  }

  /**
   * Reads the JSON permission claim as a list of strings so malformed data cannot break a route
   * check or the sidebar while they evaluate the current token.
   * @param claim JSON permission claim from the decoded access token, when present.
   * @returns The declared entries, or an empty array if the claim is absent or malformed.
   */
  private parsePermissionClaim(claim: string | undefined): string[] {
    if (!claim) {
      return [];
    }

    try {
      const entries: unknown = JSON.parse(claim);
      if (!Array.isArray(entries)) {
        return [];
      }

      const permissions: string[] = [];
      for (const entry of entries) {
        if (typeof entry !== 'string') {
          return [];
        }
        permissions.push(entry);
      }
      return permissions;
    } catch {
      return [];
    }
  }
}
