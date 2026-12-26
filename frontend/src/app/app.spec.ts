import '@angular/compiler';
import { describe, it, expect, vi } from 'vitest';
import { Injector, runInInjectionContext } from '@angular/core';
import { App } from './app';
import { I18nService } from './core/i18n';
import { TokenStorageService } from './core/services/token-storage.service';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';

describe('App', () => {
  it('blocks the stale view only once when a persistent session changes', () => {
    const changed = vi.fn().mockReturnValue(false);
    const injector = Injector.create({ providers: [
      { provide: AuthService, useValue: {} },
      { provide: ThemeService, useValue: {} },
      { provide: TokenStorageService, useValue: { sessionChangedInAnotherTab: changed } },
      { provide: I18nService, useValue: {} }
    ] });
    const app = runInInjectionContext(injector, () => new App());
    const dialog = { open: false, showModal: vi.fn() };
    app.sessionChange = { nativeElement: dialog as unknown as HTMLDialogElement };
    app.checkSession();
    expect(dialog.showModal).not.toHaveBeenCalled();
    changed.mockReturnValue(true);
    app.checkSession();
    dialog.open = true;
    app.checkSession();
    expect(dialog.showModal).toHaveBeenCalledOnce();
  });

  it('should create the app and initialize user context', () => {
    const mockAuthService = {
      initializeUser: vi.fn()
    };
    const mockThemeService = {};

    const injector = Injector.create({
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: ThemeService, useValue: mockThemeService },
        { provide: TokenStorageService, useValue: { sessionChangedInAnotherTab: () => false } },
        { provide: I18nService, useValue: {} }
      ]
    });

    const app = runInInjectionContext(injector, () => new App());
    expect(app).toBeTruthy();

    app.ngOnInit();
    expect(mockAuthService.initializeUser).toHaveBeenCalled();
  });
});
