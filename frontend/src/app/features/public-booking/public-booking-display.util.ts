import { toWebpLocalImageUrl } from '../../core/utils/hotel-image.util';
import { VIETNAM_34_PROVINCES } from '../../core/data/vietnam-provinces.data';
import {
  DestinationSuggestionDto,
  DestinationSuggestionType,
  LandmarkDto,
  PublicPropertyDto,
  TouristZoneDto,
} from '../../core/models/public-booking.model';
import {
  DeterministicPropertyImageInput,
  isSystemFallbackImageUrl,
  normalizeImageForPropertyType,
  resolveDeterministicPropertyImage,
} from '../../core/utils/hotel-image.util';
import { isValidMapCoordinate } from '../../shared/components/google-map-picker/osm-tile-map.component';

/**
 * Presentation helpers shared by public booking pages (explore, property detail, destinations, brands).
 */

/**
 * Replaces raw ISO dates (`YYYY-MM-DD`) inside price breakdown descriptions
 * (e.g. `"Tiền phòng đêm 2026-12-08"`) with Vietnamese `DD/MM/YYYY` (`"Tiền phòng đêm 08/12/2026"`).
 */
export function formatBreakdownDescription(description?: string | null): string {
  if (description == null) return '';
  return description.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3/$2/$1');
}

const CANONICAL_PROPERTY_TYPE_LABELS: Readonly<Record<string, string>> = {
  hotel: 'Khách sạn',
  resort: 'Resort nghỉ dưỡng',
  homestay: 'Homestay',
  villa: 'Biệt thự',
  apartment: 'Căn hộ dịch vụ',
  servicedapartment: 'Căn hộ dịch vụ',
  aparthotel: 'Căn hộ dịch vụ',
  hostel: 'Hostel / Dorm',
  dorm: 'Hostel / Dorm',
  dormitory: 'Hostel / Dorm',
  hosteldorm: 'Hostel / Dorm',
  boutique: 'Khách sạn Boutique',
  boutiquehotel: 'Khách sạn Boutique',
  bedandbreakfast: 'Nhà khách (B&B)',
  'bed&breakfast': 'Nhà khách (B&B)',
  bnb: 'Nhà khách (B&B)',
  'b&b': 'Nhà khách (B&B)',
  guesthouse: 'Nhà khách (B&B)',
  motel: 'Nhà nghỉ',
};

/**
 * Single source of truth for property type badges across the entire public booking storefront.
 */
export function formatCanonicalPropertyTypeLabel(type?: string | null): string {
  if (!type) return 'Khách sạn & Lưu trú';
  const trimmed = type.trim();
  if (!trimmed) return 'Khách sạn & Lưu trú';

  const compactKey = trimmed.toLowerCase().replace(/[^a-z0-9&]/g, '');
  if (compactKey && CANONICAL_PROPERTY_TYPE_LABELS[compactKey]) {
    return CANONICAL_PROPERTY_TYPE_LABELS[compactKey];
  }

  if (/[\u00C0-\u1EF9]/u.test(trimmed)) {
    return trimmed;
  }

  return 'Khách sạn & Lưu trú';
}

/** Minimal shape needed to resolve a distance for strict-radius filtering. */
export interface DistanceSource {
  distanceMeters?: number | null;
  nearbyLandmarks?: ReadonlyArray<{ distanceMeters?: number | null }> | null;
}

/**
 * Distance used by the radius filter: GPS/anchor distance from the API when present,
 * otherwise the nearest landmark distance. Non-finite values are ignored (never pass a filter).
 */
export function getEffectiveDistanceMeters(source: DistanceSource): number | null {
  if (typeof source.distanceMeters === 'number' && Number.isFinite(source.distanceMeters)) {
    return source.distanceMeters;
  }
  const landmarkDistances = (source.nearbyLandmarks ?? [])
    .map((l) => l.distanceMeters)
    .filter((d): d is number => typeof d === 'number' && Number.isFinite(d) && d >= 0);
  return landmarkDistances.length > 0 ? Math.min(...landmarkDistances) : null;
}

function stripDiacritics(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function normalizeForCompare(value: string): string {
  return stripDiacritics(value)
    .replace(/\b(tp\.?|thanh pho|tinh)\s+/g, '')
    .replace(/\b(phuong|xa|quan|huyen|thi xa|thi tran)\s+(?=[a-z])/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const ABOLISHED_63_PROVINCE_KEYS = new Set<string>([
  'binhduong',
  'bariavungtau',
  'brvt',
  'quangnam',
  'haiduong',
  'haugiang',
  'soctrang',
  'thuathienhue',
  'hagiang',
  'yenbai',
  'backan',
  'baccan',
  'bacgiang',
  'vinhphuc',
  'hoabinh',
  'thaibinh',
  'hanam',
  'namdinh',
  'quangbinh',
  'kontum',
  'binhdinh',
  'ninhthuan',
  'phuyen',
  'binhthuan',
  'daknong',
  'dacnong',
  'binhphuoc',
  'longan',
  'tiengiang',
  'bentre',
  'travinh',
  'kiengiang',
  'baclieu',
]);

const CENTRALLY_GOVERNED_6_CITY_KEYS = new Set<string>([
  'hanoi',
  'hochiminh',
  'tphochiminh',
  'hcm',
  'tphcm',
  'saigon',
  'haiphong',
  'tphaiphong',
  'danang',
  'tpdanang',
  'hue',
  'tphue',
  'cantho',
  'tpcantho',
]);

const CANONICAL_34_PROVINCE_COMPACT_KEYS = new Set<string>(
  VIETNAM_34_PROVINCES.flatMap((prov) =>
    [prov.name, prov.shortName]
      .map((label) =>
        stripDiacritics(label)
          .replace(/^(tinh|thanh pho|tp\.?)\s+/i, '')
          .replace(/[^a-z0-9]+/g, '')
      )
      .filter(Boolean)
  )
);

const BARE_LEGACY_SUBCITY_OR_DISTRICT_KEYS = new Set<string>([
  'thuanan',
  'dian',
  'thuduc',
  'thudaumot',
  'tanuyen',
  'bencat',
  'phunhuan',
  'binhthanh',
  'tanbinh',
  'tanphu',
  'govap',
  'binhtan',
  'hoian',
  'quynhon',
  'vungtau',
  'dalat',
  'baoloc',
  'nhatrang',
  'camranh',
  'phanthiet',
  'sapa',
  'halong',
  'campha',
  'pleiku',
  'tuyhoa',
  'buonmathuot',
  'chaudoc',
  'sadec',
]);

function localizeEnglishStreetSuffix(segment: string): string {
  if (!/\bStreet\b/i.test(segment)) return segment;
  if (/\b(?:Đường|Duong)\s+[^,]+\s+Street\b/iu.test(segment)) {
    return segment.replace(/\s+Street\b/giu, '').trim();
  }
  const localizedLetters = segment.replace(
    /\b([\p{L}][\p{L}0-9.\-]*(?:\s+[\p{L}][\p{L}0-9.\-]*)*)\s+Street\b/giu,
    'Đường $1'
  );
  return localizedLetters.replace(/\b([0-9][0-9/.\-]*)\s+Street\b/giu, 'Đường $1');
}

type AddressSegmentTier = 'street' | 'ward' | 'legacyDistrict' | 'province';

function classifyAddressSegment(
  rawSegment: string,
  seenWardInSamePart: boolean,
  partIndex: number,
  segIdx: number
): { tier: AddressSegmentTier; text: string; isPrefixedWard: boolean } {
  const localized = localizeEnglishStreetSuffix(rawSegment.trim());
  const ascii = stripDiacritics(localized).trim();
  if (!ascii) {
    return { tier: 'street', text: localized, isPrefixedWard: false };
  }

  // 1. Explicit "Tỉnh ..." -> canonical 34-province
  if (/^tinh\s+/i.test(ascii)) {
    return {
      tier: 'province',
      text: normalizeProvinceTo34Standard(localized) || localized,
      isPrefixedWard: false,
    };
  }

  // 2. Explicit Ward / Commune / Special Administrative Zone ("Phường / Xã / Đặc khu / Thị trấn")
  if (/^(?:(?:phuong|xa|dac khu|thi tran|ward)\s+|p\.\s*(?=\S))/i.test(ascii)) {
    return { tier: 'ward', text: localized, isPrefixedWard: true };
  }

  // 3. Explicit legacy 3-tier District ("Quận / Huyện / Thị xã / District")
  if (/^(?:(?:quan|district|huyen|thi xa)\s+|(?:q|tx)\.\s*(?=\d|[a-z]))/i.test(ascii)) {
    return { tier: 'legacyDistrict', text: localized, isPrefixedWard: false };
  }

  // 4. "TP. ..." / "Thành phố ...": centrally-governed 6 cities are Provinces; all others are abolished sub-cities
  if (/^(tp\.?|thanh pho)\s+/i.test(ascii)) {
    const cityKey = ascii
      .replace(/^(tp\.?|thanh pho)\s+/i, '')
      .replace(/[^a-z0-9]+/g, '');
    if (CENTRALLY_GOVERNED_6_CITY_KEYS.has(cityKey)) {
      return {
        tier: 'province',
        text: normalizeProvinceTo34Standard(localized) || localized,
        isPrefixedWard: false,
      };
    }
    return { tier: 'legacyDistrict', text: localized, isPrefixedWard: false };
  }

  const compactKey = ascii.replace(/[^a-z0-9]+/g, '');
  const isFirstSegmentOfFirstPart = partIndex === 0 && segIdx === 0;
  const looksLikeStreetLine =
    /^\d/.test(ascii) || /^(duong|pho|hem|ngo|ap|thon|to|khu|so|lo|cau)\s+/i.test(ascii);

  // 5. Unprefixed canonical 34-province or abolished 63-province name (never on the leading street line with numbers)
  if (!looksLikeStreetLine) {
    if (ABOLISHED_63_PROVINCE_KEYS.has(compactKey) && PROVINCE_34_MERGER_MAP[compactKey]) {
      return { tier: 'province', text: PROVINCE_34_MERGER_MAP[compactKey], isPrefixedWard: false };
    }
    if (
      CANONICAL_34_PROVINCE_COMPACT_KEYS.has(compactKey) ||
      CENTRALLY_GOVERNED_6_CITY_KEYS.has(compactKey)
    ) {
      return {
        tier: 'province',
        text: normalizeProvinceTo34Standard(localized) || localized,
        isPrefixedWard: false,
      };
    }
    // Anything sitting after a Phường/Xã inside a 3-tier DB address string before Province is a legacy district/sub-city
    if (seenWardInSamePart || (!isFirstSegmentOfFirstPart && BARE_LEGACY_SUBCITY_OR_DISTRICT_KEYS.has(compactKey))) {
      return { tier: 'legacyDistrict', text: localized, isPrefixedWard: false };
    }
    // Unprefixed locality passed as a structured ward/area part (partIndex > 0) belongs in the ward slot
    if (partIndex > 0) {
      return { tier: 'ward', text: localized, isPrefixedWard: false };
    }
  }

  return { tier: 'street', text: localized, isPrefixedWard: false };
}

/**
 * Joins address parts into Vietnam's 2-tier 34-province standard (`Số nhà Đường, Phường/Xã/Đặc khu, Tỉnh/Thành phố`):
 * - Localizes English `<Name> Street` suffixes to `Đường <Name>` (e.g. `21/4 Trung Street` -> `21/4 Đường Trung`).
 * - Strips legacy 3-tier intermediate districts/sub-cities (`Quận ...`, `Huyện ...`, `Thị xã ...`, `TP. Thuận An`,
 *   `TP. Hội An`, `TP. Phú Quốc`, etc.) whenever a canonical 34-province is present.
 * - Strips superseded old `Phường/Xã` segments embedded in `address` when an explicit `wardName` part is passed.
 * - Strictly orders segments so `Phường/Xã/Đặc khu` always precedes `Tỉnh/Thành phố`.
 */
export function formatDedupedAddress(parts: ReadonlyArray<string | null | undefined>): string {
  interface ParsedAddressSegment {
    tier: AddressSegmentTier;
    text: string;
    partIndex: number;
    isPrefixedWard: boolean;
  }

  const parsed: ParsedAddressSegment[] = [];
  for (let partIndex = 0; partIndex < parts.length; partIndex++) {
    const rawPart = parts[partIndex];
    if (!rawPart) continue;
    const rawSegments = rawPart.split(',');
    let seenWardInPart = false;
    for (let segIdx = 0; segIdx < rawSegments.length; segIdx++) {
      const trimmed = rawSegments[segIdx].trim();
      if (!trimmed) continue;
      const classified = classifyAddressSegment(trimmed, seenWardInPart, partIndex, segIdx);
      if (classified.tier === 'ward') {
        seenWardInPart = true;
      }
      parsed.push({
        tier: classified.tier,
        text: classified.text,
        partIndex,
        isPrefixedWard: classified.isPrefixedWard,
      });
    }
  }

  const hasCanonicalProvince = parsed.some((s) => s.tier === 'province');
  const hasExplicitPrefixedWardArg = parsed.some(
    (s) => s.tier === 'ward' && s.isPrefixedWard && s.partIndex > 0
  );

  const filtered = parsed.filter((seg) => {
    if (seg.tier === 'legacyDistrict' && hasCanonicalProvince) {
      return false;
    }
    if (seg.tier === 'ward' && seg.partIndex === 0 && hasExplicitPrefixedWardArg) {
      return false;
    }
    return true;
  });

  const streets = filtered.filter((s) => s.tier === 'street');
  const wards = [
    ...filtered.filter((s) => s.tier === 'ward' && s.isPrefixedWard),
    ...filtered.filter((s) => s.tier === 'ward' && !s.isPrefixedWard),
  ];
  const legacyFallback = filtered.filter((s) => s.tier === 'legacyDistrict');
  const provinces = filtered.filter((s) => s.tier === 'province');

  const ordered = [...streets, ...wards, ...legacyFallback, ...provinces];

  const kept: string[] = [];
  let haystack = '';
  for (const item of ordered) {
    const norm = normalizeForCompare(item.text);
    if (!norm) continue;
    if (haystack.includes(` ${norm} `)) continue;
    kept.push(item.text);
    haystack = `${haystack} ${norm} `;
  }
  return kept.join(', ');
}

/** Compact price label for map pins: 850000 → "850k", 1450000 → "1.5tr". */
export function formatMapPriceLabel(price: number | null | undefined, fallback: string): string {
  if (typeof price !== 'number' || !(price > 0)) return fallback.slice(0, 14);
  if (price >= 1_000_000) return `${(price / 1_000_000).toFixed(1).replace(/\.0$/, '')}tr`;
  return `${Math.round(price / 1000)}k`;
}

const PROVINCE_CENTROIDS: Readonly<Record<string, { lat: number; lng: number }>> = {
  hanoi: { lat: 21.0285, lng: 105.8542 },
  caobang: { lat: 22.8535, lng: 106.7224 },
  tuyenquang: { lat: 21.8236, lng: 105.2142 },
  dienbien: { lat: 21.386, lng: 103.023 },
  laichau: { lat: 22.3964, lng: 103.4582 },
  sonla: { lat: 20.84, lng: 104.6431 },
  laocai: { lat: 22.3364, lng: 103.8438 },
  thainguyen: { lat: 21.5942, lng: 105.8482 },
  langson: { lat: 21.8537, lng: 106.7615 },
  quangninh: { lat: 20.9599, lng: 107.0425 },
  bacninh: { lat: 21.1861, lng: 106.0763 },
  phutho: { lat: 21.3227, lng: 105.402 },
  haiphong: { lat: 20.7278, lng: 107.0482 },
  hungyen: { lat: 20.6464, lng: 106.0511 },
  ninhbinh: { lat: 20.2506, lng: 105.9745 },
  thanhhoa: { lat: 19.8067, lng: 105.7852 },
  nghean: { lat: 18.6796, lng: 105.6813 },
  hatinh: { lat: 18.3428, lng: 105.9057 },
  quangtri: { lat: 17.5526, lng: 106.2835 },
  hue: { lat: 16.4637, lng: 107.5909 },
  danang: { lat: 16.0601, lng: 108.2464 },
  quangngai: { lat: 15.3822, lng: 109.118 },
  khanhhoa: { lat: 12.2388, lng: 109.1967 },
  gialai: { lat: 13.783, lng: 109.2197 },
  daklak: { lat: 12.6667, lng: 108.05 },
  lamdong: { lat: 11.9404, lng: 108.4452 },
  dongnai: { lat: 10.9574, lng: 106.8427 },
  hcm: { lat: 10.7769, lng: 106.7009 },
  tayninh: { lat: 11.3736, lng: 106.1763 },
  dongthap: { lat: 10.2921, lng: 105.7586 },
  vinhlong: { lat: 10.2537, lng: 105.9722 },
  angiang: { lat: 10.1698, lng: 103.993 },
  cantho: { lat: 10.0452, lng: 105.7469 },
  camau: { lat: 8.6061, lng: 104.725 },
};

const SUBAREA_CENTROIDS: ReadonlyArray<{ keyword: string; lat: number; lng: number }> = [
  { keyword: 'phu nhuan', lat: 10.7992, lng: 106.6803 },
  { keyword: 'tan binh', lat: 10.8015, lng: 106.6526 },
  { keyword: 'thao dien', lat: 10.8035, lng: 106.7351 },
  { keyword: 'quan 3', lat: 10.7843, lng: 106.6844 },
  { keyword: 'quan 7', lat: 10.734, lng: 106.7218 },
  { keyword: 'ben thanh', lat: 10.7725, lng: 106.698 },
  { keyword: 'nguyen hue', lat: 10.7745, lng: 106.7036 },
  { keyword: 'quan 1', lat: 10.7756, lng: 106.7019 },
  { keyword: 'district 1', lat: 10.7756, lng: 106.7019 },
  { keyword: 'vung tau', lat: 10.3347, lng: 107.0898 },
  { keyword: 'binh duong', lat: 10.8745, lng: 106.6985 },
  { keyword: 'hoi an', lat: 15.8772, lng: 108.336 },
  { keyword: 'da lat', lat: 11.9404, lng: 108.4452 },
  { keyword: 'nha trang', lat: 12.2388, lng: 109.1967 },
  { keyword: 'phu quoc', lat: 10.1698, lng: 103.993 },
  { keyword: 'sa pa', lat: 22.3364, lng: 103.8438 },
  { keyword: 'ha long', lat: 20.9599, lng: 107.0425 },
  { keyword: 'quy nhon', lat: 13.783, lng: 109.2197 },
];

export interface AreaCoordinateHint {
  latitude?: number | null;
  longitude?: number | null;
  provinceCode?: string | null;
  provinceName?: string | null;
  city?: string | null;
  wardName?: string | null;
  address?: string | null;
  name?: string | null;
}

/**
 * Resolves exact coordinates when valid, or an approximate district/province centroid
 * when a property record has no stored GPS coordinates.
 */
export function resolvePropertyCoordinates(
  hint: AreaCoordinateHint
): { lat: number; lng: number; approximate: boolean } | null {
  if (isValidMapCoordinate(hint.latitude, hint.longitude)) {
    return { lat: hint.latitude as number, lng: hint.longitude as number, approximate: false };
  }

  const combinedText = stripDiacritics(
    [hint.address, hint.wardName, hint.city, hint.provinceName, hint.name].filter(Boolean).join(' ')
  );
  for (const sub of SUBAREA_CENTROIDS) {
    if (combinedText.includes(sub.keyword)) {
      return { lat: sub.lat, lng: sub.lng, approximate: true };
    }
  }

  const code = (hint.provinceCode ?? '').trim();
  if (code) {
    const byCode = VIETNAM_34_PROVINCES.find((p) => p.code === code);
    if (byCode && PROVINCE_CENTROIDS[byCode.id]) {
      const c = PROVINCE_CENTROIDS[byCode.id];
      return { lat: c.lat, lng: c.lng, approximate: true };
    }
  }

  if (combinedText) {
    for (const prov of VIETNAM_34_PROVINCES) {
      const c = PROVINCE_CENTROIDS[prov.id];
      if (!c) continue;
      const tokens = [prov.shortName, prov.name, prov.searchTerm].map(stripDiacritics).filter(Boolean);
      if (tokens.some((t) => combinedText.includes(t))) {
        return { lat: c.lat, lng: c.lng, approximate: true };
      }
    }
  }

  return null;
}

/**
 * Deterministic ~350m spiral offset so multiple approximate-coord properties in the same
 * area each appear as their own selectable pin instead of collapsing onto one pixel.
 */
export function spreadApproximateCoordinate(
  lat: number,
  lng: number,
  occurrenceIndex: number
): { lat: number; lng: number } {
  if (occurrenceIndex <= 0) return { lat, lng };
  const angle = occurrenceIndex * 2.399963229728653; // golden angle (rad)
  const radiusDeg = 0.0032 * Math.sqrt(occurrenceIndex);
  return {
    lat: lat + Math.sin(angle) * radiusDeg,
    lng: lng + Math.cos(angle) * radiusDeg,
  };
}

/**
 * Identifies synthetic k6 / load-test tenant or property fixtures so they never appear
 * on guest-facing discovery surfaces even if stale staging rows remain in the database.
 */
export function isSyntheticLoadTestListing(item: {
  slug?: string | null;
  name?: string | null;
  tenantSlug?: string | null;
  tenantBrandName?: string | null;
}): boolean {
  const slugs = [item.slug, item.tenantSlug].map((s) => (s ?? '').trim().toLowerCase());
  if (
    slugs.some(
      (s) =>
        s.startsWith('k6-signalr-') ||
        s.startsWith('k6-vnpay-') ||
        s.startsWith('k6-loadtest-') ||
        (s.startsWith('k6-') && s.includes('-chain-'))
    )
  ) {
    return true;
  }

  const names = [item.name, item.tenantBrandName].map((n) => (n ?? '').trim().toLowerCase());
  return names.some((n) => n.startsWith('k6 signalr ') || n.startsWith('k6 vnpay ') || n.startsWith('k6 loadtest '));
}

/**
 * Normalizes known legacy unaccented Vietnamese seed/demo titles for public display.
 */
export function normalizePublicDisplayName(name?: string | null): string {
  if (!name) return '';
  const trimmed = name.trim();
  if (trimmed.toLowerCase() === 'khach san sai gon central luxury') {
    return 'Khách Sạn Sài Gòn Central Luxury';
  }
  return trimmed;
}

const PROVINCE_34_MERGER_MAP: Readonly<Record<string, string>> = {
  // 6 centrally-governed cities (Thành phố trực thuộc Trung ương)
  hanoi: 'Hà Nội',
  hochiminh: 'TP. Hồ Chí Minh',
  tphochiminh: 'TP. Hồ Chí Minh',
  tphcm: 'TP. Hồ Chí Minh',
  hcm: 'TP. Hồ Chí Minh',
  saigon: 'TP. Hồ Chí Minh',
  binhduong: 'TP. Hồ Chí Minh',
  bariavungtau: 'TP. Hồ Chí Minh',
  brvt: 'TP. Hồ Chí Minh',
  vungtau: 'TP. Hồ Chí Minh',
  condao: 'TP. Hồ Chí Minh',
  danang: 'TP. Đà Nẵng',
  tpdanang: 'TP. Đà Nẵng',
  quangnam: 'TP. Đà Nẵng',
  hoian: 'TP. Đà Nẵng',
  haiphong: 'TP. Hải Phòng',
  tphaiphong: 'TP. Hải Phòng',
  haiduong: 'TP. Hải Phòng',
  catba: 'TP. Hải Phòng',
  cantho: 'TP. Cần Thơ',
  tpcantho: 'TP. Cần Thơ',
  haugiang: 'TP. Cần Thơ',
  soctrang: 'TP. Cần Thơ',
  hue: 'TP. Huế',
  tphue: 'TP. Huế',
  thuathienhue: 'TP. Huế',

  // 28 merged & retained provinces
  caobang: 'Cao Bằng',
  tuyenquang: 'Tuyên Quang',
  hagiang: 'Tuyên Quang',
  dienbien: 'Điện Biên',
  laichau: 'Lai Châu',
  sonla: 'Sơn La',
  mocchau: 'Sơn La',
  laocai: 'Lào Cai',
  yenbai: 'Lào Cai',
  sapa: 'Lào Cai',
  thainguyen: 'Thái Nguyên',
  backan: 'Thái Nguyên',
  baccan: 'Thái Nguyên',
  langson: 'Lạng Sơn',
  quangninh: 'Quảng Ninh',
  halong: 'Quảng Ninh',
  bacninh: 'Bắc Ninh',
  bacgiang: 'Bắc Ninh',
  phutho: 'Phú Thọ',
  vinhphuc: 'Phú Thọ',
  hoabinh: 'Phú Thọ',
  hungyen: 'Hưng Yên',
  thaibinh: 'Hưng Yên',
  ninhbinh: 'Ninh Bình',
  hanam: 'Ninh Bình',
  namdinh: 'Ninh Bình',
  thanhhoa: 'Thanh Hóa',
  nghean: 'Nghệ An',
  hatinh: 'Hà Tĩnh',
  quangtri: 'Quảng Trị',
  quangbinh: 'Quảng Trị',
  phongnha: 'Quảng Trị',
  quangngai: 'Quảng Ngãi',
  kontum: 'Quảng Ngãi',
  mangden: 'Quảng Ngãi',
  lyson: 'Quảng Ngãi',
  gialai: 'Gia Lai',
  binhdinh: 'Gia Lai',
  quynhon: 'Gia Lai',
  pleiku: 'Gia Lai',
  khanhhoa: 'Khánh Hòa',
  ninhthuan: 'Khánh Hòa',
  nhatrang: 'Khánh Hòa',
  daklak: 'Đắk Lắk',
  daclak: 'Đắk Lắk',
  phuyen: 'Đắk Lắk',
  tuyhoa: 'Đắk Lắk',
  buonmathuot: 'Đắk Lắk',
  lamdong: 'Lâm Đồng',
  binhthuan: 'Lâm Đồng',
  daknong: 'Lâm Đồng',
  dacnong: 'Lâm Đồng',
  dalat: 'Lâm Đồng',
  phanthiet: 'Lâm Đồng',
  muine: 'Lâm Đồng',
  dongnai: 'Đồng Nai',
  binhphuoc: 'Đồng Nai',
  tayninh: 'Tây Ninh',
  longan: 'Tây Ninh',
  dongthap: 'Đồng Tháp',
  tiengiang: 'Đồng Tháp',
  vinhlong: 'Vĩnh Long',
  bentre: 'Vĩnh Long',
  travinh: 'Vĩnh Long',
  angiang: 'An Giang',
  kiengiang: 'An Giang',
  phuquoc: 'An Giang',
  camau: 'Cà Mau',
  baclieu: 'Cà Mau',
};

/**
 * Normalizes legacy 63-province names (with or without `Tỉnh` / `Thành phố` / `TP.` prefixes)
 * to Vietnam's canonical 34-province display standard (aligned with `VIETNAM_34_PROVINCES`).
 */
export function normalizeProvinceTo34Standard(rawProvince?: string | null): string {
  if (!rawProvince) return '';
  const trimmed = rawProvince.trim();
  if (!trimmed) return '';

  const key = stripDiacritics(trimmed)
    .replace(/^(tinh|thanh pho|tp\.?)\s+/i, '')
    .replace(/[^a-z0-9]+/g, '');

  if (key && PROVINCE_34_MERGER_MAP[key]) {
    return PROVINCE_34_MERGER_MAP[key];
  }

  for (const prov of VIETNAM_34_PROVINCES) {
    const provKey = stripDiacritics(prov.name)
      .replace(/^(tinh|thanh pho|tp\.?)\s+/i, '')
      .replace(/[^a-z0-9]+/g, '');
    if (provKey === key && PROVINCE_34_MERGER_MAP[provKey]) {
      return PROVINCE_34_MERGER_MAP[provKey];
    }
  }

  return trimmed;
}

const LANDMARK_CATEGORY_LABELS: Readonly<Record<string, string>> = {
  nightmarket: 'Chợ đêm & Ẩm thực',
  market: 'Chợ đêm & Ẩm thực',
  foodstreet: 'Chợ đêm & Ẩm thực',
  cuisine: 'Chợ đêm & Ẩm thực',
  beach: 'Bãi biển & Đảo',
  island: 'Bãi biển & Đảo',
  bay: 'Bãi biển & Đảo',
  coast: 'Bãi biển & Đảo',
  heritage: 'Di sản & Phố cổ',
  ancienttown: 'Di sản & Phố cổ',
  oldquarter: 'Di sản & Phố cổ',
  historical: 'Di sản & Phố cổ',
  historicalsite: 'Di sản & Phố cổ',
  historicsite: 'Di sản & Phố cổ',
  monument: 'Di sản & Phố cổ',
  citadel: 'Di sản & Phố cổ',
  citycenter: 'Trung tâm thành phố',
  center: 'Trung tâm thành phố',
  downtown: 'Trung tâm thành phố',
  square: 'Trung tâm thành phố',
  walkingstreet: 'Trung tâm thành phố',
  airport: 'Sân bay & Nhà ga',
  station: 'Sân bay & Nhà ga',
  trainstation: 'Sân bay & Nhà ga',
  busstation: 'Sân bay & Nhà ga',
  harbor: 'Sân bay & Nhà ga',
  port: 'Sân bay & Nhà ga',
  themepark: 'Công viên giải trí',
  amusementpark: 'Công viên giải trí',
  park: 'Công viên giải trí',
  waterpark: 'Công viên giải trí',
  mountain: 'Núi & Cao nguyên',
  highland: 'Núi & Cao nguyên',
  peak: 'Núi & Cao nguyên',
  pass: 'Núi & Cao nguyên',
  nature: 'Sinh thái & Thiên nhiên',
  ecotourism: 'Sinh thái & Thiên nhiên',
  waterfall: 'Sinh thái & Thiên nhiên',
  nationalpark: 'Sinh thái & Thiên nhiên',
  cave: 'Sinh thái & Thiên nhiên',
  forest: 'Sinh thái & Thiên nhiên',
  pagoda: 'Tâm linh & Chùa tháp',
  temple: 'Tâm linh & Chùa tháp',
  spiritual: 'Tâm linh & Chùa tháp',
  church: 'Tâm linh & Chùa tháp',
  cathedral: 'Tâm linh & Chùa tháp',
  shrine: 'Tâm linh & Chùa tháp',
  shopping: 'Mua sắm',
  mall: 'Mua sắm',
  shoppingmall: 'Mua sắm',
  shoppingcenter: 'Mua sắm',
  museum: 'Bảo tàng',
  gallery: 'Bảo tàng',
  artgallery: 'Bảo tàng',
  lake: 'Hồ & Cảnh quan',
  scenic: 'Hồ & Cảnh quan',
  landscape: 'Hồ & Cảnh quan',
  viewpoint: 'Hồ & Cảnh quan',
  river: 'Sông nước',
  riverside: 'Sông nước',
  floatingmarket: 'Sông nước',
  canal: 'Sông nước',
};

/**
 * Maps backend `LandmarkCategory` enum strings (e.g. `NightMarket`, `CityCenter`, `ThemePark`)
 * to idiomatic Vietnamese labels, falling back to `'Điểm tham quan'` for any unknown ASCII/PascalCase
 * value while preserving already-localized Vietnamese strings.
 */
export function translateLandmarkCategory(category?: string | null): string {
  if (!category) return 'Điểm tham quan';
  const trimmed = category.trim();
  if (!trimmed) return 'Điểm tham quan';

  const condensedKey = trimmed.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (condensedKey && LANDMARK_CATEGORY_LABELS[condensedKey]) {
    return LANDMARK_CATEGORY_LABELS[condensedKey];
  }

  if (/[\u00C0-\u1EF9]/u.test(trimmed)) {
    return trimmed;
  }

  return 'Điểm tham quan';
}

const PROSE_ABOLISHED_63_REPLACEMENTS: ReadonlyArray<{ pattern: RegExp; replacement: string }> = [
  {
    pattern: /(?<![\p{L}\p{N}])(?:Tỉnh\s+)?Bà\s+Rịa\s*[-–—]\s*Vũng\s+Tàu(?![\p{L}\p{N}])/giu,
    replacement: 'TP. Hồ Chí Minh',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?:Tỉnh\s+)?Thừa\s+Thiên\s*(?:[-–—]\s*|\s+)Huế(?![\p{L}\p{N}])/giu,
    replacement: 'TP. Huế',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Quảng\s+Nam(?![\p{L}\p{N}])/giu,
    replacement: 'TP. Đà Nẵng',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Bình\s+Định(?![\p{L}\p{N}])/giu,
    replacement: 'Gia Lai',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?(?:Bến\s+Tre|Trà\s+Vinh)(?![\p{L}\p{N}])/giu,
    replacement: 'Vĩnh Long',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Quảng\s+Bình(?![\p{L}\p{N}])/giu,
    replacement: 'Quảng Trị',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Bình\s+Dương(?![\p{L}\p{N}])/giu,
    replacement: 'TP. Hồ Chí Minh',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Kiên\s+Giang(?![\p{L}\p{N}])/giu,
    replacement: 'An Giang',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Phú\s+Yên(?![\p{L}\p{N}])/giu,
    replacement: 'Đắk Lắk',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?(?:Bình\s+Thuận|Đắk\s+Nông|Đăk\s+Nông|Đắc\s+Nông)(?![\p{L}\p{N}])/giu,
    replacement: 'Lâm Đồng',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Ninh\s+Thuận(?![\p{L}\p{N}])/giu,
    replacement: 'Khánh Hòa',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Kon\s+Tum(?![\p{L}\p{N}])/giu,
    replacement: 'Quảng Ngãi',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Tiền\s+Giang(?![\p{L}\p{N}])/giu,
    replacement: 'Đồng Tháp',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?(?:Hậu\s+Giang|Sóc\s+Trăng)(?![\p{L}\p{N}])/giu,
    replacement: 'TP. Cần Thơ',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Bạc\s+Liêu(?![\p{L}\p{N}])/giu,
    replacement: 'Cà Mau',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Bình\s+Phước(?![\p{L}\p{N}])/giu,
    replacement: 'Đồng Nai',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Long\s+An(?![\p{L}\p{N}])/giu,
    replacement: 'Tây Ninh',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Thái\s+Bình(?![\p{L}\p{N}])/gu,
    replacement: 'Hưng Yên',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?(?:Hà\s+Nam|Nam\s+Định)(?![\p{L}\p{N}])/giu,
    replacement: 'Ninh Bình',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Hải\s+Dương(?![\p{L}\p{N}])/giu,
    replacement: 'TP. Hải Phòng',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Bắc\s+Giang(?![\p{L}\p{N}])/giu,
    replacement: 'Bắc Ninh',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Vĩnh\s+Phúc(?![\p{L}\p{N}])/giu,
    replacement: 'Phú Thọ',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?(?:Hòa\s+Bình|Hoà\s+Bình)(?![\p{L}\p{N}])/gu,
    replacement: 'Phú Thọ',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Yên\s+Bái(?![\p{L}\p{N}])/giu,
    replacement: 'Lào Cai',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?Hà\s+Giang(?![\p{L}\p{N}])/giu,
    replacement: 'Tuyên Quang',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?<!(?:TP\.|Thành\s+phố)\s+)(?:Tỉnh\s+)?(?:Bắc\s+Kạn|Bắc\s+Cạn)(?![\p{L}\p{N}])/giu,
    replacement: 'Thái Nguyên',
  },
];

const CANONICAL_34_PROSE_TOKEN =
  '(?:(?:TP\\.|Thành\\s+phố|Tỉnh)\\s+)?(?:' +
  [
    'Hồ\\s+Chí\\s+Minh',
    'Hà\\s+Nội',
    'Đà\\s+Nẵng',
    'Hải\\s+Phòng',
    'Cần\\s+Thơ',
    'Huế',
    'Cao\\s+Bằng',
    'Tuyên\\s+Quang',
    'Điện\\s+Biên',
    'Lai\\s+Châu',
    'Sơn\\s+La',
    'Lào\\s+Cai',
    'Thái\\s+Nguyên',
    'Lạng\\s+Sơn',
    'Quảng\\s+Ninh',
    'Bắc\\s+Ninh',
    'Phú\\s+Thọ',
    'Hưng\\s+Yên',
    'Ninh\\s+Bình',
    'Thanh\\s+Hóa',
    'Nghệ\\s+An',
    'Hà\\s+Tĩnh',
    'Quảng\\s+Trị',
    'Quảng\\s+Ngãi',
    'Khánh\\s+Hòa',
    'Gia\\s+Lai',
    'Đắk\\s+Lắk',
    'Lâm\\s+Đồng',
    'Đồng\\s+Nai',
    'Tây\\s+Ninh',
    'Đồng\\s+Tháp',
    'Vĩnh\\s+Long',
    'An\\s+Giang',
    'Cà\\s+Mau',
  ].join('|') +
  ')|TP\\.\\s*HCM';

const COMMA_PROVINCE_CHAIN_REGEX = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${CANONICAL_34_PROSE_TOKEN})(?:\\s*,\\s*(?:${CANONICAL_34_PROSE_TOKEN}))+(?![\\p{L}\\p{N}])`,
  'gu'
);

const CONJUNCTION_PROVINCE_PAIR_REGEX = new RegExp(
  `(?<![\\p{L}\\p{N}])(${CANONICAL_34_PROSE_TOKEN})\\s+(?:và|&)\\s+(${CANONICAL_34_PROSE_TOKEN})(?![\\p{L}\\p{N}])`,
  'gu'
);

/**
 * Replaces abolished 63-province names inside freeform Vietnamese prose descriptions
 * with their canonical 34-province equivalents and collapses duplicate province names
 * in comma-separated lists (e.g. `"TP. Hồ Chí Minh, TP. Hồ Chí Minh"` -> `"TP. Hồ Chí Minh"`).
 */
export function normalizeProseTo34Provinces(text?: string | null): string {
  if (!text) return '';
  let result = text.trim();
  if (!result) return '';

  for (const rule of PROSE_ABOLISHED_63_REPLACEMENTS) {
    result = result.replace(rule.pattern, rule.replacement);
  }

  result = result.replace(COMMA_PROVINCE_CHAIN_REGEX, (chain) => {
    const parts = chain.split(/\s*,\s*/);
    const kept: string[] = [];
    const seen = new Set<string>();
    for (const part of parts) {
      const canonical = normalizeProvinceTo34Standard(part) || part.trim();
      const key = canonical.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        kept.push(canonical);
      }
    }
    return kept.join(', ');
  });

  result = result.replace(CONJUNCTION_PROVINCE_PAIR_REGEX, (full, first: string, second: string) => {
    const c1 = normalizeProvinceTo34Standard(first) || first.trim();
    const c2 = normalizeProvinceTo34Standard(second) || second.trim();
    return c1.toLowerCase() === c2.toLowerCase() ? c1 : full;
  });

  return result;
}

export interface PropertyLocationBadgeInput {
  city?: string | null;
  wardName?: string | null;
  districtName?: string | null;
  address?: string | null;
  addressLine?: string | null;
  provinceName?: string | null;
  touristZoneName?: string | null;
}

const RECOGNIZABLE_LOCALITIES: ReadonlyArray<{ pattern: RegExp; label: string }> = [
  { pattern: /\bbuon\s+ma\s+thuot\b/, label: 'Buôn Ma Thuột' },
  { pattern: /\bmu\s+cang\s+chai\b/, label: 'Mù Cang Chải' },
  { pattern: /\bthu\s+dau\s+mot\b/, label: 'Thủ Dầu Một' },
  { pattern: /\bphan\s+thiet\b/, label: 'Phan Thiết' },
  { pattern: /\bmui\s+ne\b/, label: 'Mũi Né' },
  { pattern: /\bquy\s+nhon\b/, label: 'Quy Nhơn' },
  { pattern: /\bhoi\s+an\b/, label: 'Hội An' },
  { pattern: /\bthuan\s+an\b/, label: 'Thuận An' },
  { pattern: /\bdi\s+an\b/, label: 'Dĩ An' },
  { pattern: /\blai\s+thieu\b/, label: 'Lái Thiêu' },
  { pattern: /\bvung\s+tau\b/, label: 'Vũng Tàu' },
  { pattern: /\bho\s+tram\b/, label: 'Hồ Tràm' },
  { pattern: /\bcon\s+dao\b/, label: 'Côn Đảo' },
  { pattern: /\bda\s+lat\b|\bdalat\b/, label: 'Đà Lạt' },
  { pattern: /\bbao\s+loc\b/, label: 'Bảo Lộc' },
  { pattern: /\bsa\s+pa\b|\bsapa\b/, label: 'Sa Pa' },
  { pattern: /\btu\s+le\b/, label: 'Tú Lệ' },
  { pattern: /\bphu\s+quoc\b/, label: 'Phú Quốc' },
  { pattern: /\bchau\s+doc\b/, label: 'Châu Đốc' },
  { pattern: /\bnha\s+trang\b/, label: 'Nha Trang' },
  { pattern: /\bninh\s+van\b/, label: 'Ninh Vân' },
  { pattern: /\bcam\s+ranh\b/, label: 'Cam Ranh' },
  { pattern: /\bcat\s+ba\b/, label: 'Cát Bà' },
  { pattern: /\bha\s+long\b|\bhalong\b/, label: 'Hạ Long' },
  { pattern: /\bphong\s+nha\b/, label: 'Phong Nha' },
  { pattern: /\bcua\s+viet\b/, label: 'Cửa Việt' },
  { pattern: /\btrang\s+an\b/, label: 'Tràng An' },
  { pattern: /\btam\s+coc\b/, label: 'Tam Cốc' },
  { pattern: /\bben\s+tre\b/, label: 'Bến Tre' },
  { pattern: /\bsa\s+dec\b/, label: 'Sa Đéc' },
  { pattern: /\btram\s+chim\b/, label: 'Tràm Chim' },
  { pattern: /\bmang\s+den\b/, label: 'Măng Đen' },
  { pattern: /\bly\s+son\b/, label: 'Lý Sơn' },
  { pattern: /\bpleiku\b/, label: 'Pleiku' },
  { pattern: /\btuy\s+hoa\b/, label: 'Tuy Hòa' },
  { pattern: /\bsong\s+cau\b/, label: 'Sông Cầu' },
  { pattern: /\bkim\s+boi\b/, label: 'Kim Bôi' },
  { pattern: /\bquan\s+ba\b/, label: 'Quản Bạ' },
  { pattern: /\bmoc\s+chau\b/, label: 'Mộc Châu' },
  { pattern: /\bmai\s+chau\b/, label: 'Mai Châu' },
  { pattern: /\btam\s+dao\b/, label: 'Tam Đảo' },
];

function extractLocalityFromAddressText(rawText?: string | null, skipStreetSegment = false): string {
  if (!rawText) return '';
  const segments = rawText
    .split(',')
    .map((s) => stripDiacritics(s).trim())
    .filter(Boolean);

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (skipStreetSegment && i === 0 && segments.length > 1 && (/^\d/.test(seg) || /^duong\s+/.test(seg))) {
      continue;
    }
    if (/^tinh\s+/.test(seg)) {
      continue;
    }
    const normalizedSeg = seg.replace(/[^a-z0-9]+/g, ' ').trim();
    for (const loc of RECOGNIZABLE_LOCALITIES) {
      if (loc.pattern.test(normalizedSeg)) {
        return loc.label;
      }
    }
  }
  return '';
}

/**
 * Formats an Option-2A dual location badge (`<Locality> · <34-Province>`) whenever a
 * recognizable destination/city locality differs from Vietnam's canonical 34-province name
 * (e.g. `Quy Nhơn · Gia Lai`, `Hội An · TP. Đà Nẵng`, `Thuận An · TP. Hồ Chí Minh`,
 * `Bến Tre · Vĩnh Long`), or returns `<34-Province>` alone when identical.
 */
export function formatPropertyLocationBadge(input: PropertyLocationBadgeInput): string {
  let canonicalProvince = normalizeProvinceTo34Standard(input.provinceName || input.city);
  if (!canonicalProvince) {
    const rawAddr = input.addressLine || input.address || '';
    const lastSeg = rawAddr.split(',').pop()?.trim() ?? '';
    if (lastSeg) {
      const candidate = normalizeProvinceTo34Standard(lastSeg);
      if (candidate && candidate !== lastSeg) {
        canonicalProvince = candidate;
      }
    }
  }

  const cityCandidate =
    input.city && !/^tinh\s+/i.test(stripDiacritics(input.city).trim()) ? input.city : '';
  const locality =
    extractLocalityFromAddressText(input.districtName, false) ||
    extractLocalityFromAddressText(cityCandidate, false) ||
    extractLocalityFromAddressText(input.addressLine || input.address, true) ||
    extractLocalityFromAddressText(input.wardName, false) ||
    extractLocalityFromAddressText(input.touristZoneName, false);

  if (!locality) {
    return canonicalProvince;
  }
  if (!canonicalProvince) {
    return locality;
  }

  const localityNorm = stripDiacritics(locality)
    .replace(/^(tinh|thanh pho|tp\.?)\s+/i, '')
    .replace(/[^a-z0-9]+/g, '');
  const provinceNorm = stripDiacritics(canonicalProvince)
    .replace(/^(tinh|thanh pho|tp\.?)\s+/i, '')
    .replace(/[^a-z0-9]+/g, '');

  if (!localityNorm || localityNorm === provinceNorm) {
    return canonicalProvince;
  }

  return `${locality} · ${canonicalProvince}`;
}

export interface PropertyCardMediaInput extends DeterministicPropertyImageInput {
  hasRoomGallery?: boolean;
  availableRoomTypes?: ReadonlyArray<{
    imageUrl?: string | null;
    images?: ReadonlyArray<string | null | undefined> | null;
  }> | null;
}

export interface InvariantPropertyCardMedia {
  imageUrl: string;
  isIllustration: boolean;
}

/**
 * Strict 1-to-1 flagship mapping for bundled `/images/*.webp` assets across the seeded live catalog.
 * Each bundled `.webp` asset is assigned to at most ONE canonical flagship slug globally so property
 * card media is 100% route-invariant across `/booking`, `/booking/explore`, `/booking/destinations/:slug`,
 * and `/booking/brands/:slug` with zero duplicate stock photos.
 */
const CANONICAL_FLAGSHIP_PROPERTY_WEBP: Readonly<Record<string, string>> = {
  'an-lam-retreats-saigon-river': '/images/riverside-garden-retreat.webp',
  'anantara-hoi-an-resort': '/images/standard-twin-heritage.webp',
  'anantara-quy-nhon-villas': '/images/danang-ocean-suites.webp',
  'dalat-edensee-lake-resort-spa': '/images/dalat-pine-resort.webp',
  'hotel-de-la-coupole-mgallery-sa-pa': '/images/deluxe-double-pine.webp',
  'sofitel-legend-metropole-hanoi': '/images/hanoi-old-quarter-hotel.webp',
  'six-senses-ninh-van-bay': '/images/nhatrang-grand-hotel.webp',
  'jw-marriott-phu-quoc-emerald-bay': '/images/family-ocean-suite.webp',
  'the-reverie-saigon-luxury-hotel': '/images/saigon-riverside-tower.webp',
  'grand-hotel-sai-gon-quan-1': '/images/executive-suite-river.webp',
  'urban-express-suites-quan-1-aparthotel': '/images/presidential-penthouse.webp',
};

/**
 * All remaining seeded live catalog slugs that do not have a verified non-system photo upload.
 * Invariably render the Warm Linen architectural monogram (`{ imageUrl: '', isIllustration: false }`)
 * on every route rather than shifting based on page slice or sort order.
 */
const LIVE_CATALOG_NON_FLAGSHIP_SLUGS = new Set<string>([
  'azerai-can-tho-resort',
  'azerai-la-residence-hue',
  'bai-sau-cliffside-villa-vung-tau',
  'ben-tre-riverside-resort',
  'chay-lap-farmstay-resort-phong-nha',
  'emeralda-resort-ninh-binh',
  'flamingo-cat-ba-beach-resort',
  'four-points-by-sheraton-lang-son',
  'golden-boutique-hotel-mang-den',
  'grand-hotel-phu-nhuan',
  'grand-hotel-saigon-q1',
  'highland-pine-sanctuary-villas-da-lat',
  'hmong-village-resort-quan-ba',
  'intercontinental-danang-sun-peninsula-resort',
  'khach-san-sai-gon-central-luxury',
  'la-do-pho-co-homestay',
  'lak-tented-camp-resort',
  'le-champ-tu-le-resort-hot-spring',
  'marina-bay-vung-tau-resort-spa',
  'may-ngan-ta-phin-homestay-sapa',
  'mekong-pearl-sunset-pool-villa-phu-quoc',
  'mekong-riverfront-villa-can-tho',
  'melia-vinpearl-tay-ninh',
  'muong-thanh-holiday-ly-son',
  'muong-thanh-luxury-ca-mau',
  'pho-den-long-boutique-bnb-hoi-an',
  'pleiku-hotel-heritage',
  'sai-gon-ban-gioc-resort',
  'saigon-star-boutique-hotel',
  'sepon-boutique-resort-cua-viet',
  'serena-resort-kim-boi',
  'the-cliff-resort-residences-mui-ne',
  'thong-xanh-pine-hill-homestay-da-lat',
  'tram-chim-ecolodge-sa-dec',
  'trang-an-explorer-backpacker-hostel',
  'urban-express-smart-motel-my-dinh',
  'urban-oceanfront-serviced-apartment-da-nang',
  'victoria-nui-sam-lodge-chau-doc',
  'vinpearl-resort-spa-ha-long',
  'zannier-hotels-bai-san-ho-phu-yen',
]);

export function getPropertyIllustration(slug?: string | null): string {
  const key = (slug ?? '').trim().toLowerCase();
  return Object.hasOwn(CANONICAL_FLAGSHIP_PROPERTY_WEBP, key) ? CANONICAL_FLAGSHIP_PROPERTY_WEBP[key] : '';
}

export function isLiveSeededCatalogPropertySlug(slug?: string | null): boolean {
  const clean = (slug ?? '').trim().toLowerCase();
  if (!clean) return false;
  return Boolean(CANONICAL_FLAGSHIP_PROPERTY_WEBP[clean]) || LIVE_CATALOG_NON_FLAGSHIP_SLUGS.has(clean);
}

/**
 * Resolves 100% route-invariant card media for any property across `/booking`, `/booking/explore`,
 * `/booking/destinations/:slug`, and `/booking/brands/:slug`:
 * - Verified non-system uploads (`!isSystemFallbackImageUrl`) return `{ imageUrl, isIllustration: false }`.
 * - Canonical flagship live slugs return their exclusive 1-to-1 `.webp` with `{ imageUrl, isIllustration: true }`.
 * - Non-flagship live slugs without custom uploads invariably return `{ imageUrl: '', isIllustration: false }`.
 * - Synthetic unit-test mock slugs with explicit `/images/*` fixtures preserve `resolveDeterministicPropertyImage`
 *   with `isIllustration: true`.
 */
export function resolveInvariantPropertyCardMedia(
  property: PropertyCardMediaInput
): InvariantPropertyCardMedia {
  const roomImages: Array<string | null | undefined> = [];
  for (const room of property.availableRoomTypes ?? []) {
    if (room.imageUrl) roomImages.push(room.imageUrl);
    if (Array.isArray(room.images)) roomImages.push(...room.images);
  }

  const rawCandidates = [
    property.thumbnailUrl,
    property.imageUrl,
    ...(property.galleryUrls ?? []),
    ...roomImages,
  ].filter((u): u is string => typeof u === 'string' && u.trim().length > 0);

  const slug = (property.slug ?? '').trim().toLowerCase();
  const slugHint = slug.replace(/-/g, ' ').trim();
  const contextName = [property.name, slugHint].filter(Boolean).join(' ').trim();
  const locationContext = [
    property.addressLine,
    property.address,
    property.city,
    property.provinceName,
    property.touristZoneName,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  for (const raw of rawCandidates) {
    const trimmed = raw.trim();
    const lower = trimmed.toLowerCase();
    if (!trimmed || lower.includes('placeholder') || lower.includes('images.unsplash.com')) {
      continue;
    }
    if (!isSystemFallbackImageUrl(trimmed)) {
      const sanitized = normalizeImageForPropertyType(
        trimmed,
        property.propertyType,
        contextName || undefined,
        locationContext || undefined
      );
      if (sanitized && !isSystemFallbackImageUrl(sanitized)) {
        return { imageUrl: sanitized, isIllustration: false };
      }
    }
  }

  if (property.hasRoomGallery && !isLiveSeededCatalogPropertySlug(slug)) {
    const bundled = rawCandidates.find(u => isSystemFallbackImageUrl(u) && !u.includes('banner'));
    if (bundled) return { imageUrl: toWebpLocalImageUrl(bundled.trim()), isIllustration: true };
  }

  const illustration = getPropertyIllustration(slug);
  if (illustration) {
    return { imageUrl: illustration, isIllustration: true };
  }

  if (slug && LIVE_CATALOG_NON_FLAGSHIP_SLUGS.has(slug)) {
    return { imageUrl: '', isIllustration: false };
  }

  if (rawCandidates.length === 0) {
    return { imageUrl: '', isIllustration: false };
  }

  const resolved = resolveDeterministicPropertyImage({
    ...property,
    galleryUrls: [...(property.galleryUrls ?? []), ...roomImages],
  });
  if (!resolved || resolved.includes('member-loyalty-banner')) {
    return { imageUrl: '', isIllustration: false };
  }
  return {
    imageUrl: resolved,
    isIllustration: isSystemFallbackImageUrl(resolved),
  };
}

const NON_PROVINCE_DESTINATION_PREFIX_REGEX =
  /^(dac khu|dao|quan dao|vinh|danh thang|bai bien|bien|pho co|cao nguyen|vuon quoc gia|khu|quan the|nui|deo|ho|cho|chua|den|thac|mui)\s+/i;

const LANDMARK_DESTINATION_PREFIX_REGEX =
  /^(vinh|danh thang|bai bien|cho|chua|den|thac|ho|nui|deo|mui)\s+/i;

export function isCanonical34ProvinceDestinationName(name?: string | null): boolean {
  if (!name) return false;
  const trimmed = name.trim();
  if (!trimmed || trimmed.includes('&') || trimmed.includes(',')) return false;

  const ascii = stripDiacritics(trimmed);
  if (NON_PROVINCE_DESTINATION_PREFIX_REGEX.test(ascii)) {
    return false;
  }

  const key = ascii
    .replace(/^(tinh|thanh pho|tp\.?)\s+/i, '')
    .replace(/[^a-z0-9]+/g, '');
  return Boolean(key) && CANONICAL_34_PROVINCE_COMPACT_KEYS.has(key);
}

function resolveNonProvinceDestinationType(name: string): DestinationSuggestionType {
  const ascii = stripDiacritics(name.trim());
  if (!name.includes('&') && !name.includes(',') && LANDMARK_DESTINATION_PREFIX_REGEX.test(ascii)) {
    return 'Landmark';
  }
  return 'TouristZone';
}

function sanitizeDestinationSuggestionType(item: DestinationSuggestionDto): DestinationSuggestionDto {
  const normalizedProvince = normalizeProvinceTo34Standard(item.provinceName) || item.provinceName;
  if (item.type !== 'Province') {
    return normalizedProvince !== item.provinceName
      ? { ...item, provinceName: normalizedProvince }
      : item;
  }

  if (isCanonical34ProvinceDestinationName(item.name)) {
    return normalizedProvince !== item.provinceName
      ? { ...item, provinceName: normalizedProvince }
      : item;
  }

  const correctedType = resolveNonProvinceDestinationType(item.name);
  const isSyntheticProvinceZoneFallback = item.id.startsWith('prov-zone-');
  return {
    ...item,
    type: correctedType,
    slug: isSyntheticProvinceZoneFallback ? '' : item.slug,
    provinceName: normalizedProvince,
  };
}

/**
 * Merges static 34-province destination suggestions with live API tourist zones, landmarks,
 * and properties while guaranteeing that tourist zones, special island zones (`Đặc khu ...`),
 * islands (`Đảo ...`, `Quần đảo ...`), bays (`Vịnh ...`), and scenic landmarks (`Danh thắng ...`)
 * are always typed as `'TouristZone'` or `'Landmark'` — never mislabeled as `'Province'`.
 */
export function mergeLiveDestinationCatalog(
  base: readonly DestinationSuggestionDto[],
  zones?: readonly TouristZoneDto[] | null,
  landmarks?: readonly LandmarkDto[] | null,
  properties?: readonly PublicPropertyDto[] | null
): DestinationSuggestionDto[] {
  const merged = new Map<string, DestinationSuggestionDto>();
  const toKey = (item: DestinationSuggestionDto): string => `${item.type}:${item.slug || item.id}`;

  for (const rawItem of base) {
    const item = sanitizeDestinationSuggestionType(rawItem);
    merged.set(toKey(item), item);
  }

  if (zones && zones.length > 0) {
    for (const z of zones) {
      const item: DestinationSuggestionDto = {
        id: `zone-${z.slug}`,
        name: z.name,
        slug: z.slug,
        type: 'TouristZone',
        provinceCode: z.provinceCode,
        provinceName: normalizeProvinceTo34Standard(z.provinceName) || z.provinceName,
        touristZoneName: z.name,
        latitude: z.latitude,
        longitude: z.longitude,
      };
      merged.set(toKey(item), item);
    }
  }

  if (landmarks && landmarks.length > 0) {
    for (const lm of landmarks) {
      const matchedZone = zones?.find((z) => z.slug === lm.touristZoneSlug);
      const rawProvName = matchedZone?.provinceName ?? '';
      const item: DestinationSuggestionDto = {
        id: `lm-${lm.provinceCode}-${lm.slug}`,
        name: lm.name,
        slug: lm.slug,
        type: 'Landmark',
        provinceCode: lm.provinceCode,
        provinceName: normalizeProvinceTo34Standard(rawProvName) || rawProvName,
        touristZoneName: matchedZone?.name,
        latitude: lm.latitude,
        longitude: lm.longitude,
      };
      merged.set(toKey(item), item);
    }
  }

  if (properties && properties.length > 0) {
    for (const prop of properties) {
      if ((!prop.slug && !prop.propertyId) || isSyntheticLoadTestListing(prop)) continue;
      const rawProvName = prop.provinceName || prop.city || '';
      const item: DestinationSuggestionDto = {
        id: `prop-${prop.propertyId || prop.slug}`,
        name: prop.name,
        slug: prop.slug,
        type: 'Property',
        provinceCode: prop.provinceCode || '',
        provinceName: normalizeProvinceTo34Standard(rawProvName) || rawProvName,
        touristZoneName: prop.touristZoneName || prop.tenantBrandName || undefined,
        propertyType: prop.propertyType,
        latitude: prop.latitude,
        longitude: prop.longitude,
      };
      merged.set(toKey(item), item);
    }
  }

  return Array.from(merged.values());
}
