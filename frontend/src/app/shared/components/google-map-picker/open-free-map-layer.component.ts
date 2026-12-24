import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, afterNextRender,
  effect, inject, input, output, signal,
} from '@angular/core';
import type { VectorMap } from './open-free-map';

/** Non-interactive background only. The parent owns the camera, markers and controls. */
@Component({
  selector: 'app-open-free-map-layer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'absolute inset-0 pointer-events-none overflow-hidden bg-[var(--surface-subtle)]',
    'aria-hidden': 'true',
  },
  template: '',
})
export class OpenFreeMapLayerComponent {
  readonly center = input.required<{ lat: number; lng: number }>();
  readonly zoom = input.required<number>();
  readonly size = input.required<{ width: number; height: number }>();
  readonly ready = output<void>();
  readonly failed = output<void>();

  private readonly layer = signal<VectorMap | null>(null);
  private readonly zone = inject(NgZone);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => this.zone.runOutsideAngular(() => this.start()));
    this.destroyRef.onDestroy(() => this.layer()?.dispose());
    effect(() => {
      const map = this.layer();
      if (!map) return;
      const center = this.center();
      const zoom = this.zoom();
      const size = this.size();
      this.zone.runOutsideAngular(() => map.update(center, zoom, size));
    });
  }

  private async start(): Promise<void> {
    const fail = () => {
      if (!this.destroyRef.destroyed) this.zone.run(() => this.failed.emit());
    };
    try {
      const { createVectorMap } = await import('./open-free-map');
      if (this.destroyRef.destroyed) return;
      const map = createVectorMap(this.host.nativeElement, () => {
        if (!this.destroyRef.destroyed) this.zone.run(() => this.ready.emit());
      }, fail);
      this.layer.set(map);
    } catch {
      fail();
    }
  }
}
