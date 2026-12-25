import { DOCUMENT } from '@angular/common';
import { afterNextRender, DestroyRef, Directive, ElementRef, inject, signal } from '@angular/core';

/** Keep decorative CSS loops idle outside the viewport and in background tabs. */
@Directive({ host: { '[class.in-view]': 'playing()' } })
export class VisibleMotionDirective {
  protected readonly playing = signal(false);

  constructor() {
    const element = inject(ElementRef<HTMLElement>).nativeElement;
    const document = inject(DOCUMENT);
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      let visible = false;
      const update = () => this.playing.set(visible && !document.hidden);
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      });
      observer.observe(element);
      document.addEventListener('visibilitychange', update);
      destroy.onDestroy(() => {
        observer.disconnect();
        document.removeEventListener('visibilitychange', update);
      });
    });
  }
}
