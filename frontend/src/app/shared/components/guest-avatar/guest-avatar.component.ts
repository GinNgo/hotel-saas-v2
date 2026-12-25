import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { guestInitials, LoyaltyTier } from '../../../core/utils/guest-identity';
import { VisibleMotionDirective } from '../../directives/visible-motion.directive';

@Component({
  hostDirectives: [VisibleMotionDirective],
  selector: 'app-guest-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-tier]': "tier() ?? 'Standard'",
    'aria-hidden': 'true',
  },
  styles: [`
    :host {
      display: inline-grid; place-items: center; position: relative; flex: none;
      aspect-ratio: 1; vertical-align: middle; isolation: isolate; pointer-events: none;
      --art: url('/frames/lotus-silver.webp'); --small: url('/frames/lotus-silver-sm.webp');
      --span: 48%; --beat: 3.2s; --rim: 85%; --gem: 25%; --shade: #203d66; --light: #abdcff;
    }
    :host([data-tier="Gold"]) {
      --art: url('/frames/phoenix-gold.webp'); --small: url('/frames/phoenix-gold-sm.webp');
      --span: 56%; --beat: 2.85s; --gem: 28%; --shade: #753814; --light: #ffbb55;
    }
    :host([data-tier="Diamond"]) {
      --art: url('/frames/opal-diamond.webp'); --small: url('/frames/opal-diamond-sm.webp');
      --span: 63%; --beat: 2.55s; --rim: 88%; --gem: 30%; --shade: #792553; --light: #ff99d6;
    }
    .portrait {
      position: absolute; inset: 19% 18% 17%; border-radius: 50%; display: grid; place-items: center;
      background: radial-gradient(ellipse at 38% 12%, var(--shade), #141629 95%);
      color: #fff; font-weight: 750; line-height: 1; overflow: hidden;
    }
    :host([data-tier="Standard"]) .portrait {
      inset: 10%; border: 2px solid var(--brand-surface); outline: 1px solid var(--brand-primary);
      background: var(--brand-primary); color: var(--brand-primary-fg);
    }
    .portrait img, .side {
      position: absolute; width: 100%; height: 100%; inset: 0; object-fit: cover;
    }
    /* The four cells in each sheet are the ring, upper wing, lower wing and heart. */
    .frame, .wing, .heart, .plumes {
      position: absolute; aspect-ratio: 1;
      background: var(--art) no-repeat 0 0 / 200% 200%;
    }
    .frame {
      width: var(--rim); left: 50%; top: 51%; translate: -50% -55%;
      transform-origin: 50% 55%; transform: scaleY(1.035);
    }
    :host([data-tier="Diamond"]) .frame { transform: none; }
    .right { transform: scaleX(-1); }
    .side, .heart { filter: drop-shadow(0 1px 1px #16082266); }
    /* Mirror the two assemblies. Each joint stays anchored at the base of its feathers. */
    .wing {
      width: var(--span); left: 29%; top: 76%; translate: -95% -89%; transform-origin: 95% 89%;
      background-position: right top; transform: rotate(-3deg);
    }
    .lower {
      left: 36%; top: 77%; translate: -92% -43%; transform-origin: 92% 43%;
      background-position: left bottom; transform: rotate(-2deg);
    }
    .plumes {
      width: 69%; left: 36%; top: 81%; translate: -95% -95%; transform-origin: 95% 95%;
      background: url('/frames/opal-quills.webp') no-repeat center / contain;
      transform: rotate(-10deg);
    }
    .heart {
      width: var(--gem); left: 50%; top: 84%; translate: -50% -42%; background-position: right bottom;
    }
    .spark {
      position: absolute; width: 7%; left: 43%; top: 79%;
      fill: white; filter: drop-shadow(0 0 3px var(--light)); opacity: 0;
    }
    .crown { left: 48%; top: 5%; }
    :host(.compact) :is(.frame, .wing, .heart) { background-image: var(--small); }
    :host(.compact) .wing { width: calc(var(--span) * var(--wing-scale, .43)); }
    :host(.compact) .side { filter: none; }
    :host(.compact) :is(.plumes, .spark) { display: none; }

    @media (prefers-reduced-motion: no-preference) {
      :host(.in-view) .wing { animation: beat var(--beat) ease-in-out infinite; }
      :host(.in-view) .lower { animation: fan var(--beat) .17s ease-in-out infinite; }
      :host(.in-view) .plumes { animation: trail var(--beat) .09s ease-in-out infinite; }
      :host(.in-view) .spark { animation: glint var(--beat) ease-in-out infinite; }
      :host(.in-view) .crown { animation-delay: 1.5s; }
      @keyframes beat {
        0%, 100% { transform: rotate(-12deg); }
        44% { transform: rotate(6deg) rotateY(-11deg); }
      }
      @keyframes fan {
        0%, 100% { transform: rotate(-7deg); }
        44% { transform: rotate(4deg) rotateY(-6deg); }
      }
      @keyframes trail {
        0%, 100% { transform: rotate(-16deg); }
        44% { transform: rotate(-4deg); }
      }
      @keyframes glint {
        0%, 31%, 100% { opacity: 0; transform: rotate(-26deg) scale(.25); }
        15% { opacity: 1; transform: rotate(24deg) scale(1.5); }
      }
    }
  `],
  template: `
    <span class="portrait">
      @if (source() && !unavailable()) {
        <img [src]="source()" alt="" referrerpolicy="no-referrer" (error)="onError()" />
      } @else if (initials()) {
        {{ initials() }}
      } @else {
        <svg width="62%" height="62%" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="8" r="5" />
          <path d="M2 22c.4-5 4-7.5 10-7.5S21.6 17 22 22Z" />
        </svg>
      }
    </span>
    @if (tier()) {
      <span class="frame"></span>
      @for (right of [false, true]; track right) {
        <span class="side" [class.right]="right">
          @if (tier() === 'Diamond') { <span class="plumes"></span> }
          <span class="wing"></span>
          @if (tier() === 'Gold' || tier() === 'Diamond') { <span class="wing lower"></span> }
        </span>
      }
      <span class="heart"></span>
      @for (top of [true, false]; track top) {
        <svg class="spark" [class.crown]="top" viewBox="0 0 20 20">
          <path d="M10 0Q11 9 20 10Q11 11 10 20Q9 11 0 10Q9 9 10 0"/>
        </svg>
      }
    }
  `,
})
export class GuestAvatarComponent {
  readonly name = input('');
  readonly url = input<string | null | undefined>();
  readonly tier = input<LoyaltyTier | null>(null);
  readonly imageError = output<void>();
  readonly initials = computed(() => guestInitials(this.name()));
  readonly source = computed(() => this.url()?.trim() ?? '');
  readonly unavailable = linkedSignal({ source: this.source, computation: () => false });

  onError(): void {
    this.unavailable.set(true);
    this.imageError.emit();
  }
}
