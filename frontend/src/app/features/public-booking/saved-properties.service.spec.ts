import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicPropertyDto } from '../../core/models/public-booking.model';
import { SavedPropertiesService } from './saved-properties.service';

describe('SavedPropertiesService', () => {
  const key = 'luxestay.saved-properties.v1';
  const property = (slug: string) => ({
    slug, name: 'Chỗ nghỉ ' + slug, provinceName: 'Hà Nội', addressLine: 'Phố cổ',
    ratingAverage: 0, reviewCount: 0, dailyStartingPrice: 500000, startingPriceForSelectedMode: 120000,
    availableRoomTypes: [{ amenities: ['Wi-Fi', 'Wi-Fi'] }],
  } as PublicPropertyDto);

  beforeEach(() => {
    sessionStorage.removeItem(key);
    TestBed.configureTestingModule({});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.removeItem(key);
    TestBed.resetTestingModule();
  });

  it('keeps search prices in their rental mode without persisting unrelated fields', () => {
    const store = TestBed.inject(SavedPropertiesService);
    store.toggle({ ...property('a'), latitude: 21.1 }, 'Hourly');
    expect(store.saved()[0]).toMatchObject({ daily: 500000, overnight: null, hourly: 120000, amenities: 'Wi-Fi' });
    expect(sessionStorage.getItem(key)).not.toContain('latitude');
    const restored = TestBed.runInInjectionContext(() => new SavedPropertiesService());
    expect(restored.saved()).toEqual(store.saved());
    restored.toggle(property('a'));
    expect(restored.saved()).toHaveLength(0);
    expect(sessionStorage.getItem(key)).toBeNull();
  });

  it('lets people choose any three of their saved properties', () => {
    const store = TestBed.inject(SavedPropertiesService);
    for (const slug of ['a', 'b', 'c', 'd']) store.toggle(property(slug));
    store.toggleCompare('d');
    expect(store.compared().map(item => item.slug)).toEqual(['a', 'b', 'c']);
    store.toggleCompare('b');
    store.toggleCompare('d');
    expect(store.compared().map(item => item.slug)).toEqual(['a', 'c', 'd']);
    store.remove('c');
    expect(store.compared()).toHaveLength(2);
    expect(store.saved()).toHaveLength(3);
  });

  it('recovers from invalid data and blocked browser storage', () => {
    sessionStorage.setItem(key, '[null, {"slug": "../bad"}]');
    const store = TestBed.inject(SavedPropertiesService);
    expect(store.saved()).toEqual([]);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Blocked'); });
    store.toggle(property('a'));
    expect(store.inMemoryOnly()).toBe(true);
    expect(store.has('a')).toBe(true);
  });
});
