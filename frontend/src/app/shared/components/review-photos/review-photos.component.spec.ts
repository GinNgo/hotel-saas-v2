// @vitest-environment jsdom
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { ReviewPhotosComponent } from './review-photos.component';

describe('Review photo viewer', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('opens a full photo only on demand, supports keyboard navigation and closes on Escape', () => {
    const fixture = TestBed.createComponent(ReviewPhotosComponent);
    fixture.componentRef.setInput('photoIds', ['photo 1', 'photo-2']);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[role="dialog"]')).toBeNull();
    expect(el.querySelector('img')?.getAttribute('src')).toBe('/api/public/reviews/photos/photo%201?thumbnail=true');
    el.querySelectorAll<HTMLButtonElement>('button')[1].click();
    fixture.detectChanges();

    const dialog = el.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.querySelector('img')?.getAttribute('src')).toBe('/api/public/reviews/photos/photo-2');
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(dialog.querySelector('img')?.getAttribute('src')).toBe('/api/public/reviews/photos/photo%201');
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(el.querySelector('[role="dialog"]')).toBeNull();
  });

  it('does not leave stale images or a dialog behind when photo IDs change', () => {
    const fixture = TestBed.createComponent(ReviewPhotosComponent);
    fixture.componentRef.setInput('photoIds', ['first']);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    el.querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el.textContent).toContain('Ảnh lỗi');
    el.querySelector('button')!.click();
    fixture.detectChanges();
    expect(el.querySelector('[role="dialog"]')).not.toBeNull();
    fixture.componentRef.setInput('photoIds', ['second']);
    fixture.detectChanges();
    expect(el.querySelector('[role="dialog"]')).toBeNull();
    expect(el.textContent).not.toContain('Ảnh lỗi');
    fixture.componentRef.setInput('photoIds', null);
    fixture.detectChanges();
    expect(el.querySelector('button')).toBeNull();
  });
});
