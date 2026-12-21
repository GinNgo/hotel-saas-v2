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
      <!-- Aurelia Indochine Arch & Sovereign Didone Monogram Crest -->
      <div
        [class]="containerClass"
        class="relative shrink-0 transition-transform duration-300 ease-out group-hover:scale-[1.04]"
      >
        <svg
          viewBox="0 0 120 120"
          class="w-full h-full drop-shadow-xs"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <radialGradient [attr.id]="jadeBackdropGradId" cx="50%" cy="20%" r="85%" fx="50%" fy="16%">
              <stop offset="0%" stop-color="#176353" />
              <stop offset="48%" stop-color="#0C382F" />
              <stop offset="100%" stop-color="#061E19" />
            </radialGradient>
            <radialGradient [attr.id]="jadeGlowGradId" cx="60" cy="25" r="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#288872" stop-opacity="0.24" />
              <stop offset="100%" stop-color="#061E19" stop-opacity="0" />
            </radialGradient>
            <linearGradient [attr.id]="outerBezelGradId" x1="12" y1="8" x2="108" y2="112" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFF3D1" />
              <stop offset="50%" stop-color="#DFB860" />
              <stop offset="100%" stop-color="#9E7628" />
            </linearGradient>
            <linearGradient [attr.id]="innerFiligreeGradId" x1="18" y1="14" x2="102" y2="106" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFF3D1" />
              <stop offset="55%" stop-color="#DFB860" />
              <stop offset="100%" stop-color="#A87E2C" />
            </linearGradient>
            <linearGradient [attr.id]="archRibbonGradId" x1="26" y1="20" x2="94" y2="97" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFF5D6" />
              <stop offset="44%" stop-color="#E5C16C" />
              <stop offset="100%" stop-color="#AD8231" />
            </linearGradient>
            <linearGradient [attr.id]="monogramSunlitGradId" x1="46" y1="50" x2="74" y2="89" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFFDF4" />
              <stop offset="58%" stop-color="#FFF6DC" />
              <stop offset="100%" stop-color="#EDD28E" />
            </linearGradient>
            <linearGradient [attr.id]="monogramBurnishedGradId" x1="50" y1="50" x2="77" y2="89" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#E3B960" />
              <stop offset="48%" stop-color="#D4A84B" />
              <stop offset="100%" stop-color="#A67620" />
            </linearGradient>
          </defs>

          <!-- Jewel Squircle Backing & Double-Filigree Champagne Gold Bezel -->
          <rect
            x="6"
            y="6"
            width="108"
            height="108"
            rx="28"
            [attr.fill]="'url(#' + jadeBackdropGradId + ')'"
          />
          <rect
            x="6"
            y="6"
            width="108"
            height="108"
            rx="28"
            [attr.fill]="'url(#' + jadeGlowGradId + ')'"
            [attr.stroke]="'url(#' + outerBezelGradId + ')'"
            stroke-width="1.6"
          />
          <rect
            x="13"
            y="13"
            width="94"
            height="94"
            rx="22"
            [attr.stroke]="'url(#' + innerFiligreeGradId + ')'"
            stroke-width="0.85"
            stroke-opacity="0.56"
          />

          <!-- Refined Corner Diamond Filigree Accents -->
          <path
            d="M23.5 21.4L25.6 23.5L23.5 25.6L21.4 23.5ZM96.5 21.4L98.6 23.5L96.5 25.6L94.4 23.5ZM23.5 94.4L25.6 96.5L23.5 98.6L21.4 96.5ZM96.5 94.4L98.6 96.5L96.5 98.6L94.4 96.5Z"
            [attr.fill]="'url(#' + innerFiligreeGradId + ')'"
            fill-opacity="0.72"
          />

          <!-- Tapered Calligraphic Indochine Pointed Archway & Architectural Plinths -->
          <path
            d="M60 20.6C73.4 26.4 88.6 40.8 89.6 59.6L90.8 91.8C90.9 93.4 92 94.2 93.8 94.2H95V96.8H81.8V94.2H82.4C83.8 94.2 84.5 93.4 84.6 91.8L84.4 59.6C83.6 43.2 71.4 31.1 60 26.1C48.6 31.1 36.4 43.2 35.6 59.6L35.4 91.8C35.5 93.4 36.2 94.2 37.6 94.2H38.2V96.8H25V94.2H26.2C28 94.2 29.1 93.4 29.2 91.8L30.4 59.6C31.4 40.8 46.6 26.4 60 20.6Z"
            [attr.fill]="'url(#' + archRibbonGradId + ')'"
          />
          <path
            d="M31 99.3L60 98.75L89 99.3L60 99.85Z"
            [attr.fill]="'url(#' + innerFiligreeGradId + ')'"
            fill-opacity="0.55"
          />

          <!-- Faceted 8-Point North Star Keystone -->
          <path
            d="M60 35.6L63.9 33.3L61.6 37.2L63.9 41.1L60 38.8L56.1 41.1L58.4 37.2L56.1 33.3Z"
            fill="#D9A441"
          />
          <path
            d="M60 29.1L61.35 35.85L68.1 37.2L61.35 38.55L60 45.3L58.65 38.55L51.9 37.2L58.65 35.85Z"
            fill="#FFF8E7"
          />
          <path
            d="M60 29.1L61.35 35.85L68.1 37.2L61.35 38.55L60 45.3V37.2Z"
            fill="#D4A84B"
            fill-opacity="0.34"
          />
          <circle cx="60" cy="37.2" r="1.3" fill="#FFFFFF" />

          <!-- Sculpted Couture Didone "L" Monogram (Two-Tone Metallic Gold Bevel) -->
          <path
            d="M46 50.2H62.8V52.1C59.5 52.2 58.2 53.2 58.2 56V81.2C58.2 84.4 59.6 85.7 63 85.7H67C71.3 85.7 73.3 83.2 74.7 77.3H76.5L74.9 88.8H46V86.9C49.1 86.8 50.4 85.8 50.4 83V56C50.4 53.2 49.1 52.2 46 52.1Z"
            [attr.fill]="'url(#' + monogramBurnishedGradId + ')'"
          />
          <path
            d="M46 50.2H62.8L60.9 51.2L54.3 52.2V87.25L46 88.8V86.9C49.1 86.8 50.4 85.8 50.4 83V56C50.4 53.2 49.1 52.2 46 52.1Z"
            [attr.fill]="'url(#' + monogramSunlitGradId + ')'"
          />
          <path
            d="M54.3 87.25L59.325 84.65C60.1 85.375 61.3 85.7 63 85.7H67C71.3 85.7 73.3 83.2 74.7 77.3H76.5L73.6 87.25Z"
            [attr.fill]="'url(#' + monogramSunlitGradId + ')'"
          />
        </svg>
      </div>

      <!-- Optional Editorial Couture Wordmark & Tagline -->
      @if (showWordmark) {
        <div class="flex flex-col min-w-0">
          <div class="flex items-center gap-1.5">
            <span
              [class]="textColorClass"
              class="font-serif font-bold tracking-[0.03em] text-lg sm:text-[1.2rem] leading-tight"
            >Luxe<span [class]="stayAccentClass">Stay</span></span>
            @if (showCloudBadge) {
              <span class="px-1.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-[0.1em] leading-none bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">
                Cloud
              </span>
            }
          </div>
          @if (showTagline) {
            <span [class]="taglineColorClass" class="text-xs font-semibold tracking-[0.15em] uppercase leading-tight whitespace-nowrap">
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

  readonly jadeBackdropGradId = `aureliaJadeBg-${this.instanceId}`;
  readonly jadeGlowGradId = `aureliaJadeGlow-${this.instanceId}`;
  readonly outerBezelGradId = `aureliaOuterBezel-${this.instanceId}`;
  readonly innerFiligreeGradId = `aureliaInnerFiligree-${this.instanceId}`;
  readonly archRibbonGradId = `aureliaArchRibbon-${this.instanceId}`;
  readonly monogramSunlitGradId = `aureliaMonogramSun-${this.instanceId}`;
  readonly monogramBurnishedGradId = `aureliaMonogramGold-${this.instanceId}`;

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
      ? 'text-[#F5D487]'
      : 'text-amber-800 dark:text-[#F3CF7A]';
  }

  get textColorClass(): string {
    return this.variant === 'light' ? 'text-[#FBF9F5]' : 'text-[var(--text-primary)]';
  }

  get taglineColorClass(): string {
    return this.variant === 'light'
      ? 'text-[#D0DBD6]'
      : 'text-[var(--text-secondary)]';
  }
}
