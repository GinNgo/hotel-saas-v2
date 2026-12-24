import { HttpBackend, HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, firstValueFrom, of, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';

interface ExperienceFlags {
  chat: boolean;
  images: boolean;
  history: boolean;
  support: boolean;
  voice: boolean;
  handover: boolean;
}

/** A legacy or unreachable API leaves the original public booking flow usable. */
@Injectable({ providedIn: 'root' })
export class ExperienceFlagsService {
  private readonly flags = signal<Partial<ExperienceFlags>>({});
  private readonly backend = inject(HttpBackend, { optional: true });
  readonly chat = computed(() => this.flags().chat === true);
  readonly images = computed(() => this.chat() && this.flags().images === true);
  readonly history = computed(() => this.chat() && this.flags().history === true);
  readonly support = computed(() => this.flags().support === true);
  readonly voice = computed(() => this.support() && this.flags().voice === true);
  readonly handover = computed(() => this.support() && this.flags().handover === true);

  async load(): Promise<void> {
    if (!this.backend) return;
    // Bootstrap never needs a token, a refresh, an error toast or a blocking overlay.
    const result = await firstValueFrom(new HttpClient(this.backend)
      .get<{ data?: ExperienceFlags }>(`${environment.apiUrl}/experience/features`)
      .pipe(timeout(2500), catchError(() => of(null))));
    this.flags.set(result?.data ?? {});
  }
}
