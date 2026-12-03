import { VIETNAM_34_PROVINCES } from '../../core/data/vietnam-provinces.data';
import { isValidMapCoordinate } from '../../shared/components/google-map-picker/osm-tile-map.component';

/**
 * Presentation helpers shared by public booking pages (explore, property detail, destinations, brands).
 */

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

/**
 * Joins address parts, skipping blank parts and parts already contained in the
 * address built so far (e.g. "…, Phường Vĩnh Phú, Tỉnh Bình Dương" + "Phường Vĩnh Phú" + "Bình Dương",
 * or repeated city segments already inside addressLine).
 */
export function formatDedupedAddress(parts: ReadonlyArray<string | null | undefined>): string {
  const kept: string[] = [];
  let haystack = '';
  const segments = parts.flatMap((raw) => (raw ?? '').split(','));
  for (const raw of segments) {
    const part = raw.trim();
    if (!part) continue;
    const norm = normalizeForCompare(part);
    if (!norm) continue;
    if (haystack.includes(` ${norm} `)) continue;
    kept.push(part);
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
