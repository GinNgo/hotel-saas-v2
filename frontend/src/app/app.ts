import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject, OnInit, ViewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toast } from 'primeng/toast';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { TokenStorageService } from './core/services/token-storage.service';
import { I18nService } from './core/i18n';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';
import { LoadingOverlayComponent } from './shared/components/loading-overlay/loading-overlay.component';
import { InvoicePrintModalComponent } from './shared/components/invoice-print-modal/invoice-print-modal.component';

/**
 * Root Component của ứng dụng Hotel SaaS.
 * Bao gồm Toast, ConfirmDialog, ThemeService, Centralized Loading Overlay và Modal In Hóa đơn toàn cục.
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, Toast, ConfirmDialog, LoadingOverlayComponent, InvoicePrintModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    dialog.session-change {
      margin: auto;
      width: min(26rem, calc(100% - 2rem));
      background: var(--surface-card);
      color: var(--text-primary);
      border: 1px solid var(--border-subtle);
      border-radius: 1rem;
      padding: 1.5rem;
    }
    .session-change::backdrop { background: var(--surface-canvas, Canvas); }
  `],
  template: `
    <app-loading-overlay />
    <p-toast position="top-right" />
    <p-confirmdialog />
    <router-outlet />
    <app-invoice-print-modal />
    <dialog #sessionChange class="session-change" role="alertdialog" aria-modal="true"
      aria-labelledby="session-title" aria-describedby="session-recovery" (cancel)="$event.preventDefault()"
      (keydown.escape)="$event.stopPropagation()">
      <h2 id="session-title" class="text-lg font-semibold">
        {{ i18n.pick('Phiên đã thay đổi ở thẻ khác', 'Your session changed in another tab') }}
      </h2>
      <p id="session-recovery" class="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
        {{ i18n.pick('Tải lại để kiểm tra tài khoản và chi nhánh trước khi tiếp tục. Nội dung chưa lưu sẽ mất.',
          'Reload to check your account and branch before continuing. Unsaved changes will be lost.') }}
      </p>
      <button type="button" autofocus (click)="reloadSession()"
        class="mt-5 min-h-11 w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600">
        {{ i18n.pick('Tải lại trang', 'Reload page') }}
      </button>
    </dialog>
  `
})
export class App implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly themeService = inject(ThemeService);

  private readonly tokens = inject(TokenStorageService);
  protected readonly i18n = inject(I18nService);
  @ViewChild('sessionChange', { static: true }) sessionChange?: ElementRef<HTMLDialogElement>;

  @HostListener('window:storage')
  @HostListener('window:pageshow')
  @HostListener('window:focus')
  checkSession(): void {
    const dialog = this.sessionChange?.nativeElement;
    if (dialog && !dialog.open && this.tokens.sessionChangedInAnotherTab()) dialog.showModal();
  }

  protected reloadSession(): void {
    window.location.reload();
  }

  ngOnInit(): void {
    this.authService.initializeUser();
  }
}
