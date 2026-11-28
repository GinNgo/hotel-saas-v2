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

  getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  /**
   * Persists the active token pair and invalidates reactive permission checks. A refreshed token
   * can change the granted actions without changing the current user, property, or role name.
   * @param accessToken Access token holding the currently granted permissions.
   * @param refreshToken Refresh token paired with the access token.
   * @returns Nothing.
   */
  setTokens(accessToken: string, refreshToken: string): void {
    localStorage.setItem(this.ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
    this.tokenRevision.set(untracked(this.tokenRevision) + 1);
  }

  /**
   * Clears stored session and property context, then invalidates reactive permission checks so
   * views stop using grants from the cleared session.
   * @returns Nothing.
   */
  clearTokens(): void {
    localStorage.removeItem(this.ACCESS_TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.ACTIVE_PROPERTY_ID_KEY);
    localStorage.removeItem(this.ACTIVE_PROPERTY_NAME_KEY);
    localStorage.removeItem(this.ACTIVE_PROPERTY_CODE_KEY);
    localStorage.removeItem(this.MEMBERSHIPS_KEY);
    localStorage.removeItem(this.CONTEXT_MODE_KEY);
    this.tokenRevision.set(untracked(this.tokenRevision) + 1);
  }

  getContextMode(): 'hq' | 'branch' | null {
    const mode = localStorage.getItem(this.CONTEXT_MODE_KEY);
    return mode === 'hq' || mode === 'branch' ? mode : null;
  }

  setContextMode(mode: 'hq' | 'branch'): void {
    localStorage.setItem(this.CONTEXT_MODE_KEY, mode);
  }

  clearContextMode(): void {
    localStorage.removeItem(this.CONTEXT_MODE_KEY);
  }

  getActivePropertyId(): string | null {
    if (this.getContextMode() === 'hq') {
      return null;
    }
    const stored = localStorage.getItem(this.ACTIVE_PROPERTY_ID_KEY);
    if (stored) return stored;
    // Fallback to token claim if present
    const decoded = this.getDecodedToken();
    return decoded?.propertyId || decoded?.pid || null;
  }

  getActivePropertyName(): string | null {
    return localStorage.getItem(this.ACTIVE_PROPERTY_NAME_KEY);
  }

  getActivePropertyCode(): string | null {
    return localStorage.getItem(this.ACTIVE_PROPERTY_CODE_KEY);
  }

  setActiveProperty(propertyId: string, propertyName?: string | null, propertyCode?: string | null): void {
    localStorage.setItem(this.ACTIVE_PROPERTY_ID_KEY, propertyId);
    this.setContextMode('branch');
    if (propertyName) {
      localStorage.setItem(this.ACTIVE_PROPERTY_NAME_KEY, propertyName);
    }
    if (propertyCode) {
      localStorage.setItem(this.ACTIVE_PROPERTY_CODE_KEY, propertyCode);
    }
  }

  clearActiveProperty(): void {
    localStorage.removeItem(this.ACTIVE_PROPERTY_ID_KEY);
    localStorage.removeItem(this.ACTIVE_PROPERTY_NAME_KEY);
    localStorage.removeItem(this.ACTIVE_PROPERTY_CODE_KEY);
  }

  getMemberships(): UserMembershipDto[] {
    const raw = localStorage.getItem(this.MEMBERSHIPS_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as UserMembershipDto[];
    } catch {
      return [];
    }
  }

  setMemberships(memberships: UserMembershipDto[]): void {
    localStorage.setItem(this.MEMBERSHIPS_KEY, JSON.stringify(memberships));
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
