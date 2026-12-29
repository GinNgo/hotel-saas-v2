import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { HttpHandlerFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { TokenStorageService } from '../services/token-storage.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor public auth X-Property-Id exclusions', () => {
  async function runRequest(
    url: string, stale = false, method: 'GET' | 'POST' = 'POST', globalRole = 'Customer'
  ): Promise<HttpRequest<unknown>> {
    let captured!: HttpRequest<unknown>;
    const injector = Injector.create({
      providers: [
        {
          provide: TokenStorageService,
          useValue: {
            sessionChangedInAnotherTab: () => stale,
            getAccessToken: () => 'jwt-token-123',
            getDecodedToken: () => ({ globalRole }),
            getActivePropertyId: () => 'prop-abc-123'
          }
        }
      ]
    });
    const next: HttpHandlerFn = (req) => {
      captured = req;
      return of(new HttpResponse({ status: 200 }));
    };
    const req = method === 'GET' ? new HttpRequest('GET', url) : new HttpRequest('POST', url, {});
    await firstValueFrom(runInInjectionContext(injector, () => authInterceptor(req, next)));
    return captured;
  }

  it('blocks reads and refreshes from the previous branch before forwarding', async () => {
    await expect(runRequest('/api/properties', true, 'GET')).rejects.toThrow('thẻ khác');
    await expect(runRequest('/api/auth/refresh-token', true)).rejects.toThrow('thẻ khác');
  });

  it('uses only the public catalog for a platform admin on the booking chat', async () => {
    const req = await runRequest('/api/ai/chat', false, 'POST', 'SuperAdmin');
    expect(req.headers.has('Authorization')).toBe(false);
    expect(req.headers.has('X-Property-Id')).toBe(false);
    await expect(runRequest('/api/ai/chat', true, 'POST', 'SuperAdmin')).rejects.toThrow('thẻ khác');
  });

  it.each([
    ['TenantStaff', '/api/ai/chat'],
    ['Customer', '/api/ai/chat'],
    ['Customer', '/api/guest/conversations'],
    ['Customer', '/api/guest/conversations/123/messages'],
    ['SuperAdmin', '/api/guest/conversations'],
    ['SuperAdmin', '/api/ai/concierge'],
    ['SuperAdmin', '/api/ai/chat/usage'],
    ['SuperAdmin', '/api/platform/tenants?next=/api/ai/chat']
  ])('preserves the authenticated scope for %s on %s', async (role, path) => {
    const req = await runRequest(path, false, 'POST', role);
    expect(req.headers.get('Authorization')).toBe('Bearer jwt-token-123');
    expect(req.headers.get('X-Property-Id')).toBe('prop-abc-123');
  });

  it('never borrows another account’s credentials on a fresh login', async () => {
    const req = await runRequest('/api/auth/login', true);
    expect(req.headers.has('Authorization')).toBe(false);
    expect(req.headers.has('X-Property-Id')).toBe(false);
  });

  it('rejects a stale write even with a login path in the query string', async () => {
    await expect(runRequest('/api/reservations?returnUrl=/auth/login', true)).rejects.toThrow('thẻ khác');
  });

  it.each([
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/google-login',
    '/api/auth/verify-phone-firebase',
    '/api/auth/forgot-password',
    '/api/auth/reset-password',
    '/api/auth/reset-password-phone'
  ])('omits X-Property-Id header on public auth endpoint %s', async (url) => {
    const req = await runRequest(url);
    expect(req.headers.has('X-Property-Id')).toBe(false);
  });

  it('attaches Authorization and X-Property-Id on protected endpoints', async () => {
    const req = await runRequest('/api/rooms');
    expect(req.headers.get('Authorization')).toBe('Bearer jwt-token-123');
    expect(req.headers.get('X-Property-Id')).toBe('prop-abc-123');
  });
});
