import '@angular/compiler';
import { HttpBackend, HttpErrorResponse, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injector } from '@angular/core';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TokenStorageService } from '../services/token-storage.service';
import {
  ClientErrorTelemetryHandler,
  ClientErrorTelemetryPayload,
  ClientTelemetryReporter,
  generateClientCorrelationId,
  scrubTelemetryText
} from './client-error-telemetry.handler';

describe('ClientErrorTelemetryHandler & ClientTelemetryReporter', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function setupReporter(options?: { token?: string | null; routerUrl?: string; failTransport?: boolean }) {
    const capturedRequests: HttpRequest<ClientErrorTelemetryPayload>[] = [];
    const httpBackend: Pick<HttpBackend, 'handle'> = {
      handle: vi.fn((req: HttpRequest<unknown>) => {
        capturedRequests.push(req as HttpRequest<ClientErrorTelemetryPayload>);
        if (options?.failTransport) {
          return throwError(() => new HttpErrorResponse({ status: 503, url: req.url }));
        }
        return of(new HttpResponse({ status: 202, body: { accepted: true } }));
      })
    };

    const tokenStorage: Pick<TokenStorageService, 'getAccessToken'> = {
      getAccessToken: () => (options && 'token' in options ? options.token ?? null : 'valid-access-token')
    };

    const router: Pick<Router, 'url'> = {
      url: options?.routerUrl ?? '/reservations'
    };

    const injector = Injector.create({
      providers: [
        { provide: HttpBackend, useValue: httpBackend },
        { provide: TokenStorageService, useValue: tokenStorage },
        { provide: Router, useValue: router },
        { provide: ClientTelemetryReporter, deps: [Injector] },
        { provide: ClientErrorTelemetryHandler, deps: [Injector] }
      ]
    });

    return {
      injector,
      httpBackend,
      capturedRequests,
      reporter: injector.get(ClientTelemetryReporter),
      handler: injector.get(ClientErrorTelemetryHandler)
    };
  }

  it('generates unique client correlation IDs matching cli-<timestamp36>-<random>', () => {
    const first = generateClientCorrelationId();
    const second = generateClientCorrelationId();

    expect(first).toMatch(/^cli-[a-z0-9]+-[a-z0-9]+$/);
    expect(second).toMatch(/^cli-[a-z0-9]+-[a-z0-9]+$/);
    expect(first.length).toBeLessThanOrEqual(64);
    expect(first).not.toBe(second);
  });

  it('scrubs emails, VN phone numbers, Bearer tokens, JWTs, bank numbers, and lookupToken/PIN params', () => {
    const syntheticJwtHeader = `${'eyJ'}hbGciOiJIUzI1NiJ9`;
    const syntheticJwtPayload = `${'eyJ'}zdWIiOiJ1MSJ9`;
    const syntheticJwt = [syntheticJwtHeader, syntheticJwtPayload, 'syntheticSig1234'].join('.');
    const raw = [
      'User guest.vip@luxestay.vn failed',
      'phone=0901234567 alt=+84 912 345 678',
      'auth=Bearer synthetic-bearer-fixture',
      `jwt=${syntheticJwt}`,
      'stk=19034567890123 card=4111-2222-3333-4444',
      'url=/booking/status/tok_fixture_999?lookupToken=fixture123&pin=456789'
    ].join(' | ');

    const scrubbed = scrubTelemetryText(raw);

    expect(scrubbed).not.toContain('guest.vip@luxestay.vn');
    expect(scrubbed).toContain('***@***');
    expect(scrubbed).not.toContain('0901234567');
    expect(scrubbed).not.toContain('912 345 678');
    expect(scrubbed).not.toContain('synthetic-bearer-fixture');
    expect(scrubbed).not.toContain(syntheticJwtHeader);
    expect(scrubbed).not.toContain('syntheticSig1234');
    expect(scrubbed).not.toContain('19034567890123');
    expect(scrubbed).not.toContain('4111-2222-3333-4444');
    expect(scrubbed).not.toContain('tok_fixture_999');
    expect(scrubbed).not.toContain('fixture123');
    expect(scrubbed).not.toContain('456789');
  });

  it('transmits sanitized telemetry via HttpBackend when authenticated and caps field lengths', () => {
    const { reporter, capturedRequests } = setupReporter({
      routerUrl: `/booking/status/fixtureLookup123?lookupToken=fixtureTok&pin=9999&pad=${'x'.repeat(250)}`
    });

    const longMessage = `Contact admin@hotel.vn Bearer token123 ${'a'.repeat(600)}`;
    const sent = reporter.report({
      errorCode: `ERR_${'Z'.repeat(100)}`,
      httpStatus: 500,
      message: longMessage,
      requestUrl: '/api/reservations'
    });

    expect(sent).toBe(true);
    expect(capturedRequests).toHaveLength(1);

    const req = capturedRequests[0];
    expect(req.method).toBe('POST');
    expect(req.url).toBe('/api/platform/monitoring/client-errors');
    expect(req.headers.get('Authorization')).toBe('Bearer valid-access-token');
    expect(req.headers.get('X-Correlation-Id')).toMatch(/^cli-/);

    const body = req.body!;
    expect(body.correlationId).toBe(req.headers.get('X-Correlation-Id'));
    expect(body.route.length).toBeLessThanOrEqual(200);
    expect(body.route).not.toContain('fixtureLookup123');
    expect(body.route).not.toContain('9999');
    expect(body.errorCode.length).toBeLessThanOrEqual(64);
    expect(body.httpStatus).toBe(500);
    expect(body.message.length).toBeLessThanOrEqual(500);
    expect(body.message).toContain('***@***');
    expect(body.message).not.toContain('admin@hotel.vn');
    expect(body.message).not.toContain('token123');
    expect(Date.parse(body.clientTimestampUtc)).not.toBeNaN();
  });

  it('skips telemetry transmission when unauthenticated', () => {
    const { reporter, capturedRequests } = setupReporter({ token: null });

    const sent = reporter.report({
      errorCode: 'HTTP_500',
      httpStatus: 500,
      message: 'Server exploded',
      requestUrl: '/api/rooms'
    });

    expect(sent).toBe(false);
    expect(capturedRequests).toHaveLength(0);
  });

  it('never sends telemetry for /platform/monitoring/client-errors or /health probes', () => {
    const { reporter, capturedRequests } = setupReporter();

    expect(
      reporter.report({
        errorCode: 'HTTP_500',
        httpStatus: 500,
        message: 'Telemetry failed',
        requestUrl: '/api/platform/monitoring/client-errors'
      })
    ).toBe(false);

    expect(
      reporter.report({
        errorCode: 'HTTP_503',
        httpStatus: 503,
        message: 'Health degraded',
        requestUrl: '/health/ready'
      })
    ).toBe(false);

    expect(capturedRequests).toHaveLength(0);
  });

  it('deduplicates identical error bursts within 5 seconds and resumes after 5 seconds', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-17T10:00:00.000Z'));

    const { reporter, capturedRequests } = setupReporter();

    expect(
      reporter.report({
        errorCode: 'TypeError',
        httpStatus: null,
        message: 'Cannot read properties of undefined',
        route: '/dashboard'
      })
    ).toBe(true);

    vi.advanceTimersByTime(4_000);
    expect(
      reporter.report({
        errorCode: 'TypeError',
        httpStatus: null,
        message: 'Cannot read properties of undefined',
        route: '/dashboard'
      })
    ).toBe(false);

    vi.advanceTimersByTime(1_001);
    expect(
      reporter.report({
        errorCode: 'TypeError',
        httpStatus: null,
        message: 'Cannot read properties of undefined',
        route: '/dashboard'
      })
    ).toBe(true);

    expect(capturedRequests).toHaveLength(2);
  });

  it('bounds the burst deduplication map to at most 128 entries under unique error floods', () => {
    const { reporter, capturedRequests } = setupReporter();

    for (let i = 0; i < 150; i++) {
      reporter.report({
        errorCode: 'FLOOD_ERR',
        httpStatus: 500,
        message: `Distinct error #${i}`,
        route: '/dashboard'
      });
    }

    expect(capturedRequests).toHaveLength(150);
    const cacheSize = (reporter as unknown as { recentErrorTimestamps: Map<string, number> })
      .recentErrorTimestamps.size;
    expect(cacheSize).toBeLessThanOrEqual(128);
  });

  it('swallows failed telemetry HttpBackend transport errors without throwing', () => {
    const { reporter, capturedRequests } = setupReporter({ failTransport: true });

    expect(() =>
      reporter.report({
        errorCode: 'HTTP_500',
        httpStatus: 500,
        message: 'Database timeout',
        requestUrl: '/api/payments'
      })
    ).not.toThrow();
    expect(capturedRequests).toHaveLength(1);
  });

  it('forwards unhandled Angular exceptions via ClientErrorTelemetryHandler and survives minimal injectors', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { handler, capturedRequests } = setupReporter({ routerUrl: '/rooms' });

    handler.handleError(new TypeError('Broken UI signal for owner@hotel.vn'));
    expect(consoleSpy).toHaveBeenCalledOnce();
    expect(capturedRequests).toHaveLength(1);
    expect(capturedRequests[0].body?.errorCode).toBe('TypeError');
    expect(capturedRequests[0].body?.httpStatus).toBeNull();
    expect(capturedRequests[0].body?.message).toBe('Broken UI signal for ***@***');

    // Minimal unit test bed without Injector or HttpBackend must not throw
    const bareHandler = new ClientErrorTelemetryHandler();
    expect(() => bareHandler.handleError(new Error('Minimal test error'))).not.toThrow();

    const minimalInjectorHandler = new ClientErrorTelemetryHandler(
      Injector.create({ providers: [] })
    );
    expect(() => minimalInjectorHandler.handleError({ rejection: new Error('Rejected promise') })).not.toThrow();
  });
});
