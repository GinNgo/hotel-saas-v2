import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { VisibleMotionDirective } from '../../directives/visible-motion.directive';

export type LanternMood = 'welcome' | 'listening' | 'thinking' | 'delighted' | 'concerned' | 'rest';

@Component({
  hostDirectives: [VisibleMotionDirective],
  selector: 'app-ai-lantern',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[attr.data-mood]': 'mood()', '[class.live]': 'live()' },
  template: `
    <span class="pose">
      @if (live() && eyes(); as pair) {
        <!-- Coordinates are relative to one 224px cell of concierge-v2.webp. -->
        <svg class="eyes" viewBox="0 0 224 224" focusable="false">
          @for (eye of pair; track eye) {
            <g class="socket" [attr.transform]="eye">
              <g class="lid">
                <ellipse cx="24" cy="21" rx="24" ry="23" fill="#ffedab" />
                <path d="M6 24 Q23 39 42 24" fill="none" stroke="#54210f"
                      stroke-width="5" stroke-linecap="round" />
              </g>
            </g>
          }
        </svg>
      }
    </span>
  `,
  styles: `
    :host { display: block; flex: none; pointer-events: none; }
    .pose { display: block; width: 100%; height: 100%; background: url('/concierge-v2.webp') 0 0 / 200% 200% no-repeat; }
    :host(:is([data-mood="listening"], [data-mood="rest"])) .pose { background-position: 100% 0; }
    :host(:is([data-mood="thinking"], [data-mood="concerned"])) .pose { background-position: 0 100%; }
    :host([data-mood="delighted"]) .pose { background-position: 100% 100%; }
    :host([data-mood="concerned"]) .pose { transform: rotate(-12deg) translateY(4%); }
    .eyes { display: none; }
    @media (prefers-reduced-motion: no-preference) {
      :host(.live.in-view[data-mood="welcome"]) .pose { animation: hover-lantern 3.6s ease-in-out infinite; }
      :host(.live.in-view[data-mood="listening"]) .pose { animation: listen 350ms ease-out both; }
      :host(.live.in-view[data-mood="thinking"]) .pose { animation: ponder 1.5s ease-in-out infinite; }
      :host(.live.in-view[data-mood="delighted"]) .pose {
        animation: delight 650ms ease-out, reopen 1.2s steps(1, end) forwards;
      }
      :host(.in-view) .eyes { display: block; width: 100%; height: 100%; }
      :host(.in-view) .lid { animation: blink 10s ease-in-out infinite; }
      .socket { clip-path: ellipse(24px 22px at 24px 21px); }
      :host(.in-view[data-mood="delighted"]) .lid { animation-delay: 1.2s; animation-fill-mode: backwards; }
      @keyframes reopen { to { background-position: 0 0; } }
      @keyframes blink {
        0%, 16%, 18%, 55%, 57%, 58.6%, 60.6%, 100% { transform: scaleY(0); }
        16.7%, 17.2%, 55.7%, 56.2%, 59.3%, 59.8% { transform: scaleY(1); }
      }
      @keyframes hover-lantern {
        0%, 100% { transform: translateY(3%) rotate(-3deg); }
        48% { transform: translateY(-6%) rotate(4deg); }
      }
      @keyframes listen { to { transform: rotate(7deg); } }
      @keyframes ponder { 50% { transform: translateY(-5%) rotate(-8deg); } }
      @keyframes delight {
        30% { transform: translateY(-9%) rotate(-7deg); }
        65% { transform: rotate(5deg); }
      }
    }
  `
})
export class AiLanternComponent {
  readonly mood = input<LanternMood>('welcome');
  /** Only the launcher and chat header animate. History avatars stay still. */
  readonly live = input(false);

  protected readonly eyes = computed(() => {
    switch (this.mood()) {
      case 'welcome':
      case 'delighted':
        return ['translate(65 72) rotate(5 24 22)', 'translate(130 78) rotate(5 24 22)'];
      case 'listening':
        return ['translate(68 89) rotate(-16 24 22)', 'translate(125 66) rotate(-16 24 22)'];
      case 'thinking':
        return ['translate(66 76) rotate(-7 24 22)', 'translate(134 64) rotate(-7 24 22)'];
      default:
        return null;
    }
  });
}
