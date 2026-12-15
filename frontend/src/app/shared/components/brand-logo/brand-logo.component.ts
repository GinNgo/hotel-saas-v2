import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      [routerLink]="linkTarget"
      [attr.aria-label]="showWordmark ? null : 'LuxeStay'"
      class="inline-flex items-center gap-2.5 min-h-11 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg cursor-pointer"
    >
      <!-- LuxeStay 5-Star Architectural Portal Monogram (Inline SVG for instant zero-flash render) -->
      <div
        [class]="containerClass"
        class="relative shrink-0 transition-transform duration-300 group-hover:scale-[1.04]"
      >
        <svg
          viewBox="0 0 120 120"
          class="w-full h-full drop-shadow-sm"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient [attr.id]="bgGradId" x1="12" y1="6" x2="108" y2="114" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#145347" />
              <stop offset="52%" stop-color="#0D3C33" />
              <stop offset="100%" stop-color="#082721" />
            </linearGradient>
            <radialGradient [attr.id]="sheenGradId" cx="50%" cy="14%" r="65%" fx="50%" fy="10%">
              <stop offset="0%" stop-color="#257C6A" stop-opacity="0.4" />
              <stop offset="100%" stop-color="#082721" stop-opacity="0" />
            </radialGradient>
            <linearGradient [attr.id]="goldRimGradId" x1="16" y1="10" x2="104" y2="110" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#F7E5B8" />
              <stop offset="48%" stop-color="#DFBA73" />
              <stop offset="100%" stop-color="#B5893D" />
            </linearGradient>
            <linearGradient [attr.id]="goldArchGradId" x1="34" y1="24" x2="86" y2="94" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#F8E8BF" />
              <stop offset="50%" stop-color="#DFBA73" />
              <stop offset="100%" stop-color="#C29648" />
            </linearGradient>
            <linearGradient [attr.id]="starGradId" x1="60" y1="16" x2="60" y2="39" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFF7DC" />
              <stop offset="55%" stop-color="#EECA7C" />
              <stop offset="100%" stop-color="#C99B49" />
            </linearGradient>
            <linearGradient [attr.id]="ivoryMonogramGradId" x1="46" y1="45" x2="77" y2="85" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFFDF8" />
              <stop offset="65%" stop-color="#F7EACB" />
              <stop offset="100%" stop-color="#E7CA8B" />
            </linearGradient>
          </defs>

          <!-- Heritage Deep Emerald Escutcheon -->
          <rect x="4" y="4" width="112" height="112" rx="28" [attr.fill]="'url(#' + bgGradId + ')'" />
          <rect x="4" y="4" width="112" height="112" rx="28" [attr.fill]="'url(#' + sheenGradId + ')'" />
          <rect x="4.9" y="4.9" width="110.2" height="110.2" rx="27.1" [attr.stroke]="'url(#' + goldRimGradId + ')'" stroke-width="1.8" />
          <rect x="11.5" y="11.5" width="97" height="97" rx="21.5" stroke="#F4DFB0" stroke-width="0.9" stroke-opacity="0.32" />

          <!-- Subtle Inner Archway Echo -->
          <path d="M39.5 91.5V54.5A20.5 20.5 0 0 1 50.2 36.5M69.8 36.5A20.5 20.5 0 0 1 80.5 54.5V91.5" stroke="#F4DFB0" stroke-width="1" stroke-opacity="0.28" stroke-linecap="round" />

          <!-- Grand Boutique Hotel Archway Portal -->
          <path d="M34 92V54.5A26 26 0 0 1 47.6 31.6" [attr.stroke]="'url(#' + goldArchGradId + ')'" stroke-width="4" stroke-linecap="round" />
          <path d="M72.4 31.6A26 26 0 0 1 86 54.5V92" [attr.stroke]="'url(#' + goldArchGradId + ')'" stroke-width="4" stroke-linecap="round" />

          <!-- Architectural Threshold Plinth -->
          <path d="M27 92H93" [attr.stroke]="'url(#' + goldArchGradId + ')'" stroke-width="2.6" stroke-linecap="round" />

          <!-- Keystone Hospitality North-Star Crest at Arch Apex -->
          <path d="M60 17.5C61.1 24.1 62.9 25.9 69.5 27C62.9 28.1 61.1 29.9 60 36.5C58.9 29.9 57.1 28.1 50.5 27C57.1 25.9 58.9 24.1 60 17.5Z" [attr.fill]="'url(#' + starGradId + ')'" />

          <!-- Sculpted Architectural Serif Monogram "L" -->
          <path d="M45.5 46.5H59V49C56.8 49.2 56 50.1 56 52.4V79.8H68.6C72.2 79.8 73.7 78.2 74.8 73.2H77.4L76.6 83.6H45.5V81.1C47.7 80.9 48.5 80 48.5 77.7V52.4C48.5 50.1 47.7 49.2 45.5 49V46.5Z" [attr.fill]="'url(#' + ivoryMonogramGradId + ')'" />
        </svg>
      </div>

      <!-- Optional Wordmark & Tagline -->
      @if (showWordmark) {
        <div class="flex flex-col min-w-0">
          <div class="flex items-center gap-1.5">
            <span
              [class]="wordmarkClass"
              class="font-bold tracking-[0.06em] leading-none uppercase font-display"
            >Luxe<span [class]="stayAccentClass">Stay</span></span>
            @if (showCloudBadge) {
              <span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-[0.1em] leading-none bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">
                Cloud
              </span>
            }
          </div>
          @if (showTagline) {
            <span [class]="taglineColorClass" class="mt-0.5 text-[10.5px] font-semibold tracking-[0.13em] uppercase leading-tight whitespace-nowrap truncate">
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

  readonly bgGradId = `lsBg-${this.instanceId}`;
  readonly sheenGradId = `lsSheen-${this.instanceId}`;
  readonly goldRimGradId = `lsGoldRim-${this.instanceId}`;
  readonly goldArchGradId = `lsGoldArch-${this.instanceId}`;
  readonly starGradId = `lsStar-${this.instanceId}`;
  readonly ivoryMonogramGradId = `lsIvoryL-${this.instanceId}`;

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

  get wordmarkClass(): string {
    const sizeClass = this.size === 'sm'
      ? 'text-[15px]'
      : this.size === 'lg'
        ? 'text-xl'
        : 'text-[17px]';
    return `${sizeClass} ${this.textColorClass}`;
  }

  get stayAccentClass(): string {
    return this.variant === 'light'
      ? 'text-[#F0CF85]'
      : 'text-[#8C5E14] dark:text-[#F0CF85]';
  }

  get textColorClass(): string {
    return this.variant === 'light' ? 'text-[#FBF9F5]' : 'text-[var(--text-primary)]';
  }

  get taglineColorClass(): string {
    return this.variant === 'light'
      ? 'text-[#D6E0DC]'
      : 'text-[var(--text-secondary)]';
  }
}
