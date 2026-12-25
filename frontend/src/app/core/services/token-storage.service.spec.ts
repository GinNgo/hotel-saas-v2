import '@angular/compiler';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TokenStorageService } from './token-storage.service';

if (typeof localStorage === 'undefined' || typeof sessionStorage === 'undefined') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, {
    window: dom.window,
    localStorage: dom.window.localStorage,
    sessionStorage: dom.window.sessionStorage
  });
}

describe('TokenStorageService RememberMe persistence', () => {
  let service: TokenStorageService;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    service = new TokenStorageService();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('blocks stale tabs after a persistent branch change while keeping the active tab usable', () => {
    service.setTokens('branch-A', 'refresh-A', true);
    const otherTab = new TokenStorageService();
    service.setTokens('branch-B', 'refresh-B');
    expect(service.sessionChangedInAnotherTab()).toBe(false);
    expect(otherTab.sessionChangedInAnotherTab()).toBe(true);
    expect(new TokenStorageService().sessionChangedInAnotherTab()).toBe(false);
  });

  it('stores tokens in localStorage when rememberMe=true and clears stale sessionStorage', () => {
    sessionStorage.setItem('hotel_saas_access_token', 'stale-session-access');
    sessionStorage.setItem('hotel_saas_refresh_token', 'stale-session-refresh');

    service.setTokens('persist-access', 'persist-refresh', true);

    expect(localStorage.getItem('hotel_saas_access_token')).toBe('persist-access');
    expect(localStorage.getItem('hotel_saas_refresh_token')).toBe('persist-refresh');
    expect(sessionStorage.getItem('hotel_saas_access_token')).toBeNull();
    expect(sessionStorage.getItem('hotel_saas_refresh_token')).toBeNull();
    expect(service.getAccessToken()).toBe('persist-access');
    expect(service.getRefreshToken()).toBe('persist-refresh');
    expect(service.isPersistentSession()).toBe(true);
  });

  it('stores tokens in sessionStorage when rememberMe=false and clears stale localStorage', () => {
    localStorage.setItem('hotel_saas_access_token', 'stale-local-access');
    localStorage.setItem('hotel_saas_refresh_token', 'stale-local-refresh');
    localStorage.setItem('hotel_saas_active_property_id', 'old-prop');

    service.setTokens('session-access', 'session-refresh', false);
    service.setActiveProperty('prop-session', 'Session Branch', 'SB1');

    expect(sessionStorage.getItem('hotel_saas_access_token')).toBe('session-access');
    expect(sessionStorage.getItem('hotel_saas_refresh_token')).toBe('session-refresh');
    expect(sessionStorage.getItem('hotel_saas_active_property_id')).toBe('prop-session');
    expect(localStorage.getItem('hotel_saas_access_token')).toBeNull();
    expect(localStorage.getItem('hotel_saas_active_property_id')).toBeNull();
    expect(service.getAccessToken()).toBe('session-access');
    expect(service.getActivePropertyId()).toBe('prop-session');
    expect(service.isPersistentSession()).toBe(false);
  });

  it('preserves active storage mode when refreshing tokens without rememberMe flag and clears both storages on logout', () => {
    service.setTokens('session-access-1', 'session-refresh-1', false);
    service.setTokens('session-access-2', 'session-refresh-2');

    expect(sessionStorage.getItem('hotel_saas_access_token')).toBe('session-access-2');
    expect(localStorage.getItem('hotel_saas_access_token')).toBeNull();

    service.clearTokens();
    expect(sessionStorage.getItem('hotel_saas_access_token')).toBeNull();
    expect(localStorage.getItem('hotel_saas_access_token')).toBeNull();
    expect(service.getAccessToken()).toBeNull();
  });
});
