import '@angular/compiler';
import { Injector } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { TokenStorageService } from './token-storage.service';

describe('Guest session initialization', () => {
  function create(role: string) {
    const http = {
      get: vi.fn().mockReturnValue(of([])),
      patch: vi.fn().mockReturnValue(of({ success: true })),
      post: vi.fn().mockReturnValue(of({
        accessToken: 'guest-token', refreshToken: 'refresh',
        user: { id: 'guest', email: 'guest@example.test', fullName: 'Guest', globalRole: role, tenantId: null },
        memberships: []
      }))
    };
    const tokens = {
      getDecodedToken: () => ({ sub: 'guest', email: 'guest@example.test', fullName: 'Guest', globalRole: role }),
      isTokenExpired: () => false,
      getMemberships: () => [], getActivePropertyId: () => 'old-staff-property',
      getActivePropertyName: () => 'Old property', getActivePropertyCode: () => 'OLD',
      setTokens: vi.fn(), setMemberships: vi.fn(), clearActiveProperty: vi.fn(),
      getRefreshToken: () => null, clearTokens: vi.fn()
    };
    const injector = Injector.create({ providers: [AuthService,
      { provide: HttpClient, useValue: http },
      { provide: TokenStorageService, useValue: tokens },
      { provide: Router, useValue: { navigate: vi.fn() } }
    ] });
    return { service: injector.get(AuthService), router: injector.get(Router), http, tokens };
  }

  it.each(['TenantStaff', 'SuperAdmin'])('returns %s to management login after logout', role => {
    const { service, router, tokens } = create(role);
    service.logout();
    expect(tokens.clearTokens).toHaveBeenCalledOnce();
    expect(service.currentUser).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { portal: 'admin' } });
  });

  it.each(['Customer', 'Guest'])('keeps %s on guest login after logout', role => {
    const { service, router } = create(role);
    service.logout();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it.each(['Customer', 'Guest', 'SuperAdmin'])('does not restore staff context or request memberships for %s', role => {
    const { service, http } = create(role);
    expect(service.activePropertyId()).toBeNull();
    expect(http.get).not.toHaveBeenCalled();
  });

  it('does not request staff memberships after customer password login', () => {
    const { service, http, tokens } = create('Customer');
    http.get.mockClear();
    service.activePropertyId.set('old-staff-property');
    service.login({ email: 'guest@example.test', password: 'synthetic' }).subscribe();
    expect(http.get).not.toHaveBeenCalled();
    expect(service.activePropertyId()).toBeNull();
    expect(tokens.clearActiveProperty).toHaveBeenCalled();
  });

  it('preserves staff context initialization', () => {
    const { service } = create('TenantStaff');
    expect(service.activePropertyId()).toBe('old-staff-property');
  });

  it('switchToChainHq sends { propertyId: null }, stores new tokens, clears activePropertyId, and updates roleName', () => {
    const { service, http, tokens } = create('TenantStaff');
    service.activePropertyId.set('branch-1');
    service.activePropertyName.set('Chi nhánh Đà Nẵng');
    service.activePropertyCode.set('DN01');

    http.post.mockReturnValue(
      of({
        data: {
          accessToken: 'hq-access-token',
          refreshToken: 'hq-refresh-token',
          expiresAtUtc: '2026-12-31T00:00:00Z',
          currentContext: {
            tenantId: 'tenant-1',
            propertyId: null,
            scope: 'TenantWide',
            roleName: 'Owner',
          },
        },
      })
    );

    let receivedPropertyId: string | null | undefined;
    service.switchToChainHq().subscribe((res) => {
      receivedPropertyId = res.currentContext.propertyId;
    });

    expect(http.post).toHaveBeenCalledWith(
      expect.stringContaining('/auth/switch-context'),
      { propertyId: null }
    );
    expect(tokens.setTokens).toHaveBeenCalledWith('hq-access-token', 'hq-refresh-token');
    expect(tokens.clearActiveProperty).toHaveBeenCalled();
    expect(service.activePropertyId()).toBeNull();
    expect(service.activePropertyName()).toBeNull();
    expect(service.activePropertyCode()).toBeNull();
    expect(service.activeRoleName()).toBe('Owner');
    expect(receivedPropertyId).toBeNull();
  });

  it('sends both email and identifier with rememberMe on login, updates display name via PATCH, and resets password via phone OTP', () => {
    const { service, http, tokens } = create('Customer');

    service.login({ identifier: '0912345678', password: 'Password@1', rememberMe: false }).subscribe();
    expect(http.post).toHaveBeenCalledWith(
      expect.stringContaining('/auth/login'),
      { email: '0912345678', identifier: '0912345678', password: 'Password@1', rememberMe: false }
    );
    expect(tokens.setTokens).toHaveBeenCalledWith('guest-token', 'refresh', false);

    service.googleLogin('google-id-tok', false).subscribe();
    expect(http.post).toHaveBeenCalledWith(
      expect.stringContaining('/auth/google-login'),
      { idToken: 'google-id-tok', rememberMe: false }
    );

    service.googleLogin('staff-id-tok', false, true).subscribe();
    expect(http.post).toHaveBeenCalledWith(
      expect.stringContaining('/auth/google-login'),
      { idToken: 'staff-id-tok', rememberMe: false, managementOnly: true }
    );

    service.verifyPhoneFirebase({ firebaseIdToken: 'fb-tok', rememberMe: false }).subscribe();
    expect(http.post).toHaveBeenCalledWith(
      expect.stringContaining('/auth/verify-phone-firebase'),
      { firebaseIdToken: 'fb-tok', rememberMe: false }
    );

    service.updateDisplayName('  Nguyễn Minh An  ').subscribe();
    expect(http.patch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/me/display-name'),
      { fullName: 'Nguyễn Minh An' }
    );
    expect(service.currentUser?.fullName).toBe('Nguyễn Minh An');

    service.resetPasswordByPhone('fb-reset-tok', 'StrongPass@123').subscribe();
    expect(http.post).toHaveBeenCalledWith(
      expect.stringContaining('/auth/reset-password-phone'),
      { firebaseIdToken: 'fb-reset-tok', newPassword: 'StrongPass@123' }
    );
  });
});
