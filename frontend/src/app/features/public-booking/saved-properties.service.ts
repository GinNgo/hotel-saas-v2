import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { PublicPropertyDto, RentalType } from '../../core/models/public-booking.model';
import { formatPropertyLocationBadge } from './public-booking-display.util';

const STORAGE_KEY = 'luxestay.saved-properties.v1';
const MAX_COMPARE = 3;

export interface SavedProperty {
  readonly slug: string;
  readonly name: string;
  readonly location: string;
  readonly rating: string;
  readonly daily: number | null;
  readonly overnight: number | null;
  readonly hourly: number | null;
  readonly amenities: string;
}

function price(value?: number): number | null {
  return value != null && Number.isFinite(value) && value > 0 ? value : null;
}

// Only keep public listing fields. Search coordinates, promo codes and guest details stay out of storage.
function listing(property: PublicPropertyDto, mode?: RentalType): SavedProperty {
  const fromSearch = (type: RentalType) => type === mode ? price(property.startingPriceForSelectedMode) : null;
  const facilities = new Set<string>();
  for (const room of property.availableRoomTypes ?? []) {
    for (const amenity of room.amenities ?? []) {
      if (amenity.trim()) facilities.add(amenity.trim());
      if (facilities.size >= 4) break;
    }
    if (facilities.size >= 4) break;
  }
  return {
    slug: property.slug,
    name: property.name,
    location: formatPropertyLocationBadge(property) || property.addressLine || '',
    rating: property.reviewCount > 0 && property.ratingAverage > 0
      ? property.ratingAverage.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' · ' + property.reviewCount + ' đánh giá'
      : '',
    daily: fromSearch('Daily') ?? price(property.dailyStartingPrice ?? property.dailyPriceFrom),
    overnight: fromSearch('Overnight') ?? price(property.overnightStartingPrice ?? property.overnightPriceFrom),
    hourly: fromSearch('Hourly') ?? price(property.hourlyStartingPrice ?? property.hourlyPriceFrom),
    amenities: Array.from(facilities).join(' · '),
  };
}

function validListing(value: unknown): value is SavedProperty {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<SavedProperty>;
  return typeof item.slug === 'string' && !!item.slug && !/[/?#]/.test(item.slug)
    && typeof item.name === 'string' && !!item.name
    && [item.location, item.rating, item.amenities].every(field => typeof field === 'string')
    && [item.daily, item.overnight, item.hourly].every(field => field === null || price(field) !== null);
}

@Injectable({ providedIn: 'root' })
export class SavedPropertiesService {
  private readonly window = inject(DOCUMENT).defaultView;
  readonly inMemoryOnly = signal(false);
  private readonly entries = signal<readonly SavedProperty[]>(this.load());
  readonly saved = this.entries.asReadonly();
  private readonly selection = signal<readonly string[]>(this.saved().slice(0, MAX_COMPARE).map(item => item.slug));
  readonly compared = computed(() => this.saved().filter(item => this.selection().includes(item.slug)));
  readonly atLimit = computed(() => this.compared().length >= MAX_COMPARE);

  has(slug: string): boolean {
    return this.saved().some(item => item.slug === slug);
  }

  selected(slug: string): boolean {
    return this.selection().includes(slug);
  }

  toggleCompare(slug: string): void {
    if (this.selected(slug)) {
      this.selection.update(keys => keys.filter(key => key !== slug));
    } else if (this.has(slug) && !this.atLimit()) {
      this.selection.update(keys => [...keys, slug]);
    }
  }

  toggle(property: PublicPropertyDto, mode?: RentalType): void {
    if (this.has(property.slug)) {
      this.remove(property.slug);
      return;
    }
    if (!property.slug || !property.name) return;
    const item = listing(property, mode);
    this.persist([...this.saved(), item]);
    if (!this.atLimit()) this.toggleCompare(item.slug);
  }

  remove(slug: string): void {
    this.selection.update(keys => keys.filter(key => key !== slug));
    this.persist(this.saved().filter(item => item.slug !== slug));
  }

  private load(): SavedProperty[] {
    try {
      const data: unknown = JSON.parse(this.window?.sessionStorage.getItem(STORAGE_KEY) ?? '[]');
      if (!Array.isArray(data)) return [];
      const valid = data.filter(validListing);
      return [...new Map(valid.map(item => [item.slug, item])).values()];
    } catch {
      return [];
    }
  }

  private persist(items: readonly SavedProperty[]): void {
    this.entries.set(items);
    try {
      const storage = this.window?.sessionStorage;
      if (items.length) storage?.setItem(STORAGE_KEY, JSON.stringify(items));
      else storage?.removeItem(STORAGE_KEY);
      this.inMemoryOnly.set(!storage);
    } catch {
      this.inMemoryOnly.set(true);
    }
  }
}
