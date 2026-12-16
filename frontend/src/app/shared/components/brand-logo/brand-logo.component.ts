import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a [routerLink]="linkTarget" class="inline-flex items-center gap-2.5 min-h-11 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg cursor-pointer">
      <img src="luxestay-mark.svg" [alt]="showWordmark ? '' : 'LuxeStay'"
        width="48" height="48" [class]="containerClass" class="shrink-0" />

      <!-- Optional Wordmark & Tagline -->
      @if (showWordmark) {
        <div class="flex flex-col">
          <div class="flex items-center gap-1.5">
            <span
              [class]="textColorClass"
              class="font-black tracking-tight text-lg leading-tight uppercase font-display"
            >
              Luxe<span [class]="stayAccentClass">Stay</span>
            </span>
            @if (showCloudBadge) {
              <span class="px-1.5 py-0.5 rounded text-xs font-extrabold uppercase tracking-wider leading-none bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">
                Cloud
              </span>
            }
          </div>
          @if (showTagline) {
            <span [class]="taglineColorClass" class="text-xs font-semibold tracking-wider uppercase leading-tight whitespace-nowrap">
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
      default: return 'w-9 h-9';
    }
  }

  get stayAccentClass(): string {
    return this.variant === 'light'
      ? 'text-amber-400'
      : 'text-amber-800 dark:text-amber-400';
  }

  get textColorClass(): string {
    return this.variant === 'light' ? 'text-[#F8FAFC]' : 'text-[var(--text-primary)]';
  }

  get taglineColorClass(): string {
    return this.variant === 'light'
      ? 'text-[#CBD5E1]'
      : 'text-[var(--text-secondary)]';
  }
}
