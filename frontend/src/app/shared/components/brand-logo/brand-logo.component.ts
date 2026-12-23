import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .wordmark {
      display: block;
      aspect-ratio: 840 / 208;
      background-color: currentColor;
      mask: url('/luxestay-wordmark.svg') center / contain no-repeat;
    }
  `],
  template: `
    <a
      [style.color]="variant === 'light' ? '#FAD786' : '#88601F'"
      [routerLink]="linkTarget"
      [attr.aria-label]="showWordmark ? null : 'LuxeStay'"
      class="inline-flex items-center gap-2 min-h-11 min-w-11 justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg cursor-pointer"
    >
      <img
        [src]="variant === 'light' ? 'luxestay-mark-light.svg' : 'luxestay-mark.svg'"
        alt=""
        width="48"
        height="48"
        [class]="containerClass"
        class="shrink-0"
      />
      @if (showWordmark) {
        <div class="flex flex-col gap-0.5 min-w-0" [class]="size === 'sm' ? 'max-[355px]:sr-only' : ''">
          <div class="flex items-center gap-1.5">
            <span class="sr-only">LuxeStay</span>
            <span
              aria-hidden="true"
              class="wordmark"
              [class.w-20]="size === 'sm'"
              [class.w-24]="size === 'md'"
              [class.w-32]="size === 'lg'"
            ></span>
            @if (showCloudBadge) {
              <span class="px-1.5 py-0.5 rounded-full text-xs font-semibold leading-tight border border-current">
                Cloud
              </span>
            }
          </div>
          @if (showTagline) {
            <span [class]="taglineColorClass" class="text-xs font-medium tracking-wide leading-tight whitespace-nowrap">
              {{ tagline }}
            </span>
          }
        </div>
      }
    </a>
  `
})
export class BrandLogoComponent {
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() variant: 'dark' | 'light' = 'dark';
  @Input() showWordmark: boolean = true;
  @Input() showTagline: boolean = true;
  @Input() showCloudBadge: boolean = false;
  @Input() tagline: string = 'Đặt phòng & Nghỉ dưỡng';
  @Input() linkTarget: string = '/booking';

  get containerClass(): string {
    switch (this.size) {
      case 'sm': return 'w-8 h-8';
      case 'lg': return 'w-12 h-12';
      default: return 'w-10 h-10';
    }
  }

  get taglineColorClass(): string {
    return this.variant === 'light'
      ? 'text-[#D0DBD6]'
      : 'text-[var(--text-secondary)]';
  }
}
