/**
 * Tiện ích chuẩn hóa và kiểm chứng URL hình ảnh thật cho cơ sở lưu trú và hạng phòng.
 * Tuyệt đối không tự bịa hoặc chèn ảnh mẫu (stock/placeholder) khi dữ liệu gốc chưa có ảnh.
 */

const BUNDLED_WEBP_ASSET_NAMES = new Set([
  'dalat-pine-resort',
  'danang-ocean-suites',
  'deluxe-double-pine',
  'executive-suite-river',
  'family-ocean-suite',
  'hanoi-old-quarter-hotel',
  'member-loyalty-banner',
  'nhatrang-grand-hotel',
  'presidential-penthouse',
  'riverside-garden-retreat',
  'saigon-riverside-tower',
  'standard-twin-heritage',
]);

function isVerifiedImageUrl(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !lower.includes('placeholder') && !lower.includes('images.unsplash.com');
}

const DALAT_HIGHLAND_PATTERN =
  /(đà lạt|da lat|dalat|lâm đồng|lam dong|bảo lộc|bao loc|langbiang|tuyền lâm|tuyen lam)/i;

const OTHER_HIGHLAND_PATTERN =
  /(sa pa|sapa|lào cai|lao cai|fansipan|mù cang chải|mu cang chai|măng đen|mang den|kon tum|pleiku|gia lai|buôn ma thuột|buon ma thuot|đắk lắk|dak lak|đắk nông|dak nong|tây nguyên|tay nguyen|pine|rừng thông|cao nguyên|lạng sơn|lang son|mẫu sơn|mau son|hà giang|ha giang|đồng văn|dong van|cao bằng|cao bang|mộc châu|moc chau|tà xùa|ta xua|sơn la|son la|lai châu|lai chau|tam đảo|tam dao|ba bể|ba be)/i;

const EXPLICIT_COASTAL_SUBZONE_PATTERN =
  /(mũi né|mui ne|phan thiết|phan thiet|phú quý|phu quy|quy nhơn|quy nhon|kỳ co|ky co|eo gió|eo gio|tuy hòa|tuy hoa|phú yên|phu yen|gành đá đĩa|ganh da dia|lý sơn|ly son)/i;

const HANOI_LOCATION_PATTERN =
  /(hà nội|ha noi|hanoi|hoàn kiếm|hoan kiem|hanoi old quarter)/i;

const HUE_HERITAGE_PATTERN =
  /(huế|hue|thừa thiên|thua thien|sông hương|song huong|kinh thành|cố đô)/i;

const HOI_AN_PATTERN =
  /(hội an|hoi an|cẩm châu|cam chau|cẩm an|cam an|minh an|sông hoài|song hoai)/i;

const CAN_THO_PATTERN =
  /(cần thơ|can tho|cồn ấu|con au|cái răng|cai rang|ninh kiều|ninh kieu)/i;

const MEKONG_RIVER_PATTERN =
  /(bến tre|ben tre|hàm luông|ham luong|xứ dừa|xu dua|vĩnh long|vinh long|đồng tháp|dong thap|sa đéc|sa dec|mỹ tho|my tho|tiền giang|tien giang|an giang|châu đốc|chau doc|sóc trăng|soc trang|trà vinh|tra vinh|hậu giang|hau giang|bạc liêu|bac lieu|cà mau|ca mau|mekong|cửu long|cuu long)/i;

const KARST_VALLEY_PATTERN =
  /(phong nha|kẻ bàng|ke bang|quảng bình|quang binh|đồng hới|dong hoi|quảng trị|quang tri|ninh bình|ninh binh|tràng an|trang an|tam cốc|tam coc|bái đính|bai dinh|hoa lư|hoa lu|mai châu|mai chau)/i;

const NHA_TRANG_LOCATION_PATTERN =
  /(nha trang|cam ranh|ninh vân|ninh van|vĩnh hy|vinh hy|khánh hòa|khanh hoa|ninh thuận|ninh thuan)/i;

const STRICT_COASTAL_LOCATION_PATTERN =
  /(đà nẵng|da nang|danang|mỹ khê|my khe|sơn trà|son tra|non nước|non nuoc|hội an|hoi an|cẩm châu|cam chau|cẩm an|cam an|an bàng|an bang|cửa đại|cua dai|nha trang|cam ranh|ninh vân|ninh van|vĩnh hy|vinh hy|khánh hòa|khanh hoa|ninh thuận|ninh thuan|quy nhơn|quy nhon|bình định|binh dinh|kỳ co|ky co|eo gió|eo gio|phú yên|phu yen|tuy hòa|tuy hoa|gành đá đĩa|ganh da dia|bãi xép|bai xep|mũi né|mui ne|phan thiết|phan thiet|bình thuận|binh thuan|phú quý|phu quy|hàm tiến|ham tien|kê gà|ke ga|vũng tàu|vung tau|bà rịa|ba ria|hồ tràm|ho tram|long hải|long hai|côn đảo|con dao|phú quốc|phu quoc|kiên giang|kien giang|hà tiên|ha tien|kiên hải|kien hai|thổ châu|tho chau|bãi trường|bai truong|dương đông|duong dong|hạ long|ha long|halong|quảng ninh|quang ninh|vân đồn|van don|cô tô|co to|tuần châu|tuan chau|bãi cháy|bai chay|cát bà|cat ba|cát hải|cat hai|lan hạ|lan ha|đồ sơn|do son|sầm sơn|sam son|hải tiến|hai tien|cửa lò|cua lo|cửa hội|cua hoi|thiên cầm|thien cam|lý sơn|ly son)/i;

const STRICT_NON_COASTAL_OVERRIDE_PATTERN =
  /(huế|hue|thừa thiên|thua thien|sông hương|song huong|kinh thành|cố đô|bến tre|ben tre|hàm luông|ham luong|xứ dừa|xu dua|vĩnh long|vinh long|đồng tháp|dong thap|sa đéc|sa dec|mỹ tho|my tho|tiền giang|tien giang|châu đốc|chau doc|sóc trăng|soc trang|trà vinh|tra vinh|hậu giang|hau giang|bạc liêu|bac lieu|cà mau|ca mau|mekong|cửu long|cuu long|cần thơ|can tho|cồn ấu|con au|cái răng|cai rang|ninh kiều|ninh kieu|phong nha|kẻ bàng|ke bang|quảng bình|quang binh|đồng hới|dong hoi|quảng trị|quang tri|ninh bình|ninh binh|tràng an|trang an|tam cốc|tam coc|bái đính|bai dinh|hoa lư|hoa lu|mai châu|mai chau|hà nội|ha noi|hanoi|hoàn kiếm|hoan kiem|đà lạt|da lat|dalat|bảo lộc|bao loc|sa pa|sapa|lào cai|lao cai|măng đen|mang den|kon tum|pleiku|buôn ma thuột|buon ma thuot|đắk nông|dak nông|tây nguyên|tay nguyen|hà giang|ha giang|cao bằng|cao bang|mộc châu|moc chau|sơn la|son la|lai châu|lai chau|tam đảo|tam dao|ba bể|ba be|bình dương|binh duong|thuận an|thuan an|thủ dầu một|thu dau mot|dĩ an|di an)/i;

const NON_HIGHLAND_LOCATION_PATTERN =
  /(cần thơ|can tho|cồn ấu|con au|cái răng|cai rang|ninh kiều|ninh kieu|bến tre|ben tre|hàm luông|ham luong|xứ dừa|xu dua|vĩnh long|vinh long|đồng tháp|dong thap|sa đéc|sa dec|mỹ tho|my tho|tiền giang|tien giang|an giang|châu đốc|chau doc|cà mau|ca mau|bạc liêu|bac lieu|sóc trăng|soc trang|trà vinh|tra vinh|hậu giang|hau giang|mekong|cửu long|cuu long|phong nha|kẻ bàng|ke bang|quảng bình|quang binh|đồng hới|dong hoi|quảng trị|quang tri|ninh bình|ninh binh|tràng an|trang an|tam cốc|tam coc|bái đính|bai dinh|hoa lư|hoa lu|hà nội|ha noi|hanoi|hoàn kiếm|hoan kiem|hải phòng|hai phong|cát bà|cat ba|hạ long|ha long|halong|quảng ninh|quang ninh|hưng yên|hung yen|bắc ninh|bac ninh|huế|hue|thừa thiên|thua thien|đà nẵng|da nang|danang|hội an|hoi an|quảng nam|quang nam|nha trang|cam ranh|khánh hòa|khanh hoa|quy nhơn|quy nhon|bình định|binh dinh|phú yên|phu yen|tuy hòa|tuy hoa|mũi né|mui ne|phan thiết|phan thiet|vũng tàu|vung tau|côn đảo|con dao|phú quốc|phu quoc|kiên giang|kien giang|hồ chí minh|ho chi minh|sài gòn|sai gon|saigon|\bhcm\b|bình dương|binh duong|thuận an|thuan an|đồng nai|dong nai|tây ninh|tay ninh)/i;

const NON_TOWER_PROPERTY_PATTERN =
  /(retreat|resort|villa|lodge|homestay|bến tre|ben tre|cần thơ|can tho|vĩnh long|vinh long|đồng tháp|dong thap|mekong|sa đéc|sa dec|châu đốc|chau doc|an lâm|an lam|azerai|phong nha|kẻ bàng|ke bang|quảng bình|quang binh|tràng an|trang an|tam cốc|tam coc|ninh bình|ninh binh|mai châu|mai chau|hội an|hoi an|huế|hue|old quarter|phố cổ|pho co|lạng sơn|lang son)/i;

const NON_TOWER_ROOM_NAME_PATTERN =
  /(garden|vườn|river|sông|villa|biệt thự|pine|thông|ocean|biển|beach)/i;

const HANOI_SIGNAGE_FALLBACK = '/images/hanoi-old-quarter-hotel.webp';
const NHA_TRANG_SIGNAGE_FALLBACK = '/images/nhatrang-grand-hotel.webp';

export const OCEAN_COASTAL_FALLBACKS = new Set([
  '/images/danang-ocean-suites.webp',
  '/images/family-ocean-suite.webp',
]);

const PINE_HIGHLAND_FALLBACKS = new Set([
  '/images/dalat-pine-resort.webp',
  '/images/deluxe-double-pine.webp',
]);

const URBAN_TOWER_FALLBACKS = new Set([
  '/images/saigon-riverside-tower.webp',
  '/images/executive-suite-river.webp',
  '/images/presidential-penthouse.webp',
]);

export interface DeterministicPropertyImageInput {
  slug?: string | null;
  propertyId?: string | null;
  id?: string | null;
  name?: string | null;
  address?: string | null;
  addressLine?: string | null;
  city?: string | null;
  provinceName?: string | null;
  touristZoneName?: string | null;
  propertyType?: string | null;
  thumbnailUrl?: string | null;
  imageUrl?: string | null;
  galleryUrls?: ReadonlyArray<string | null | undefined> | null;
}

const GENERIC_MONOGRAM_STOPWORDS = new Set([
  'khach',
  'san',
  'nha',
  'nghi',
  'khu',
  'duong',
  'co',
  'so',
  'luu',
  'tru',
  'hotel',
  'hotels',
  'resort',
  'resorts',
  'retreat',
  'retreats',
  'homestay',
  'villa',
  'villas',
  'lodge',
  'apartment',
  'suites',
  'suite',
  'motel',
  'hostel',
  'the',
  'and',
]);

/** Maps bundled `/images/<name>.png` fallback assets to their optimized `.webp` variants. */
export function toWebpLocalImageUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  const match = /^\/images\/([a-z0-9-]+)\.png$/i.exec(trimmed);
  if (match && BUNDLED_WEBP_ASSET_NAMES.has(match[1].toLowerCase())) {
    return `/images/${match[1].toLowerCase()}.webp`;
  }
  return trimmed;
}

// Only these bundled originals have more pixels than their WebP previews.
const largerOriginals = new Map<string, [number, number]>([
  ['dalat-pine-resort', [960, 1024]],
  ['danang-ocean-suites', [660, 1024]],
  ['hanoi-old-quarter-hotel', [720, 1024]],
  ['nhatrang-grand-hotel', [720, 1024]],
  ['riverside-garden-retreat', [860, 1376]],
  ['saigon-riverside-tower', [780, 1024]],
]);

export function hotelImageSrcset(url?: string | null): string | null {
  const name = /^\/images\/([a-z0-9-]+)\.webp$/.exec(url ?? '')?.[1];
  if (!name) return null;
  const widths = largerOriginals.get(name);
  return widths ? `${url} ${widths[0]}w, /images/${name}.png ${widths[1]}w` : null;
}

/** Keep assigned gallery order and prefer uploads over explicitly labelled demo images. */
export function assignedGalleryPhotos(
  candidates: ReadonlyArray<string | null | undefined>,
  failed?: ReadonlySet<string>
): string[] {
  const photos = new Set<string>();
  for (const raw of candidates) {
    if (!isVerifiedImageUrl(raw)) continue;
    const url = toWebpLocalImageUrl(raw);
    if (failed?.has(url) || /^\/images\/.*banner/i.test(url)) continue;
    photos.add(url);
  }
  const urls = [...photos];
  const uploads = urls.filter(url => !isSystemFallbackImageUrl(url));
  return uploads.length ? uploads : urls;
}

/** A missing high-resolution PNG must not hide a working WebP preview. */
export function retryHotelImagePreview(event: Event): boolean {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || !img.srcset || !img.currentSrc || img.currentSrc === img.src) {
    return false;
  }
  img.removeAttribute('srcset');
  return true;
}

function matchesContext(pattern: RegExp, name?: string | null, address?: string | null): boolean {
  const context = `${name ?? ''} ${address ?? ''}`.trim();
  return context.length > 0 && pattern.test(context);
}

/**
 * True ONLY for genuine coastal cities, bays, and islands.
 * Explicitly false for Huế / Sông Hương, Bến Tre / Mekong river provinces, Cần Thơ,
 * Phong Nha / Ninh Bình, highlands, Hà Nội, and inland HCMC / Bình Dương.
 */
export function isCoastalContext(name?: string | null, address?: string | null): boolean {
  const context = `${name ?? ''} ${address ?? ''}`.trim();
  if (!context) return false;
  const hasExplicitCoastalLocality = STRICT_COASTAL_LOCATION_PATTERN.test(context);
  if (!hasExplicitCoastalLocality) return false;
  if (STRICT_NON_COASTAL_OVERRIDE_PATTERN.test(context)) {
    return EXPLICIT_COASTAL_SUBZONE_PATTERN.test(context) || HOI_AN_PATTERN.test(context);
  }
  return true;
}

function isNonTowerPropertyContext(propertyType?: string | null, name?: string | null, address?: string | null): boolean {
  if (propertyType === 'Resort' || propertyType === 'Villa' || propertyType === 'Homestay') {
    return true;
  }
  return matchesContext(NON_TOWER_PROPERTY_PATTERN, name, address);
}

function isHighlandContext(name?: string | null, address?: string | null): boolean {
  if (
    isCoastalContext(name, address) ||
    matchesContext(CAN_THO_PATTERN, name, address) ||
    matchesContext(MEKONG_RIVER_PATTERN, name, address) ||
    matchesContext(KARST_VALLEY_PATTERN, name, address)
  ) {
    return false;
  }
  return (
    matchesContext(DALAT_HIGHLAND_PATTERN, name, address) ||
    matchesContext(OTHER_HIGHLAND_PATTERN, name, address)
  );
}

export function isSystemFallbackImageUrl(url?: string | null): boolean {
  if (!url) return false;
  return url.trim().toLowerCase().startsWith('/images/');
}

function resolveRegionalFallback(
  propertyType?: string | null,
  name?: string | null,
  address?: string | null
): string {
  if (matchesContext(HANOI_LOCATION_PATTERN, name, address)) {
    return HANOI_SIGNAGE_FALLBACK;
  }
  if (isHighlandContext(name, address)) {
    return matchesContext(DALAT_HIGHLAND_PATTERN, name, address)
      ? '/images/dalat-pine-resort.webp'
      : '/images/deluxe-double-pine.webp';
  }
  if (matchesContext(HUE_HERITAGE_PATTERN, name, address)) {
    return '/images/standard-twin-heritage.webp';
  }
  if (isCoastalContext(name, address)) {
    if (matchesContext(HOI_AN_PATTERN, name, address)) {
      return propertyType === 'Villa' || propertyType === 'Homestay' || propertyType === 'BedAndBreakfast'
        ? '/images/family-ocean-suite.webp'
        : '/images/danang-ocean-suites.webp';
    }
    if (matchesContext(NHA_TRANG_LOCATION_PATTERN, name, address)) {
      return propertyType === 'Villa' || propertyType === 'Homestay'
        ? '/images/family-ocean-suite.webp'
        : NHA_TRANG_SIGNAGE_FALLBACK;
    }
    return propertyType === 'Villa' || propertyType === 'Homestay'
      ? '/images/family-ocean-suite.webp'
      : '/images/danang-ocean-suites.webp';
  }
  if (matchesContext(CAN_THO_PATTERN, name, address)) {
    return propertyType === 'Homestay'
      ? '/images/riverside-garden-retreat.webp'
      : '/images/standard-twin-heritage.webp';
  }
  if (
    matchesContext(MEKONG_RIVER_PATTERN, name, address) ||
    matchesContext(KARST_VALLEY_PATTERN, name, address)
  ) {
    return propertyType === 'Hotel'
      ? '/images/standard-twin-heritage.webp'
      : '/images/riverside-garden-retreat.webp';
  }
  return '/images/riverside-garden-retreat.webp';
}

export function normalizeImageForPropertyType(
  url: string,
  propertyType?: string | null,
  name?: string,
  address?: string
): string {
  const webpUrl = toWebpLocalImageUrl(url);
  const hasContext = `${name ?? ''} ${address ?? ''}`.trim().length > 0;
  const isDisallowedHanoiAsset =
    webpUrl === HANOI_SIGNAGE_FALLBACK && !matchesContext(HANOI_LOCATION_PATTERN, name, address);
  const isDisallowedNhaTrangAsset =
    webpUrl === NHA_TRANG_SIGNAGE_FALLBACK &&
    hasContext &&
    !matchesContext(NHA_TRANG_LOCATION_PATTERN, name, address);
  const isDisallowedOceanCoastalAsset =
    OCEAN_COASTAL_FALLBACKS.has(webpUrl) &&
    hasContext &&
    !isCoastalContext(name, address);
  const isDisallowedPineAsset =
    PINE_HIGHLAND_FALLBACKS.has(webpUrl) &&
    !isHighlandContext(name, address) &&
    matchesContext(NON_HIGHLAND_LOCATION_PATTERN, name, address);
  const isNonTowerUrbanFallback =
    URBAN_TOWER_FALLBACKS.has(webpUrl) && isNonTowerPropertyContext(propertyType, name, address);

  if (
    isDisallowedHanoiAsset ||
    isDisallowedNhaTrangAsset ||
    isDisallowedOceanCoastalAsset ||
    isDisallowedPineAsset ||
    isNonTowerUrbanFallback
  ) {
    return resolveRegionalFallback(propertyType, name, address);
  }
  return webpUrl;
}

export function resolvePropertyThumbnail(
  name?: string,
  address?: string,
  currentUrl?: string | null,
  propertyType?: string | null
): string {
  return isVerifiedImageUrl(currentUrl)
    ? normalizeImageForPropertyType(currentUrl.trim(), propertyType, name, address)
    : '';
}

export function resolveRoomThumbnail(
  roomName?: string,
  index: number = 0,
  currentUrl?: string | null,
  propertyType?: string | null,
  propertyName?: string,
  propertyAddress?: string
): string {
  if (!isVerifiedImageUrl(currentUrl)) {
    return '';
  }
  const webpUrl = toWebpLocalImageUrl(currentUrl);
  const combinedContext = `${roomName ?? ''} ${propertyName ?? ''}`.trim();
  const hasPropertyContext = `${propertyName ?? ''} ${propertyAddress ?? ''}`.trim().length > 0;
  const isDisallowedHanoiAsset =
    webpUrl === HANOI_SIGNAGE_FALLBACK && !matchesContext(HANOI_LOCATION_PATTERN, combinedContext, propertyAddress);
  const isDisallowedNhaTrangAsset =
    webpUrl === NHA_TRANG_SIGNAGE_FALLBACK &&
    hasPropertyContext &&
    !matchesContext(NHA_TRANG_LOCATION_PATTERN, combinedContext, propertyAddress);
  const isDisallowedOceanCoastalAsset =
    OCEAN_COASTAL_FALLBACKS.has(webpUrl) &&
    hasPropertyContext &&
    !isCoastalContext(propertyName, propertyAddress);
  const isDisallowedPineAsset =
    PINE_HIGHLAND_FALLBACKS.has(webpUrl) &&
    !isHighlandContext(combinedContext, propertyAddress) &&
    matchesContext(NON_HIGHLAND_LOCATION_PATTERN, propertyName, propertyAddress);
  const hasNonTowerRoomHint = !!roomName && NON_TOWER_ROOM_NAME_PATTERN.test(roomName);
  if (
    isDisallowedHanoiAsset ||
    isDisallowedNhaTrangAsset ||
    isDisallowedOceanCoastalAsset ||
    isDisallowedPineAsset ||
    (URBAN_TOWER_FALLBACKS.has(webpUrl) &&
      (hasNonTowerRoomHint || isNonTowerPropertyContext(propertyType, propertyName, propertyAddress)))
  ) {
    const locationLookupName = hasPropertyContext ? propertyName : combinedContext;
    if (isHighlandContext(locationLookupName, propertyAddress)) {
      return '/images/deluxe-double-pine.webp';
    }
    if (isCoastalContext(locationLookupName, propertyAddress)) {
      return '/images/family-ocean-suite.webp';
    }
    if (
      matchesContext(HANOI_LOCATION_PATTERN, locationLookupName, propertyAddress) ||
      matchesContext(HUE_HERITAGE_PATTERN, locationLookupName, propertyAddress)
    ) {
      return '/images/standard-twin-heritage.webp';
    }
    if (webpUrl === '/images/presidential-penthouse.webp' || index % 2 !== 0) {
      return '/images/standard-twin-heritage.webp';
    }
    return '/images/riverside-garden-retreat.webp';
  }
  return webpUrl;
}

export function resolvePropertyGallery(
  name?: string,
  currentUrl?: string | null,
  existingGallery?: string[] | null,
  propertyType?: string | null,
  address?: string | null
): string[] {
  const result: string[] = [];

  if (isVerifiedImageUrl(currentUrl)) {
    result.push(normalizeImageForPropertyType(currentUrl.trim(), propertyType, name, address ?? undefined));
  }

  if (existingGallery && existingGallery.length > 0) {
    for (const g of existingGallery) {
      if (isVerifiedImageUrl(g)) {
        const trimmed = normalizeImageForPropertyType(g.trim(), propertyType, name, address ?? undefined);
        if (!result.includes(trimmed)) {
          result.push(trimmed);
        }
      }
    }
  }

  return result;
}

function stableStringHash(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Returns the strictly region-compatible bundled `.webp` fallback pool for a property.
 */
export function getRegionalPropertyImagePool(input: DeterministicPropertyImageInput): string[] {
  const slugHint = (input.slug ?? '').replace(/-/g, ' ').trim();
  const contextName = [input.name, slugHint].filter(Boolean).join(' ').trim();
  const locationContext = [
    input.addressLine,
    input.address,
    input.city,
    input.provinceName,
    input.touristZoneName,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  const isNonTower = isNonTowerPropertyContext(input.propertyType, contextName, locationContext);
  const isSaigonUrban =
    !isNonTower &&
    matchesContext(/(hồ chí minh|ho chi minh|sài gòn|sai gon|saigon|\bhcm\b)/i, contextName, locationContext);

  let rawCandidates: string[];
  if (matchesContext(HANOI_LOCATION_PATTERN, contextName, locationContext)) {
    rawCandidates = isNonTower
      ? [
          '/images/hanoi-old-quarter-hotel.webp',
          '/images/standard-twin-heritage.webp',
          '/images/riverside-garden-retreat.webp',
        ]
      : [
          '/images/hanoi-old-quarter-hotel.webp',
          '/images/standard-twin-heritage.webp',
          '/images/presidential-penthouse.webp',
          '/images/riverside-garden-retreat.webp',
        ];
  } else if (isHighlandContext(contextName, locationContext)) {
    rawCandidates = matchesContext(DALAT_HIGHLAND_PATTERN, contextName, locationContext)
      ? [
          '/images/dalat-pine-resort.webp',
          '/images/deluxe-double-pine.webp',
          '/images/riverside-garden-retreat.webp',
          '/images/standard-twin-heritage.webp',
        ]
      : [
          '/images/deluxe-double-pine.webp',
          '/images/dalat-pine-resort.webp',
          '/images/riverside-garden-retreat.webp',
          '/images/standard-twin-heritage.webp',
        ];
  } else if (isCoastalContext(contextName, locationContext)) {
    const isNhaTrang = matchesContext(NHA_TRANG_LOCATION_PATTERN, contextName, locationContext);
    const isVillaOrHomestay =
      input.propertyType === 'Villa' ||
      input.propertyType === 'Homestay' ||
      input.propertyType === 'BedAndBreakfast';
    if (isNhaTrang && !isVillaOrHomestay) {
      rawCandidates = [
        '/images/nhatrang-grand-hotel.webp',
        '/images/danang-ocean-suites.webp',
        '/images/family-ocean-suite.webp',
        '/images/standard-twin-heritage.webp',
      ];
    } else if (isVillaOrHomestay) {
      rawCandidates = [
        '/images/family-ocean-suite.webp',
        '/images/danang-ocean-suites.webp',
        '/images/riverside-garden-retreat.webp',
        '/images/standard-twin-heritage.webp',
      ];
    } else {
      rawCandidates = [
        '/images/danang-ocean-suites.webp',
        '/images/family-ocean-suite.webp',
        '/images/riverside-garden-retreat.webp',
        '/images/standard-twin-heritage.webp',
      ];
    }
  } else if (matchesContext(HUE_HERITAGE_PATTERN, contextName, locationContext)) {
    rawCandidates = ['/images/standard-twin-heritage.webp', '/images/riverside-garden-retreat.webp'];
  } else if (isNonTower) {
    const isCanTho = matchesContext(CAN_THO_PATTERN, contextName, locationContext);
    rawCandidates =
      isCanTho && input.propertyType !== 'Homestay'
        ? ['/images/standard-twin-heritage.webp', '/images/riverside-garden-retreat.webp']
        : ['/images/riverside-garden-retreat.webp', '/images/standard-twin-heritage.webp'];
  } else if (isSaigonUrban) {
    rawCandidates = [
      '/images/saigon-riverside-tower.webp',
      '/images/executive-suite-river.webp',
      '/images/presidential-penthouse.webp',
      '/images/standard-twin-heritage.webp',
      '/images/riverside-garden-retreat.webp',
    ];
  } else {
    rawCandidates = [
      '/images/standard-twin-heritage.webp',
      '/images/presidential-penthouse.webp',
      '/images/riverside-garden-retreat.webp',
    ];
  }

  const deduped: string[] = [];
  for (const candidate of rawCandidates) {
    const normalized = normalizeImageForPropertyType(
      candidate,
      input.propertyType,
      contextName || undefined,
      locationContext || undefined
    );
    if (normalized && !deduped.includes(normalized)) {
      deduped.push(normalized);
    }
  }
  return deduped;
}

/**
 * Resolves a deterministic, route-invariant image URL for a property across
 * `/booking`, `/booking/explore`, `/booking/destinations`, and `/booking/brands`.
 * - Verified non-system custom uploads (`!isSystemFallbackImageUrl(sanitized)`) are returned directly.
 * - Otherwise selects deterministically from the strictly region-compatible `.webp` pool
 *   using a stable hash of `(slug || propertyId || id || name)`.
 */
export function resolveDeterministicPropertyImage(input: DeterministicPropertyImageInput): string {
  const rawCandidates = [input.thumbnailUrl, input.imageUrl, ...(input.galleryUrls ?? [])];
  const nonEmptyRaw = rawCandidates.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
  const slugHint = (input.slug ?? '').replace(/-/g, ' ').trim();
  const contextName = [input.name, slugHint].filter(Boolean).join(' ').trim();
  const locationContext = [
    input.addressLine,
    input.address,
    input.city,
    input.provinceName,
    input.touristZoneName,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  for (const raw of nonEmptyRaw) {
    if (!isVerifiedImageUrl(raw)) continue;
    const sanitized = normalizeImageForPropertyType(
      raw.trim(),
      input.propertyType,
      contextName || undefined,
      locationContext || undefined
    );
    if (sanitized && !isSystemFallbackImageUrl(sanitized)) {
      return sanitized;
    }
  }

  if (nonEmptyRaw.length > 0 && nonEmptyRaw.every((raw) => !isVerifiedImageUrl(raw))) {
    return '';
  }

  const pool = getRegionalPropertyImagePool(input);
  if (pool.length === 0) return '';

  const seedKey = (input.slug || input.propertyId || input.id || input.name || '').trim().toLowerCase();
  if (!seedKey) return pool[0];

  const condensedKey = seedKey.replace(/[^a-z0-9]/g, '');
  const exactAssetMatch = pool.find((asset) => {
    const base = asset.replace(/^\/images\/|\.webp$/g, '').replace(/[^a-z0-9]/g, '');
    return base.length > 0 && condensedKey.includes(base);
  });
  if (exactAssetMatch) {
    return exactAssetMatch;
  }

  return pool[stableStringHash(seedKey) % pool.length];
}

/**
 * Builds a clean 2-letter uppercase architectural monogram from a property name
 * (skipping generic hospitality filler words like "Khách sạn", "Resort", "Homestay").
 */
export function getPropertyMonogram(name?: string | null): string {
  if (!name) return 'LS';
  const cleaned = name
    .trim()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .trim();
  if (!cleaned) return 'LS';

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'LS';

  const stripAscii = (w: string): string =>
    w
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase();

  const significant = words.filter((w) => !GENERIC_MONOGRAM_STOPWORDS.has(stripAscii(w)));
  const pool = significant.length > 0 ? significant : words;

  if (pool.length >= 2) {
    return `${pool[0][0]}${pool[1][0]}`.toUpperCase();
  }
  const single = pool[0];
  if (single.length >= 2) {
    return single.slice(0, 2).toUpperCase();
  }
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return single.toUpperCase().padEnd(2, 'S');
}
