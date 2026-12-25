import { GuestIconComponent } from '../../shared/components/guest-icon/guest-icon.component';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { PublicPropertyDto, RentalType } from '../../core/models/public-booking.model';
import { SavedPropertiesService } from './saved-properties.service';

@Component({
  selector: 'app-save-property',
  standalone: true,
  imports: [GuestIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (property().slug && property().name) {
      <label class="relative inline-flex h-11 w-11 items-center justify-center cursor-pointer rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-sm text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]"
        [title]="saved.has(property().slug) ? 'Bỏ lưu chỗ nghỉ' : 'Lưu để so sánh'">
        <input type="checkbox" class="sr-only"
          [attr.aria-label]="'Lưu ' + property().name + ' để so sánh'"
          [checked]="saved.has(property().slug)"
          (change)="saved.toggle(property(), mode())" />
        <app-guest-icon name="heart" [size]="20" [filled]="saved.has(property().slug)" />
      </label>
    }
  `,
})
export class SavePropertyComponent {
  readonly property = input.required<PublicPropertyDto>();
  readonly mode = input<RentalType>();
  readonly saved = inject(SavedPropertiesService);
}
