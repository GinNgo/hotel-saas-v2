import type { AiSmartExtractedFiltersDto } from './public-booking.model';

/** Latest concierge message and optional property context. */
export interface AiConciergeRequest {
  message: string;
  propertySlug?: string;
}

/** Concierge reply with the legacy criteria projection and verified inventory. */
export interface AiConciergeResponse {
  intent: string;
  reply: string;
  detectedCriteria: {
    city?: string | null;
    minGuests?: number | null;
    amenities: string[];
  };
  suggestedRooms: SuggestedRoomCardDto[];
  extractedFilters: AiSmartExtractedFiltersDto;
  recommendedRooms: SuggestedRoomCardDto[];
  modelUsed: string;
  isFallback: boolean;
}

/** A room type returned from the backend inventory search. */
export interface SuggestedRoomCardDto {
  roomTypeId: string;
  roomTypeName: string;
  propertySlug: string;
  propertyName: string;
  city: string;
  standardOccupancy: number;
  maxOccupancy: number;
  basePriceNight: number;
  description: string;
  propertyId: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  distanceFormatted?: string | null;
  imageUrl?: string | null;
  /** Bookable units for the requested stay, omitted when availability is unknown. */
  availableRooms?: number | null;
  nightlyPrice?: number | null;
  hourlyPackage?: {
    rateDate: string;
    firstHours: number;
    firstHoursPrice: number;
    additionalHourPrice: number;
  } | null;
  /** Estimated stay total in VND, or the reference nightly price without stay dates. */
  estimatedPrice?: number | null;
  bedType?: string | null;
  squareMeters?: number | null;
  matchReason: string;
}

/** A previous user or assistant turn sent as conversation context. */
export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Optional coordinates supplied by the guest. */
export interface AiChatLocation {
  latitude: number;
  longitude: number;
}

/** A chat turn and its optional history and location. */
export interface AiChatRequest {
  message: string;
  messages?: AiChatMessage[];
  location?: AiChatLocation;
}

/** A grounded map reference for a matched property. */
export interface AiChatGroundingChunk {
  maps?: {
    title?: string | null;
    uri?: string | null;
  } | null;
}

export interface DestinationImage {
  slug: string;
  url: string;
  alt: string;
  source: string;
  illustrative: boolean;
}

export interface GuestConversation {
  id: string;
  title: string;
  expiresAt: string;
  updatedAt: string;
}

export interface ConversationMessage extends AiChatMessage {
  id: string;
  createdAt: string;
  response?: AiChatResponse | null;
}

/** Chat reply and navigation data returned for both Gemini and rule fallback. */
export interface AiChatResponse {
  guestBookingId?: string | null;
  conversationExpiresAt?: string | null;
  destinationImages?: DestinationImage[] | null;
  text: string;
  groundingChunks: AiChatGroundingChunk[];
  recommendedRooms: SuggestedRoomCardDto[];
  extractedFilters: AiSmartExtractedFiltersDto;
  modelUsed: string;
  isFallback: boolean;
}

export interface AiUsageStatusDto {
  tierName: string;
  monthlyQuota: number;
  usedCount: number;
  remainingCount: number;
  isLimitReached: boolean;
}
