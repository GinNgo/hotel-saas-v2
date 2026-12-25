import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

// Main contour and optional translucent detail. Both follow the control's foreground.
const paths = {
  explore: [
    'M21.25 12a9.25 9.25 0 1 1-18.5 0 9.25 9.25 0 0 1 18.5 0ZM16.4 7.6l-2.8 6-6 2.8 2.8-6 6-2.8Z',
    'm16.4 7.6-2.8 6-3.2-3.2z',
  ],
  map: [
    'm2.75 5 6-2.25 6.5 2.5 6-2.25v16l-6 2.25-6.5-2.5-6 2.25zM8.75 3v16m6.5-14v16',
    'm8.75 2.75 6.5 2.5v16l-6.5-2.5z',
  ],
  pin: [
    'M19.25 10c0 5.1-5.6 10-7.25 11.25C10.35 20 4.75 15.1 4.75 10a7.25 7.25 0 1 1 14.5 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    'M19.25 10c0 5.1-5.6 10-7.25 11.25C10.35 20 4.75 15.1 4.75 10a7.25 7.25 0 1 1 14.5 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  ],
  hotel: [
    'M2 21h20M4 21V5h11v16m0-12h5v12M7 5V2.5h5V5M7.5 9H8m3 0h.5m-4 4H8m3 0h.5M8 21v-4h3v4',
    'M15 9h5v12h-5zM8 17h3v4H8z',
  ],
  house: [
    'm2 11 10-8.2L22 11M5 9v11.5h14V9m-9 11.5v-7h4v7',
    'M5 9 12 3l7 6v2H5z',
  ],
  offers: [
    'M2.5 6.25A1.75 1.75 0 0 1 4.25 4.5h15.5a1.75 1.75 0 0 1 1.75 1.75v3.3a2.5 2.5 0 0 0 0 4.9v3.3a1.75 1.75 0 0 1-1.75 1.75H4.25a1.75 1.75 0 0 1-1.75-1.75v-3.3a2.5 2.5 0 0 0 0-4.9zM9 15l6-6M9.5 9.5h.01m5 5h.01',
    'M3 4.5h18V8H3z',
  ],
  booking: [
    'M6 2.75h12a1.5 1.5 0 0 1 1.5 1.5v17L16 19l-4 2.25L8 19l-3.5 2.25v-17A1.5 1.5 0 0 1 6 2.75ZM8.5 7H15m-6.5 4H15m-6.5 4h3',
    'M4.5 4h15v5.25h-15z',
  ],
  search: [
    'M17.75 10.25A7.5 7.5 0 1 1 2.75 10.25a7.5 7.5 0 1 1 15 0ZM15.75 15.75l5.5 5.5',
    'M17.75 10.25A7.5 7.5 0 1 1 2.75 10.25a7.5 7.5 0 1 1 15 0Z',
  ],
  profile: [
    'M16.25 7a4.25 4.25 0 1 1-8.5 0 4.25 4.25 0 0 1 8.5 0ZM4 21v-1.25C4 16.2 7 14 12 14s8 2.2 8 5.75V21',
    'M4 21v-1.25C4 16.2 7 14 12 14s8 2.2 8 5.75V21z',
  ],
  phone: [
    'M7.7 3.5 10 8.2l-2.2 2a15.5 15.5 0 0 0 6 6l2-2.2 4.7 2.3c.7.4 1 1.1.8 1.9l-.6 2a1.8 1.8 0 0 1-2 1.2C11 20.4 3.6 13 2.6 5.3a1.8 1.8 0 0 1 1.2-2l2-.6c.8-.2 1.5.1 1.9.8ZM15 3a8 8 0 0 1 6 6m-6-2.5a4.5 4.5 0 0 1 2.5 2.5',
  ],
  night: [
    'M20.75 14.5A9 9 0 1 1 9.5 3.25 9 9 0 0 0 20.75 14.5ZM16.5 3v5m-2.5-2.5h5',
    'M20.75 14.5A9 9 0 1 1 9.5 3.25 9 9 0 0 0 20.75 14.5Z',
  ],
  day: [
    'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19m0-14-1.4 1.4M6.4 17.6 5 19',
    'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
  ],
  calendar: [
    'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M7.5 2.5v5m9-5v5M7.5 14h.25M12 14h.25m4.25 0h.25M7.5 17.5h.25M12 17.5h.25',
    'M3 5h18v5H3z',
  ],
  time: [
    'M21.25 12a9.25 9.25 0 1 1-18.5 0 9.25 9.25 0 0 1 18.5 0ZM12 6.5V12l3.75 2.25',
    'M12 2.75A9.25 9.25 0 0 1 20 16.63L12 12z',
  ],
  stays: [
    'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2ZM9 7V3.5h6V7M7.5 7v13m9-13v13M6 20v1.5M18 20v1.5',
    'M7.5 7h9v13h-9z',
  ],
  wallet: [
    'M20 10.5V7H5.25a2 2 0 0 1-.4-3.96L17 2.5V7M3.25 5v13a2.5 2.5 0 0 0 2.5 2.5H20V17m1.5-6H17a3 3 0 0 0 0 6h4.5v-6ZM17 14h.15',
    'M21.5 11H17a3 3 0 0 0 0 6h4.5z',
  ],
  secure: [
    'm12 2.5 8 3v6c0 5.25-4.1 8.1-8 10-3.9-1.9-8-4.75-8-10v-6zM8.5 11.75l2.25 2.5L16 9',
    'M12 2.5v19c-3.9-1.9-8-4.75-8-10v-6z',
  ],
  chat: [
    'M3 7a3.5 3.5 0 0 1 3.5-3.5h11A3.5 3.5 0 0 1 21 7v8a3.5 3.5 0 0 1-3.5 3.5h-8L4 22v-4.5Q3 16.25 3 15ZM8 11h.2m3.7 0h.2m3.7 0h.2',
    'M3 14h18l-1 4H9.5L4 22z',
  ],
  heart: [
    'M12 21C9 18.6 2 13.7 2 8.6 2 3 9 1.1 12 6c3-4.9 10-3 10 2.6 0 5.1-7 10-10 12.4Z',
  ],
  mail: [
    'M5 4.5h14q2 0 2 2v11q0 2-2 2H5q-2 0-2-2v-11q0-2 2-2ZM3.5 6 12 13l8.5-7',
    'M3 5h18l-9 8z',
  ],
  help: [
    'M21.25 12a9.25 9.25 0 1 1-18.5 0 9.25 9.25 0 0 1 18.5 0ZM9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14M12 17h.05',
  ],
  filters: [
    'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  ],
  list: [
    'M4 5h1v1H4zM4 11.5h1v1H4zM4 18h1v1H4zM10 5.5h11M10 12h11M10 18.5h11',
  ],
  edit: [
    'm4 15 11.5-11.5a2.1 2.1 0 0 1 3 0l2 2a2.1 2.1 0 0 1 0 3L9 20l-6 1zM14 5l5 5M4 15l5 5',
    'm4 15 5 5-6 1z',
  ],
  exit: [
    'M11 3.5H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h6M9 12h12m-4.5-4.5L21 12l-4.5 4.5',
  ],
  crosshair: [
    'M19.25 12a7.25 7.25 0 1 1-14.5 0 7.25 7.25 0 0 1 14.5 0ZM12 2v3m0 14v3M2 12h3m14 0h3M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
    'M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  ],
} as const satisfies Record<string, readonly [string, string?]>;

export type GuestIconName = keyof typeof paths;

@Component({
  selector: 'app-guest-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  styles: [`
    :host { flex: none; line-height: 0; vertical-align: middle; }
    svg { display: block; }
  `],
  template: `
    <svg viewBox="0 0 24 24" [attr.width]="size()" [attr.height]="size()"
         stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
         fill="none" fill-rule="evenodd" focusable="false" aria-hidden="true">
      @if (glyph()[1]; as accent) {
        <path [attr.d]="accent" stroke="none" fill="currentColor" opacity=".16" />
      }
      <path [attr.d]="glyph()[0]" [attr.fill]="filled() ? 'currentColor' : 'none'" />
    </svg>
  `,
})
export class GuestIconComponent {
  readonly name = input.required<GuestIconName>();
  readonly size = input(18);
  readonly filled = input(false);
  protected readonly glyph = computed<readonly [string, string?]>(() => paths[this.name()]);
}
