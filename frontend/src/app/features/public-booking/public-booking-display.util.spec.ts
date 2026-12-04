import { describe, expect, it } from 'vitest';
import {
  formatDedupedAddress,
  formatMapPriceLabel,
  getEffectiveDistanceMeters,
  isSyntheticLoadTestListing,
  normalizePublicDisplayName,
  resolvePropertyCoordinates,
  spreadApproximateCoordinate,
} from './public-booking-display.util';

describe('public-booking-display.util', () => {
  it('dedupes ward/city already present in the street address', () => {
    expect(
      formatDedupedAddress([
        '21/4 Trung Street, Phường Vĩnh Phú, TP. Thuận An, Tỉnh Bình Dương',
        'Phường Vĩnh Phú',
        'Bình Dương',
      ])
    ).toBe('21/4 Trung Street, Phường Vĩnh Phú, TP. Thuận An, Tỉnh Bình Dương');
  });

  it('keeps distinct parts and skips blanks', () => {
    expect(formatDedupedAddress(['10 Lê Lợi', '', 'Bến Thành', null, 'TP. Hồ Chí Minh'])).toBe(
      '10 Lê Lợi, Bến Thành, TP. Hồ Chí Minh'
    );
    expect(formatDedupedAddress(['Phường Bến Thành', 'Bến Thành'])).toBe('Phường Bến Thành');
    expect(formatDedupedAddress(['12 Nguyễn Trãi, Phường 1, Quận 1', 'TP. Hồ Chí Minh'])).toBe(
      '12 Nguyễn Trãi, Phường 1, Quận 1, TP. Hồ Chí Minh'
    );
    expect(
      formatDedupedAddress([
        '21/4 Trung Street, Phường Vĩnh Phú, Thuận An, TP. Hồ Chí Minh, TP. Hồ Chí Minh',
        'TP. Hồ Chí Minh',
      ])
    ).toBe('21/4 Trung Street, Phường Vĩnh Phú, Thuận An, TP. Hồ Chí Minh');
  });

  it('formats compact pin price labels', () => {
    expect(formatMapPriceLabel(850000, 'X')).toBe('850k');
    expect(formatMapPriceLabel(1450000, 'X')).toBe('1.4tr');
    expect(formatMapPriceLabel(2000000, 'X')).toBe('2tr');
    expect(formatMapPriceLabel(0, 'Khách sạn Rất Dài Tên')).toBe('Khách sạn Rất ');
  });

  it('computes effective distance from direct GPS distance or nearest landmark', () => {
    expect(getEffectiveDistanceMeters({ distanceMeters: 420, nearbyLandmarks: [{ distanceMeters: 900 }] })).toBe(420);
    expect(
      getEffectiveDistanceMeters({
        distanceMeters: undefined,
        nearbyLandmarks: [{ distanceMeters: 1500 }, { distanceMeters: 300 }],
      })
    ).toBe(300);
    expect(getEffectiveDistanceMeters({ distanceMeters: undefined, nearbyLandmarks: [] })).toBeNull();
  });

  it('resolves exact coordinates or district/province centroids and spreads duplicates', () => {
    expect(resolvePropertyCoordinates({ latitude: 10.7745, longitude: 106.7036, provinceCode: '79' })).toEqual({
      lat: 10.7745,
      lng: 106.7036,
      approximate: false,
    });
    const approx = resolvePropertyCoordinates({
      latitude: null,
      longitude: null,
      address: '456 Nguyen Hue, District 1',
      provinceCode: '79',
    });
    expect(approx?.approximate).toBe(true);
    expect(approx?.lat).toBeCloseTo(10.7745, 2);

    const p0 = spreadApproximateCoordinate(10.7756, 106.7019, 0);
    const p1 = spreadApproximateCoordinate(10.7756, 106.7019, 1);
    const p2 = spreadApproximateCoordinate(10.7756, 106.7019, 2);
    expect(p0).toEqual({ lat: 10.7756, lng: 106.7019 });
    expect(Math.hypot(p1.lat - p0.lat, p1.lng - p0.lng)).toBeGreaterThan(0.002);
    expect(Math.hypot(p2.lat - p1.lat, p2.lng - p1.lng)).toBeGreaterThan(0.002);
  });

  it('filters synthetic k6 load-test fixtures and normalizes legacy unaccented names', () => {
    expect(
      isSyntheticLoadTestListing({
        name: 'K6 SignalR Branch 1 1794691589338-330608',
        slug: 'k6-signalr-branch-1-1794691589338-330608',
      })
    ).toBe(true);
    expect(
      isSyntheticLoadTestListing({
        tenantBrandName: 'K6 VNPay Chain 1794692010293-982306',
        tenantSlug: 'k6-vnpay-chain-1794692010293-982306',
      })
    ).toBe(true);
    expect(
      isSyntheticLoadTestListing({
        name: 'K6 LoadTest Property 1794692010293',
        slug: 'custom-synthetic-slug',
      })
    ).toBe(true);
    expect(
      isSyntheticLoadTestListing({
        name: 'An Lâm Retreats Saigon River',
        slug: 'an-lam-retreats-saigon-river',
      })
    ).toBe(false);

    expect(normalizePublicDisplayName('Khach San Sai Gon Central Luxury')).toBe(
      'Khách Sạn Sài Gòn Central Luxury'
    );
    expect(normalizePublicDisplayName('  Azerai La Residence Huế ')).toBe('Azerai La Residence Huế');
  });
});
