import {
  ChangeDetectionStrategy, Component, ElementRef, NgZone, effect, inject, input, output, signal, viewChild
} from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { SocialAuthService } from '../../core/services/social-auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-google-auth-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host { display: block; min-width: 0; }
    .provider { display: grid; place-items: center; min-height: 46px; }
    .provider > * { grid-area: 1 / 1; width: 100%; min-width: 0; }
  `],
  template: `
    <div #slot class="provider" [attr.inert]="busy() ? '' : null" [attr.aria-busy]="busy()">
      <div
        #googleButton
        data-testid="google-gis-button-container"
        class="flex items-center justify-center overflow-hidden"
        [class.invisible]="!rendered()"
        [attr.aria-hidden]="rendered() ? null : 'true'"
      ></div>
      @if (!rendered()) {
        <button
          type="button"
          data-testid="google-fallback-btn"
          (click)="fallback.emit()"
          [disabled]="busy()"
          class="min-h-11 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--auth-control-border)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] text-sm font-semibold transition-colors cursor-pointer disabled:cursor-wait"
        >
          <svg class="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          <span>{{ i18n.pick('Tiếp tục với Google', 'Continue with Google') }}</span>
        </button>
      }
    </div>
  `
})
export class GoogleAuthButtonComponent {
  readonly i18n = inject(I18nService);
  private readonly socialAuth = inject(SocialAuthService);
  private readonly theme = inject(ThemeService);
  private readonly zone = inject(NgZone);
  private readonly slot = viewChild.required<ElementRef<HTMLElement>>('slot');
  private readonly button = viewChild.required<ElementRef<HTMLElement>>('googleButton');
  readonly busy = input.required<boolean>();
  readonly credential = output<string>();
  readonly fallback = output<void>();
  readonly rendered = signal(false);

  constructor() {
    effect(onCleanup => {
      const slot = this.slot().nativeElement;
      const container = this.button().nativeElement;
      const theme = this.theme.isDark() ? 'filled_black' : 'outline';
      const locale = this.i18n.locale();
      let width = 0;
      let active = true;
      const render = () => {
        const nextWidth = Math.min(400, Math.max(240, Math.floor(slot.clientWidth || 360)));
        if (!active || nextWidth === width) return;
        width = nextWidth;
        // Each render owns its node. A late SDK load cannot overwrite a newer button.
        const mount = container.ownerDocument.createElement('div');
        container.replaceChildren(mount);
        this.rendered.set(false);
        const current = () => active && mount.parentNode === container;
        void this.socialAuth.renderGoogleButton(
          mount,
          token => {
            if (current() && !this.busy()) this.zone.run(() => this.credential.emit(token));
          },
          { text: 'continue_with', locale, shape: 'rectangular', size: 'large', width, theme }
        ).then(ok => {
          if (current()) this.rendered.set(ok && mount.childElementCount > 0);
        }).catch(() => {
          if (current()) this.rendered.set(false);
        });
      };
      render();
      const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(render);
      observer?.observe(slot);
      onCleanup(() => {
        active = false;
        observer?.disconnect();
      });
    });
  }
}
