import '@angular/compiler';
import { HttpErrorResponse, HttpHandlerFn, HttpHeaders, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { firstValueFrom, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ClientTelemetryReporter } from '../handlers/client-error-telemetry.handler';
import { correlationInterceptor } from './correlation.interceptor';

describe('correlationInterceptor', () => {
  function createInjector(reportMock = vi.fn().mockReturnValue(true)) {
    const injector = Injector.create({
      providers: [
        {
          provide: ClientTelemetryReporter,
          useValue: { report: reportMock }
        }
      ]
    });
    return { injector, reportMock };
  }

  it('attaches X-Correlation-Id on API requests when not already present', async () => {
    const { injector } = createInjector();
    let captured!: HttpRequest<unknown>;
    const next: HttpHandlerFn = req => {
      captured = req;
      return of(new HttpResponse({ status: 200 }));
    };

    await firstValueFrom(
      runInInjectionContext(injector, () => correlationInterceptor(new HttpRequest('GET', '/api/rooms'), next))
    );

    expect(captured.headers.get('X-Correlation-Id')).toMatch(/^cli-[a-z0-9]+-[a-z0-9]+$/);
  });

  it('preserves an existing X-Correlation-Id header without overwriting it', async () => {
    const { injector } = createInjector();
    let captured!: HttpRequest<unknown>;
    const next: HttpHandlerFn = req => {
      captured = req;
      return of(new HttpResponse({ status: 200 }));
    };

    const req = new HttpRequest('GET', '/api/reservations', {
      headers: new HttpHeaders({ 'X-Correlation-Id': 'req-existing-123' })
    });

    await firstValueFrom(runInInjectionContext(injector, () => correlationInterceptor(req, next)));

    expect(captured.headers.get('X-Correlation-Id')).toBe('req-existing-123');
  });

  it('does not attach X-Correlation-Id on non-API or cross-origin /api/ third-party URLs', async () => {
    const { injector } = createInjector();
    const nextCalls: HttpRequest<unknown>[] = [];
    const next: HttpHandlerFn = req => {
      nextCalls.push(req);
      return of(new HttpResponse({ status: 200 }));
    };

    await firstValueFrom(
      runInInjectionContext(injector, () =>
        correlationInterceptor(new HttpRequest('GET', 'https://identitytoolkit.googleapis.com/v1/accounts'), next)
      )
    );
    await firstValueFrom(
      runInInjectionContext(injector, () =>
        correlationInterceptor(new HttpRequest('GET', 'https://thirdparty.example.com/api/v1/items'), next)
      )
    );

    expect(nextCalls).toHaveLength(2);
    expect(nextCalls[0].headers.has('X-Correlation-Id')).toBe(false);
    expect(nextCalls[1].headers.has('X-Correlation-Id')).toBe(false);
  });

  it('reports HTTP 5xx errors with server X-Correlation-Id and rethrows unchanged', async () => {
    const { injector, reportMock } = createInjector();
    const serverError = new HttpErrorResponse({
      status: 502,
      url: '/api/payments',
      headers: new HttpHeaders({ 'X-Correlation-Id': 'srv-corr-502' }),
      error: { message: 'Upstream gateway failed', errorCode: 'ERR_GATEWAY' }
    });
    const next: HttpHandlerFn = () => throwError(() => serverError);

    const stream = runInInjectionContext(injector, () =>
      correlationInterceptor(new HttpRequest('GET', '/api/payments'), next)
    );

    await expect(firstValueFrom(stream)).rejects.toBe(serverError);
    expect(reportMock).toHaveBeenCalledWith({
      correlationId: 'srv-corr-502',
      errorCode: 'ERR_GATEWAY',
      httpStatus: 502,
      message: 'Upstream gateway failed',
      requestUrl: '/api/payments'
    });
  });

  it('reports network status 0 errors using generated request X-Correlation-Id', async () => {
    const { injector, reportMock } = createInjector();
    let sentCorrelationId = '';
    const networkError = new HttpErrorResponse({
      status: 0,
      url: '/api/dashboard/summary',
      statusText: 'Unknown Error'
    });
    const next: HttpHandlerFn = req => {
      sentCorrelationId = req.headers.get('X-Correlation-Id') ?? '';
      return throwError(() => networkError);
    };

    const stream = runInInjectionContext(injector, () =>
      correlationInterceptor(new HttpRequest('GET', '/api/dashboard/summary'), next)
    );

    await expect(firstValueFrom(stream)).rejects.toBe(networkError);
    expect(sentCorrelationId).toMatch(/^cli-/);
    expect(reportMock).toHaveBeenCalledWith(
      expect.objectContaining({
        correlationId: sentCorrelationId,
        errorCode: 'HTTP_NETWORK_ERROR',
        httpStatus: 0,
        requestUrl: '/api/dashboard/summary'
      })
    );
  });

  it('does not report HTTP 4xx errors or excluded /health and /client-errors URLs', async () => {
    const { injector, reportMock } = createInjector();

    const err403 = new HttpErrorResponse({ status: 403, url: '/api/platform/monitoring/overview' });
    await expect(
      firstValueFrom(
        runInInjectionContext(injector, () =>
          correlationInterceptor(new HttpRequest('GET', '/api/platform/monitoring/overview'), () => throwError(() => err403))
        )
      )
    ).rejects.toBe(err403);

    const errHealth = new HttpErrorResponse({ status: 503, url: '/health/ready' });
    await expect(
      firstValueFrom(
        runInInjectionContext(injector, () =>
          correlationInterceptor(new HttpRequest('GET', '/health/ready'), () => throwError(() => errHealth))
        )
      )
    ).rejects.toBe(errHealth);

    const errTelemetry = new HttpErrorResponse({ status: 500, url: '/api/platform/monitoring/client-errors' });
    await expect(
      firstValueFrom(
        runInInjectionContext(injector, () =>
          correlationInterceptor(
            new HttpRequest('POST', '/api/platform/monitoring/client-errors', {}),
            () => throwError(() => errTelemetry)
          )
        )
      )
    ).rejects.toBe(errTelemetry);

    expect(reportMock).not.toHaveBeenCalled();
  });

  it('works safely in minimal injectors without ClientTelemetryReporter', async () => {
    const minimalInjector = Injector.create({ providers: [] });
    const err500 = new HttpErrorResponse({ status: 500, url: '/api/rooms' });

    await expect(
      firstValueFrom(
        runInInjectionContext(minimalInjector, () =>
          correlationInterceptor(new HttpRequest('GET', '/api/rooms'), () => throwError(() => err500))
        )
      )
    ).rejects.toBe(err500);
  });
});
