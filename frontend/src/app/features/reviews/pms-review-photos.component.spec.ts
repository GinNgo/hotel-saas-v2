import '@angular/compiler';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { authInterceptor } from '../../core/interceptors/auth.interceptor';
import { TokenStorageService } from '../../core/services/token-storage.service';
import { PmsReviewPhotosComponent } from './pms-review-photos.component';

describe('Authenticated review photos', () => {
  const url = (id: string) => `${environment.apiUrl}/reviews/photos/${id}`;
  const jpeg = new Blob(['photo'], { type: 'image/jpeg' });
  const revoke = vi.fn();
  let fixture: ComponentFixture<PmsReviewPhotosComponent>;
  let http: HttpTestingController;
  let host: HTMLElement;

  beforeEach(() => {
    let nextId = 0;
    revoke.mockClear();
    vi.stubGlobal('URL', class extends URL {
      static override createObjectURL = () => 'blob:review-' + ++nextId;
      static override revokeObjectURL = revoke;
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: TokenStorageService, useValue: {
          sessionChangedInAnotherTab: () => false,
          getAccessToken: () => 'test-session',
          getActivePropertyId: () => 'branch-a'
        } }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PmsReviewPhotosComponent);
    host = fixture.nativeElement;
    fixture.componentRef.setInput('guestName', 'An');
    fixture.componentRef.setInput('photoIds', ['first', 'second']);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.unstubAllGlobals();
    http.verify();
  });

  it('requests thumbnails in the staff context and only opens full images on demand', () => {
    for (const id of ['first', 'second']) {
      const thumbnail = http.expectOne(url(id) + '?thumbnail=true');
      expect(thumbnail.request.responseType).toBe('blob');
      expect(thumbnail.request.headers.get('Authorization')).toBe('Bearer test-session');
      expect(thumbnail.request.headers.get('X-Property-Id')).toBe('branch-a');
      thumbnail.flush(jpeg);
    }
    fixture.detectChanges();
    http.expectNone(url('first'));
    const dialog = host.querySelector('dialog')!;
    dialog.showModal = vi.fn();
    host.querySelector<HTMLButtonElement>('[aria-label="Xem ảnh đánh giá 1 của An"]')!.click();
    fixture.detectChanges();
    expect(dialog.showModal).toHaveBeenCalledOnce();
    http.expectOne(url('first')).flush(jpeg);
    fixture.detectChanges();
    expect(dialog.querySelector('img')?.getAttribute('src')).toBe('blob:review-3');
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    fixture.detectChanges();
    expect(revoke).toHaveBeenCalledWith('blob:review-3');
    http.expectOne(url('second')).flush(jpeg);
    fixture.detectChanges();
    expect(dialog.querySelector('img')?.alt).toContain('2');
    dialog.dispatchEvent(new Event('close'));
    fixture.detectChanges();
    expect(revoke).toHaveBeenCalledWith('blob:review-4');
    expect(dialog.querySelector('img')).toBeNull();
  });

  it('allows retry without a public fallback and frees blobs when the review changes', () => {
    http.expectOne(url('first') + '?thumbnail=true').flush(null, { status: 404, statusText: 'Missing' });
    const pending = http.expectOne(url('second') + '?thumbnail=true');
    fixture.detectChanges();
    expect(host.querySelector('img')).toBeNull();
    host.querySelector<HTMLButtonElement>('[aria-label^="Thử tải lại"]')!.click();
    fixture.detectChanges();
    http.expectOne(url('first') + '?thumbnail=true').flush(jpeg);
    fixture.detectChanges();
    expect(host.querySelector('img')?.getAttribute('src')).toBe('blob:review-1');
    fixture.componentRef.setInput('photoIds', []);
    fixture.detectChanges();
    expect(pending.cancelled).toBe(true);
    expect(revoke).toHaveBeenCalledWith('blob:review-1');
  });
});
