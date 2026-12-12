import { describe, expect, it } from 'vitest';
import { buildDefaultDestinationSuggestions } from '../../core/utils/destination-suggestions.util';
import {
  formatBreakdownDescription,
  formatCanonicalPropertyTypeLabel,
  formatDedupedAddress,
  formatMapPriceLabel,
  formatPropertyLocationBadge,
  getEffectiveDistanceMeters,
  isSyntheticLoadTestListing,
  mergeLiveDestinationCatalog,
  normalizeProseTo34Provinces,
  normalizeProvinceTo34Standard,
  normalizePublicDisplayName,
  resolveInvariantPropertyCardMedia,
  resolvePropertyCoordinates,
  spreadApproximateCoordinate,
  translateLandmarkCategory,
} from './public-booking-display.util';

describe('public-booking-display.util', () => {
  it('formats price breakdown ISO dates YYYY-MM-DD into Vietnamese DD/MM/YYYY (F14)', () => {
    expect(formatBreakdownDescription('Tiền phòng đêm 2026-12-08')).toBe('Tiền phòng đêm 08/12/2026');
    expect(formatBreakdownDescription('Lưu trú từ 2026-12-08 đến 2026-12-10')).toBe(
      'Lưu trú từ 08/12/2026 đến 10/12/2026'
    );
    expect(formatBreakdownDescription('Phụ thu cuối tuần')).toBe('Phụ thu cuối tuần');
    expect(formatBreakdownDescription(null)).toBe('');
    expect(formatBreakdownDescription(undefined)).toBe('');
  });

  it('provides a single canonical property type label mapping across the storefront (F16)', () => {
    expect(formatCanonicalPropertyTypeLabel('Hotel')).toBe('Khách sạn');
    expect(formatCanonicalPropertyTypeLabel('Resort')).toBe('Resort nghỉ dưỡng');
    expect(formatCanonicalPropertyTypeLabel('Homestay')).toBe('Homestay');
    expect(formatCanonicalPropertyTypeLabel('Villa')).toBe('Biệt thự');
    expect(formatCanonicalPropertyTypeLabel('Apartment')).toBe('Căn hộ dịch vụ');
    expect(formatCanonicalPropertyTypeLabel('ServicedApartment')).toBe('Căn hộ dịch vụ');
    expect(formatCanonicalPropertyTypeLabel('Hostel')).toBe('Hostel / Dorm');
    expect(formatCanonicalPropertyTypeLabel('Dormitory')).toBe('Hostel / Dorm');
    expect(formatCanonicalPropertyTypeLabel('Boutique')).toBe('Khách sạn Boutique');
    expect(formatCanonicalPropertyTypeLabel('BoutiqueHotel')).toBe('Khách sạn Boutique');
    expect(formatCanonicalPropertyTypeLabel('BedAndBreakfast')).toBe('Nhà khách (B&B)');
    expect(formatCanonicalPropertyTypeLabel('BnB')).toBe('Nhà khách (B&B)');
    expect(formatCanonicalPropertyTypeLabel('B&B')).toBe('Nhà khách (B&B)');
    expect(formatCanonicalPropertyTypeLabel('Guesthouse')).toBe('Nhà khách (B&B)');
    expect(formatCanonicalPropertyTypeLabel('resort')).toBe('Resort nghỉ dưỡng');
    expect(formatCanonicalPropertyTypeLabel('Resort nghỉ dưỡng')).toBe('Resort nghỉ dưỡng');
    expect(formatCanonicalPropertyTypeLabel('')).toBe('Khách sạn & Lưu trú');
    expect(formatCanonicalPropertyTypeLabel(null)).toBe('Khách sạn & Lưu trú');
  });

  it('localizes Street suffixes, strips legacy 3-tier districts/sub-cities, supersedes old wards, and orders Ward before 34-Province (F13)', () => {
    expect(
      formatDedupedAddress([
        '21/4 Trung Street, Phường Vĩnh Phú, TP. Thuận An, Tỉnh Bình Dương',
        'Phường Vĩnh Phú',
        'Bình Dương',
      ])
    ).toBe('21/4 Đường Trung, Phường Vĩnh Phú, TP. Hồ Chí Minh');
    expect(
      formatDedupedAddress([
        '88 Phan Xích Long, Quận Phú Nhuận, TP. Hồ Chí Minh',
        'Phường Tân Định',
        'TP. Hồ Chí Minh',
      ])
    ).toBe('88 Phan Xích Long, Phường Tân Định, TP. Hồ Chí Minh');
    expect(
      formatDedupedAddress([
        '122 Đồng Khởi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
        'Phường Sài Gòn',
        'TP. Hồ Chí Minh',
      ])
    ).toBe('122 Đồng Khởi, Phường Sài Gòn, TP. Hồ Chí Minh');
    expect(
      formatDedupedAddress([
        'Cầu Bãi Dại, Phường Ghềnh Ráng, TP. Quy Nhơn, Tỉnh Bình Định',
        'Phường Ghềnh Ráng',
        'Bình Định',
      ])
    ).toBe('Cầu Bãi Dại, Phường Ghềnh Ráng, Gia Lai');
    expect(
      formatDedupedAddress([
        '708 Nguyễn Văn Tư, Phường 7, TP. Bến Tre, Tỉnh Bến Tre',
        'Phường 7',
        'Bến Tre',
      ])
    ).toBe('708 Nguyễn Văn Tư, Phường 7, Vĩnh Long');
    expect(
      formatDedupedAddress([
        '5 Lê Lợi, Phường Vĩnh Ninh, TP. Huế, Tỉnh Thừa Thiên Huế',
        'Phường Vĩnh Ninh',
        'Thừa Thiên Huế',
      ])
    ).toBe('5 Lê Lợi, Phường Vĩnh Ninh, TP. Huế');
  });

  it('keeps distinct parts and skips blanks while stripping legacy Quận/sub-city segments when 34-province is present', () => {
    expect(formatDedupedAddress(['10 Lê Lợi', '', 'Bến Thành', null, 'TP. Hồ Chí Minh'])).toBe(
      '10 Lê Lợi, Bến Thành, TP. Hồ Chí Minh'
    );
    expect(formatDedupedAddress(['Phường Bến Thành', 'Bến Thành'])).toBe('Phường Bến Thành');
    expect(formatDedupedAddress(['12 Nguyễn Trãi, Phường 1, Quận 1', 'TP. Hồ Chí Minh'])).toBe(
      '12 Nguyễn Trãi, Phường 1, TP. Hồ Chí Minh'
    );
    expect(
      formatDedupedAddress([
        '21/4 Trung Street, Phường Vĩnh Phú, Thuận An, TP. Hồ Chí Minh, TP. Hồ Chí Minh',
        'TP. Hồ Chí Minh',
      ])
    ).toBe('21/4 Đường Trung, Phường Vĩnh Phú, TP. Hồ Chí Minh');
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

  it('normalizes legacy 63-province names to Vietnam 34-province standard idempotently (F19)', () => {
    expect(normalizeProvinceTo34Standard('Tỉnh Bình Dương')).toBe('TP. Hồ Chí Minh');
    expect(normalizeProvinceTo34Standard('Bà Rịa - Vũng Tàu')).toBe('TP. Hồ Chí Minh');
    expect(normalizeProvinceTo34Standard('Thành phố Hồ Chí Minh')).toBe('TP. Hồ Chí Minh');
    expect(normalizeProvinceTo34Standard('Bến Tre')).toBe('Vĩnh Long');
    expect(normalizeProvinceTo34Standard('Trà Vinh')).toBe('Vĩnh Long');
    expect(normalizeProvinceTo34Standard('Quảng Nam')).toBe('TP. Đà Nẵng');
    expect(normalizeProvinceTo34Standard('Bình Định')).toBe('Gia Lai');
    expect(normalizeProvinceTo34Standard('Kon Tum')).toBe('Quảng Ngãi');
    expect(normalizeProvinceTo34Standard('Phú Yên')).toBe('Đắk Lắk');
    expect(normalizeProvinceTo34Standard('Bình Thuận')).toBe('Lâm Đồng');
    expect(normalizeProvinceTo34Standard('Đắk Nông')).toBe('Lâm Đồng');
    expect(normalizeProvinceTo34Standard('Ninh Thuận')).toBe('Khánh Hòa');
    expect(normalizeProvinceTo34Standard('Quảng Bình')).toBe('Quảng Trị');
    expect(normalizeProvinceTo34Standard('Kiên Giang')).toBe('An Giang');
    expect(normalizeProvinceTo34Standard('Tiền Giang')).toBe('Đồng Tháp');
    expect(normalizeProvinceTo34Standard('Hậu Giang')).toBe('TP. Cần Thơ');
    expect(normalizeProvinceTo34Standard('Sóc Trăng')).toBe('TP. Cần Thơ');
    expect(normalizeProvinceTo34Standard('Bạc Liêu')).toBe('Cà Mau');
    expect(normalizeProvinceTo34Standard('Bình Phước')).toBe('Đồng Nai');
    expect(normalizeProvinceTo34Standard('Long An')).toBe('Tây Ninh');
    expect(normalizeProvinceTo34Standard('Thái Bình')).toBe('Hưng Yên');
    expect(normalizeProvinceTo34Standard('Hà Nam')).toBe('Ninh Bình');
    expect(normalizeProvinceTo34Standard('Nam Định')).toBe('Ninh Bình');
    expect(normalizeProvinceTo34Standard('Hải Dương')).toBe('TP. Hải Phòng');
    expect(normalizeProvinceTo34Standard('Bắc Giang')).toBe('Bắc Ninh');
    expect(normalizeProvinceTo34Standard('Vĩnh Phúc')).toBe('Phú Thọ');
    expect(normalizeProvinceTo34Standard('Hòa Bình')).toBe('Phú Thọ');
    expect(normalizeProvinceTo34Standard('Yên Bái')).toBe('Lào Cai');
    expect(normalizeProvinceTo34Standard('Hà Giang')).toBe('Tuyên Quang');
    expect(normalizeProvinceTo34Standard('Bắc Kạn')).toBe('Thái Nguyên');
    expect(normalizeProvinceTo34Standard('Thừa Thiên Huế')).toBe('TP. Huế');
    expect(normalizeProvinceTo34Standard('Thành phố Hà Nội')).toBe('Hà Nội');
    expect(normalizeProvinceTo34Standard(null)).toBe('');
  });

  it('formats Option-2A dual location badges (<Locality> · <34-Province>) without stutter when identical (F8)', () => {
    expect(
      formatPropertyLocationBadge({
        addressLine: 'Cầu Bãi Dại, Phường Ghềnh Ráng, TP. Quy Nhơn, Tỉnh Bình Định',
        provinceName: 'Bình Định',
      })
    ).toBe('Quy Nhơn · Gia Lai');
    expect(
      formatPropertyLocationBadge({
        addressLine: '1 Phạm Hồng Thái, Phường Cẩm Châu, TP. Hội An, Tỉnh Quảng Nam',
        provinceName: 'Quảng Nam',
      })
    ).toBe('Hội An · TP. Đà Nẵng');
    expect(
      formatPropertyLocationBadge({
        addressLine: '21/4 Trung Street, Phường Vĩnh Phú, TP. Thuận An, Tỉnh Bình Dương',
        provinceName: 'Bình Dương',
      })
    ).toBe('Thuận An · TP. Hồ Chí Minh');
    expect(
      formatPropertyLocationBadge({
        addressLine: '708 Nguyễn Văn Tư, Phường 7, TP. Bến Tre, Tỉnh Bến Tre',
        provinceName: 'Bến Tre',
      })
    ).toBe('Bến Tre · Vĩnh Long');
    expect(
      formatPropertyLocationBadge({
        addressLine: '115 Trần Phú, Phường 5, TP. Vũng Tàu, Tỉnh Bà Rịa - Vũng Tàu',
        provinceName: 'Bà Rịa - Vũng Tàu',
      })
    ).toBe('Vũng Tàu · TP. Hồ Chí Minh');
    expect(
      formatPropertyLocationBadge({
        addressLine: '22-36 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
        provinceName: 'TP. Hồ Chí Minh',
      })
    ).toBe('TP. Hồ Chí Minh');
    expect(
      formatPropertyLocationBadge({
        addressLine: '5 Lê Lợi, Phường Vĩnh Ninh, TP. Huế, Tỉnh Thừa Thiên Huế',
        provinceName: 'Thừa Thiên Huế',
      })
    ).toBe('TP. Huế');
    expect(
      formatPropertyLocationBadge({
        addressLine: 'Cồn Ấu, Phường Hưng Phú, Quận Cái Răng, TP. Cần Thơ',
        provinceName: 'Cần Thơ',
      })
    ).toBe('TP. Cần Thơ');
  });

  it('resolves route-invariant property card media for custom uploads, canonical flagships, and monogram live listings (F6)', () => {
    expect(
      resolveInvariantPropertyCardMedia({
        slug: 'azerai-can-tho-resort',
        name: 'Azerai Can Tho Resort',
        thumbnailUrl: 'https://cdn.luxestay.vn/uploads/azerai-real.webp',
      })
    ).toEqual({
      imageUrl: 'https://cdn.luxestay.vn/uploads/azerai-real.webp',
      isIllustration: false,
    });

    expect(
      resolveInvariantPropertyCardMedia({
        slug: 'an-lam-retreats-saigon-river',
        name: 'An Lâm Retreats Saigon River',
        thumbnailUrl: '/images/saigon-riverside-tower.png',
      })
    ).toEqual({
      imageUrl: '/images/riverside-garden-retreat.webp',
      isIllustration: true,
    });

    expect(
      resolveInvariantPropertyCardMedia({
        slug: 'azerai-can-tho-resort',
        name: 'Azerai Can Tho Resort',
        thumbnailUrl: '/images/saigon-riverside-tower.png',
      })
    ).toEqual({
      imageUrl: '',
      isIllustration: false,
    });

    expect(
      resolveInvariantPropertyCardMedia({
        slug: 'ben-tre-riverside-resort',
        name: 'Ben Tre Riverside Resort',
        thumbnailUrl: '/images/hanoi-old-quarter-hotel.png',
      })
    ).toEqual({
      imageUrl: '',
      isIllustration: false,
    });

    expect(
      resolveInvariantPropertyCardMedia({
        slug: 'test-mock-dalat-hotel',
        name: 'Đà Lạt Test Hotel',
        provinceName: 'Lâm Đồng',
        thumbnailUrl: '/images/dalat-pine-resort.png',
      })
    ).toEqual({
      imageUrl: '/images/dalat-pine-resort.webp',
      isIllustration: true,
    });
  });

  it('translates all backend LandmarkCategory enum strings to Vietnamese and preserves localized strings (F8)', () => {
    expect(translateLandmarkCategory('NightMarket')).toBe('Chợ đêm & Ẩm thực');
    expect(translateLandmarkCategory('Beach')).toBe('Bãi biển & Đảo');
    expect(translateLandmarkCategory('Heritage')).toBe('Di sản & Phố cổ');
    expect(translateLandmarkCategory('CityCenter')).toBe('Trung tâm thành phố');
    expect(translateLandmarkCategory('Airport')).toBe('Sân bay & Nhà ga');
    expect(translateLandmarkCategory('ThemePark')).toBe('Công viên giải trí');
    expect(translateLandmarkCategory('Mountain')).toBe('Núi & Cao nguyên');
    expect(translateLandmarkCategory('Nature')).toBe('Sinh thái & Thiên nhiên');
    expect(translateLandmarkCategory('Pagoda')).toBe('Tâm linh & Chùa tháp');
    expect(translateLandmarkCategory('Temple')).toBe('Tâm linh & Chùa tháp');
    expect(translateLandmarkCategory('Shopping')).toBe('Mua sắm');
    expect(translateLandmarkCategory('Museum')).toBe('Bảo tàng');
    expect(translateLandmarkCategory('Lake')).toBe('Hồ & Cảnh quan');
    expect(translateLandmarkCategory('River')).toBe('Sông nước');
    expect(translateLandmarkCategory('UnknownFutureEnum')).toBe('Điểm tham quan');
    expect(translateLandmarkCategory(null)).toBe('Điểm tham quan');
    expect(translateLandmarkCategory('')).toBe('Điểm tham quan');
    expect(translateLandmarkCategory('Khu Ramsar thế giới')).toBe('Khu Ramsar thế giới');
  });

  it('normalizes abolished 63-province names in Vietnamese prose and collapses duplicate 34-province lists (F2)', () => {
    expect(
      normalizeProseTo34Provinces(
        'Hệ thống lưu trú gồm 15 cơ sở tại Quảng Nam, Bình Định, Bến Tre và nhiều địa phương khác, hỗ trợ đặt phòng linh hoạt trực tuyến.'
      )
    ).toBe(
      'Hệ thống lưu trú gồm 15 cơ sở tại TP. Đà Nẵng, Gia Lai, Vĩnh Long và nhiều địa phương khác, hỗ trợ đặt phòng linh hoạt trực tuyến.'
    );

    expect(
      normalizeProseTo34Provinces(
        'Hệ thống lưu trú gồm 8 cơ sở tại Bình Dương, Bà Rịa - Vũng Tàu, Bà Rịa – Vũng Tàu, Thừa Thiên Huế, Thừa Thiên - Huế.'
      )
    ).toBe('Hệ thống lưu trú gồm 8 cơ sở tại TP. Hồ Chí Minh, TP. Huế.');

    expect(
      normalizeProseTo34Provinces(
        'Hiện diện tại Quảng Bình, Kiên Giang, Phú Yên, Bình Thuận, Đắk Nông, Ninh Thuận, Kon Tum, Tiền Giang, Hậu Giang, Sóc Trăng, Bạc Liêu.'
      )
    ).toBe(
      'Hiện diện tại Quảng Trị, An Giang, Đắk Lắk, Lâm Đồng, Khánh Hòa, Quảng Ngãi, Đồng Tháp, TP. Cần Thơ, Cà Mau.'
    );

    expect(
      normalizeProseTo34Provinces(
        'Phủ sóng Bình Phước, Long An, Thái Bình, Hà Nam, Nam Định, Hải Dương, Bắc Giang, Vĩnh Phúc, Hòa Bình, Yên Bái, Hà Giang, Bắc Kạn.'
      )
    ).toBe(
      'Phủ sóng Đồng Nai, Tây Ninh, Hưng Yên, Ninh Bình, TP. Hải Phòng, Bắc Ninh, Phú Thọ, Lào Cai, Tuyên Quang, Thái Nguyên.'
    );

    expect(
      normalizeProseTo34Provinces('Không gian yên tĩnh, hòa bình giữa thiên nhiên TP. Hồ Chí Minh, TP. Hồ Chí Minh.')
    ).toBe('Không gian yên tĩnh, hòa bình giữa thiên nhiên TP. Hồ Chí Minh.');
  });

  it('ensures mergeLiveDestinationCatalog never mislabels Đặc khu / Đảo / Quần đảo / Vịnh / Danh thắng as Province (F8)', () => {
    const base = [
      ...buildDefaultDestinationSuggestions(),
      {
        id: 'live-mislabelled-zone',
        name: 'Đặc khu Phú Quốc',
        slug: 'phu-quoc',
        type: 'Province' as const,
        provinceCode: '91',
        provinceName: 'Kiên Giang',
      },
      {
        id: 'live-mislabelled-bay',
        name: 'Vịnh Hạ Long',
        slug: 'vinh-ha-long',
        type: 'Province' as const,
        provinceCode: '22',
        provinceName: 'Quảng Ninh',
      },
      {
        id: 'live-mislabelled-island',
        name: 'Đảo Phú Quý',
        slug: 'dao-phu-quy',
        type: 'Province' as const,
        provinceCode: '68',
        provinceName: 'Bình Thuận',
      },
      {
        id: 'live-mislabelled-scenic',
        name: 'Danh thắng Tràng An',
        slug: 'trang-an',
        type: 'Province' as const,
        provinceCode: '37',
        provinceName: 'Ninh Bình',
      },
    ];

    const merged = mergeLiveDestinationCatalog(
      base,
      [
        {
          name: 'Quần đảo Cát Bà',
          slug: 'cat-ba',
          provinceCode: '31',
          provinceName: 'Hải Phòng',
          landmarksCount: 3,
        },
      ],
      [
        {
          name: 'Danh thắng Ngũ Hành Sơn',
          slug: 'ngu-hanh-son',
          category: 'Mountain',
          provinceCode: '48',
          touristZoneSlug: 'da-nang',
          latitude: 16.004,
          longitude: 108.263,
        },
      ]
    );

    const provinceItems = merged.filter((item) => item.type === 'Province');
    expect(provinceItems.length).toBe(34);
    for (const p of provinceItems) {
      expect(p.name).not.toMatch(/^(Đặc khu|Đảo|Quần đảo|Vịnh|Danh thắng)\b/i);
    }

    expect(merged.find((i) => i.name === 'Đặc khu Phú Quốc')?.type).toBe('TouristZone');
    expect(merged.find((i) => i.name === 'Đặc khu Phú Quốc')?.provinceName).toBe('An Giang');
    expect(merged.find((i) => i.name === 'Đảo Phú Quý')?.type).toBe('TouristZone');
    expect(merged.find((i) => i.name === 'Đảo Phú Quý')?.provinceName).toBe('Lâm Đồng');
    expect(merged.find((i) => i.name === 'Quần đảo Cát Bà')?.type).toBe('TouristZone');
    expect(merged.find((i) => i.name === 'Vịnh Hạ Long')?.type).toBe('Landmark');
    expect(merged.find((i) => i.name === 'Danh thắng Tràng An')?.type).toBe('Landmark');
    expect(merged.find((i) => i.name === 'Danh thắng Ngũ Hành Sơn')?.type).toBe('Landmark');
  });
});
