import '@angular/compiler';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SocialAuthService } from './social-auth.service';

describe('Google Identity Services loading', () => {
  let service: SocialAuthService;
  const script = () => document.querySelector<HTMLScriptElement>('script#google-jssdk');
  const render = () => service.renderGoogleButton(document.createElement('div'), vi.fn());

  beforeEach(() => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Browser');
    service = new SocialAuthService();
  });

  afterEach(() => {
    script()?.remove();
    delete window.google;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shares a pending load, removes a failed script, and retries with a fresh script', async () => {
    const first = render();
    const second = render();
    const failed = script()!;
    expect(document.querySelectorAll('#google-jssdk')).toHaveLength(1);
    failed.dispatchEvent(new window.Event('error'));
    await expect(Promise.all([first, second])).resolves.toEqual([false, false]);
    expect(script()).toBeNull();

    const retry = render();
    const next = script()!;
    expect(next).not.toBe(failed);
    const renderButton = vi.fn();
    window.google = { accounts: { id: { initialize: vi.fn(), prompt: vi.fn(), renderButton } } };
    next.dispatchEvent(new window.Event('load'));
    await expect(retry).resolves.toBe(true);
    expect(renderButton).toHaveBeenCalledOnce();
  });

  it('returns control when the SDK never loads or fails to initialize', async () => {
    vi.useFakeTimers();
    const first = render();
    await vi.advanceTimersByTimeAsync(12000);
    await expect(first).resolves.toBe(false);
    expect(script()).toBeNull();
    const retry = render();
    script()!.dispatchEvent(new window.Event('load'));
    await expect(retry).resolves.toBe(false);
    expect(script()).toBeNull();
  });

  it('releases a pending fallback when Google gives no prompt notification', async () => {
    vi.useFakeTimers();
    window.google = { accounts: { id: { initialize: vi.fn(), prompt: vi.fn() } } };
    const result = expect(service.signInWithGoogle()).rejects.toThrow('hết thời gian chờ Google');
    await vi.advanceTimersByTimeAsync(60000);
    await result;
  });
});
