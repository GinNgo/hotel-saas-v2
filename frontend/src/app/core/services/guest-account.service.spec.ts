import '@angular/compiler';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injector } from '@angular/core';
import { of, Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { GuestAccountService } from './guest-account.service';

function setup() {
  const auth = { currentUser: { id: 'a', fullName: 'Khách 1234' }, updateCurrentUser: vi.fn() };
  const response = new Subject<{ data: unknown }>();
  const http = { get: vi.fn((_url: string, _request?: { params: HttpParams }) => response), patch: vi.fn() };
  const injector = Injector.create({ providers: [
    GuestAccountService,
    { provide: HttpClient, useValue: http },
    { provide: AuthService, useValue: auth },
  ] });
  return { service: injector.get(GuestAccountService), auth, response, http };
}

describe('Guest booking history', () => {
  it('passes trimmed search and ordering together with the requested page', () => {
    const { service, http } = setup();
    service.getBookings(3, 20, { search: '  Hải Vân  ', sortBy: 'totalAmount', sortDirection: 'desc' }).subscribe();
    expect(http.get).toHaveBeenCalledWith(expect.stringMatching(/guest\/bookings$/), {
      params: expect.objectContaining({}),
    });
    const [, request] = http.get.mock.calls[0];
    const params = request!.params;
    expect(Object.fromEntries(params.keys().map(key => [key, params.get(key)]))).toEqual({
      page: '3', pageSize: '20', search: 'Hải Vân', sortBy: 'totalAmount', sortDirection: 'desc',
    });
  });
});

describe('Guest account badge', () => {
  it('shares pending profile reads and updates a phone session from the saved identity', () => {
    const { service, auth, response, http } = setup();
    service.getMe().subscribe();
    service.getMe().subscribe();
    expect(http.get).toHaveBeenCalledOnce();
    const me = { fullName: 'Hoàng Lan', avatarUrl: 'https://example.test/lan.jpg' };
    response.next({ data: { id: 'a', ...me } });
    response.complete();
    expect(auth.updateCurrentUser).toHaveBeenCalledExactlyOnceWith(me);
    service.getMe().subscribe();
    expect(http.get).toHaveBeenCalledTimes(2);
  });

  it('does not restore an old portrait after removal', () => {
    const { service, auth, response, http } = setup();
    service.getMe().subscribe();
    http.patch.mockReturnValue(of({ data: { id: 'a', fullName: 'An', avatarUrl: null } }));
    service.updateMe('An', '').subscribe();
    response.next({ data: { id: 'a', fullName: 'Old', avatarUrl: 'https://example.test/old.jpg' } });
    expect(auth.updateCurrentUser).not.toHaveBeenCalled();
  });

  it('clears a previous badge and ignores a late response, including after re-login', () => {
    const { service, response, auth } = setup();
    service.getLoyaltyProfile().subscribe();
    response.next({ data: { userId: 'a', memberships: [{ tier: 'Gold' }, { tier: 'Diamond' }] } });
    expect(service.currentTier()).toBe('Diamond');
    auth.currentUser.id = 'b';
    service.resetBadge();
    expect(service.currentTier()).toBeNull();
    auth.currentUser.id = 'a';
    response.next({ data: { userId: 'a', memberships: [{ tier: 'Diamond' }] } });
    expect(service.currentTier()).toBeNull();
  });
});
