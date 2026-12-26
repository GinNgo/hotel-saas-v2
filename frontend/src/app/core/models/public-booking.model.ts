import type { PropertyPublication } from './property-publication.model';
import type { PromotionLimits } from './promotion.model';
import { QuoteBreakdownItemDto, QuoteDto } from './reservation.model';

export type RentalType = 'Hourly' | 'Overnight' | 'Daily';

export interface PublicPropertyTypeFacetDto {
  propertyType: string;
  count: number;
}

export interface PublicTenantBrandFacetDto {
  tenantId: string;
  tenantBrandName: string;
  tenantSlug: string;
  branchCount: number;
}

export interface PublicPropertyFacetsDto {
  propertyTypes: PublicPropertyTypeFacetDto[];
  tenantBrands: PublicTenantBrandFacetDto[];
}

export type PropertyType =
  | 'Hotel'
  | 'Resort'
  | 'Homestay'
  | 'Villa'
  | 'Apartment'
  | 'Motel'
  /** @deprecated Legacy alias mapped cleanly to 'Motel'. */
  | 'Guesthouse'
  | 'Hostel'
  | 'BedAndBreakfast';

export const ALL_PROPERTY_TYPES: readonly PropertyType[] = [
  'Hotel',
  'Resort',
  'Homestay',
  'Villa',
  'Apartment',
  'Motel',
  'Hostel',
  'BedAndBreakfast',
];

export function normalizeCanonicalPropertyType(type: PropertyType | string | undefined): PropertyType {
  if (type === 'Guesthouse') return 'Motel';
  if (type && ALL_PROPERTY_TYPES.includes(type as PropertyType)) {
    return type as PropertyType;
  }
  return 'Hotel';
}

export type DestinationSuggestionType = 'Province' | 'TouristZone' | 'Landmark' | 'Property';

export type BookingSortOption =
  | 'recommended'
  | 'price_asc'
  | 'price_desc'
  | 'distance_asc'
  | 'rating_desc';

export interface DestinationSuggestionDto {
  id: string;
  name: string;
  slug: string;
  type: DestinationSuggestionType;
  provinceCode: string;
  provinceName: string;
  touristZoneName?: string;
  distanceLabel?: string;
  propertyCount?: number;
  propertyType?: PropertyType;
  latitude?: number;
  longitude?: number;
  distanceMeters?: number;
}

export interface ReverseGeocodeInfo {
  provinceCode?: string;
  provinceName?: string;
  nearestZoneSlug?: string;
  nearestZoneName?: string;
  nearestLandmarkSlug?: string;
  nearestLandmarkName?: string;
  distanceMeters?: number;
  distanceFormatted?: string;
  displayLabel: string;
}


export interface NearbyLandmarkBadgeDto {
  landmarkId: string;
  landmarkName: string;
  name?: string; // compatibility alias
  landmarkSlug: string;
  category: 'Market' | 'Beach' | 'Heritage' | 'Airport' | 'Center';
  distanceMeters: number;
  distanceFormatted?: string; // compatibility formatted string (e.g. "500m")
}

export interface LandmarkDistanceDto {
  name: string;
  distanceMeters?: number;
  distanceKm?: number;
  formattedDistance: string;
  category?: string;
}

export interface TouristZoneDto {
  slug: string;
  name: string;
  provinceCode: string;
  provinceName: string;
  description?: string;
  landmarksCount: number;
  latitude?: number;
  longitude?: number;
  /** Optional cover image ("/images/*.png"), additive field from GET /api/public/tourist-zones. */
  imageUrl?: string | null;
}

export interface LandmarkDto {
  slug: string;
  name: string;
  touristZoneSlug: string;
  provinceCode: string;
  category?: string;
  latitude?: number;
  longitude?: number;
  addressHint?: string;
}

export interface SuggestedFilterChipBaseDto {
  id: string;
  label: string;
  category: 'nearby' | 'price' | 'rating' | 'rentalType' | 'amenity';
  count?: number;
  isActive?: boolean;
}

export type SuggestedFilterChipDto =
  | (SuggestedFilterChipBaseDto & {
      filterKey: 'maxDistanceMeters' | 'maxPrice' | 'minStarRating';
      filterValue: number;
    })
  | (SuggestedFilterChipBaseDto & {
      filterKey: 'destinationKeyword' | 'amenity';
      filterValue: string;
    })
  | (SuggestedFilterChipBaseDto & {
      filterKey: 'rentalType';
      filterValue: RentalType;
    });

/** Search and stay criteria extracted from a natural-language query. */
export interface AiSmartExtractedFiltersDto {
  rentalType?: RentalType | number | null;
  destinationKeyword?: string | null;
  destinationName?: string | null;
  provinceCode?: string | null;
  district?: string | null;
  touristZoneSlug?: string | null;
  landmarkSlug?: string | null;
  landmarkName?: string | null;
  propertyTypes?: Array<PropertyType | number>;
  minGuests?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  /** Arrival date in the Vietnam business timezone (YYYY-MM-DD). */
  checkIn?: string | null;
  /** Departure date in the Vietnam business timezone (YYYY-MM-DD). */
  checkOut?: string | null;
  maxDistanceMeters?: number | null;
  amenities?: string[];
}

/** Verified property results and suggestions for a public AI search. */
export interface AiSmartSearchResponseDto {
  query: string;
  summaryMessage: string;
  extractedFilters: AiSmartExtractedFiltersDto;
  suggestedFilterChips: SuggestedFilterChipDto[];
  properties: PublicPropertyDto[];
  totalResults: number;
  modelUsed: string;
  isFallback: boolean;
}

export interface PublicBookingSearchFilter {
  rentalType: RentalType;
  destinationKeyword: string;
  provinceCode: string | null;
  touristZoneSlug: string | null;
  landmarkSlug: string | null;
  tenantSlug: string | null;
  propertyTypes: PropertyType[];
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD
  checkInTime: string; // HH:mm (dùng cho Hourly & Overnight)
  durationHours: number; // Số giờ thuê (dùng cho Hourly: 1, 2, 3, 4, 6...)
  guests: number;
  roomsCount: number;
  maxDistanceMeters: number | null;
  userLatitude?: number | null;
  userLongitude?: number | null;
  gpsAccuracyMeters?: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  sortBy: BookingSortOption;
  page: number;
  pageSize: number;
}

export interface PublicRoomTypeAvailabilityDto {
  roomTypeId: string;
  name: string;
  roomTypeName?: string; // for compatibility
  code?: string;
  description?: string;
  maxGuests: number;
  maxOccupancy?: number; // for compatibility
  bedConfiguration?: string;
  bedType?: string; // for compatibility
  areaSqm?: number;
  squareMeters?: number; // for compatibility
  availableRoomsCount: number;
  availableRooms: number; // for compatibility
  totalRooms?: number;
  isAvailable?: boolean;
  amenities: string[];
  images: string[];
  imageUrl?: string;
  // Giá tương ứng với từng chế độ thuê
  hourlyBasePrice?: number; // Giá block giờ đầu (VD: 2 giờ đầu)
  hourlyBaseHours?: number; // Số giờ block đầu (mặc định 2h)
  hourlyExtraHourPrice?: number; // Phụ thu mỗi giờ tiếp theo
  overnightPrice?: number; // Giá qua đêm
  dailyPrice?: number; // Giá theo ngày/đêm
  hourlyRate?: number; // for compatibility
  overnightRate?: number; // for compatibility
  dailyRate?: number; // for compatibility
  calculatedQuoteTotal: number; // Tổng tiền tạm tính theo bộ lọc hiện tại
  estimatedPrice?: number; // for compatibility
}

export interface PublicPropertyDto {
  propertyId: string;
  id?: string; // for compatibility
  tenantId: string;
  tenantBrandName: string; // Tên Tenant chính (Chuỗi thương hiệu)
  tenantSlug?: string;
  name: string; // Tên cơ sở / chi nhánh
  code?: string;
  slug: string;
  propertyType: PropertyType;
  propertyTypeName?: string;
  starRating?: number;
  addressLine: string;
  address?: string; // for compatibility
  wardName: string;
  districtName?: string; // for compatibility
  city?: string;
  provinceCode: string;
  provinceName: string;
  touristZoneName?: string;
  touristZoneSlug?: string;
  latitude?: number;
  longitude?: number;
  thumbnailUrl: string;
  imageUrl?: string; // for compatibility
  galleryUrls: string[];
  hasRoomGallery?: boolean;
  allowedRentalTypes: RentalType[];
  allowHourlyBooking?: boolean;
  allowOvernightBooking?: boolean;
  allowDailyBooking?: boolean;
  checkInTime?: string;
  checkOutTime?: string;
  overnightCheckInTime: string; // VD: "21:00"
  overnightCheckOutTime: string; // VD: "10:00"
  cleaningBufferMinutes: number; // VD: 15 hoặc 30 phút
  bufferMinutes?: number;
  maxHourlyHours?: number;
  ratingAverage: number;
  reviewCount: number;
  nearbyLandmarks: NearbyLandmarkBadgeDto[];
  startingPriceForSelectedMode: number;
  startingPrice?: number;
  hourlyStartingPrice?: number;
  overnightStartingPrice?: number;
  dailyStartingPrice?: number;
  hourlyPriceFrom?: number;
  overnightPriceFrom?: number;
  dailyPriceFrom?: number;
  taxRatePercent?: number;
  serviceFeeRatePercent?: number;
  availableRoomTypes: PublicRoomTypeAvailabilityDto[];
  distanceMeters?: number;
  distanceFormatted?: string;
  isExpandedNearbySuggestion?: boolean;
}

export interface PublicPropertiesFilter {
  search?: string;
  destinationKeyword?: string;
  tenantSlug?: string;
  provinceCode?: string;
  propertyTypes?: Array<PropertyType | number>;
  rentalType?: number;
  touristZoneSlug?: string;
  landmarkSlug?: string;
  maxDistanceKm?: number;
  maxDistanceMeters?: number;
  userLatitude?: number;
  userLongitude?: number;
  latitude?: number;
  longitude?: number;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  checkInDate?: string;
  checkOutDate?: string;
  onlyPublished?: boolean;
  sortBy?: BookingSortOption;
  page?: number;
  pageSize?: number;
}

export interface TenantPropertySummaryDto extends PropertyPublication {
  status?: string | number;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  id: string;
  name: string;
  code: string;
  slug: string;
  address: string;
  city: string;
  propertyType: number;
  propertyTypeName: string;
  touristZoneName?: string;
  touristZoneSlug?: string;
  latitude?: number;
  longitude?: number;
  starRating?: number;
  phoneNumber?: string;
  email?: string;
  totalRooms: number;
  occupiedRooms: number;
  todayRevenue: number;
  allowHourlyBooking: boolean;
  allowOvernightBooking: boolean;
  allowDailyBooking: boolean;
  isActive: boolean;
}

export interface CreatePropertyRequest {
  name: string;
  code: string;
  slug: string;
  address: string;
  city?: string;
  provinceCode: string;
  propertyType: number;
  touristZoneSlug?: string;
  touristZoneName?: string;
  checkInTime?: string;
  checkOutTime?: string;
  bufferMinutes?: number;
  maxHourlyHours?: number;
  allowHourlyBooking?: boolean;
  allowOvernightBooking?: boolean;
  allowDailyBooking?: boolean;
  latitude?: number;
  longitude?: number;
  nearbyLandmarksJson?: string;
}

export interface UpdatePropertyRequest extends CreatePropertyRequest {
  isActive?: boolean;
}

export interface PublicRoomTypeDto {
  id: string;
  propertyId: string;
  name: string;
  code: string;
  description?: string;
  basePrice: number;
  maxOccupancy: number;
  bedType?: string;
  squareMeters?: number;
  imageUrl?: string;
  images?: string[];
}

export interface GuestHoldDto {
  reservationId: string;
  confirmationCode?: string;
  lookupToken: string;
  propertyId?: string;
  propertyName: string;
  roomTypeId?: string;
  roomTypeName: string;
  assignedRoomId?: string;
  assignedRoomNumber?: string;
  rentalType?: string;
  startAtUtc?: string;
  endAtUtc?: string;
  checkInDate?: string;
  checkOutDate?: string;
  checkInTime?: string;
  checkOutTime?: string;
  holdToken?: string;
  totalEstimatedAmount?: number;
  depositAmount?: number;
  expiresAtUtc?: string;
  remainingSeconds?: number;
  totalAmount?: number;
  depositRequired?: number;
  currency?: string;
  holdExpiresAtUtc?: string;
  secondsRemaining?: number;
  holdExtensionCount?: number;
  holdExtendedAtUtc?: string;
  canExtendHold?: boolean;
  status?: string;
  isPhoneVerified?: boolean;
  promoCode?: string | null;
  promoDiscountAmount?: number | null;
  breakdown?: QuoteBreakdownItemDto[];
}

export interface GuestBookingDetailDto {
  reservationId: string;
  confirmationCode: string;
  lookupToken: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  propertyPhone?: string;
  roomTypeName: string;
  assignedRoomNumber?: string;
  rentalType: string;
  startAtUtc: string;
  endAtUtc: string;
  checkInDate?: string;
  checkOutDate?: string;
  checkInTime?: string;
  checkOutTime?: string;
  numberOfGuests: number;
  totalAmount: number;
  depositRequired: number;
  depositPaid?: number; // for compatibility
  paidAmount: number;
  remainingBalance: number;
  isFullyPaid: boolean;
  preferFullPayment?: boolean;
  status: string;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  maskedGuestName: string;
  maskedGuestEmail: string;
  maskedGuestPhone?: string;
  holdExpiresAtUtc?: string;
  secondsRemaining?: number;
  holdExtensionCount?: number;
  holdExtendedAtUtc?: string;
  canExtendHold?: boolean;
  smartLockPin?: string;
  smartLockStatus?: string;
  smartLockActivatedAtUtc?: string;
  isPhoneVerified?: boolean;
  createdAtUtc: string;
  createdAt?: string; // for compatibility
  cancelledAtUtc?: string;
  cancellationReason?: string;
  cancellationFee?: number;
  refundableAmount?: number;
  refundStatus?: string;
  promoCode?: string | null;
  promoDiscountAmount?: number | null;
  promoEndsAtUtc?: string | null;
  hasReviewed?: boolean;
  existingReview?: GuestBookingReviewSummaryDto | null;
  breakdown: QuoteBreakdownItemDto[];
}

export interface GuestBookingReviewSummaryDto {
  photoIds?: string[];
  id: string;
  rating: number;
  cleanlinessRating?: number | null;
  locationRating?: number | null;
  serviceRating?: number | null;
  valueRating?: number | null;
  comment?: string | null;
  ownerReply?: string | null;
  repliedAtUtc?: string | null;
  createdAtUtc: string;
}

export interface PublicQuoteDto extends QuoteDto {
  promoCode?: string | null;
  promoDiscountAmount?: number | null;
  depositRequired?: number;
  depositRatePercent?: number;
  freeCancellationHoursBeforeCheckIn?: number;
  lateCancellationFeePercent?: number;
}

export interface CalculatePublicQuoteRequest {
  propertySlug: string;
  roomTypeId: string;
  rentalType: number;
  startAtUtc: string;
  endAtUtc: string;
  checkInDate?: string;
  checkOutDate?: string;
  promoCode?: string | null;
}

export interface CreateGuestHoldRequest {
  propertySlug: string;
  roomTypeId: string;
  rentalType: number;
  startAtUtc: string;
  endAtUtc: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  numberOfGuests: number;
  checkInDate?: string;
  checkOutDate?: string;
  expectedTotalAmount?: number;
  idempotencyKey?: string;
  pointsToRedeem?: number;
  promoCode?: string | null;
  specialRequests?: string | null;
  guestUserId?: string;
  firebaseIdToken?: string;
  paymentMethodPreference?: 'Cash' | 'VietQR' | 'VNPay' | 'BankTransfer';
  preferFullPayment?: boolean;
}

export interface RescheduleGuestBookingRequest {
  previewOnly?: boolean;
  expectedTotalAmount?: number;
  expectedPromoDiscountAmount?: number;
  newStartAtUtc: string;
  newEndAtUtc: string;
  newCheckInDate?: string;
  newCheckOutDate?: string;
  reason?: string;
}

export interface ConfirmGuestBookingRequest {
  paymentAmount?: number;
  paymentMethod?: string;
  transactionRef?: string;
  idempotencyKey?: string;
}

export interface TenantBrandDto {
  tenantId: string;
  name: string;
  slug: string;
  logoUrl?: string;
  description?: string;
  totalProperties: number;
  ratingAverage: number;
  reviewCount: number;
  startingPrice?: number | null;
  properties: PublicPropertyDto[];
  provinces: string[];
  propertyTypes?: PropertyType[];
}

export interface PropertyPolicyDto {
  propertyId: string;
  propertyName: string;
  checkInTime: string;
  checkOutTime: string;
  bufferMinutes: number;
  maxHourlyHours: number;
  earlyCheckInFeePerHour?: number;
  lateCheckOutFeePerHour?: number;
  cancellationPolicy: string;
  generalRules: string[];
}

export interface GuestReviewDto {
  photoIds?: string[];
  roomTypeId?: string | null;
  id: string;
  propertyId: string;
  guestName: string;
  rating: number;
  comment: string;
  createdAt: string;
  rentalType: RentalType;
  roomTypeName?: string;
  cleanlinessRating?: number;
  staffRating?: number;
  locationRating?: number;
  serviceRating?: number;
  valueRating?: number;
  ownerReply?: string;
  repliedAt?: string;
}

export interface PropertyReviewFilters {
  roomTypeId?: string;
  rating?: number;
  withPhotos?: boolean;
  page?: number;
  pageSize?: number;
}

export interface PropertyReviewsSummaryDto {
  roomTypes?: { id: string; name: string }[];
  matchedReviews?: number;
  galleryPhotoIds?: string[];
  propertyId: string;
  propertyName: string;
  propertySlug: string;
  averageRating: number;
  totalReviews: number;
  cleanlinessAverage: number;
  locationAverage: number;
  serviceAverage: number;
  valueAverage: number;
  ratingDistribution: { [key: number]: number };
  reviews: GuestReviewDto[];
}

export interface SubmitGuestReviewRequest {
  lookupToken: string;
  rating: number;
  cleanlinessRating?: number;
  locationRating?: number;
  serviceRating?: number;
  valueRating?: number;
  comment?: string;
}

export interface PromotionDealDto extends PromotionLimits {
  id: string;
  code: string;
  name?: string;
  title: string;
  description: string;
  discountBadge: string;
  discountType: 'Percent' | 'Amount' | 'FreeNight';
  type?: number;
  value?: number;
  discountValue: number;
  minNights?: number;
  heldUsage?: number;
  remainingUsageForUser?: number | null;
  currentUsage?: number;
  startsAtUtc?: string;
  endsAtUtc?: string;
  tenantName?: string;
  propertySlug?: string | null;
  rentalType?: RentalType;
  applicableDestinations?: string[];
  expiresAt: string;
  minSpend?: number;
  bannerImageUrl?: string;
}



export interface GuestCancellationPreviewDto {
  reservationId: string;
  confirmationCode: string;
  status: string;
  rentalType: string;
  startAtUtc: string;
  endAtUtc: string;
  checkInDate?: string;
  checkOutDate?: string;
  totalAmount: number;
  paidAmount: number;
  depositRequired: number;
  cancellationFee: number;
  refundableAmount: number;
  pointsRedeemed: number;
  pointsRefundable: number;
  isFreeCancellation: boolean;
  hoursUntilCheckIn: number;
  freeCancellationThresholdHours: number;
  policyDescription: string;
  canCancel: boolean;
  ineligibilityReason?: string;
  isHold?: boolean;
  hasPendingPayment?: boolean;
  pendingPaymentAmount?: number;
}

export interface CancelGuestBookingRequest {
  verificationEmailOrPhone?: string;
  reason?: string;
  idempotencyKey?: string;
}

export interface VnpayReturnVerificationDto {
  success: boolean;
  rspCode: string;
  message: string;
  txnRef?: string;
  transactionNo?: string;
  amount?: number;
  bankCode?: string;
}
