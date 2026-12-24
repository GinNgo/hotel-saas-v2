import { describe, expect, it } from 'vitest';
import {
  OCEAN_COASTAL_FALLBACKS,
  getPropertyMonogram,
  hotelImageSrcset,
  isCoastalContext,
  isSystemFallbackImageUrl,
  normalizeImageForPropertyType,
  resolveDeterministicPropertyImage,
  resolvePropertyGallery,
  resolvePropertyThumbnail,
  resolveRoomThumbnail,
  toWebpLocalImageUrl,
} from './hotel-image.util';

describe('hotel-image.util', () => {
  it('offers a larger file only for known smaller previews and preserves uploaded URLs', () => {
    expect(hotelImageSrcset('/images/riverside-garden-retreat.webp')).toBe(
      '/images/riverside-garden-retreat.webp 860w, /images/riverside-garden-retreat.png 1376w'
    );
    expect(hotelImageSrcset('/images/family-ocean-suite.webp')).toBeNull();
    expect(hotelImageSrcset('/uploads/room.webp')).toBeNull();
    expect(hotelImageSrcset('https://example.org/images/danang-ocean-suites.webp?size=400')).toBeNull();
  });

  it('maps the 12 bundled local /images/*.png assets to .webp while leaving other URLs intact', () => {
    expect(toWebpLocalImageUrl('/images/saigon-riverside-tower.png')).toBe('/images/saigon-riverside-tower.webp');
    expect(toWebpLocalImageUrl('/images/riverside-garden-retreat.png')).toBe('/images/riverside-garden-retreat.webp');
    expect(toWebpLocalImageUrl('/images/member-loyalty-banner.png')).toBe('/images/member-loyalty-banner.webp');
    expect(toWebpLocalImageUrl('/images/dalat-pine-resort.webp')).toBe('/images/dalat-pine-resort.webp');
    expect(toWebpLocalImageUrl('https://cdn.luxestay.vn/uploads/hotel-lobby.jpg')).toBe(
      'https://cdn.luxestay.vn/uploads/hotel-lobby.jpg'
    );
    expect(toWebpLocalImageUrl(null)).toBe('');
  });

  it('routes river/valley/countryside retreats and homestays to riverside-garden-retreat.webp while preserving urban hotels as .webp', () => {
    expect(
      resolvePropertyThumbnail(
        'An Lâm Retreats Saigon River',
        'Thuận An, Bình Dương, TP. Hồ Chí Minh',
        '/images/saigon-riverside-tower.png',
        'Resort'
      )
    ).toBe('/images/riverside-garden-retreat.webp');

    const azeraiCanTho = resolvePropertyThumbnail(
      'Azerai Can Tho Resort',
      'Cồn Ấu, Cái Răng, Cần Thơ',
      '/images/saigon-riverside-tower.png',
      'Resort'
    );
    expect(azeraiCanTho).toBe('/images/standard-twin-heritage.webp');
    expect(azeraiCanTho).not.toBe('/images/executive-suite-river.webp');
    expect(azeraiCanTho).not.toBe('/images/dalat-pine-resort.webp');
    expect(azeraiCanTho).not.toBe('/images/deluxe-double-pine.webp');

    expect(
      resolvePropertyThumbnail(
        'Mekong Cần Thơ Homestay',
        'Ninh Kiều, Cần Thơ',
        '/images/executive-suite-river.png',
        'Homestay'
      )
    ).toBe('/images/riverside-garden-retreat.webp');

    expect(
      resolvePropertyGallery(
        'Bến Tre Riverside Homestay',
        '/images/saigon-riverside-tower.png',
        ['/images/saigon-riverside-tower.webp'],
        'Homestay'
      )
    ).toEqual(['/images/riverside-garden-retreat.webp']);

    expect(
      resolvePropertyThumbnail(
        'Tam Cốc Valley Eco Lodge',
        'Ninh Bình',
        '/images/saigon-riverside-tower.png',
        'Resort'
      )
    ).toBe('/images/riverside-garden-retreat.webp');

    expect(
      resolvePropertyThumbnail(
        'Sài Gòn Riverside Tower Hotel',
        '18 Tôn Đức Thắng, Quận 1, TP. Hồ Chí Minh',
        '/images/saigon-riverside-tower.png',
        'Hotel'
      )
    ).toBe('/images/saigon-riverside-tower.webp');
  });

  it('restricts hanoi-old-quarter-hotel.webp strictly to Hanoi and maps Hội An, Huế, and Bến Tre to distinct sign-free assets', () => {
    const hoiAnImg = normalizeImageForPropertyType(
      '/images/hanoi-old-quarter-hotel.png',
      'Resort',
      'Anantara Hoi An Resort',
      '1 Phạm Hồng Thái, Phường Cẩm Châu, Hội An, TP. Đà Nẵng'
    );
    const hueImg = resolvePropertyThumbnail(
      'Azerai La Residence Huế',
      '5 Lê Lợi, Phường Vĩnh Ninh, TP. Huế',
      '/images/hanoi-old-quarter-hotel.webp',
      'Hotel'
    );
    const benTreImg = resolvePropertyThumbnail(
      'Ben Tre Riverside Resort',
      '708 Nguyễn Văn Tư, Phường 7, Bến Tre, Tỉnh Vĩnh Long',
      '/images/hanoi-old-quarter-hotel.png',
      'Resort'
    );
    const canThoImg = resolvePropertyThumbnail(
      'Azerai Can Tho Resort',
      'Cồn Ấu, Phường Hưng Phú, TP. Cần Thơ',
      '/images/hanoi-old-quarter-hotel.png',
      'Resort'
    );

    expect(hoiAnImg).toBe('/images/danang-ocean-suites.webp');
    expect(hueImg).toBe('/images/standard-twin-heritage.webp');
    expect(benTreImg).toBe('/images/riverside-garden-retreat.webp');
    expect(canThoImg).toBe('/images/standard-twin-heritage.webp');
    expect(canThoImg).not.toBe('/images/executive-suite-river.webp');

    for (const img of [hoiAnImg, hueImg, benTreImg, canThoImg]) {
      expect(img).not.toBe('/images/hanoi-old-quarter-hotel.webp');
      expect(img).not.toBe('/images/executive-suite-river.webp');
    }
    expect(new Set([hoiAnImg, hueImg, benTreImg]).size).toBe(3);

    // Urban tower fallbacks in Hội An and Huế also route to sign-free assets, never Hanoi
    expect(
      normalizeImageForPropertyType(
        '/images/saigon-riverside-tower.png',
        'Resort',
        'Hội An Heritage Retreat',
        'Cẩm An, Hội An, Quảng Nam'
      )
    ).toBe('/images/danang-ocean-suites.webp');

    expect(
      resolvePropertyThumbnail(
        'Huế Imperial Garden Villa',
        'Thành phố Huế, Thừa Thiên Huế',
        '/images/executive-suite-river.png',
        'Villa'
      )
    ).toBe('/images/standard-twin-heritage.webp');

    // Actual Hanoi properties preserve hanoi-old-quarter-hotel.webp
    expect(
      resolvePropertyThumbnail(
        'Old Quarter Boutique Stay',
        'Hoàn Kiếm, Hà Nội',
        '/images/saigon-riverside-tower.webp',
        'Homestay'
      )
    ).toBe('/images/hanoi-old-quarter-hotel.webp');
    expect(
      resolvePropertyThumbnail(
        'Lá Đỏ Phố Cổ Homestay',
        '38 Hàng Bạc, Hà Nội',
        '/images/hanoi-old-quarter-hotel.png',
        'Homestay'
      )
    ).toBe('/images/hanoi-old-quarter-hotel.webp');
  });

  it('routes coastal stays diversely between nhatrang-grand-hotel, danang-ocean-suites, and family-ocean-suite', () => {
    expect(
      resolvePropertyThumbnail(
        'Phú Quốc Ocean Villa',
        'Dương Đông, Phú Quốc, Kiên Giang',
        '/images/saigon-riverside-tower.png',
        'Villa'
      )
    ).toBe('/images/family-ocean-suite.webp');

    expect(
      normalizeImageForPropertyType(
        '/images/saigon-riverside-tower.png',
        'Resort',
        'Đà Nẵng Ocean Suites Resort',
        'Sơn Trà, Đà Nẵng'
      )
    ).toBe('/images/danang-ocean-suites.webp');

    expect(
      normalizeImageForPropertyType(
        '/images/saigon-riverside-tower.png',
        'Resort',
        'Nha Trang Bay Resort',
        'Khánh Hòa'
      )
    ).toBe('/images/nhatrang-grand-hotel.webp');

    expect(
      resolvePropertyThumbnail(
        'Vũng Tàu Seafront Homestay',
        'Bãi Sau, Vũng Tàu',
        '/images/saigon-riverside-tower.webp',
        'Homestay'
      )
    ).toBe('/images/family-ocean-suite.webp');

    // Restrict nhatrang-grand-hotel.webp strictly to Nha Trang / Khánh Hòa
    for (const [name, addr, type] of [
      ['Quy Nhơn Seafront Hotel', 'Eo Gió, Quy Nhơn, Bình Định', 'Hotel'],
      ['Vũng Tàu Grand Resort', 'Bãi Sau, Vũng Tàu', 'Resort'],
      ['Mũi Né Bay Resort', 'Mũi Né, Phan Thiết, Lâm Đồng', 'Resort'],
      ['Phú Quốc Pearl Resort', 'Bãi Trường, Phú Quốc, Kiên Giang', 'Resort'],
    ] as const) {
      const resolved = resolvePropertyThumbnail(name, addr, '/images/nhatrang-grand-hotel.png', type);
      expect(resolved).not.toBe('/images/nhatrang-grand-hotel.webp');
      expect(['/images/danang-ocean-suites.webp', '/images/family-ocean-suite.webp']).toContain(resolved);
    }
  });

  it('never assigns pine-mountain assets to Bến Tre, Phong Nha (Quảng Bình), Ninh Bình, or Cần Thơ', () => {
    for (const [name, addr, type] of [
      ['Ben Tre Riverside Resort', 'Phường 7, Bến Tre, Vĩnh Long', 'Resort'],
      ['Phong Nha Karst Retreat', 'Phong Nha, Bố Trạch, Quảng Bình', 'Resort'],
      ['Tam Cốc Heritage Lodge', 'Tam Cốc, Hoa Lư, Ninh Bình', 'Resort'],
      ['Azerai Can Tho Resort', 'Cồn Ấu, Cái Răng, Cần Thơ', 'Resort'],
    ] as const) {
      for (const rawPine of ['/images/dalat-pine-resort.png', '/images/deluxe-double-pine.webp']) {
        const thumb = resolvePropertyThumbnail(name, addr, rawPine, type);
        expect(thumb).not.toBe('/images/dalat-pine-resort.webp');
        expect(thumb).not.toBe('/images/deluxe-double-pine.webp');
        expect(thumb).not.toBe('/images/executive-suite-river.webp');
        expect(['/images/riverside-garden-retreat.webp', '/images/standard-twin-heritage.webp']).toContain(thumb);

        const roomThumb = resolveRoomThumbnail('Deluxe Double Pine', 0, rawPine, type, name, addr);
        expect(roomThumb).not.toBe('/images/dalat-pine-resort.webp');
        expect(roomThumb).not.toBe('/images/deluxe-double-pine.webp');
        expect(roomThumb).not.toBe('/images/executive-suite-river.webp');
      }
    }
  });

  it('routes Dalat highland stays to dalat-pine-resort.webp and Sapa/Mang Den/Tay Nguyen stays to deluxe-double-pine.webp', () => {
    expect(
      resolvePropertyThumbnail(
        'Đà Lạt Highland Villa',
        'Phường 10, Đà Lạt, Lâm Đồng',
        '/images/saigon-riverside-tower.png',
        'Villa'
      )
    ).toBe('/images/dalat-pine-resort.webp');

    expect(
      normalizeImageForPropertyType(
        '/images/saigon-riverside-tower.png',
        'Resort',
        'Măng Đen Pine Retreat',
        'Kon Tum'
      )
    ).toBe('/images/deluxe-double-pine.webp');

    expect(
      resolvePropertyThumbnail(
        'Sa Pa Mountain Eco Lodge',
        'Sa Pa, Lào Cai',
        '/images/saigon-riverside-tower.webp',
        'Resort'
      )
    ).toBe('/images/deluxe-double-pine.webp');
  });

  it('distinguishes bundled /images .png/.webp system fallback assets from partner-uploaded URLs', () => {
    expect(isSystemFallbackImageUrl('/images/dalat-pine-resort.png')).toBe(true);
    expect(isSystemFallbackImageUrl('/images/dalat-pine-resort.webp')).toBe(true);
    expect(isSystemFallbackImageUrl('https://cdn.luxestay.vn/uploads/hotel-lobby.jpg')).toBe(false);
    expect(isSystemFallbackImageUrl('/uploads/properties/123.webp')).toBe(false);
    expect(isSystemFallbackImageUrl(null)).toBe(false);
  });

  it('rejects unverified placeholder or unsplash URLs', () => {
    expect(resolvePropertyThumbnail('Test', 'Hà Nội', 'https://images.unsplash.com/photo-1', 'Hotel')).toBe('');
    expect(resolvePropertyThumbnail('Test', 'Hà Nội', '/images/placeholder.png', 'Hotel')).toBe('');
  });

  it('normalizes urban tower fallbacks in normalizeImageForPropertyType and resolveRoomThumbnail for river/garden, highland, and coastal retreats', () => {
    expect(
      normalizeImageForPropertyType(
        '/images/executive-suite-river.png',
        'Resort',
        'An Lâm Retreats Saigon River',
        'Thuận An, Bình Dương'
      )
    ).toBe('/images/riverside-garden-retreat.webp');

    expect(
      normalizeImageForPropertyType(
        '/images/presidential-penthouse.png',
        'Villa',
        'Phú Quốc Ocean Villa',
        'Phú Quốc, Kiên Giang'
      )
    ).toBe('/images/family-ocean-suite.webp');

    expect(
      normalizeImageForPropertyType(
        '/images/executive-suite-river.png',
        'Resort',
        'Đà Lạt Pine Retreat',
        'Phường 10, Đà Lạt'
      )
    ).toBe('/images/dalat-pine-resort.webp');

    // Room thumbnails on An Lâm Retreats Saigon River + An Lâm Garden Suite never show urban skyscrapers
    expect(
      resolveRoomThumbnail(
        'An Lâm Garden Suite',
        0,
        '/images/executive-suite-river.png',
        'Resort',
        'An Lâm Retreats Saigon River',
        'Thuận An, Bình Dương'
      )
    ).toBe('/images/riverside-garden-retreat.webp');

    expect(
      resolveRoomThumbnail(
        'Presidential Penthouse',
        0,
        '/images/presidential-penthouse.png',
        'Resort',
        'An Lâm Retreats Saigon River',
        'Thuận An, Bình Dương'
      )
    ).toBe('/images/standard-twin-heritage.webp');

    expect(
      resolveRoomThumbnail(
        'An Lâm Garden Suite',
        1,
        '/images/presidential-penthouse.png',
        'Resort',
        'An Lâm Retreats Saigon River',
        'Thuận An, Bình Dương'
      )
    ).toBe('/images/standard-twin-heritage.webp');

    expect(
      resolveRoomThumbnail(
        'Pine Forest Villa',
        0,
        '/images/saigon-riverside-tower.png',
        'Villa',
        'Đà Lạt Highland Villa',
        'Đà Lạt, Lâm Đồng'
      )
    ).toBe('/images/deluxe-double-pine.webp');

    expect(
      resolveRoomThumbnail(
        'Ocean Front Suite',
        0,
        '/images/executive-suite-river.png',
        'Resort',
        'Nha Trang Bay Resort',
        'Khánh Hòa'
      )
    ).toBe('/images/family-ocean-suite.webp');

    // Backward-compatible 3-arg calls: roomName garden hint normalizes, urban Executive Suite maps to .webp, partner URL untouched
    expect(resolveRoomThumbnail('An Lâm Garden Suite', 0, '/images/executive-suite-river.png')).toBe(
      '/images/riverside-garden-retreat.webp'
    );
    expect(resolveRoomThumbnail('Executive Suite', 0, '/images/executive-suite-river.png')).toBe(
      '/images/executive-suite-river.webp'
    );
    expect(
      resolveRoomThumbnail(
        'An Lâm Garden Suite',
        0,
        'https://cdn.luxestay.vn/rooms/an-lam-garden.jpg',
        'Resort',
        'An Lâm Retreats Saigon River'
      )
    ).toBe('https://cdn.luxestay.vn/rooms/an-lam-garden.jpg');
  });

  it('strictly blocks ocean coastal fallbacks on Huế, Bến Tre, Cần Thơ, Phong Nha, Ninh Bình, highlands, Hà Nội, and inland HCMC/Bình Dương (F2)', () => {
    expect(isCoastalContext('Đà Nẵng Ocean Suites', 'Sơn Trà, Đà Nẵng')).toBe(true);
    expect(isCoastalContext('Anantara Hoi An Resort', 'Phường Cẩm Châu, Hội An')).toBe(true);
    expect(isCoastalContext('Nha Trang Bay Resort', 'Khánh Hòa')).toBe(true);
    expect(isCoastalContext('Mũi Né Bay Resort', 'Mũi Né, Phan Thiết, Lâm Đồng')).toBe(true);
    expect(isCoastalContext('Vũng Tàu Seafront Homestay', 'Bãi Sau, Vũng Tàu, TP. Hồ Chí Minh')).toBe(true);
    expect(isCoastalContext('Phú Quốc Pearl Resort', 'Phú Quốc, Tỉnh An Giang')).toBe(true);
    expect(isCoastalContext('Lý Sơn Island Hotel', 'Đặc khu Lý Sơn, Quảng Ngãi')).toBe(true);

    for (const [name, addr, type] of [
      ['Azerai La Residence Huế', '5 Lê Lợi, Phường Vĩnh Ninh, TP. Huế', 'Hotel'],
      ['Ben Tre Riverside Resort', '708 Nguyễn Văn Tư, Bến Tre, Tỉnh Vĩnh Long', 'Resort'],
      ['Azerai Can Tho Resort', 'Cồn Ấu, Cái Răng, Cần Thơ', 'Resort'],
      ['Phong Nha Karst Retreat', 'Phong Nha, Quảng Trị', 'Resort'],
      ['Tam Cốc Heritage Lodge', 'Tam Cốc, Hoa Lư, Ninh Bình', 'Resort'],
      ['Đà Lạt Pine Resort', 'Phường 10, Đà Lạt, Lâm Đồng', 'Resort'],
      ['Lá Đỏ Phố Cổ Homestay', '38 Hàng Bạc, Hà Nội', 'Homestay'],
      ['An Lâm Retreats Saigon River', 'Thuận An, Bình Dương, TP. Hồ Chí Minh', 'Resort'],
      ['Sài Gòn Riverside Tower', '18 Tôn Đức Thắng, Quận 1, TP. Hồ Chí Minh', 'Hotel'],
    ] as const) {
      expect(isCoastalContext(name, addr)).toBe(false);
      for (const oceanAsset of OCEAN_COASTAL_FALLBACKS) {
        const normalized = normalizeImageForPropertyType(oceanAsset, type, name, addr);
        expect(OCEAN_COASTAL_FALLBACKS.has(normalized)).toBe(false);

        const roomNormalized = resolveRoomThumbnail('Family Ocean Suite', 0, oceanAsset, type, name, addr);
        expect(OCEAN_COASTAL_FALLBACKS.has(roomNormalized)).toBe(false);
      }
    }
  });

  it('resolves deterministic slug-consistent images and clean 2-letter monograms across routes (F2)', () => {
    const customPartner = resolveDeterministicPropertyImage({
      slug: 'partner-hotel',
      name: 'Partner Boutique Hotel',
      provinceName: 'TP. Huế',
      thumbnailUrl: 'https://cdn.luxestay.vn/uploads/hue-boutique.jpg',
    });
    expect(customPartner).toBe('https://cdn.luxestay.vn/uploads/hue-boutique.jpg');

    const hueHome = resolveDeterministicPropertyImage({
      slug: 'azerai-la-residence-hue',
      propertyId: 'prop-hue-1',
      name: 'Azerai La Residence Huế',
      addressLine: '5 Lê Lợi, Phường Vĩnh Ninh',
      provinceName: 'TP. Huế',
      propertyType: 'Hotel',
      thumbnailUrl: '/images/danang-ocean-suites.png',
    });
    const hueBrands = resolveDeterministicPropertyImage({
      slug: 'azerai-la-residence-hue',
      name: 'Azerai La Residence Huế',
      city: 'Huế',
      propertyType: 'Hotel',
      thumbnailUrl: null,
    });
    expect(hueHome).toBe(hueBrands);
    expect(OCEAN_COASTAL_FALLBACKS.has(hueHome)).toBe(false);

    const benTre = resolveDeterministicPropertyImage({
      slug: 'ben-tre-riverside-resort',
      name: 'Ben Tre Riverside Resort',
      address: '708 Nguyễn Văn Tư, Bến Tre',
      propertyType: 'Resort',
      thumbnailUrl: '/images/family-ocean-suite.png',
    });
    expect(OCEAN_COASTAL_FALLBACKS.has(benTre)).toBe(false);

    expect(getPropertyMonogram('An Lâm Retreats Saigon River')).toBe('AL');
    expect(getPropertyMonogram('Khách Sạn Sài Gòn Central Luxury')).toBe('SG');
    expect(getPropertyMonogram('Đà Lạt Pine Resort')).toBe('ĐL');
    expect(getPropertyMonogram('')).toBe('LS');
  });
});
