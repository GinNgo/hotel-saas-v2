import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, beforeEach, it, expect } from 'vitest';
import { ExperienceFlagsService } from './experience-flags.service';

describe('Experience switches', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('keeps a disabled support channel and its actions out of navigation', async () => {
    const flags = TestBed.inject(ExperienceFlagsService);
    const done = flags.load();
    const request = TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/experience/features'));
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ data: { chat: true, history: true, images: false, support: false, voice: true, handover: true } });
    await done;
    expect([flags.chat(), flags.history(), flags.images()]).toEqual([true, true, false]);
    expect([flags.support(), flags.voice(), flags.handover()]).toEqual([false, false, false]);
  });

  it('falls back safely when an older backend has no switch endpoint', async () => {
    const flags = TestBed.inject(ExperienceFlagsService);
    const done = flags.load();
    TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/experience/features'))
      .flush(null, { status: 404, statusText: 'Not found' });
    await done;
    expect(flags.support() || flags.chat() || flags.history()).toBe(false);
  });
});
