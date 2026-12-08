export interface GuestDirectoryItemDto {
  guestKey?: string;
  vipOverride?: boolean | null;
  id: string;
  guestProfileId?: string | null;
  userId?: string;
  fullName: string;
  email?: string;
  phoneNumber: string;
  idCardNumber?: string;
  idType?: string | null;
  idNumber?: string | null;
  nationality?: string | null;
  dateOfBirth?: string | null;
  totalBookings: number;
  completedStays: number;
  totalStays?: number;
  cancelledBookings: number;
  totalSpent: number;
  totalSpentVnd?: number;
  lastStayDate?: string;
  loyaltyTier: string;
  pointsBalance: number;
  isVip: boolean;
  isBlacklisted: boolean;
  notes?: string;
}

export interface GuestBookingHistoryItemDto {
  reservationId: string;
  bookingCode: string;
  propertyId: string;
  propertyName: string;
  roomNumber: string;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  status: string;
  createdAtUtc: string;
}

export interface GuestDetailDto {
  profile: GuestDirectoryItemDto;
  bookings: GuestBookingHistoryItemDto[];
}

export interface UpdateGuestNotesRequest {
  phoneNumber: string;
  guestKey?: string;
  fullName?: string;
  email?: string;
  idType?: string | null;
  idNumber?: string | null;
  nationality?: string | null;
  dateOfBirth?: string | null;
  notes?: string;
  isVip?: boolean | null;
  isBlacklisted?: boolean;
}
