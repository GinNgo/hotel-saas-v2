import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { VisibleMotionDirective } from '../../directives/visible-motion.directive';

export type LanternMood = 'welcome' | 'listening' | 'thinking' | 'delighted' | 'concerned' | 'rest';

@Component({
  hostDirectives: [VisibleMotionDirective],
  selector: 'app-ai-lantern',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[attr.data-mood]': 'mood()' },
  template: `<span class="pose"></span>`,
  styles: `
    :host { display: block; flex: none; pointer-events: none; }
    .pose { display: block; width: 100%; height: 100%; background: url('/concierge.webp') 0 0 / 200% 200% no-repeat; }
    :host(:is([data-mood="listening"], [data-mood="rest"])) .pose { background-position: 100% 0; }
    :host(:is([data-mood="thinking"], [data-mood="concerned"])) .pose { background-position: 0 100%; }
    :host([data-mood="delighted"]) .pose { background-position: 100% 100%; }
    :host([data-mood="concerned"]) .pose { transform: rotate(-12deg) translateY(4%); }
    @media (prefers-reduced-motion: no-preference) {
      :host(.in-view[data-mood="welcome"]) .pose { animation: hover-lantern 3.6s ease-in-out infinite; }
      :host([data-mood="listening"]) .pose { animation: listen 350ms ease-out both; }
      :host(.in-view[data-mood="thinking"]) .pose { animation: ponder 1.5s ease-in-out infinite; }
      :host([data-mood="delighted"]) .pose { animation: delight 650ms ease-out; }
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
}
