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
      <!-- Master SVG Logo Mark with Double-Bezel Framing -->
      <div
        [class]="containerClass"
        class="relative shrink-0 transition-transform duration-300 group-hover:scale-105"
      >
        <svg
          viewBox="0 0 120 120"
          class="w-full h-full drop-shadow-sm"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient [attr.id]="goldGradId" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FDE68A" />
              <stop offset="50%" stop-color="#F59E0B" />
              <stop offset="100%" stop-color="#D97706" />
            </linearGradient>
            <radialGradient [attr.id]="backdropGradId" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#115E59" stop-opacity="0.98" />
              <stop offset="100%" stop-color="#0D2E28" stop-opacity="1" />
            </radialGradient>
          </defs>

          <!-- Outer Double-Bezel Frame -->
          <rect x="6" y="6" width="108" height="108" rx="28" [attr.fill]="'url(#' + backdropGradId + ')'" [attr.stroke]="'url(#' + goldGradId + ')'" stroke-width="1.5" stroke-opacity="0.65"/>
          <rect x="12" y="12" width="96" height="96" rx="22" stroke="#FDE68A" stroke-width="0.75" stroke-opacity="0.22"/>

          <!-- Architectural Portal & Monogram L-S Archway -->
          <path d="M42 82V46C42 36.0589 50.0589 28 60 28C69.9411 28 78 36.0589 78 46V82" [attr.stroke]="'url(#' + goldGradId + ')'" stroke-width="4" stroke-linecap="round"/>
          <path d="M42 64H78" stroke="#FDE68A" stroke-width="1.5" stroke-opacity="0.55" stroke-dasharray="3 3"/>

          <!-- Geometric Diamond Accent & Star -->
          <polygon points="60,40 67,49 60,58 53,49" [attr.fill]="'url(#' + goldGradId + ')'" />
          <circle cx="60" cy="74" r="3.5" fill="#FFFFFF" fill-opacity="0.9" />
        </svg>
      </div>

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
  private static nextInstanceId = 0;
  private readonly instanceId = ++BrandLogoComponent.nextInstanceId;
  readonly goldGradId = `luxeGoldGrad-${this.instanceId}`;
  readonly backdropGradId = `luxeDeepBackdrop-${this.instanceId}`;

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
