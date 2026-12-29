import { ApplicationConfig, ErrorHandler, LOCALE_ID, effect, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { ExperienceFlagsService } from './core/services/experience-flags.service';
import { I18nService } from './core/i18n/i18n.service';
import { provideRouter, withRouterConfig } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { PrimeNG, providePrimeNG } from 'primeng/config';
import Aura from '@primeng/themes/aura';
import { MessageService, ConfirmationService } from 'primeng/api';
import { registerLocaleData } from '@angular/common';
import localeVi from '@angular/common/locales/vi';
import { routes } from './app.routes';
import { correlationInterceptor } from './core/interceptors/correlation.interceptor';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { ClientErrorTelemetryHandler } from './core/handlers/client-error-telemetry.handler';

registerLocaleData(localeVi, 'vi-VN');

const VI_CALENDAR = {
  firstDayOfWeek: 1,
  dayNames: ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'],
  dayNamesShort: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
  dayNamesMin: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
  monthNames: [
    'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
    'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
  ],
  monthNamesShort: [
    'Th01', 'Th02', 'Th03', 'Th04', 'Th05', 'Th06',
    'Th07', 'Th08', 'Th09', 'Th10', 'Th11', 'Th12'
  ],
  today: 'Hôm nay',
  clear: 'Xóa',
  dateFormat: 'dd/mm/yy',
  weekHeader: 'Tuần'
};

const EN_CALENDAR = {
  ...VI_CALENDAR,
  dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  dayNamesShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  dayNamesMin: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  monthNames: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ],
  monthNamesShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  today: 'Today',
  clear: 'Clear',
  weekHeader: 'Week'
};

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'vi-VN' },
    { provide: ErrorHandler, useClass: ClientErrorTelemetryHandler },
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideAppInitializer(() => inject(ExperienceFlagsService).load()),
    // Preserve the previous history entry when a user cancels Back on a dirty form.
    provideRouter(routes, withRouterConfig({ canceledNavigationResolution: 'computed' })),
    provideHttpClient(
      withInterceptors([
        correlationInterceptor,
        authInterceptor,
        loadingInterceptor,
        errorInterceptor
      ])
    ),
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: '[data-theme="dark"]'
        }
      },
      translation: VI_CALENDAR
    }),
    provideAppInitializer(() => {
      const i18n = inject(I18nService);
      const primeng = inject(PrimeNG);
      effect(() => primeng.setTranslation(i18n.isEnglish() ? EN_CALENDAR : VI_CALENDAR));
    }),
    MessageService,
    ConfirmationService
  ]
};
