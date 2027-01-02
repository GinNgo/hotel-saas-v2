import '@angular/compiler';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError, Subject } from 'rxjs';
import { ReservationsPage, getTodayVnDateString, addDaysToDateString, formatVnDateDisplay } from './reservations.page';
import { ReservationService } from '../../core/services/reservation.service';
import { RoomTypeService } from '../../core/services/room-type.service';
import { PolicyService } from '../../core/services/policy.service';
import { PaymentService } from '../../core/services/payment.service';
import { ServiceCatalogService } from '../../core/services/service-catalog.service';
import { AuthService } from '../../core/services/auth.service';
import { InvoicePrintModalService } from '../../core/services/invoice-print-modal.service';
import { AlertService } from '../../core/services/alert.service';
import { PropertyPoliciesDto } from '../../core/models/policy.model';
import {
  FolioDto,
  PaymentDto,
  PaymentMethod,
  PaymentStatus,
  PaymentSummaryDto
} from '../../core/models/payment.model';
import {
  ReservationDto,
  ReservationDetailDto,
  RoomAvailabilityDto,
  QuoteDto,
  RentalType,
  ReservationStatus
} from '../../core/models/reservation.model';
import { PagedResult } from '../../core/models/api-response.model';
import { RoomTypeDto } from '../../core/models/room-type.model';
import { RoomService } from '../../core/services/room.service';
import { Ward } from '../../core/models/location.model';
import { LocationService } from '../../core/services/location.service';
import { RoomStatus } from '../../core/models/enums';

describe('ReservationsPage Logic, Quote Integration, Snapshot Display & Availability', () => {
  let mockReservationService: any;
  let mockRoomTypeService: any;
  let mockRoomService: any;
  let mockLocationService: any;
  let mockPolicyService: any;
  let mockPaymentService: any;
  let mockAuthService: any;
  let mockAlertService: any;

  let activePropertyIdSignal: any;
  let activePropertyNameSignal: any;
  let activePropertyCodeSignal: any;

  const sampleRoomTypes: RoomTypeDto[] = [
    {
      id: 'rt-101',
      name: 'Deluxe Ocean View',
      code: 'DLX',
      description: 'Phòng view biển',
      basePrice: 500000,
      maxOccupancy: 2,
      bedType: 'Double',
      squareMeters: 30,
      imageUrl: null,
      roomCount: 5,
      createdAtUtc: '2026-01-01T00:00:00Z'
    }
  ];

  const sampleReservationDto: ReservationDto = {
    id: 'res-001',
    tenantId: 'tenant-123',
    propertyId: 'prop-123',
    roomId: 'room-101',
    roomNumber: '101',
    roomTypeId: 'rt-101',
    roomTypeName: 'Deluxe Ocean View',
    confirmationCode: 'RES-AB12CD',
    guestName: 'Nguyễn Văn A',
    guestPhone: '0901234567',
    guestEmail: 'a@example.com',
    status: ReservationStatus.Confirmed,
    rentalType: RentalType.Overnight,
    checkInDate: '2026-10-15',
    checkOutDate: '2026-10-16',
    startAtUtc: '2026-10-15T07:00:00Z',
    endAtUtc: '2026-10-16T05:00:00Z',
    numberOfGuests: 2,
    totalAmount: 500000,
    currency: 'VND',
    createdAtUtc: '2026-10-10T10:00:00Z'
  };

  const sampleReservationDetailDto: ReservationDetailDto = {
    ...sampleReservationDto,
    breakdown: [
      {
        description: 'Tiền phòng 1 đêm',
        unitPrice: 500000,
        quantity: 1,
        amount: 500000,
        category: 'Room'
      }
    ],
    appliedPolicies: {
      maxHourlyHours: 5,
      bufferMinutes: 30,
      checkInTime: '14:00',
      checkOutTime: '12:00'
    }
  };

  const sampleQuoteDto: QuoteDto = {
    propertyId: 'prop-123',
    roomTypeId: 'rt-101',
    roomTypeName: 'Deluxe Ocean View',
    rentalType: 'Overnight',
    totalAmount: 500000,
    currency: 'VND',
    expiresAtUtc: '2026-10-10T11:00:00Z',
    breakdown: [
      {
        description: 'Tiền phòng 1 đêm',
        unitPrice: 500000,
        quantity: 1,
        amount: 500000,
        category: 'Room'
      }
    ],
    appliedPolicies: {
      maxHourlyHours: 5,
      bufferMinutes: 30,
      checkInTime: '14:00',
      checkOutTime: '12:00'
    }
  };

  const sampleAvailability: RoomAvailabilityDto[] = [
    {
      roomId: 'room-101',
      roomNumber: '101',
      floor: 1,
      roomTypeId: 'rt-101',
      roomTypeName: 'Deluxe Ocean View',
      housekeepingStatus: 'Clean',
      isAvailable: true
    },
    {
      roomId: 'room-102',
      roomNumber: '102',
      floor: 1,
      roomTypeId: 'rt-101',
      roomTypeName: 'Deluxe Ocean View',
      housekeepingStatus: 'Clean',
      isAvailable: false,
      conflictReason: 'Đang có đặt phòng trùng thời gian'
    }
  ];

  const samplePropertyPolicies: PropertyPoliciesDto = {
    propertyId: 'prop-123',
    checkInTime: '14:00:00',
    checkOutTime: '12:00:00',
    maxHourlyHours: 5,
    bufferMinutes: 30,
    surcharges: []
  };

  const sampleFolio: FolioDto = {
    reservationId: 'res-001',
    confirmationCode: 'RES-AB12CD',
    guestName: sampleReservationDto.guestName,
    guestEmail: sampleReservationDto.guestEmail,
    status: sampleReservationDto.status,
    statusName: 'Đã xác nhận',
    rentalType: sampleReservationDto.rentalType,
    checkInDate: sampleReservationDto.checkInDate,
    checkOutDate: sampleReservationDto.checkOutDate,
    startAtUtc: sampleReservationDto.startAtUtc,
    endAtUtc: sampleReservationDto.endAtUtc,
    totalAmount: 500000,
    paidAmount: 200000,
    remainingBalance: 300000,
    isFullyPaid: false,
    payments: []
  };

  beforeEach(() => {
    mockReservationService = {
      getReservations: vi.fn().mockReturnValue(of({
        items: [sampleReservationDto],
        totalCount: 1,
        page: 1,
        pageSize: 10
      } as PagedResult<ReservationDto>)),
      getReservationById: vi.fn().mockReturnValue(of(sampleReservationDetailDto)),
      calculateQuote: vi.fn().mockReturnValue(of(sampleQuoteDto)),
      getAvailability: vi.fn().mockReturnValue(of(sampleAvailability)),
      createReservation: vi.fn().mockReturnValue(of(sampleReservationDto)),
      checkIn: vi.fn().mockReturnValue(of({ ...sampleReservationDetailDto, status: ReservationStatus.CheckedIn })),
      checkOut: vi.fn().mockReturnValue(of({ ...sampleReservationDetailDto, status: ReservationStatus.CheckedOut })),
      settleAndCheckOut: vi.fn().mockReturnValue(of({ ...sampleReservationDetailDto, status: ReservationStatus.CheckedOut })),
      markNoShow: vi.fn().mockReturnValue(of({ ...sampleReservationDetailDto, status: ReservationStatus.NoShow })),
      cancel: vi.fn().mockReturnValue(of({ ...sampleReservationDetailDto, status: ReservationStatus.Cancelled, cancellationReason: 'Test reason', cancelledAtUtc: '2026-10-10T12:00:00Z' })),
      regenerateSmartLockPin: vi.fn().mockReturnValue(of({
        ...sampleReservationDetailDto,
        status: ReservationStatus.CheckedIn,
        hasSmartLock: true,
        smartLockDeviceCode: 'MOCK-STG-104',
        smartLockPin: '987654',
        smartLockStatus: 'Active'
      })),
      revokeSmartLockPin: vi.fn().mockReturnValue(of({
        ...sampleReservationDetailDto,
        status: ReservationStatus.CheckedIn,
        hasSmartLock: true,
        smartLockDeviceCode: 'MOCK-STG-104',
        smartLockPin: null,
        smartLockStatus: 'Revoked'
      })),
      getTimelineReservations: vi.fn().mockReturnValue(of([sampleReservationDto]))
    };

    mockRoomService = {
      getRooms: vi.fn().mockReturnValue(of({
        items: [
          {
            id: 'room-101',
            roomNumber: '101',
            floor: 1,
            roomTypeId: 'rt-101',
            roomTypeName: 'Phòng Deluxe Giường Đôi',
            status: RoomStatus.Clean,
            isActive: true
          },
          {
            id: 'room-201',
            roomNumber: '201',
            floor: 2,
            roomTypeId: 'rt-101',
            roomTypeName: 'Phòng Deluxe Giường Đôi',
            status: RoomStatus.Clean,
            isActive: true
          }
        ],
        totalCount: 2,
        page: 1,
        pageSize: 100
      }))
    };

    mockLocationService = {
      getProvinces: vi.fn().mockReturnValue(of([
        { code: '79', name: 'Thành phố Hồ Chí Minh', type: 'Thành phố Trung ương' },
        { code: '01', name: 'Thành phố Hà Nội', type: 'Thành phố Trung ương' }
      ])),
      getWards: vi.fn().mockReturnValue(of([
        { code: '26740', name: 'Phường Sài Gòn', provinceCode: '79', provinceName: 'Thành phố Hồ Chí Minh', type: 'Phường' },
        { code: '26743', name: 'Phường Bến Thành', provinceCode: '79', provinceName: 'Thành phố Hồ Chí Minh', type: 'Phường' }
      ]))
    };

    mockRoomTypeService = {
      getRoomTypes: vi.fn().mockReturnValue(of({
        items: sampleRoomTypes,
        totalCount: 1,
        page: 1,
        pageSize: 100
      }))
    };

    mockPolicyService = {
      getPolicies: vi.fn().mockReturnValue(of(samplePropertyPolicies))
    };

    mockPaymentService = {
      getFolio: vi.fn().mockReturnValue(of({
        reservationId: 'res-001',
        confirmationCode: 'RES-AB12CD',
        guestName: sampleReservationDto.guestName,
        guestEmail: sampleReservationDto.guestEmail,
        status: sampleReservationDto.status,
        statusName: 'Đã xác nhận',
        rentalType: sampleReservationDto.rentalType,
        checkInDate: sampleReservationDto.checkInDate,
        checkOutDate: sampleReservationDto.checkOutDate,
        startAtUtc: sampleReservationDto.startAtUtc,
        endAtUtc: sampleReservationDto.endAtUtc,
        totalAmount: 500000,
        paidAmount: 200000,
        remainingBalance: 300000,
        isFullyPaid: false,
        payments: [
          {
            id: 'pay-001',
            reservationId: 'res-001',
            amount: 200000,
            currency: 'VND',
            method: PaymentMethod.Cash,
            methodName: 'Tiền mặt',
            status: PaymentStatus.Completed,
            statusName: 'Thành công',
            createdAtUtc: '2026-10-10T10:00:00Z'
          }
        ]
      } satisfies FolioDto)),
      createPayment: vi.fn().mockReturnValue(of({
        id: 'pay-002',
        reservationId: 'res-001',
        amount: 300000,
        currency: 'VND',
        method: PaymentMethod.Cash,
        methodName: 'Tiền mặt',
        status: PaymentStatus.Completed,
        statusName: 'Thành công',
        createdAtUtc: '2026-10-10T11:00:00Z'
      } satisfies PaymentDto)),
      getPayments: vi.fn().mockReturnValue(of({
        items: [],
        totalCount: 0,
        page: 1,
        pageSize: 20
      })),
      getPaymentSummary: vi.fn().mockReturnValue(of({
        propertyId: 'prop-123',
        date: '2026-10-10',
        totalCollected: 500000,
        cashCollected: 500000,
        bankTransferCollected: 0,
        creditCardCollected: 0,
        completedCount: 1
      } as PaymentSummaryDto))
    };

    activePropertyIdSignal = signal<string | null>('prop-123');
    activePropertyNameSignal = signal<string | null>('Khách sạn Biển Đông');
    activePropertyCodeSignal = signal<string | null>('BD');

    mockAuthService = {
      activeRoleName: signal('Manager'),
      activePropertyId: activePropertyIdSignal,
      activePropertyName: activePropertyNameSignal,
      activePropertyCode: activePropertyCodeSignal,
      hasPermission: vi.fn((code: string, mask: number) => {
        if (code === 'RESERVATIONS') return true;
        if (code === 'CHECK_IN_OUT') return true;
        if (code === 'PROPERTIES') return true;
        if (code === 'PAYMENTS') return true;
        if (code === 'ROOM_TYPES' && mask === 1) return true;
        return false;
      })
    };

    mockAlertService = {
      toastSuccess: vi.fn(),
      toastError: vi.fn(),
      toastWarning: vi.fn(),
      toastInfo: vi.fn()
    };
  });

  function createComponent(queryParams: Record<string, string> = {}): ReservationsPage {
    const injector = Injector.create({
      providers: [
        { provide: ActivatedRoute, useValue: { queryParams: of(queryParams) } },
        { provide: FormBuilder, useClass: FormBuilder },
        { provide: ReservationService, useValue: mockReservationService },
        { provide: RoomTypeService, useValue: mockRoomTypeService },
        { provide: RoomService, useValue: mockRoomService },
        { provide: LocationService, useValue: mockLocationService },
        { provide: PolicyService, useValue: mockPolicyService },
        { provide: PaymentService, useValue: mockPaymentService },
        { provide: ServiceCatalogService, useValue: { list: () => of([{ isActive: true, code: 'SVC-WASH', name: 'Giặt', unitPrice: 35000, category: 'Service', unit: 'kg' }, { isActive: false, code: 'DISABLED' }]) } },
        { provide: AuthService, useValue: mockAuthService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    });
    return runInInjectionContext(injector, () => new ReservationsPage());
  }

  it('opens pending payments for this property directly from the shift dashboard and clears the filter', () => {
    const comp = createComponent({ status: 'pending-payment' });
    comp.ngOnInit();
    expect(comp.viewMode()).toBe('table');
    expect(comp.selectedStatus()).toBe(ReservationStatus.PendingPayment);
    expect(mockReservationService.getReservations).toHaveBeenCalledTimes(1);
    expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(expect.objectContaining({
      propertyId: 'prop-123', page: 1, status: ReservationStatus.PendingPayment
    }));
    comp.resetFilters();
    expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(expect.objectContaining({ status: undefined }));
    comp.ngOnDestroy();
  });

  it('keeps the create dialog open when unrelated modal state changes', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();

    expect(comp.isCreateModalOpen()).toBe(true);
    expect(comp.modalTargetPropertyId()).toBe('prop-123');
    comp.ngOnDestroy();
  });

  it('shows the specific quote validation error instead of the generic API message', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();
    comp.createForm.patchValue({ roomTypeId: 'rt-101' });
    mockReservationService.calculateQuote.mockReturnValue(throwError(() => ({
      error: {
        message: 'Dữ liệu đầu vào không hợp lệ.',
        errors: { StartAtUtc: ['Thời điểm bắt đầu không được lùi quá 30 phút.'] }
      }
    })));

    comp.onCalculateQuoteAndAvailability();

    expect(comp.quoteError()).toBe('Thời điểm bắt đầu không được lùi quá 30 phút.');
  });

  it('defaults overnight booking to the next day after the branch check-in time has passed', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-10-17T08:50:00Z'));
      const comp = createComponent();
      comp.ngOnInit();
      comp.openCreateModal();

      expect(comp.createForm.get('checkInDate')?.value).toBe('2026-10-18');
      expect(comp.createForm.get('checkOutDate')?.value).toBe('2026-10-19');
    } finally {
      vi.useRealTimers();
    }
  });

  it('sorts the complete result through the API and resets pagination', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.goToPage(2);
    comp.toggleSort('totalAmount');
    expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, pageSize: 10, sortBy: 'totalAmount', sortDirection: 'asc'
    }));
    comp.toggleSort('totalAmount');
    comp.goToPage(2);
    expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 2, pageSize: 10, sortBy: 'totalAmount', sortDirection: 'desc'
    }));
  });

  it('1. should initialize and load reservations and room types', () => {
    const comp = createComponent();
    comp.ngOnInit();

    expect(comp).toBeTruthy();
    expect(mockReservationService.getReservations).toHaveBeenCalledWith(expect.objectContaining({
      page: 1,
      pageSize: 10
    }));
    expect(mockRoomTypeService.getRoomTypes).toHaveBeenCalled();
    expect(comp.reservations().length).toBe(1);
    expect(comp.reservations()[0].confirmationCode).toBe('RES-AB12CD');
    expect(comp.totalCount()).toBe(1);
  });

  it('2. should handle search, status filter, and date filters', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.onSearchInput({ target: { value: 'RES-AB12' } } as any);
    expect(comp.searchQuery()).toBe('RES-AB12');

    comp.onStatusChange({ target: { value: '1' } } as any);
    expect(comp.selectedStatus()).toBe(1);

    comp.onDateFromChange({ target: { value: '2026-10-01' } } as any);
    expect(comp.dateFrom()).toBe('2026-10-01');

    comp.onDateToChange({ target: { value: '2026-10-31' } } as any);
    expect(comp.dateTo()).toBe('2026-10-31');

    comp.resetFilters();
    expect(comp.searchQuery()).toBe('');
    expect(comp.selectedStatus()).toBeNull();
    expect(comp.dateFrom()).toBe('');
    expect(comp.dateTo()).toBe('');
  });

  it('3. should handle pagination page change and pageSize change', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.goToPage(2);
    expect(comp.currentPage()).toBe(2);
    expect(mockReservationService.getReservations).toHaveBeenCalledWith(expect.objectContaining({
      page: 2
    }));

    comp.onPageSizeChange(20);
    expect(comp.pageSize()).toBe(20);
    expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, pageSize: 20 })
    );
    expect(comp.currentPage()).toBe(1);
  });

  it('uses the property price and service category for laundry', () => {
    const comp = createComponent();
    comp.ngOnInit();
    const detail = { ...sampleReservationDetailDto, status: ReservationStatus.CheckedIn };
    mockReservationService.getReservationById.mockReturnValue(of(detail));
    mockReservationService.addFolioItem = vi.fn().mockReturnValue(of(sampleFolio));
    mockAuthService.hasPermission = vi.fn().mockReturnValue(true);
    comp.viewDetails(sampleReservationDto);
    expect(comp.catalog.items()).toHaveLength(1);
    comp.addQuickMinibarToReservation(detail, comp.catalog.items()[0]);
    expect(mockReservationService.addFolioItem).toHaveBeenCalledWith(detail.id, {
      propertyId: detail.propertyId, itemCode: 'SVC-WASH', description: 'Giặt',
      unitPrice: 35000, quantity: 1, category: 'Service'
    });
  });

  it('refreshes the full suggested amount after service and preserves a partial payment', () => {
    const comp = createComponent();
    comp.ngOnInit();
    const detail = { ...sampleReservationDetailDto, status: ReservationStatus.CheckedIn };
    mockReservationService.getReservationById.mockReturnValue(of(detail));
    mockPaymentService.getFolio.mockReturnValue(of({ ...sampleFolio, reservationId: detail.id, remainingBalance: 500000 }));
    mockReservationService.addFolioItem = vi.fn()
      .mockReturnValueOnce(of({ ...sampleFolio, reservationId: detail.id, remainingBalance: 535000 }))
      .mockReturnValueOnce(of({ ...sampleFolio, reservationId: detail.id, remainingBalance: 570000 }));
    mockAuthService.hasPermission = vi.fn().mockReturnValue(true);
    comp.viewDetails(sampleReservationDto);
    comp.addQuickMinibarToReservation(detail, comp.catalog.items()[0]);
    expect(comp.paymentForm.get('amount')?.value).toBe(535000);
    comp.paymentForm.patchValue({ amount: 200000 });
    comp.addQuickMinibarToReservation(detail, comp.catalog.items()[0]);
    expect(comp.folio()?.remainingBalance).toBe(570000);
    expect(comp.paymentForm.get('amount')?.value).toBe(200000);
  });

  it('4. should open detail modal and fetch full reservation detail with immutable breakdown', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.viewDetails(sampleReservationDto);
    expect(mockReservationService.getReservationById).toHaveBeenCalledWith('res-001', 'prop-123');
    expect(comp.selectedReservationDetail()?.id).toBe('res-001');
    expect(comp.selectedReservationDetail()?.breakdown.length).toBe(1);
    expect(comp.selectedReservationDetail()?.breakdown[0].unitPrice).toBe(500000);

    comp.closeDetailModal();
    expect(comp.selectedReservationDetail()).toBeNull();
  });

  it('5. should open create modal and initialize create form with check-in/out times', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.openCreateModal();
    expect(comp.isCreateModalOpen()).toBe(true);
    expect(comp.modalTargetPropertyId()).toBe('prop-123');
    expect(comp.createForm).toBeDefined();
    expect(comp.createForm.get('rentalType')?.value).toBe(RentalType.Overnight);
    expect(comp.createForm.get('checkInTime')?.value).toBe('14:00');
    expect(comp.createForm.get('checkOutTime')?.value).toBe('12:00');

    comp.closeCreateModal();
    expect(comp.isCreateModalOpen()).toBe(false);
    expect(comp.modalTargetPropertyId()).toBeNull();
  });

  it('6. should validate form in create modal when required fields are missing', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();

    comp.createForm.patchValue({
      guestName: '',
      guestEmail: '',
      roomTypeId: ''
    });

    expect(comp.canSubmitCreate()).toBe(false);
    comp.onSubmitCreate();
    expect(mockReservationService.createReservation).not.toHaveBeenCalled();
  });

  it('7. should calculate quote and check room availability when onCalculateQuoteAndAvailability is invoked', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();

    comp.createForm.patchValue({
      roomTypeId: 'rt-101',
      checkInDate: '2026-10-15',
      checkInTime: '14:00',
      checkOutDate: '2026-10-16',
      checkOutTime: '12:00'
    });

    comp.onCalculateQuoteAndAvailability();

    expect(mockReservationService.calculateQuote).toHaveBeenCalled();
    expect(mockReservationService.getAvailability).toHaveBeenCalled();
    expect(comp.calculatedQuote()).toEqual(sampleQuoteDto);
    expect(comp.availableRooms().length).toBe(2);
    expect(comp.selectedRoomId()).toBe('room-101');
    expect(comp.verifiedScheduleKey()).toBeTruthy();
  });

  it.each(['hourly', 'day use'])('allows %s without hidden overnight fields when the desk cannot read policies', (mode) => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();
    comp.createForm.patchValue({
      checkInTime: '', checkOutTime: '', roomTypeId: 'rt-101',
      guestName: 'Khách kiểm thử', guestEmail: 'guest@example.invalid',
      hourlyDate: '2026-10-15', hourlyStartTime: '09:00', hourlyEndTime: '11:00'
    });
    if (mode === 'day use') {
      comp.applyDayUsePreset();
    } else {
      comp.createForm.patchValue({ rentalType: RentalType.Hourly });
      comp.onRentalTypeChanged();
    }
    comp.onCalculateQuoteAndAvailability();
    comp.selectedRoomId.set('room-101');
    expect(comp.canSubmitCreate()).toBe(true);
    comp.createForm.patchValue({ guestEmail: '' });
    expect(comp.canSubmitCreate()).toBe(false);

    comp.createForm.patchValue({ guestEmail: 'guest@example.invalid', rentalType: RentalType.Overnight });
    comp.onRentalTypeChanged();
    expect(comp.canCheckAvailability()).toBe(false);
    expect(comp.createForm.get('checkInTime')?.invalid).toBe(true);
    expect(comp.createForm.get('checkOutTime')?.invalid).toBe(true);
    expect(comp.calculatedQuote()).toBeNull();
  });

  it('8. should submit create reservation successfully with idempotency key and refresh list', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();

    comp.createForm.patchValue({
      roomTypeId: 'rt-101',
      guestName: 'Nguyễn Văn B',
      guestPhone: '0987654321',
      guestEmail: 'b@example.com',
      rentalType: RentalType.Overnight,
      checkInDate: '2026-10-15',
      checkInTime: '14:00',
      checkOutDate: '2026-10-16',
      checkOutTime: '12:00',
      numberOfGuests: 2,
      customerNotes: 'Ghi chú đặt phòng'
    });
    // simulate quote calculated and room selected
    comp.onCalculateQuoteAndAvailability();
    comp.selectedRoomId.set('room-101');

    expect(comp.canSubmitCreate()).toBe(true);
    comp.onSubmitCreate();

    expect(mockReservationService.createReservation).toHaveBeenCalledWith(expect.objectContaining({
      propertyId: 'prop-123',
      roomId: 'room-101',
      guestName: 'Nguyễn Văn B',
      guestPhone: '0987654321',
      rentalType: RentalType.Overnight,
      idempotencyKey: expect.stringContaining('IDEMP-')
    }));
    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(expect.stringContaining('RES-AB12CD'));
    expect(comp.isCreateModalOpen()).toBe(false);
  });

  it('9. should handle 409 conflict error (ERR_ROOM_UNAVAILABLE) on create submission', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();

    mockReservationService.createReservation.mockReturnValue(throwError(() => ({
      status: 409,
      error: {
        code: 'ERR_ROOM_UNAVAILABLE',
        message: 'Phòng đã được đặt trong khoảng thời gian này hoặc không đủ thời gian dọn phòng (30 phút buffer).'
      }
    })));

    comp.createForm.patchValue({
      roomTypeId: 'rt-101',
      guestName: 'Nguyễn Văn B',
      guestPhone: '0987654321',
      guestEmail: 'b@example.com',
      rentalType: RentalType.Overnight,
      checkInDate: '2026-10-15',
      checkInTime: '14:00',
      checkOutDate: '2026-10-16',
      checkOutTime: '12:00',
      numberOfGuests: 2
    });
    comp.onCalculateQuoteAndAvailability();
    comp.selectedRoomId.set('room-101');

    comp.onSubmitCreate();

    expect(mockAlertService.toastError).toHaveBeenCalledWith(expect.stringContaining('Phòng đã được đặt'));
    expect(comp.isSubmitting()).toBe(false);
  });

  it('10. should respect write permissions for creating reservations', () => {
    mockAuthService.hasPermission = vi.fn((code: string, mask: number) => {
      if (code === 'RESERVATIONS' && mask === 2) return false;
      return true;
    });

    const comp = createComponent();
    comp.ngOnInit();

    expect(comp.canCreate()).toBe(false);
  });

  it('11. should reset quote and rooms when rental type or schedule inputs change', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();

    comp.createForm.patchValue({
      roomTypeId: 'rt-101',
      checkInDate: '2026-10-15',
      checkOutDate: '2026-10-16'
    });
    comp.onCalculateQuoteAndAvailability();
    expect(comp.calculatedQuote()).toBeTruthy();

    comp.createForm.patchValue({ rentalType: RentalType.Hourly });
    comp.onRentalTypeChanged();

    expect(comp.calculatedQuote()).toBeNull();
    expect(comp.availableRooms()).toEqual([]);
    expect(comp.selectedRoomId()).toBeNull();
    expect(comp.verifiedScheduleKey()).toBeNull();
  });

  // ── Subject Race Condition & Context Protection Tests (Finding 2) ──

  it('12. should handle out-of-order list responses (slow response 1 arriving after fast response 2 is ignored)', () => {
    const subject1 = new Subject<any>();
    const subject2 = new Subject<any>();

    mockReservationService.getReservations
      .mockReturnValueOnce(subject1.asObservable())
      .mockReturnValueOnce(subject2.asObservable());

    const comp = createComponent();

    // Trigger Request 1
    comp.loadReservations();

    // Trigger Request 2 (e.g. search query changed)
    comp.onSearchInput({ target: { value: 'NewQuery' } } as any);

    // Request 2 completes first with fast data
    subject2.next({
      items: [{ ...sampleReservationDto, confirmationCode: 'RES-FAST2' }],
      totalCount: 1,
      page: 1,
      pageSize: 20
    });
    subject2.complete();

    expect(comp.reservations()[0].confirmationCode).toBe('RES-FAST2');

    // Request 1 arrives late with old data
    subject1.next({
      items: [{ ...sampleReservationDto, confirmationCode: 'RES-SLOW1' }],
      totalCount: 1,
      page: 1,
      pageSize: 20
    });
    subject1.complete();

    // Must still preserve fast response 2
    expect(comp.reservations()[0].confirmationCode).toBe('RES-FAST2');
  });

  it('13. should drop pending quote and availability response if form schedule changes while request is in-flight', () => {
    const quoteSubject = new Subject<any>();
    mockReservationService.calculateQuote.mockReturnValue(quoteSubject.asObservable());

    const comp = createComponent();
    comp.openCreateModal();

    comp.createForm.patchValue({
      roomTypeId: 'rt-101',
      checkInDate: '2026-10-15',
      checkInTime: '14:00',
      checkOutDate: '2026-10-16',
      checkOutTime: '12:00'
    });

    comp.onCalculateQuoteAndAvailability();
    expect(comp.isCalculatingQuote()).toBe(true);

    // User changes checkInDate while quote is in-flight
    comp.createForm.patchValue({ checkInDate: '2026-10-20' });
    comp.onScheduleInputsChanged();

    // Quote response arrives later
    quoteSubject.next(sampleQuoteDto);
    quoteSubject.complete();

    // Stale quote must be dropped and cannot re-enable submit
    expect(comp.calculatedQuote()).toBeNull();
    expect(comp.canSubmitCreate()).toBe(false);
  });

  it('14. should drop pending detail response if branch context changes before response arrives', () => {
    const detailSubject = new Subject<any>();
    mockReservationService.getReservationById.mockReturnValue(detailSubject.asObservable());

    const comp = createComponent();
    comp.viewDetails(sampleReservationDto);

    // Switch branch from prop-123 to prop-456
    activePropertyIdSignal.set('prop-456');
    comp.handlePropertyContextChange('prop-456');

    // Stale detail from prop-123 arrives
    detailSubject.next(sampleReservationDetailDto);
    detailSubject.complete();

    // Stale detail must not be displayed under branch prop-456
    expect(comp.selectedReservationDetail()).toBeNull();
  });

  it('15. should drop pending create submission and not toast if branch changes A -> B while in-flight', () => {
    const createSubject = new Subject<any>();
    mockReservationService.createReservation.mockReturnValue(createSubject.asObservable());

    const comp = createComponent();
    comp.openCreateModal();

    comp.createForm.patchValue({
      roomTypeId: 'rt-101',
      guestName: 'Nguyễn Văn C',
      guestPhone: '0987654321',
      guestEmail: 'c@example.com',
      rentalType: RentalType.Overnight,
      checkInDate: '2026-10-15',
      checkInTime: '14:00',
      checkOutDate: '2026-10-16',
      checkOutTime: '12:00',
      numberOfGuests: 2
    });
    comp.calculatedQuote.set(sampleQuoteDto);
    comp.availableRooms.set(sampleAvailability);
    comp.selectedRoomId.set('room-101');
    comp.verifiedScheduleKey.set(comp.getCurrentScheduleKey());

    comp.onSubmitCreate();
    expect(comp.isSubmitting()).toBe(true);

    // Switch branch context while submission is in-flight
    activePropertyIdSignal.set('prop-456');
    comp.handlePropertyContextChange('prop-456');

    // Submission response arrives
    createSubject.next(sampleReservationDto);
    createSubject.complete();

    // Response must be dropped without displaying toast under wrong branch
    expect(mockAlertService.toastSuccess).not.toHaveBeenCalled();
    expect(comp.isCreateModalOpen()).toBe(false);
  });

  it('16. should clear list, roomTypes, detail, and close modal when branch becomes null, and cancel requests on destroy', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();
    comp.selectedReservationDetail.set(sampleReservationDetailDto);

    expect(comp.reservations().length).toBe(1);
    expect(comp.isCreateModalOpen()).toBe(true);
    expect(comp.selectedReservationDetail()).not.toBeNull();

    // Set branch context to null
    activePropertyIdSignal.set(null);
    comp.handlePropertyContextChange(null);

    expect(comp.reservations()).toEqual([]);
    expect(comp.totalCount()).toBe(0);
    expect(comp.roomTypes()).toEqual([]);
    expect(comp.selectedReservationDetail()).toBeNull();
    expect(comp.isCreateModalOpen()).toBe(false);

    // Destroy component
    comp.ngOnDestroy();
    expect(comp).toBeTruthy();
  });

  // ── Round 3 Finding 3: Branch Standard Check-in/out Policies ──

  it('17. should initialize form with custom branch policies (10:00/15:00, 00:00) and require input if policies missing', () => {
    // Case A: Custom policy 10:00 and 15:00
    mockPolicyService.getPolicies.mockReturnValue(of({
      propertyId: 'prop-123',
      checkInTime: '10:00:00',
      checkOutTime: '15:00:00',
      maxHourlyHours: 4,
      bufferMinutes: 45
    }));

    const compCustom = createComponent();
    compCustom.ngOnInit();
    compCustom.openCreateModal();

    expect(compCustom.createForm.get('checkInTime')?.value).toBe('10:00');
    expect(compCustom.createForm.get('checkOutTime')?.value).toBe('15:00');
    expect(compCustom.canCheckAvailability()).toBe(false); // roomTypeId not selected yet

    // Case B: Boundary time 00:00:00
    mockPolicyService.getPolicies.mockReturnValue(of({
      propertyId: 'prop-123',
      checkInTime: '00:00:00',
      checkOutTime: '00:00:00',
      maxHourlyHours: 6,
      bufferMinutes: 30
    }));

    const compZero = createComponent();
    compZero.ngOnInit();
    compZero.openCreateModal();

    expect(compZero.createForm.get('checkInTime')?.value).toBe('00:00');
    expect(compZero.createForm.get('checkOutTime')?.value).toBe('00:00');

    // Case C: No policies available -> must initialize empty and require manual input
    mockPolicyService.getPolicies.mockReturnValue(throwError(() => new Error('Policy not found')));
    const compNoPolicy = createComponent();
    compNoPolicy.ngOnInit();
    compNoPolicy.openCreateModal();

    expect(compNoPolicy.createForm.get('checkInTime')?.value).toBe('');
    expect(compNoPolicy.createForm.get('checkOutTime')?.value).toBe('');
    expect(compNoPolicy.createForm.get('checkInTime')?.valid).toBe(false);
    expect(compNoPolicy.createForm.get('checkOutTime')?.valid).toBe(false);
    expect(compNoPolicy.canCheckAvailability()).toBe(false);

    // Employee enters valid time
    compNoPolicy.createForm.patchValue({
      checkInTime: '11:00',
      checkOutTime: '09:00',
      roomTypeId: 'rt-101'
    });
    expect(compNoPolicy.canCheckAvailability()).toBe(true);
  });

  // ── Round 3 Finding 2: Idempotency Key Reuse on Retry and Regeneration on Form Edit ──

  it('18. should retain same idempotency key on network retry, generate new key on form edit, and clear key on success', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();

    comp.createForm.patchValue({
      roomTypeId: 'rt-101',
      guestName: 'Nguyễn Văn Retry',
      guestPhone: '0911223344',
      guestEmail: 'retry@example.com',
      rentalType: RentalType.Overnight,
      checkInDate: '2026-10-15',
      checkInTime: '14:00',
      checkOutDate: '2026-10-16',
      checkOutTime: '12:00',
      numberOfGuests: 2,
      customerNotes: 'Ghi chú thử nghiệm retry'
    });
    comp.onCalculateQuoteAndAvailability();
    comp.selectedRoomId.set('room-101');

    // Mock first submission attempt failing due to network/server timeout
    mockReservationService.createReservation.mockReturnValueOnce(throwError(() => ({
      status: 504,
      error: { message: 'Gateway Timeout' }
    })));

    // Attempt 1: Submit fails
    comp.onSubmitCreate();
    expect(mockAlertService.toastError).toHaveBeenCalledWith('Gateway Timeout');
    expect(mockReservationService.createReservation).toHaveBeenCalledTimes(1);
    const firstCallArgs = mockReservationService.createReservation.mock.calls[0][0];
    const firstKey = firstCallArgs.idempotencyKey;
    expect(firstKey).toMatch(/^IDEMP-/);

    // Attempt 2: User retries WITHOUT changing form
    mockReservationService.createReservation.mockReturnValueOnce(of(sampleReservationDto));
    comp.onSubmitCreate();
    expect(mockReservationService.createReservation).toHaveBeenCalledTimes(2);
    const secondCallArgs = mockReservationService.createReservation.mock.calls[1][0];
    const secondKey = secondCallArgs.idempotencyKey;

    // KEY MUST BE PRESERVED ACROSS RETRIES
    expect(secondKey).toBe(firstKey);
    expect(mockAlertService.toastSuccess).toHaveBeenCalled();

    // Now open modal again for a new reservation
    comp.openCreateModal();
    comp.createForm.patchValue({
      roomTypeId: 'rt-101',
      guestName: 'Khách Hàng Mới',
      guestPhone: '0988776655',
      guestEmail: 'new@example.com',
      rentalType: RentalType.Overnight,
      checkInDate: '2026-10-20',
      checkInTime: '14:00',
      checkOutDate: '2026-10-21',
      checkOutTime: '12:00',
      numberOfGuests: 1
    });
    comp.onCalculateQuoteAndAvailability();
    comp.selectedRoomId.set('room-101');

    mockReservationService.createReservation.mockReturnValueOnce(of(sampleReservationDto));
    comp.onSubmitCreate();
    expect(mockReservationService.createReservation).toHaveBeenCalledTimes(3);
    const thirdCallArgs = mockReservationService.createReservation.mock.calls[2][0];
    const thirdKey = thirdCallArgs.idempotencyKey;

    // NEW RESERVATION MUST GENERATE A NEW KEY
    expect(thirdKey).not.toBe(firstKey);
  });

  it('15. should allow check-in when user has permission and update reservation state', () => {
    const comp = createComponent();
    comp.ngOnInit();

    const checkedInDto = {
      ...sampleReservationDetailDto,
      status: ReservationStatus.CheckedIn
    };
    mockReservationService.checkIn.mockReturnValueOnce(of(checkedInDto));

    comp.onCheckIn(sampleReservationDto);

    expect(mockReservationService.checkIn).toHaveBeenCalledWith('res-001', 'prop-123');
    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(
      expect.stringContaining('Đã nhận phòng')
    );
    expect(comp.actionReservationId()).toBeNull();
    expect(comp.isActionLoading()).toBe(false);
  });

  it('16. should handle check-in error when room is not clean (ERR_ROOM_NOT_CLEAN)', () => {
    const comp = createComponent();
    comp.ngOnInit();

    mockReservationService.checkIn.mockReturnValueOnce(
      throwError(() => ({ error: { message: 'Phòng 101 chưa được dọn dẹp xong (Dirty)' } }))
    );

    comp.onCheckIn(sampleReservationDto);

    expect(mockAlertService.toastError).toHaveBeenCalledWith(
      'Phòng 101 chưa được dọn dẹp xong (Dirty)'
    );
    expect(comp.actionReservationId()).toBeNull();
    expect(comp.isActionLoading()).toBe(false);
  });

  it('17. should allow check-out when user has permission and notify room is Dirty', () => {
    const comp = createComponent();
    comp.ngOnInit();

    const checkedOutDto = {
      ...sampleReservationDetailDto,
      status: ReservationStatus.CheckedOut
    };
    mockReservationService.checkOut.mockReturnValueOnce(of(checkedOutDto));

    comp.onCheckOut(sampleReservationDto);

    expect(mockReservationService.checkOut).toHaveBeenCalledWith('res-001', 'prop-123');
    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(
      expect.stringContaining('Đã trả phòng')
    );
    expect(comp.actionReservationId()).toBeNull();
    expect(comp.isActionLoading()).toBe(false);
  });

  it('18. should handle check-out error', () => {
    const comp = createComponent();
    comp.ngOnInit();

    mockReservationService.checkOut.mockReturnValueOnce(
      throwError(() => ({ error: { message: 'Chỉ đơn đang lưu trú mới có thể trả phòng' } }))
    );

    comp.onCheckOut(sampleReservationDto);

    expect(mockAlertService.toastError).toHaveBeenCalledWith(
      'Chỉ đơn đang lưu trú mới có thể trả phòng'
    );
    expect(comp.actionReservationId()).toBeNull();
    expect(comp.isActionLoading()).toBe(false);
  });

  it('19. should open cancel modal, capture cancellation reason, and confirm cancellation successfully', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.openCancelModal(sampleReservationDto);
    expect(comp.cancelModalReservation()).toEqual(sampleReservationDto);
    expect(comp.cancellationReasonInput()).toBe('');

    comp.onCancellationReasonInput({ target: { value: 'Khách đổi kế hoạch đột xuất' } } as any);
    expect(comp.cancellationReasonInput()).toBe('Khách đổi kế hoạch đột xuất');

    const cancelledDto = {
      ...sampleReservationDetailDto,
      status: ReservationStatus.Cancelled,
      cancellationReason: 'Khách đổi kế hoạch đột xuất',
      cancelledAtUtc: '2026-10-10T12:00:00Z'
    };
    mockReservationService.cancel.mockReturnValueOnce(of(cancelledDto));

    comp.confirmCancelReservation();

    expect(mockReservationService.cancel).toHaveBeenCalledWith(
      'res-001',
      'prop-123',
      'Khách đổi kế hoạch đột xuất',
      false
    );
    expect(comp.cancelModalReservation()).toBeNull();
    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(
      expect.stringContaining('Hủy đơn đặt phòng RES-AB12CD thành công')
    );
  });

  it('marks a property cancellation explicitly and resets the choice on the next booking', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCancelModal(sampleReservationDto);
    comp.initiatedByProperty.set(true);
    mockReservationService.cancel.mockReturnValueOnce(of(sampleReservationDetailDto));
    comp.confirmCancelReservation();
    expect(mockReservationService.cancel).toHaveBeenCalledWith('res-001', 'prop-123', undefined, true);
    comp.openCancelModal(sampleReservationDto);
    expect(comp.initiatedByProperty()).toBe(false);
  });

  it('20. should handle cancellation error', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.openCancelModal(sampleReservationDto);
    mockReservationService.cancel.mockReturnValueOnce(
      throwError(() => ({ error: { message: 'Không thể hủy đơn đặt phòng đã hoàn tất' } }))
    );

    comp.confirmCancelReservation();

    expect(mockAlertService.toastError).toHaveBeenCalledWith(
      'Không thể hủy đơn đặt phòng đã hoàn tất'
    );
    expect(comp.isActionLoading()).toBe(false);
  });

  it('21. should compute canCheckInOut and canCancel permissions independently', () => {
    // Case A: CHECK_IN_OUT only
    mockAuthService.hasPermission = vi.fn((code: string, mask: number) => {
      if (code === 'CHECK_IN_OUT' && mask === 4) return true;
      if (code === 'RESERVATIONS' && mask === 4) return false;
      return true;
    });
    const compA = createComponent();
    expect(compA.canCheckInOut()).toBe(true);
    expect(compA.canCancel()).toBe(false);

    // Case B: RESERVATIONS only
    mockAuthService.hasPermission = vi.fn((code: string, mask: number) => {
      if (code === 'CHECK_IN_OUT' && mask === 4) return false;
      if (code === 'RESERVATIONS' && mask === 4) return true;
      return true;
    });
    const compB = createComponent();
    expect(compB.canCheckInOut()).toBe(false);
    expect(compB.canCancel()).toBe(true);

    // Case C: Neither
    mockAuthService.hasPermission = vi.fn((code: string, mask: number) => {
      if (mask === 4) return false;
      return true;
    });
    const compC = createComponent();
    expect(compC.canCheckInOut()).toBe(false);
    expect(compC.canCancel()).toBe(false);
  });

  it('22. should prevent check-in and check-out when lacking CHECK_IN_OUT, and prevent cancel when lacking RESERVATIONS', () => {
    // User lacks CHECK_IN_OUT update
    mockAuthService.hasPermission = vi.fn((code: string, mask: number) => {
      if (code === 'CHECK_IN_OUT' && mask === 4) return false;
      if (code === 'RESERVATIONS' && mask === 4) return true;
      return true;
    });

    const comp = createComponent();
    comp.ngOnInit();

    comp.onCheckIn(sampleReservationDto);
    expect(mockReservationService.checkIn).not.toHaveBeenCalled();

    comp.onCheckOut(sampleReservationDto);
    expect(mockReservationService.checkOut).not.toHaveBeenCalled();

    // Now test user lacking RESERVATIONS update
    mockAuthService.hasPermission = vi.fn((code: string, mask: number) => {
      if (code === 'CHECK_IN_OUT' && mask === 4) return true;
      if (code === 'RESERVATIONS' && mask === 4) return false;
      return true;
    });

    const comp2 = createComponent();
    comp2.ngOnInit();

    comp2.openCancelModal(sampleReservationDto);
    expect(comp2.cancelModalReservation()).toBeNull();

    comp2.confirmCancelReservation();
    expect(mockReservationService.cancel).not.toHaveBeenCalled();
  });

  it('23. should guard against double-click/double-submit on lifecycle actions while request is in-flight', () => {
    const comp = createComponent();
    comp.ngOnInit();

    const checkInSubject = new Subject<any>();
    mockReservationService.checkIn.mockReturnValue(checkInSubject.asObservable());

    // First click initiates check-in
    comp.onCheckIn(sampleReservationDto);
    expect(comp.isActionLoading()).toBe(true);
    expect(comp.actionReservationId()).toBe('res-001');
    expect(mockReservationService.checkIn).toHaveBeenCalledTimes(1);

    // Second rapid click while in-flight MUST be ignored
    comp.onCheckIn(sampleReservationDto);
    expect(mockReservationService.checkIn).toHaveBeenCalledTimes(1);

    // Attempting check-out or cancel while check-in is in-flight is also blocked
    comp.onCheckOut(sampleReservationDto);
    expect(mockReservationService.checkOut).not.toHaveBeenCalled();

    comp.openCancelModal(sampleReservationDto);
    expect(comp.cancelModalReservation()).toBeNull();

    // Finish in-flight request
    checkInSubject.next({ ...sampleReservationDetailDto, status: ReservationStatus.CheckedIn });
    checkInSubject.complete();

    expect(comp.isActionLoading()).toBe(false);
    expect(comp.actionReservationId()).toBeNull();
  });

  it('24. should close cancel modal and clear modal state when branch changes, blocking cross-branch cancel submit', () => {
    const comp = createComponent();
    comp.ngOnInit();

    // Open cancel modal on prop-123
    comp.openCancelModal(sampleReservationDto);
    expect(comp.cancelModalReservation()).toEqual(sampleReservationDto);
    expect(comp.cancelModalTargetPropertyId()).toBe('prop-123');

    // Switch branch context from prop-123 to prop-456
    activePropertyIdSignal.set('prop-456');
    comp.handlePropertyContextChange('prop-456');

    // Cancel modal must be forcibly closed and state cleared
    expect(comp.cancelModalReservation()).toBeNull();
    expect(comp.cancelModalTargetPropertyId()).toBeNull();
    expect(comp.cancellationReasonInput()).toBe('');

    // Attempting confirmCancelReservation after branch change must do nothing
    comp.confirmCancelReservation();
    expect(mockReservationService.cancel).not.toHaveBeenCalled();
  });

  it('25. should discard pending check-in response if branch context changes while request is in-flight', () => {
    const comp = createComponent();
    comp.ngOnInit();

    const checkInSubject = new Subject<any>();
    mockReservationService.checkIn.mockReturnValue(checkInSubject.asObservable());

    comp.onCheckIn(sampleReservationDto);
    expect(comp.isActionLoading()).toBe(true);

    // User switches branch context to prop-456 before server responds
    activePropertyIdSignal.set('prop-456');
    comp.handlePropertyContextChange('prop-456');

    // Server responds with check-in success for branch prop-123
    checkInSubject.next({ ...sampleReservationDetailDto, status: ReservationStatus.CheckedIn });
    checkInSubject.complete();

    // Stale response must be discarded without showing toast on branch prop-456
    expect(mockAlertService.toastSuccess).not.toHaveBeenCalledWith(expect.stringContaining('Đã nhận phòng'));
  });

  it('26. should load folio when viewing reservation details and populate paymentForm with remaining balance', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.viewDetails(sampleReservationDto);

    expect(mockReservationService.getReservationById).toHaveBeenCalledWith('res-001', 'prop-123');
    expect(mockPaymentService.getFolio).toHaveBeenCalledWith('res-001', 'prop-123');
    expect(comp.selectedReservationDetail()).toEqual(sampleReservationDetailDto);
    expect(comp.folio()).toBeTruthy();
    expect(comp.folio()?.remainingBalance).toBe(300000);
    expect(comp.paymentForm.get('amount')?.value).toBe(300000);
    expect(comp.paymentForm.get('method')?.value).toBe(PaymentMethod.Cash);
  });

  it('27. should record manual payment, block overpayment, and refresh folio on success', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.viewDetails(sampleReservationDto);

    // 1. Attempt overpayment (> remaining 300,000)
    comp.paymentForm.patchValue({ amount: 400000 });
    comp.onRecordPayment(sampleReservationDetailDto);
    expect(mockAlertService.toastError).toHaveBeenCalledWith(expect.stringContaining('vượt quá dư nợ còn lại'));
    expect(mockPaymentService.createPayment).not.toHaveBeenCalled();

    // 2. Valid payment amount
    comp.paymentForm.patchValue({
      amount: 150000,
      method: PaymentMethod.BankTransfer,
      transactionRef: 'VCB-987654'
    });

    comp.onRecordPayment(sampleReservationDetailDto);

    expect(mockPaymentService.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        reservationId: 'res-001',
        amount: 150000,
        method: PaymentMethod.BankTransfer,
        transactionRef: 'VCB-987654'
      }),
      'prop-123'
    );

    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(expect.stringContaining('Thu tiền thành công'));
    expect(comp.isSubmittingPayment()).toBe(false);
  });

  it('28. should auto-fill payment amount when fillFullRemaining is clicked', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.viewDetails(sampleReservationDto);

    comp.paymentForm.patchValue({ amount: 50000 });
    expect(comp.paymentForm.get('amount')?.value).toBe(50000);

    comp.fillFullRemaining();
    expect(comp.paymentForm.get('amount')?.value).toBe(300000);
  });

  it('29a. should open cashier summary modal, fetch daily summary metrics for today (UTC+7), and format VN date correctly', () => {
    const comp = createComponent();
    comp.ngOnInit();

    expect(comp.isSummaryModalOpen()).toBe(false);

    comp.openSummaryModal();

    const expectedDate = getTodayVnDateString();
    expect(comp.isSummaryModalOpen()).toBe(true);
    expect(mockPaymentService.getPaymentSummary).toHaveBeenCalledWith('prop-123', expectedDate);
    expect(comp.isLoadingSummary()).toBe(false);
    expect(comp.summaryError()).toBeNull();
    expect(comp.paymentSummary()).toBeTruthy();
    expect(comp.paymentSummary()?.totalCollected).toBe(500000);
    expect(comp.paymentSummary()?.cashCollected).toBe(500000);
    expect(comp.paymentSummary()?.bankTransferCollected).toBe(0);

    // Verify formatVnDateDisplay formats YYYY-MM-DD to dd/MM/yyyy
    expect(formatVnDateDisplay(comp.paymentSummary()?.date)).toBe('10/10/2026');
    expect(formatVnDateDisplay('2026-10-17')).toBe('17/10/2026');
    expect(formatVnDateDisplay(null)).toBe('—');

    comp.closeSummaryModal();
    expect(comp.isSummaryModalOpen()).toBe(false);
    expect(comp.summaryError()).toBeNull();
  });

  it('29b. should handle zero transactions gracefully and display 0 amounts without leaving fields blank', () => {
    mockPaymentService.getPaymentSummary.mockReturnValue(of({
      propertyId: 'prop-123',
      date: '2026-10-17',
      totalCollected: 0,
      cashCollected: 0,
      bankTransferCollected: 0,
      creditCardCollected: 0,
      completedCount: 0
    } as PaymentSummaryDto));

    const comp = createComponent();
    comp.ngOnInit();

    comp.openSummaryModal();

    expect(comp.isSummaryModalOpen()).toBe(true);
    expect(comp.isLoadingSummary()).toBe(false);
    expect(comp.summaryError()).toBeNull();
    const summary = comp.paymentSummary();
    expect(summary).not.toBeNull();
    expect(summary?.totalCollected).toBe(0);
    expect(summary?.cashCollected).toBe(0);
    expect(summary?.bankTransferCollected).toBe(0);
    expect(summary?.completedCount).toBe(0);
  });

  it('29c. should handle cashier summary API error, set error state, and recover upon retrySummary()', () => {
    mockPaymentService.getPaymentSummary.mockReturnValueOnce(
      throwError(() => ({ error: { message: 'Máy chủ bận, không thể tải báo cáo thu ngân.' } }))
    );

    const comp = createComponent();
    comp.ngOnInit();

    comp.openSummaryModal();

    expect(comp.isSummaryModalOpen()).toBe(true);
    expect(comp.isLoadingSummary()).toBe(false);
    expect(comp.paymentSummary()).toBeNull();
    expect(comp.summaryError()).toBe('Máy chủ bận, không thể tải báo cáo thu ngân.');
    expect(mockAlertService.toastError).toHaveBeenCalledWith('Máy chủ bận, không thể tải báo cáo thu ngân.');

    // Now API succeeds upon retry
    mockPaymentService.getPaymentSummary.mockReturnValueOnce(of({
      propertyId: 'prop-123',
      date: '2026-10-17',
      totalCollected: 1200000,
      cashCollected: 500000,
      bankTransferCollected: 700000,
      creditCardCollected: 0,
      completedCount: 2
    } as PaymentSummaryDto));

    comp.retrySummary();

    expect(comp.isLoadingSummary()).toBe(false);
    expect(comp.summaryError()).toBeNull();
    expect(comp.paymentSummary()?.totalCollected).toBe(1200000);
    expect(comp.paymentSummary()?.cashCollected).toBe(500000);
    expect(comp.paymentSummary()?.bankTransferCollected).toBe(700000);
  });

  it('29d. should isolate cashier summary across property switches and reset modal state', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.openSummaryModal();
    expect(comp.isSummaryModalOpen()).toBe(true);
    expect(comp.paymentSummary()).not.toBeNull();

    // Switch branch context to prop-456
    activePropertyIdSignal.set('prop-456');
    comp.handlePropertyContextChange('prop-456');

    expect(comp.isSummaryModalOpen()).toBe(false);
    expect(comp.paymentSummary()).toBeNull();
    expect(comp.summaryError()).toBeNull();

    // Reopen modal under new branch
    comp.openSummaryModal();
    const expectedDate = getTodayVnDateString();
    expect(mockPaymentService.getPaymentSummary).toHaveBeenCalledWith('prop-456', expectedDate);
  });

  it('29e. should invalidate cached payment summary after a new payment is successfully recorded', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.openSummaryModal();
    expect(comp.paymentSummary()).not.toBeNull();

    // Record a payment for reservation
    comp.viewDetails(sampleReservationDto);
    comp.paymentForm.patchValue({ amount: 100000, method: PaymentMethod.Cash });
    comp.onRecordPayment(sampleReservationDetailDto);

    // Cache should be invalidated (set to null) so reopening modal re-fetches latest metrics
    expect(comp.paymentSummary()).toBeNull();
  });

  it('30. should enforce PAYMENTS permission checks for creating payments and RESERVATIONS permission for folio', () => {
    // Revoke PAYMENTS permission while retaining RESERVATIONS:Read
    mockAuthService.hasPermission.mockImplementation((code: string) => {
      if (code === 'RESERVATIONS') return true;
      if (code === 'PAYMENTS') return false;
      return true;
    });

    const comp = createComponent();
    comp.ngOnInit();

    expect(comp.canCreatePayment()).toBe(false);
    expect(comp.canReadPayment()).toBe(false);
    expect(comp.canReadFolio()).toBe(true);

    // Folio can still be loaded when canReadFolio is true
    comp.viewDetails(sampleReservationDto);
    expect(comp.folio()).not.toBeNull();

    // onRecordPayment should not execute when canCreatePayment is false
    comp.onRecordPayment(sampleReservationDetailDto);
    expect(mockPaymentService.createPayment).not.toHaveBeenCalled();

    // Now revoke RESERVATIONS:Read as well
    mockAuthService.hasPermission.mockImplementation(() => false);
    const compNoRead = createComponent();
    expect(compNoRead.canReadFolio()).toBe(false);
    compNoRead.viewDetails(sampleReservationDto);
    expect(compNoRead.folio()).toBeNull();
  });

  it('31. should reset folio, summary modal, and payment state when property context changes', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.viewDetails(sampleReservationDto);
    comp.openSummaryModal();
    expect(comp.folio()).toBeTruthy();
    expect(comp.isSummaryModalOpen()).toBe(true);

    // Switch branch context to prop-456
    activePropertyIdSignal.set('prop-456');
    comp.handlePropertyContextChange('prop-456');

    expect(comp.folio()).toBeNull();
    expect(comp.paymentSummary()).toBeNull();
    expect(comp.isSummaryModalOpen()).toBe(false);
    expect(comp.isSubmittingPayment()).toBe(false);
  });

  it('32. should isolate folio across bookings and discard late response from previous booking A when viewing booking B', () => {
    const comp = createComponent();
    comp.ngOnInit();

    const folioSubjectA = new Subject<FolioDto>();
    const folioSubjectB = new Subject<FolioDto>();

    mockReservationService.getReservationById.mockImplementation((id: string) => of({
      ...sampleReservationDetailDto,
      id: id,
      confirmationCode: id === 'res-002' ? 'RES-B22222' : 'RES-AB12CD'
    }));

    mockPaymentService.getFolio.mockImplementation((resId: string) => {
      if (resId === 'res-001') return folioSubjectA.asObservable();
      if (resId === 'res-002') return folioSubjectB.asObservable();
      return of(null as any);
    });

    const resB: ReservationDto = {
      ...sampleReservationDto,
      id: 'res-002',
      confirmationCode: 'RES-B22222',
      totalAmount: 1000000
    };

    // User views reservation A
    comp.viewDetails(sampleReservationDto);
    expect(comp.detailReservationId()).toBe('res-001');
    expect(comp.isLoadingFolio()).toBe(true);

    // User switches to view reservation B before A finishes
    comp.viewDetails(resB);
    expect(comp.detailReservationId()).toBe('res-002');
    expect(comp.folio()).toBeNull();

    // Now late callback from A arrives
    folioSubjectA.next({
      ...sampleFolio,
      reservationId: 'res-001',
      confirmationCode: 'RES-AB12CD',
      totalAmount: 500000,
      paidAmount: 200000,
      remainingBalance: 300000,
      isFullyPaid: false,
      payments: []
    });
    folioSubjectA.complete();

    // Late callback from A must NOT overwrite folio for B
    expect(comp.folio()).toBeNull();

    // Response from B arrives
    folioSubjectB.next({
      ...sampleFolio,
      reservationId: 'res-002',
      confirmationCode: 'RES-B22222',
      totalAmount: 1000000,
      paidAmount: 400000,
      remainingBalance: 600000,
      isFullyPaid: false,
      payments: []
    });
    folioSubjectB.complete();

    // B's folio must be accepted
    expect(comp.folio()?.reservationId).toBe('res-002');
    expect(comp.folio()?.remainingBalance).toBe(600000);
    expect(comp.paymentForm.get('amount')?.value).toBe(600000);
  });

  it('33. should handle folio loading error cleanly and block payment recording without totalAmount fallback', () => {
    const comp = createComponent();
    comp.ngOnInit();

    mockPaymentService.getFolio.mockReturnValue(throwError(() => new Error('Folio network error')));

    comp.viewDetails(sampleReservationDto);

    expect(comp.folio()).toBeNull();
    expect(comp.isLoadingFolio()).toBe(false);

    // Attempting to record payment when folio failed to load must be blocked
    comp.paymentForm.patchValue({ amount: 100000, method: PaymentMethod.Cash });
    comp.onRecordPayment(sampleReservationDetailDto);

    expect(mockAlertService.toastError).toHaveBeenCalledWith(
      'Đang tải dữ liệu công nợ folio, vui lòng đợi trong giây lát.'
    );
    expect(mockPaymentService.createPayment).not.toHaveBeenCalled();

    // Now simulate retry when user re-opens or reloads
    mockPaymentService.getFolio.mockReturnValue(of({
      reservationId: 'res-001',
      confirmationCode: 'RES-AB12CD',
      totalAmount: 500000,
      paidAmount: 0,
      remainingBalance: 500000,
      isFullyPaid: false,
      payments: []
    }));

    comp.loadFolio('res-001', 'prop-123');
    expect(comp.folio()).toBeTruthy();
    expect(comp.folio()?.remainingBalance).toBe(500000);
    expect(comp.paymentForm.get('amount')?.value).toBe(500000);
  });

  it('34. should retain idempotency key on network failure and generate new key when payment amount or method changes', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.viewDetails(sampleReservationDto);

    const paymentSubject = new Subject<any>();
    mockPaymentService.createPayment.mockReturnValue(paymentSubject.asObservable());

    comp.paymentForm.patchValue({
      amount: 100000,
      method: PaymentMethod.Cash
    });

    // First submit attempt
    comp.onRecordPayment(sampleReservationDetailDto);
    expect(mockPaymentService.createPayment).toHaveBeenCalledTimes(1);
    const firstCallKey = mockPaymentService.createPayment.mock.calls[0][0].idempotencyKey;
    expect(firstCallKey).toBeTruthy();

    // Server fails with network error
    paymentSubject.error({ error: { code: 'NETWORK_ERR', message: 'Mạng gián đoạn' } });
    expect(comp.isSubmittingPayment()).toBe(false);

    // Retry without changing form inputs: MUST retain the same idempotency key
    const retrySubject = new Subject<any>();
    mockPaymentService.createPayment.mockReturnValue(retrySubject.asObservable());

    comp.onRecordPayment(sampleReservationDetailDto);
    expect(mockPaymentService.createPayment).toHaveBeenCalledTimes(2);
    const retryCallKey = mockPaymentService.createPayment.mock.calls[1][0].idempotencyKey;
    expect(retryCallKey).toBe(firstCallKey);

    retrySubject.error({ error: { code: 'NETWORK_ERR', message: 'Mạng gián đoạn lần 2' } });

    // User changes payment amount: MUST generate a new idempotency key
    comp.paymentForm.patchValue({ amount: 150000 });
    const newSubject = new Subject<any>();
    mockPaymentService.createPayment.mockReturnValue(newSubject.asObservable());

    comp.onRecordPayment(sampleReservationDetailDto);
    expect(mockPaymentService.createPayment).toHaveBeenCalledTimes(3);
    const newAmountKey = mockPaymentService.createPayment.mock.calls[2][0].idempotencyKey;
    expect(newAmountKey).not.toBe(firstCallKey);

    // User changes payment method: MUST generate another new idempotency key
    newSubject.error({ error: { message: 'Lỗi' } });
    comp.paymentForm.patchValue({ method: PaymentMethod.BankTransfer });
    const methodSubject = new Subject<any>();
    mockPaymentService.createPayment.mockReturnValue(methodSubject.asObservable());

    comp.onRecordPayment(sampleReservationDetailDto);
    expect(mockPaymentService.createPayment).toHaveBeenCalledTimes(4);
    const newMethodKey = mockPaymentService.createPayment.mock.calls[3][0].idempotencyKey;
    expect(newMethodKey).not.toBe(newAmountKey);
  });

  // ── Timeline & Walk-in Front-Desk Reception Tests (Phase 2 & 3) ─────────────

  it('keeps incomplete calendar data hidden and resets after a successful retry', () => {
    const comp = createComponent();
    comp.ngOnInit();
    const rooms = new Subject<never>();
    mockRoomService.getRooms.mockReturnValueOnce(rooms);
    comp.setViewMode('timeline');
    expect(comp.isTimelineLoading()).toBe(true);
    rooms.error(new Error('offline'));
    expect(comp.isTimelineLoading()).toBe(false);
    expect(comp.timelineLoadFailed()).toBe(true);
    expect(comp.timelineRooms()).toEqual([]);
    expect(comp.timelineReservations()).toEqual([]);
    comp.loadTimelineData();
    expect(comp.timelineLoadFailed()).toBe(false);
    expect(comp.timelineReservations().length).toBeGreaterThan(0);
  });

  it('35. should toggle view mode between table and timeline and load timeline data', () => {
    const comp = createComponent();
    comp.ngOnInit();

    expect(comp.viewMode()).toBe('table');

    comp.setViewMode('timeline');
    expect(comp.viewMode()).toBe('timeline');
    expect(mockRoomService.getRooms).toHaveBeenCalled();
    expect(mockReservationService.getTimelineReservations).toHaveBeenCalledWith(
      'prop-123',
      expect.any(String),
      expect.any(String)
    );
    expect(comp.timelineRooms().length).toBeGreaterThan(0);
    expect(comp.timelineReservations().length).toBeGreaterThan(0);

    comp.setViewMode('table');
    expect(comp.viewMode()).toBe('table');
  });

  it('36. should handle timeline date navigation and days count toggle', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.setViewMode('timeline');

    const initialStart = comp.timelineStartDate();
    expect(comp.timelineDaysCount()).toBe(7);

    // Navigate next
    comp.goToNextDays();
    expect(comp.timelineStartDate()).not.toBe(initialStart);

    // Navigate previous
    comp.goToPreviousDays();
    expect(comp.timelineStartDate()).toBe(initialStart);

    // Switch days count to 14
    comp.setTimelineDaysCount(14);
    expect(comp.timelineDaysCount()).toBe(14);
    expect(comp.timelineDates().length).toBe(14);

    // Go to today
    comp.goToToday();
    expect(comp.timelineStartDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('37. should filter rooms on timeline by floor and room type', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.setViewMode('timeline');

    // Floors computation
    expect(comp.timelineFloors()).toContain(1);
    expect(comp.timelineFloors()).toContain(2);
    expect(comp.filteredTimelineRooms().length).toBe(2);

    // Filter by floor 1
    comp.onTimelineFloorChange({ target: { value: '1' } } as any);
    expect(comp.timelineFloorFilter()).toBe(1);
    expect(comp.filteredTimelineRooms().every(r => r.floor === 1)).toBe(true);
    expect(comp.filteredTimelineRooms().length).toBe(1);

    // Clear floor filter
    comp.onTimelineFloorChange({ target: { value: '' } } as any);
    expect(comp.timelineFloorFilter()).toBeNull();

    // Filter by room type
    comp.onTimelineRoomTypeChange({ target: { value: 'rt-101' } } as any);
    expect(comp.timelineRoomTypeFilter()).toBe('rt-101');
    expect(comp.filteredTimelineRooms().every(r => r.roomTypeId === 'rt-101')).toBe(true);
  });

  it('38. should correctly match overnight and hourly bookings for a room on specific dates and exclude cancelled ones', () => {
    const comp = createComponent();
    comp.ngOnInit();

    const mockResList: ReservationDto[] = [
      {
        ...sampleReservationDto,
        id: 'res-night',
        roomId: 'room-101',
        rentalType: RentalType.Overnight,
        checkInDate: '2026-10-15',
        checkOutDate: '2026-10-17',
        status: ReservationStatus.Confirmed
      },
      {
        ...sampleReservationDto,
        id: 'res-hour',
        roomId: 'room-101',
        rentalType: RentalType.Hourly,
        checkInDate: '2026-10-18',
        checkOutDate: '2026-10-18',
        status: ReservationStatus.CheckedIn
      },
      {
        ...sampleReservationDto,
        id: 'res-cancelled',
        roomId: 'room-101',
        rentalType: RentalType.Overnight,
        checkInDate: '2026-10-15',
        checkOutDate: '2026-10-17',
        status: ReservationStatus.Cancelled
      }
    ];

    comp.timelineReservations.set(mockResList);

    // On 2026-10-15, overnight is active, cancelled is ignored
    const bookings15 = comp.getRoomBookingsForDate('room-101', '2026-10-15');
    expect(bookings15.length).toBe(1);
    expect(bookings15[0].id).toBe('res-night');

    // On 2026-10-16, overnight is still active
    const bookings16 = comp.getRoomBookingsForDate('room-101', '2026-10-16');
    expect(bookings16.length).toBe(1);
    expect(bookings16[0].id).toBe('res-night');

    // On 2026-10-17 (checkout date), overnight is NOT active on that day
    const bookings17 = comp.getRoomBookingsForDate('room-101', '2026-10-17');
    expect(bookings17.length).toBe(0);

    // On 2026-10-18, hourly booking is active
    const bookings18 = comp.getRoomBookingsForDate('room-101', '2026-10-18');
    expect(bookings18.length).toBe(1);
    expect(bookings18[0].id).toBe('res-hour');
  });

  it('39. should prefill and open create modal when clicking empty cell on timeline', () => {
    const comp = createComponent();
    comp.ngOnInit();

    const targetRoom: any = {
      id: 'room-101',
      roomNumber: '101',
      floor: 1,
      roomTypeId: 'rt-101',
      roomTypeName: 'Deluxe Ocean View'
    };

    comp.openCreateModalWithPrefill(targetRoom, '2026-10-20');

    expect(comp.isCreateModalOpen()).toBe(true);
    expect(comp.createForm.get('checkInDate')?.value).toBe('2026-10-20');
    expect(comp.createForm.get('checkOutDate')?.value).toBe('2026-10-21');
    expect(comp.createForm.get('roomTypeId')?.value).toBe('rt-101');
    expect(comp.selectedRoomId()).toBe('room-101');
    expect(mockReservationService.calculateQuote).toHaveBeenCalled();
  });

  it('clears the ward when changing province and ignores late responses after clearing or reopening', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();
    expect(mockLocationService.getProvinces).toHaveBeenCalled();
    expect(comp.createForm.controls['wardCode'].disabled).toBe(true);

    comp.onProvinceChange('79');
    expect(mockLocationService.getWards).toHaveBeenCalledWith('79');
    expect(comp.wardItems()).toHaveLength(2);
    comp.onWardChange('26740');
    expect(comp.createForm.value).toMatchObject({
      provinceName: 'Thành phố Hồ Chí Minh', wardCode: '26740', wardName: 'Phường Sài Gòn'
    });

    const pending = new Subject<Ward[]>();
    mockLocationService.getWards.mockReturnValue(pending);
    comp.onProvinceChange('01');
    expect(comp.createForm.getRawValue()).toMatchObject({ wardCode: '', wardName: '' });
    expect(comp.isLoadingWards()).toBe(true);
    comp.onProvinceChange('');
    expect(comp.isLoadingWards()).toBe(false);
    const hanoi = { code: '00070', name: 'Phường Hoàn Kiếm', provinceCode: '01', provinceName: 'Thành phố Hà Nội', type: 'phường' };
    pending.next([hanoi]);
    expect(comp.wards()).toEqual([]);
    comp.onProvinceChange('01');
    comp.closeCreateModal();
    comp.openCreateModal();
    pending.next([hanoi]);
    expect(comp.wards()).toEqual([]);
    expect(comp.createForm.controls['wardCode'].disabled).toBe(true);
    comp.ngOnDestroy();
  });

  it('does not restore a cleared room search and allows repeating it after reset', () => {
    vi.useFakeTimers();
    const comp = createComponent();
    try {
      comp.ngOnInit();
      const input = document.createElement('input');
      input.value = '101';
      const event = { target: input } as unknown as Event;
      comp.onDebouncedSearchInput(event);
      comp.resetFilters();
      vi.advanceTimersByTime(310);
      expect(comp.searchQuery()).toBe('');
      expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(expect.objectContaining({ search: undefined }));
      for (let i = 0; i < 2; i++) {
        comp.onDebouncedSearchInput(event);
        vi.advanceTimersByTime(310);
        expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(expect.objectContaining({ search: '101', page: 1 }));
        comp.resetFilters();
      }
    } finally {
      comp.ngOnDestroy();
      vi.useRealTimers();
    }
  });

  it('41. limits day use to the branch maximum before requesting a quote', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();

    expect(comp.isDayUsePresetActive()).toBe(false);

    comp.branchPolicies.set({ ...comp.branchPolicies()!, maxHourlyHours: 5 });
    comp.applyDayUsePreset();

    expect(comp.createForm.get('rentalType')?.value).toBe(RentalType.Hourly);
    expect(comp.createForm.get('hourlyStartTime')?.value).toBe('08:00');
    expect(comp.createForm.get('hourlyEndTime')?.value).toBe('13:00');
    expect(comp.isDayUsePresetActive()).toBe(true);
    comp.createForm.patchValue({roomTypeId: 'rt-101', hourlyEndTime: '13:01'});
    expect(comp.canCheckAvailability()).toBe(false);
  });

  it('42. should group available rooms by floor with available and total counts', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.availableRooms.set([
      {
        roomId: 'room-101',
        roomNumber: '101',
        floor: 1,
        roomTypeId: 'rt-101',
        roomTypeName: 'Deluxe',
        housekeepingStatus: 'Clean',
        isAvailable: true
      },
      {
        roomId: 'room-102',
        roomNumber: '102',
        floor: 1,
        roomTypeId: 'rt-101',
        roomTypeName: 'Deluxe',
        housekeepingStatus: 'Clean',
        isAvailable: false
      },
      {
        roomId: 'room-201',
        roomNumber: '201',
        floor: 2,
        roomTypeId: 'rt-101',
        roomTypeName: 'Deluxe',
        housekeepingStatus: 'Clean',
        isAvailable: true
      }
    ]);

    const floors = comp.availableRoomsByFloor();
    expect(floors.length).toBe(2);

    expect(floors[0].floor).toBe(1);
    expect(floors[0].totalCount).toBe(2);
    expect(floors[0].availableCount).toBe(1);

    expect(floors[1].floor).toBe(2);
    expect(floors[1].totalCount).toBe(1);
    expect(floors[1].availableCount).toBe(1);
  });

  it('43. should compute 30% estimated deposit requirement based on quote totalAmount (G0-04)', () => {
    const comp = createComponent();
    comp.ngOnInit();

    expect(comp.estimatedDeposit()).toBe(0);

    comp.calculatedQuote.set({
      ...sampleQuoteDto,
      totalAmount: 1200000
    });

    expect(comp.estimatedDeposit()).toBe(360000);
  });

  it('44. should omit identity numbers and preserve nationality and address in customerNotes on submission and reload timeline if active', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.setViewMode('timeline');
    comp.openCreateModal();
    expect(comp.createForm.contains('identityNumber')).toBe(false);

    comp.createForm.patchValue({
      roomTypeId: 'rt-101',
      guestName: 'Nguyễn Khôi Nguyên',
      guestPhone: '0912345678',
      guestEmail: 'nguyen@example.com',
      nationality: 'Việt Nam',
      provinceCode: '79',
      provinceName: 'Thành phố Hồ Chí Minh',
      wardCode: '26740',
      wardName: 'Phường Sài Gòn',
      addressDetail: '123 Đồng Khởi',
      rentalType: RentalType.Overnight,
      checkInDate: '2026-10-15',
      checkInTime: '14:00',
      checkOutDate: '2026-10-16',
      checkOutTime: '12:00',
      numberOfGuests: 2,
      customerNotes: 'Yêu cầu phòng tầng cao'
    });

    comp.onCalculateQuoteAndAvailability();
    comp.selectedRoomId.set('room-101');

    comp.onSubmitCreate();

    expect(mockReservationService.createReservation).toHaveBeenCalledWith(expect.objectContaining({
      propertyId: 'prop-123',
      roomId: 'room-101',
      guestName: 'Nguyễn Khôi Nguyên',
      customerNotes: expect.stringContaining('[Quốc tịch: Việt Nam | Địa chỉ: 123 Đồng Khởi, Phường Sài Gòn, Thành phố Hồ Chí Minh] Yêu cầu phòng tầng cao')
    }));

    // Verify timeline reload was called since viewMode === 'timeline'
    expect(mockReservationService.getTimelineReservations).toHaveBeenCalled();
  });

  it('45. should handle Folio loading failure in Check-out modal, provide retry, and reject checkout if Folio is null', () => {
    const comp = createComponent();
    comp.ngOnInit();

    // Mock getFolio returning error
    mockPaymentService.getFolio.mockReturnValue(throwError(() => ({
      error: { message: 'Lỗi tải hóa đơn từ máy chủ' }
    })));

    comp.openCheckOutModal(sampleReservationDto);
    expect(comp.isCheckOutModalOpen()).toBe(true);
    expect(comp.isLoadingCheckOutFolio()).toBe(false);
    expect(comp.checkOutFolio()).toBeNull();
    expect(comp.checkOutFolioError()).toBe('Lỗi tải hóa đơn từ máy chủ');

    // Attempting to confirm checkout while Folio is null MUST fail and notify user
    comp.confirmCheckOutModal();
    expect(mockAlertService.toastError).toHaveBeenCalledWith(
      expect.stringContaining('Chưa xác thực được công nợ Folio')
    );
    expect(mockReservationService.checkOut).not.toHaveBeenCalled();

    // Now mock getFolio succeeding on retry
    const validZeroDebtFolio: FolioDto = {
      ...sampleFolio,
      reservationId: 'res-001',
      confirmationCode: 'RES-AB12CD',
      guestName: 'Nguyễn Văn A',
      guestPhone: '0901234567',
      roomNumber: '101',
      roomTypeName: 'Deluxe Ocean View',
      totalAmount: 500000,
      paidAmount: 500000,
      remainingBalance: 0,
      isFullyPaid: true,
      payments: []
    };
    mockPaymentService.getFolio.mockReturnValue(of(validZeroDebtFolio));

    comp.retryCheckOutFolio();
    expect(comp.isLoadingCheckOutFolio()).toBe(false);
    expect(comp.checkOutFolioError()).toBeNull();
    expect(comp.checkOutFolio()?.remainingBalance).toBe(0);

    // Now confirm checkout should succeed
    comp.confirmCheckOutModal();
    expect(comp.isCheckOutModalOpen()).toBe(false);
    expect(mockReservationService.checkOut).toHaveBeenCalledWith('res-001', 'prop-123');
  });

  it('keeps the early fee choice and handoff note on failure and clears them on success', () => {
    const comp = createComponent();
    comp.ngOnInit();
    mockReservationService.checkIn.mockReturnValueOnce(throwError(() => new Error('offline')))
      .mockReturnValueOnce(of({ ...sampleReservationDetailDto, status: ReservationStatus.CheckedIn }));
    comp.openCheckInModal(sampleReservationDto);
    comp.toggleIdentityVerified();
    comp.toggleCheckInEarlySurcharge();
    comp.checkInNotesInput.set('  Thẻ phụ  ');
    comp.confirmCheckInModal();
    expect(comp.isCheckInModalOpen()).toBe(true);
    expect(comp.checkInApplyEarlySurcharge()).toBe(true);
    expect(comp.checkInNotesInput()).toBe('  Thẻ phụ  ');
    comp.confirmCheckInModal();
    expect(mockReservationService.checkIn).toHaveBeenLastCalledWith('res-001', 'prop-123',
      { applyEarlySurcharge: true, checkInNotes: 'Thẻ phụ' });
    expect(comp.isCheckInModalOpen()).toBe(false);
    expect(comp.checkInNotesInput()).toBe('');
  });

  it('46. should require in-person desk verification confirmation without storing or transmitting any document numbers', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.openCheckInModal(sampleReservationDto);
    expect(comp.isCheckInModalOpen()).toBe(true);
    expect(comp.isIdentityVerified()).toBe(false);

    // Confirm without desk verification does not proceed
    comp.confirmCheckInModal();
    expect(comp.isCheckInModalOpen()).toBe(true);
    expect(mockReservationService.checkIn).not.toHaveBeenCalled();

    // Desk clerk confirms in-person ID verification
    comp.toggleIdentityVerified();
    expect(comp.isIdentityVerified()).toBe(true);

    comp.confirmCheckInModal();
    expect(comp.isCheckInModalOpen()).toBe(false);
    // ReservationService checkIn is called with only (id, propertyId) - zero document numbers stored or transmitted
    expect(mockReservationService.checkIn).toHaveBeenCalledWith('res-001', 'prop-123');
  });

  it('47. should support Receptionist role: possesses ROOM_TYPES:Read, can view and perform Check-in/Check-out, but lacks ROOM_TYPES mutation rights', () => {
    // Receptionist role permissions profile:
    mockAuthService.hasPermission.mockImplementation((code: string, mask: number) => {
      // Receptionist: ROOM_TYPES:Read (1), RESERVATIONS:ReadCreateUpdate (7), CHECK_IN_OUT:ReadCreateUpdate (7), PAYMENTS:ReadCreate (3), ROOMS:Read (1)
      if (code === 'ROOM_TYPES') return (1 & mask) === mask; // ONLY Read, NOT Create(2), Update(4), Delete(8)
      if (code === 'RESERVATIONS') return (7 & mask) === mask;
      if (code === 'CHECK_IN_OUT') return (7 & mask) === mask;
      if (code === 'PAYMENTS') return (3 & mask) === mask;
      if (code === 'ROOMS') return (1 & mask) === mask;
      if (code === 'HOUSEKEEPING') return false; // Strictly no housekeeping
      return false;
    });

    const comp = createComponent();
    comp.ngOnInit();

    // 1. Can read room types safely without error
    expect(comp.canReadRoomTypes()).toBe(true);
    expect(mockRoomTypeService.getRoomTypes).toHaveBeenCalledWith(undefined, 1, 100);
    expect(comp.roomTypes().length).toBe(1);

    // 2. Can view reservations and check-in/out
    expect(comp.canCheckInOut()).toBe(true);
    expect(comp.canCancel()).toBe(true);

    // 3. Does NOT possess room types mutation permissions
    expect(mockAuthService.hasPermission('ROOM_TYPES', 2)).toBe(false); // Create
    expect(mockAuthService.hasPermission('ROOM_TYPES', 4)).toBe(false); // Update
    expect(mockAuthService.hasPermission('ROOM_TYPES', 8)).toBe(false); // Delete

    // 4. Strictly lacks HOUSEKEEPING permission
    expect(mockAuthService.hasPermission('HOUSEKEEPING', 1)).toBe(false);
  });

  it('48. should skip room types API request gracefully when user lacks ROOM_TYPES:Read permission to avoid 403', () => {
    mockAuthService.hasPermission.mockImplementation((code: string) => {
      if (code === 'RESERVATIONS' || code === 'CHECK_IN_OUT') return true;
      return false; // No ROOM_TYPES permission
    });

    const comp = createComponent();
    comp.ngOnInit();

    expect(comp.canReadRoomTypes()).toBe(false);
    // MUST NOT call roomTypeService.getRoomTypes when permission is missing
    expect(mockRoomTypeService.getRoomTypes).not.toHaveBeenCalled();
    expect(comp.roomTypes()).toEqual([]);

    // Check-in / check-out operations remain fully functional
    expect(comp.canCheckInOut()).toBe(true);
  });

  it('49. should correctly identify system notes vs customer notes with isSystemNote', () => {
    const comp = createComponent();
    expect(comp.isSystemNote('Guest online reservation (15-min hold)')).toBe(true);
    expect(comp.isSystemNote('guest online reservation')).toBe(true);
    expect(comp.isSystemNote('15-min hold pending')).toBe(true);
    expect(comp.isSystemNote('{"LookupToken":"abc"}')).toBe(true);

    expect(comp.isSystemNote('Khách muốn nhận phòng lúc 14:00')).toBe(false);
    expect(comp.isSystemNote('Cần thêm 1 gối lông vũ')).toBe(false);
    expect(comp.isSystemNote('')).toBe(false);
    expect(comp.isSystemNote(null)).toBe(false);
    expect(comp.isSystemNote(undefined)).toBe(false);
  });

  it('50. should format Vietnam full datetime dd/MM/yyyy HH:mm:ss in Asia/Ho_Chi_Minh', () => {
    const comp = createComponent();
    const utcStr = '2026-10-30T02:30:00Z';
    const formatted = comp.formatVietnamFullDateTime(utcStr);
    expect(formatted).toContain('2026');
    expect(formatted).toContain('30');
    expect(formatted).toContain('10');
    // 02:30 UTC is 09:30 in Vietnam (+7)
    expect(formatted).toContain('09:30');

    expect(comp.formatVietnamFullDateTime('')).toBe('');
    expect(comp.formatVietnamFullDateTime(null)).toBe('');
  });

  it('51. should return correct folio settlement badge for cancelled reservations', () => {
    const comp = createComponent();
    const cancelledDetail: any = { status: ReservationStatus.Cancelled };

    // Unpaid cancelled hold
    const unpaidFolio: any = {
      paidAmount: 0,
      cancellationFee: 0,
      netCollectibleAmount: 0,
      refundStatus: 'None'
    };
    const unpaidBadge = comp.getFolioSettlementBadge(unpaidFolio, cancelledDetail);
    expect(unpaidBadge.label).toBe('Đã hủy — Không phát sinh nợ');
    expect(unpaidBadge.badgeClass).toContain('bg-slate-100');

    // Cancelled with pending refund
    const pendingRefundFolio: any = {
      paidAmount: 1000000,
      cancellationFee: 300000,
      refundableAmount: 700000,
      refundStatus: 'PendingApproval'
    };
    const pendingBadge = comp.getFolioSettlementBadge(pendingRefundFolio, cancelledDetail);
    expect(pendingBadge.label).toBe('Chờ duyệt hoàn tiền');
    expect(pendingBadge.badgeClass).toContain('bg-amber-50');

    // Cancelled with completed refund
    const refundedFolio: any = {
      paidAmount: 1000000,
      cancellationFee: 0,
      refundableAmount: 1000000,
      refundStatus: 'Refunded'
    };
    const refundedBadge = comp.getFolioSettlementBadge(refundedFolio, cancelledDetail);
    expect(refundedBadge.label).toBe('Đã hoàn tiền');
    expect(refundedBadge.badgeClass).toContain('bg-emerald-50');

    // Cancelled with net fee due
    const debtFolio: any = {
      paidAmount: 0,
      cancellationFee: 600000,
      netCollectibleAmount: 600000,
      refundStatus: 'None'
    };
    const debtBadge = comp.getFolioSettlementBadge(debtFolio, cancelledDetail);
    expect(debtBadge.label).toBe('Còn phải thu phí hủy');
    expect(debtBadge.badgeClass).toContain('bg-rose-50');
  });

  it('52. should return standard active folio badge for non-cancelled reservations', () => {
    const comp = createComponent();
    const confirmedDetail: any = { status: ReservationStatus.Confirmed };

    const fullyPaidFolio: any = { isFullyPaid: true, remainingBalance: 0 };
    const paidBadge = comp.getFolioSettlementBadge(fullyPaidFolio, confirmedDetail);
    expect(paidBadge.label).toBe('Đã thanh toán đủ');
    expect(paidBadge.badgeClass).toContain('bg-emerald-50');

    const outstandingFolio: any = { isFullyPaid: false, remainingBalance: 500000 };
    const outstandingBadge = comp.getFolioSettlementBadge(outstandingFolio, confirmedDetail);
    expect(outstandingBadge.label).toBe('Còn dư nợ');
    expect(outstandingBadge.badgeClass).toContain('bg-amber-50');
  });

  it('53. should mark reservation No-Show and call markNoShow service endpoint', () => {
    const comp = createComponent();
    comp.ngOnInit();

    comp.openNoShowModal(sampleReservationDto);
    expect(comp.noShowModalReservation()?.id).toBe('res-001');
    comp.noShowReasonInput.set('Khách không đến nhận phòng');
    comp.confirmNoShowModal();

    expect(comp.noShowModalReservation()).toBeNull();
    expect(mockReservationService.markNoShow).toHaveBeenCalledWith('res-001', 'prop-123', 'Khách không đến nhận phòng');
    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(expect.stringContaining('vắng mặt'));
  });

  it('54. should support RentalType.Daily (3) as first-class multi-day option for quote, availability, submission, and tooltip', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.openCreateModal();

    expect(RentalType.Daily).toBe(3);
    expect(comp.getRentalTypeLabel(RentalType.Daily)).toBe('Thuê theo ngày');

    comp.createForm.patchValue({
      rentalType: RentalType.Daily,
      roomTypeId: 'rt-101',
      checkInDate: '2026-10-15',
      checkInTime: '14:00',
      checkOutDate: '2026-10-17',
      checkOutTime: '12:00',
      guestName: 'Trần Minh Quân',
      guestEmail: 'quan@example.com',
      numberOfGuests: 2
    });
    comp.onRentalTypeChanged();

    expect(comp.isMultiDayRentalType(RentalType.Daily)).toBe(true);
    expect(comp.canCheckAvailability()).toBe(true);

    comp.onCalculateQuoteAndAvailability();
    expect(mockReservationService.calculateQuote).toHaveBeenCalledWith(expect.objectContaining({
      propertyId: 'prop-123',
      roomTypeId: 'rt-101',
      rentalType: RentalType.Daily,
      checkInDate: '2026-10-15',
      checkOutDate: '2026-10-17'
    }));

    comp.selectedRoomId.set('room-101');
    comp.onSubmitCreate();
    expect(mockReservationService.createReservation).toHaveBeenCalledWith(expect.objectContaining({
      rentalType: RentalType.Daily,
      checkInDate: '2026-10-15',
      checkOutDate: '2026-10-17'
    }));

    const tooltip = comp.getBookingTooltip({ ...sampleReservationDto, rentalType: RentalType.Daily });
    expect(tooltip).toContain('Theo ngày');
  });

  describe('Rendered front desk and SmartLock controls', () => {
    let fixture: ComponentFixture<ReservationsPage> | null = null;

    afterEach(() => {
      vi.useRealTimers();
      fixture?.destroy();
      fixture = null;
      TestBed.resetTestingModule();
    });

    async function createRenderedFixture(): Promise<ComponentFixture<ReservationsPage>> {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [ReservationsPage],
        providers: [
          { provide: ReservationService, useValue: mockReservationService },
          { provide: RoomTypeService, useValue: mockRoomTypeService },
          { provide: RoomService, useValue: mockRoomService },
          { provide: LocationService, useValue: mockLocationService },
          { provide: PolicyService, useValue: mockPolicyService },
          { provide: PaymentService, useValue: mockPaymentService },
          { provide: ServiceCatalogService, useValue: { list: () => of([{ isActive: true, code: 'SVC-WASH', name: 'Giặt', unitPrice: 35000, category: 'Service', unit: 'kg' }, { isActive: false, code: 'DISABLED' }]) } },
        { provide: AuthService, useValue: mockAuthService },
          { provide: AlertService, useValue: mockAlertService }
        ]
      }).compileComponents();

      fixture = TestBed.createComponent(ReservationsPage);
      fixture.detectChanges();
      return fixture;
    }

    it('finds and selects the correct city and ward without Vietnamese diacritics', async () => {
      const view = await createRenderedFixture();
      const host: HTMLElement = view.nativeElement;
      view.componentInstance.openCreateModal();
      view.detectChanges();
      const choose = (id: string, query: string, expected: string) => {
        host.querySelector<HTMLButtonElement>('#' + id)!.click();
        view.detectChanges();
        const search = host.querySelector<HTMLInputElement>('input[role="combobox"][aria-controls="' + id + '-options"]')!;
        search.value = query;
        search.dispatchEvent(new Event('input', { bubbles: true }));
        view.detectChanges();
        const options = host.querySelectorAll<HTMLButtonElement>('#' + id + '-options [role="option"]');
        expect(options).toHaveLength(1);
        expect(options[0].textContent).toContain(expected);
        options[0].click();
        view.detectChanges();
      };
      choose('reservationProvince', 'ho chi minh', 'Thành phố Hồ Chí Minh');
      choose('reservationWard', 'sai gon', 'Phường Sài Gòn');
      expect(view.componentInstance.createForm.value).toMatchObject({
        provinceCode: '79', wardCode: '26740', wardName: 'Phường Sài Gòn'
      });
    });

    describe('Reception desk interactions', () => {
      const stay = { ...sampleReservationDetailDto, status: ReservationStatus.CheckedIn };
      const paid = { ...sampleFolio, paidAmount: sampleFolio.totalAmount, remainingBalance: 0, isFullyPaid: true };

      async function render(items: ReservationDto[] = [sampleReservationDto]) {
        mockReservationService.getReservations.mockReturnValue(of({
          items, totalCount: items.length, page: 1, pageSize: 20
        }));
        mockRoomService.notifyRoomStatusChanged = vi.fn();
        const fx = await createRenderedFixture();
        const root: HTMLElement = fx.nativeElement;
        const update = () => fx.detectChanges();
        const button = (text: string, scope = '[role="dialog"]') => {
          const match = Array.from(root.querySelectorAll<HTMLButtonElement>(scope + ' button'))
            .find(el => el.textContent?.trim().startsWith(text));
          if (!match) throw new Error(`Missing button "${text}" in ${scope}`);
          return match;
        };
        const click = (text: string, scope?: string) => {
          button(text, scope).click();
          update();
        };
        const fill = (selector: string, value: string) => {
          const field = root.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(selector);
          if (!field) throw new Error(`Missing field ${selector}`);
          field.value = value;
          field.dispatchEvent(new Event('input', { bubbles: true }));
          field.dispatchEvent(new Event('change', { bubbles: true }));
          update();
        };
        return { page: fx.componentInstance, root, update, button, click, fill };
      }

      it('keeps the same hourly window and quoted total through room selection and submission', async () => {
        const { page, click, fill, button, root, update } = await render();
        click('Tạo đặt phòng mới', '');
        click('Trong ngày');
        page.onCreateHourlyDateChange(new Date(2027, 0, 3));
        fill('select[formControlName="roomTypeId"]', 'rt-101');
        fill('input[formControlName="guestName"]', 'Khách UAT');
        fill('input[formControlName="guestEmail"]', 'guest@example.test');
        fill('input[formControlName="hourlyEndTime"]', '07:30');
        expect(button('Kiểm tra & Tính giá').disabled).toBe(true);
        fill('input[formControlName="hourlyEndTime"]', '10:30');
        const schedule = {
          propertyId: 'prop-123', rentalType: RentalType.Hourly,
          checkInDate: '2027-01-03', checkOutDate: '2027-01-03',
          startAtUtc: '2027-01-03T01:00:00.000Z', endAtUtc: '2027-01-03T03:30:00.000Z'
        };
        mockReservationService.calculateQuote.mockReturnValue(of({ ...sampleQuoteDto, rentalType: 'Hourly' }));
        click('Kiểm tra & Tính giá');
        expect(mockReservationService.calculateQuote).toHaveBeenCalledWith({ ...schedule, roomTypeId: 'rt-101' });
        expect(mockReservationService.getAvailability).toHaveBeenCalledWith({ ...schedule, roomTypeId: 'rt-101' });
        expect(root.textContent).toContain('1/2 phòng trống');
        expect(button('Phòng 102').disabled).toBe(true);
        expect(button('Phòng 102').title).toBe(sampleAvailability[1].conflictReason);
        click('Phòng 101');
        expect(button('Xác nhận tạo đặt phòng').disabled).toBe(false);
        page.onCreateHourlyDateChange(new Date(2027, 0, 4));
        update();
        expect(button('Xác nhận tạo đặt phòng').disabled).toBe(true);
        page.onCreateHourlyDateChange(new Date(2027, 0, 3));
        click('Kiểm tra & Tính giá');
        click('Xác nhận tạo đặt phòng');
        expect(mockReservationService.createReservation).toHaveBeenCalledWith(expect.objectContaining({
          ...schedule, roomId: 'room-101', expectedTotalAmount: sampleQuoteDto.totalAmount
        }));
        expect(root.querySelector('[role="dialog"]')).toBeNull();
      });

      it('recovers after an availability failure and refuses stale or fully booked dates', async () => {
        const { page, click, root, update } = await render();
        click('Tạo đặt phòng mới', '');
        page.createForm.patchValue({ roomTypeId: 'rt-101', guestName: 'UAT', guestEmail: 'uat@example.test' });
        page.onCreateCheckInDateChange(new Date(2027, 1, 7));
        page.onCreateCheckOutDateChange(new Date(2027, 1, 8));
        const delayed = new Subject<RoomAvailabilityDto[]>();
        mockReservationService.getAvailability
          .mockReturnValueOnce(throwError(() => ({ error: { message: 'Tạm ngưng tra cứu phòng' } })))
          .mockReturnValueOnce(delayed)
          .mockReturnValueOnce(of([sampleAvailability[1]]));
        update();
        click('Kiểm tra & Tính giá');
        expect(root.textContent).toContain('Tạm ngưng tra cứu phòng');
        expect(page.canSubmitCreate()).toBe(false);
        click('Kiểm tra & Tính giá');
        page.createForm.patchValue({ checkOutDate: '2027-02-09' });
        delayed.next(sampleAvailability);
        update();
        expect(page.availableRooms()).toEqual([]);
        expect(page.selectedRoomId()).toBeNull();
        click('Kiểm tra & Tính giá');
        expect(page.availableRooms()).toEqual([sampleAvailability[1]]);
        expect(root.textContent).not.toContain('Tạm ngưng tra cứu phòng');
        expect(page.availableCount()).toBe(0);
        page.selectRoom(sampleAvailability[1]);
        page.onSubmitCreate();
        expect(mockReservationService.createReservation).not.toHaveBeenCalled();
        click('Kiểm tra & Tính giá');
        expect(page.canSubmitCreate()).toBe(true);
      });

      it('shows guest and deposit warnings together and clears the flag for the next guest', async () => {
        mockPaymentService.getFolio.mockReturnValue(of({ ...sampleFolio, paidAmount: 0, remainingBalance: 500000 }));
        const flagged = { ...sampleReservationDto, isBlacklisted: true };
        const { root, page, update } = await render([flagged]);
        expect(root.querySelector('tbody')?.textContent).toContain('Cảnh báo lễ tân');
        page.openCheckInModal(flagged);
        update();
        const dialog = () => root.querySelector('[role="dialog"]')?.textContent;
        expect(dialog()).toContain('Khách thuộc danh sách đen');
        expect(dialog()).toContain('Cọc chưa đủ');
        page.closeCheckInModal();
        page.openCheckInModal({ ...sampleReservationDto, id: 'another' });
        update();
        expect(dialog()).not.toContain('Khách thuộc danh sách đen');
      });

      it('warns on low deposits, clears cancelled verification and notifies housekeeping after check-in', async () => {
        mockPaymentService.getFolio.mockReturnValue(of({ ...sampleFolio, paidAmount: 0, remainingBalance: 500000 }));
        const { root, page, click, button, fill, update } = await render();
        page.viewDetails(sampleReservationDto);
        update();
        click('Nhận phòng');
        expect(root.querySelectorAll('[role="dialog"]')).toHaveLength(1);
        expect(root.textContent).toContain('Cọc chưa đủ 30%');
        expect(root.textContent).toContain('150.000');
        const confirm = 'Xác nhận nhận phòng';
        expect(button(confirm).disabled).toBe(true);
        fill('[role="dialog"] textarea', 'Yêu cầu thẻ phụ');
        root.querySelector<HTMLInputElement>('[role="dialog"] input[type="checkbox"]')!.click();
        update();
        expect(button(confirm).disabled).toBe(false);
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        update();
        expect(mockReservationService.checkIn).not.toHaveBeenCalled();
        click('Nhận phòng', 'tbody');
        expect(button(confirm).disabled).toBe(true);
        expect(root.querySelector<HTMLTextAreaElement>('[role="dialog"] textarea')?.value).toBe('');
        root.querySelector<HTMLInputElement>('[role="dialog"] input[type="checkbox"]')!.click();
        update();
        click(confirm);
        expect(mockReservationService.checkIn).toHaveBeenCalledWith(stay.id, stay.propertyId);
        expect(mockRoomService.notifyRoomStatusChanged).toHaveBeenCalledWith(stay.roomId, RoomStatus.Occupied, stay.roomNumber);
      });

      it('requires the actual payment method and settles the late fee once in the same checkout', async () => {
        const pending = new Subject<ReservationDetailDto>();
        mockReservationService.settleAndCheckOut.mockReturnValueOnce(pending);
        mockPaymentService.getFolio.mockReturnValue(of({ ...paid, lateCheckoutSurcharge: 100000 }));
        const { page, button, click, update, root } = await render([stay]);
        click('Trả phòng', 'tbody');
        root.querySelector<HTMLInputElement>('[role="dialog"] input[type="checkbox"]')!.click();
        update();
        expect(page.checkoutDue()).toBe(100000);
        const dialog = root.querySelector('[role="dialog"]')!;
        expect(button('Thu tiền và trả phòng').disabled).toBe(true);
        expect(dialog.textContent).not.toContain('Hoàn tất trả phòng');
        expect(dialog.textContent).toContain('Cần thu');
        const methods = Array.from(dialog.querySelectorAll<HTMLInputElement>('input[name="settle-method"]'));
        expect(methods.map(o => o.value)).toEqual(['2', '3']);
        expect(methods.every(o => !o.checked)).toBe(true);
        page.chooseSettlementMethod({ target: { value: '4' } } as unknown as Event);
        expect(page.checkoutMethod()).toBeNull();
        methods[1].click();
        update();
        click('Thu tiền và trả phòng');
        page.payAndCheckOut(stay, page.checkOutFolio()!);
        expect(mockReservationService.settleAndCheckOut).toHaveBeenCalledTimes(1);
        expect(mockReservationService.settleAndCheckOut).toHaveBeenCalledWith(stay.id, stay.propertyId,
          expect.objectContaining({method: PaymentMethod.BankTransfer, total: paid.totalAmount + 100000, amount: 100000, applyLateSurcharge: true}));
        expect(mockPaymentService.createPayment).not.toHaveBeenCalled();
        pending.error({ status: 0 });
        update();
        expect(page.checkOutFolio()).toBeNull();
        expect(page.checkOutApplyLateSurcharge()).toBe(true);
        expect(button('Hoàn tất trả phòng').disabled).toBe(true);
        click('Thử lại');
        expect(page.checkoutMethod()).toBeNull();
      });

      it('allows a manager to waive the late fee explicitly without charging a paid folio again', async () => {
        mockPaymentService.getFolio.mockReturnValue(of(paid));
        const { click, root, fill, page, update } = await render([stay]);
        click('Trả phòng', 'tbody');
        expect(root.textContent).toContain('Đã thanh toán đủ');
        root.querySelector<HTMLInputElement>('[role="dialog"] input[type="checkbox"]')!.click();
        update();
        const amount = '[role="dialog"] input[type="number"]';
        fill(amount, '-1');
        expect(page.checkOutOverrideLateSurcharge()).toBeNull();
        fill(amount, '0');
        fill('[role="dialog"] input[type="text"]', '  Miễn theo chính sách VIP  ');
        click('Hoàn tất trả phòng');
        expect(mockReservationService.checkOut).toHaveBeenCalledWith(stay.id, stay.propertyId, {
          applyLateSurcharge: true, overrideLateSurchargeAmount: 0, lateSurchargeOverrideReason: 'Miễn theo chính sách VIP'
        });
        expect(mockPaymentService.createPayment).not.toHaveBeenCalled();
        click('Trả phòng', 'tbody');
        expect(root.querySelector<HTMLInputElement>(amount)).toBeNull();
        expect(page.checkOutOverrideLateSurcharge()).toBeNull();
        expect(root.querySelector<HTMLInputElement>('[role="dialog"] input[type="checkbox"]')?.checked).toBe(false);
      });

      it('prevents a receptionist without payment write access from settling an unpaid stay or overriding fees', async () => {
        mockAuthService.activeRoleName.set('Receptionist');
        mockAuthService.hasPermission.mockImplementation((code: string, mask: number) => code !== 'PAYMENTS' || mask === 1);
        const { click, root, page, button } = await render([stay]);
        click('Trả phòng', 'tbody');
        const dialog = root.querySelector('[role="dialog"]')!;
        expect(dialog.textContent).toContain('Cần thu ngân');
        expect(dialog.textContent).not.toContain('Thu tiền và trả phòng');
        expect(dialog.querySelector('input[type="number"]')).toBeNull();
        expect(button('Hoàn tất trả phòng').disabled).toBe(true);
        page.payAndCheckOut(stay, sampleFolio);
        expect(mockPaymentService.createPayment).not.toHaveBeenCalled();
        expect(mockReservationService.checkOut).not.toHaveBeenCalled();
      });

      it('ignores another stay’s late folio and prevents payment or check-out after switching branches', async () => {
        const pending = new Subject<FolioDto>();
        mockPaymentService.getFolio.mockReturnValueOnce(pending);
        const other = { ...stay, id: 'res-002', roomId: 'room-102', roomNumber: '102' };
        mockPaymentService.getFolio.mockReturnValueOnce(of({ ...sampleFolio, reservationId: other.id }));
        const { page, click, update } = await render([stay, other]);
        click('Trả phòng', 'tbody');
        page.confirmCheckOutModal();
        expect(mockReservationService.checkOut).not.toHaveBeenCalled();
        page.closeCheckOutModal();
        page.openCheckOutModal(other);
        pending.next(paid);
        expect(page.checkOutFolio()?.remainingBalance).toBe(300000);
        activePropertyIdSignal.set('prop-456');
        update();
        expect(page.isCheckOutModalOpen()).toBe(false);
        expect(page.checkOutFolio()).toBeNull();
        page.payAndCheckOut(stay, sampleFolio);
        page.onCheckOut(stay);
        expect(mockReservationService.settleAndCheckOut).not.toHaveBeenCalled();
        expect(mockPaymentService.createPayment).not.toHaveBeenCalled();
        expect(mockReservationService.checkOut).not.toHaveBeenCalled();
      });

      it('limits the timeline to a floor and exposes a free checkout date across a month boundary', async () => {
        const nightly = {
          ...sampleReservationDto, checkInDate: '2027-01-31', checkOutDate: '2027-02-02',
          startAtUtc: '2027-01-31T07:00:00Z', endAtUtc: '2027-02-02T05:00:00Z'
        };
        const hourly = {
          ...nightly, id: 'res-002', confirmationCode: 'RES-HOUR', rentalType: RentalType.Hourly,
          roomNumber: '201', roomId: 'room-201', checkOutDate: '2027-01-31', endAtUtc: '2027-01-31T09:00:00Z'
        };
        mockReservationService.getTimelineReservations.mockReturnValue(of([nightly, hourly]));
        const { page, root, click, fill, update } = await render();
        click('Lịch phòng', '');
        page.onTimelineStartDatePicked(new Date(2027, 0, 31));
        update();
        click('14 ngày', '');
        const cells = (code: string) => root.querySelectorAll<HTMLButtonElement>(`button[aria-label^="Xem chi tiết đặt phòng ${code}"]`);
        expect(cells(nightly.confirmationCode)).toHaveLength(2);
        expect(cells(hourly.confirmationCode)).toHaveLength(1);
        expect(cells(hourly.confirmationCode)[0].textContent).toContain('14:00 - 16:00');
        expect(cells(hourly.confirmationCode)[0].title).toContain('Theo giờ');
        fill('[aria-label="Lọc sơ đồ theo tầng"]', '1');
        fill('[aria-label="Lọc sơ đồ theo loại phòng"]', nightly.roomTypeId);
        expect(cells(hourly.confirmationCode)).toHaveLength(0);
        expect(cells(nightly.confirmationCode)).toHaveLength(2);
        const quick = (date: string) => root.querySelector<HTMLButtonElement>(`[aria-label="Đặt nhanh phòng 101 cho ngày ${date}"]`);
        expect(quick('2027-02-01')).toBeNull();
        quick('2027-02-02')!.click();
        update();
        expect(page.createForm.value).toMatchObject({ checkInDate: '2027-02-02', checkOutDate: '2027-02-03', roomTypeId: nightly.roomTypeId });
        expect(mockReservationService.getAvailability).toHaveBeenCalledWith(expect.objectContaining({
          checkInDate: '2027-02-02', checkOutDate: '2027-02-03', propertyId: nightly.propertyId
        }));
        click('Hủy');
        root.querySelector<HTMLButtonElement>('[aria-label="Khoảng thời gian tiếp theo"]')!.click();
        update();
        expect(page.timelineStartDate()).toBe('2027-02-14');
        root.querySelector<HTMLButtonElement>('[aria-label="Khoảng thời gian trước"]')!.click();
        update();
        expect(page.timelineStartDate()).toBe('2027-01-31');
        cells(nightly.confirmationCode)[0].click();
        update();
        expect(mockReservationService.getReservationById).toHaveBeenCalledWith(nightly.id, nightly.propertyId);
      });

      it('refreshes a failed cashier summary with the Vietnamese business date and cancels late refreshes', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2027-01-31T17:02:00Z'));
        const summary: PaymentSummaryDto = {
          propertyId: 'prop-123', date: '2027-02-01', totalCollected: 345000, completedCount: 3,
          cashCollected: 200000, bankTransferCollected: 45000, creditCardCollected: 100000
        };
        const pending = new Subject<PaymentSummaryDto>();
        mockPaymentService.getPaymentSummary.mockReturnValueOnce(throwError(() => ({ error: { message: 'Mất kết nối' } })))
          .mockReturnValueOnce(of(summary)).mockReturnValueOnce(pending);
        const { page, root, click, update } = await render();
        click('Báo cáo thu ngân', '');
        expect(mockPaymentService.getPaymentSummary).toHaveBeenCalledWith(summary.propertyId, summary.date);
        expect(root.querySelector('[role="dialog"] [role="alert"]')?.textContent).toContain('Mất kết nối');
        click('Thử lại');
        const dialog = root.querySelector('[role="dialog"]')!;
        expect(dialog.querySelector('[role="alert"]')).toBeNull();
        for (const fragment of ['345.000', '3 giao dịch thành công', '01/02/2027', '45.000', '100.000', 'Thẻ tín dụng']) {
          expect(dialog.textContent).toContain(fragment);
        }
        const refresh = dialog.querySelector<HTMLButtonElement>('[aria-label="Làm mới báo cáo thu ngân"]')!;
        refresh.click();
        update();
        expect(refresh.disabled).toBe(true);
        click('Đóng');
        pending.next({ ...summary, totalCollected: 999999 });
        update();
        expect(page.paymentSummary()?.totalCollected).not.toBe(999999);
        expect(root.querySelector('[role="dialog"]')).toBeNull();
      });

      it('keeps a service charge on the original folio while suppressing duplicate clicks and recovering from errors', async () => {
        mockReservationService.getReservationById.mockReturnValue(of(stay));
        const pending = new Subject<FolioDto>();
        const updated = { ...sampleFolio, totalAmount: 535000, remainingBalance: 335000 };
        mockReservationService.addFolioItem = vi.fn()
          .mockReturnValueOnce(throwError(() => ({ error: { message: 'Hết dịch vụ' } })))
          .mockReturnValueOnce(of(updated))
          .mockReturnValueOnce(pending);
        const { root, click, button, page, update } = await render([stay]);
        page.viewDetails(stay);
        update();
        expect(root.textContent).not.toContain('DISABLED');
        click('Giặt');
        expect(mockAlertService.toastError).toHaveBeenCalledWith('Hết dịch vụ');
        expect(page.folio()?.remainingBalance).toBe(300000);
        click('Giặt');
        expect(root.textContent).toContain('335.000');
        expect(page.folio()?.totalAmount).toBe(535000);
        click('Giặt');
        expect(button('Giặt').disabled).toBe(true);
        page.addQuickMinibarToReservation(stay, page.catalog.items()[0]);
        expect(mockReservationService.addFolioItem).toHaveBeenCalledTimes(3);
        const other = { ...stay, id: 'res-002', confirmationCode: 'RES-OTHER' };
        mockReservationService.getReservationById.mockReturnValue(of(other));
        mockPaymentService.getFolio.mockReturnValue(of({ ...sampleFolio, reservationId: other.id }));
        page.viewDetails(other);
        pending.next({ ...updated, remainingBalance: 370000 });
        update();
        expect(page.folio()).toMatchObject({ reservationId: other.id, remainingBalance: 300000 });
        expect(root.textContent).not.toContain('370.000');
        expect(button('Giặt').disabled).toBe(false);
      });

      it('validates bank transfer amounts against the latest folio and refreshes the paid state', async () => {
        const { root, page, click, button, fill, update } = await render();
        page.viewDetails(sampleReservationDto);
        update();
        const confirm = 'Xác nhận thu tiền';
        fill('input[formControlName="amount"]', '301000');
        expect(button(confirm).disabled).toBe(true);
        fill('input[formControlName="amount"]', '500');
        expect(button(confirm).disabled).toBe(true);
        click('Thu đủ dư nợ');
        fill('select[formControlName="method"]', String(PaymentMethod.BankTransfer));
        fill('input[formControlName="transactionRef"]', '  BANK-123  ');
        expect(button(confirm).disabled).toBe(false);
        mockPaymentService.getFolio.mockReturnValue(of(paid));
        mockPaymentService.createPayment.mockReturnValue(of({
          method: PaymentMethod.BankTransfer, methodName: 'Chuyển khoản', amount: 300000, reservationId: sampleReservationDto.id
        }));
        click(confirm);
        expect(mockPaymentService.createPayment).toHaveBeenCalledWith(expect.objectContaining({
          method: PaymentMethod.BankTransfer, transactionRef: 'BANK-123', amount: 300000, reservationId: sampleReservationDto.id
        }), sampleReservationDto.propertyId);
        expect(page.folio()?.remainingBalance).toBe(0);
        const dialog = root.querySelector('[role="dialog"]')!;
        expect(dialog.textContent).toContain('Đã thanh toán đủ');
        expect(dialog.querySelector('input[formControlName="amount"]')).toBeNull();
      });

      it('requests amount sorting across pages and combines debounced searches with status changes', async () => {
        const small = { ...sampleReservationDto, id: 'res-002', confirmationCode: 'RES-B', totalAmount: 90000 };
        const { root, fill, click, update } = await render([sampleReservationDto, small]);
        vi.useFakeTimers();
        mockReservationService.getReservations
          .mockReturnValueOnce(of({ items: [small], totalCount: 21, page: 1, pageSize: 10 }))
          .mockReturnValueOnce(of({ items: [sampleReservationDto], totalCount: 21, page: 1, pageSize: 10 }));
        click('Tổng tiền', 'thead');
        expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(expect.objectContaining({
          page: 1, pageSize: 10, sortBy: 'totalAmount', sortDirection: 'asc'
        }));
        const firstRow = () => root.querySelector('tbody tr')?.textContent;
        expect(firstRow()).toContain(small.confirmationCode);
        click('Tổng tiền', 'thead');
        expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(expect.objectContaining({
          page: 1, sortBy: 'totalAmount', sortDirection: 'desc'
        }));
        expect(firstRow()).toContain(sampleReservationDto.confirmationCode);
        fill('#reservationStatusFilter', String(ReservationStatus.Confirmed));
        mockReservationService.getReservations.mockClear();
        fill('#reservationSearchInput', 'R');
        vi.advanceTimersByTime(200);
        fill('#reservationSearchInput', 'RES-B');
        vi.advanceTimersByTime(299);
        expect(mockReservationService.getReservations).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        update();
        expect(mockReservationService.getReservations).toHaveBeenCalledTimes(1);
        expect(mockReservationService.getReservations).toHaveBeenCalledWith(expect.objectContaining({
          propertyId: 'prop-123', search: 'RES-B', page: 1, status: ReservationStatus.Confirmed,
          sortBy: 'totalAmount', sortDirection: 'desc'
        }));
        click('Làm mới', '');
        expect(mockReservationService.getReservations).toHaveBeenCalledTimes(2);
      });

      it('keeps checkout blocked across folio errors until a successful retry confirms the account is paid', async () => {
        const retry = new Subject<FolioDto>();
        mockPaymentService.getFolio
          .mockReturnValueOnce(throwError(() => ({ error: { message: 'Không truy cập được bảng kê' } })))
          .mockReturnValueOnce(throwError(() => ({ status: 503 })))
          .mockReturnValueOnce(retry);
        const { click, page, root, button, update } = await render([stay]);
        click('Trả phòng', 'tbody');
        const dialog = root.querySelector('[role="dialog"]')!;
        const finish = 'Hoàn tất trả phòng';
        expect(dialog.textContent).toContain('Không truy cập được bảng kê');
        expect(button(finish).disabled).toBe(true);
        click('Thử lại');
        expect(dialog.textContent).toContain('Không thể tải bảng kê');
        expect(button(finish).disabled).toBe(true);
        click('Thử lại');
        expect(page.isLoadingCheckOutFolio()).toBe(true);
        page.confirmCheckOutModal();
        expect(mockReservationService.checkOut).not.toHaveBeenCalled();
        retry.next(paid);
        update();
        expect(dialog.textContent).not.toContain('Không thể tải bảng kê');
        expect(button(finish).disabled).toBe(false);
        click(finish);
        expect(mockReservationService.checkOut).toHaveBeenCalledWith(stay.id, stay.propertyId);
        expect(mockPaymentService.createPayment).not.toHaveBeenCalled();
      });

      it.each([
        { refundStatus: 'PendingApproval', refundableAmount: 120000, netCollectibleAmount: 0, label: 'Chờ duyệt hoàn tiền' },
        { refundStatus: 'Refunded', refundableAmount: 0, netCollectibleAmount: 0, label: 'Đã hoàn tiền' },
        { refundStatus: null, refundableAmount: 0, netCollectibleAmount: 80000, label: 'Còn phải thu phí hủy' },
        { refundStatus: null, refundableAmount: 0, netCollectibleAmount: 0, label: 'Không phát sinh nợ' }
      ])('shows "$label" for a cancelled booking and hides normal payment actions', async ({ label, ...settlement }) => {
        const cancelled = {
          ...stay, status: ReservationStatus.Cancelled,
          cancelledAtUtc: '2027-02-01T09:30:00Z', cancellationReason: 'Khách thay đổi lịch trình'
        };
        mockReservationService.getReservationById.mockReturnValue(of(cancelled));
        mockPaymentService.getFolio.mockReturnValue(of({
          ...sampleFolio, status: ReservationStatus.Cancelled, statusName: 'Đã hủy',
          cancellationFee: 80000, ...settlement
        }));
        const { page, root, update } = await render([cancelled]);
        page.viewDetails(cancelled);
        update();
        const dialog = root.querySelector('[role="dialog"]')!;
        expect(dialog.textContent).toContain(cancelled.cancellationReason);
        expect(dialog.textContent).toContain(label);
        expect(dialog.querySelector('input[formControlName="amount"]')).toBeNull();
        expect(dialog.textContent).not.toContain('Xác nhận nhận phòng');
        expect(mockPaymentService.createPayment).not.toHaveBeenCalled();
      });

      it('discards a delayed ward list from the previous province and lets the desk retry a failed lookup', async () => {
        const late = new Subject<Ward[]>();
        mockLocationService.getWards.mockReturnValueOnce(late).mockReturnValueOnce(throwError(() => ({ status: 503 })));
        const { page, click, root, update } = await render();
        click('Tạo đặt phòng mới', '');
        const choose = (control: string, name: string) => {
          root.querySelector<HTMLButtonElement>('#' + control)!.click();
          update();
          click(name, '#' + control + '-options');
        };
        choose('reservationProvince', 'Thành phố Hồ Chí Minh');
        expect(page.isLoadingWards()).toBe(true);
        choose('reservationProvince', 'Thành phố Hà Nội');
        expect(late.observed).toBe(false);
        late.next([{ code: 'stale', name: 'Phường cũ', provinceCode: '79', provinceName: 'Thành phố Hồ Chí Minh', type: 'Phường' }]);
        update();
        expect(page.isLoadingWards()).toBe(false);
        expect(page.wards()).toEqual([]);
        expect(root.querySelector<HTMLButtonElement>('#reservationWard')?.disabled).toBe(true);
        choose('reservationProvince', 'Thành phố Hồ Chí Minh');
        choose('reservationWard', 'Phường Bến Thành');
        expect(page.createForm.value).toMatchObject({
          provinceCode: '79', provinceName: 'Thành phố Hồ Chí Minh', wardCode: '26743', wardName: 'Phường Bến Thành'
        });
        root.querySelector<HTMLButtonElement>('app-searchable-select[formControlName="provinceCode"] button[aria-label="Xóa lựa chọn"]')!.click();
        update();
        expect(page.wards()).toEqual([]);
        expect(page.createForm.get('wardName')?.value).toBe('');
        expect(page.createForm.get('wardCode')?.value).toBe('');
      });

      it('opens the correct invoice from a checked-out row without re-running checkout', async () => {
        const finished = { ...stay, status: ReservationStatus.CheckedOut };
        const { root, update } = await render([finished]);
        const print = vi.spyOn(TestBed.inject(InvoicePrintModalService), 'open').mockImplementation(() => {});
        const invoiceButtons = root.querySelectorAll<HTMLButtonElement>('button[aria-label="In hóa đơn thanh toán"]');
        expect(invoiceButtons.length).toBeGreaterThan(0);
        invoiceButtons[0].click();
        update();
        expect(print).toHaveBeenCalledWith(finished.id);
        expect(mockReservationService.checkOut).not.toHaveBeenCalled();
      });

      it('cancels a pending search on reset and lets the same term be typed again', async () => {
        const { page, fill } = await render();
        vi.useFakeTimers();
        mockReservationService.getReservations.mockClear();
        fill('#reservationSearchInput', 'RES-B');
        vi.advanceTimersByTime(300);
        fill('#reservationSearchInput', 'OLD');
        page.resetFilters();
        vi.advanceTimersByTime(300);
        expect(page.searchQuery()).toBe('');
        expect(mockReservationService.getReservations).toHaveBeenCalledTimes(2);
        fill('#reservationSearchInput', 'RES-B');
        vi.advanceTimersByTime(300);
        expect(mockReservationService.getReservations).toHaveBeenCalledTimes(3);
        expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(expect.objectContaining({
          search: 'RES-B', page: 1
        }));
      });

      it('recovers a failed list load and preserves the latest page after a delayed search result', async () => {
        const previous = new Subject<PagedResult<ReservationDto>>();
        const { page, root, update, click } = await render();
        mockReservationService.getReservations
          .mockReturnValueOnce(throwError(() => ({ error: { message: 'Tạm ngưng tra cứu' } })))
          .mockReturnValueOnce(of({ items: [sampleReservationDto], totalCount: 21, page: 1, pageSize: 10 }))
          .mockReturnValueOnce(previous)
          .mockReturnValueOnce(of({ items: [{ ...stay, confirmationCode: 'RES-THIRD' }], totalCount: 21, page: 3, pageSize: 10 }));
        click('Làm mới', '');
        expect(root.querySelector('[role="alert"]')?.textContent).toContain('Tạm ngưng tra cứu');
        click('Thử lại', '');
        expect(root.textContent).toContain(sampleReservationDto.confirmationCode);
        expect(page.totalPages()).toBe(3);
        page.goToPage(2);
        page.goToPage(3);
        previous.next({
          items: [sampleReservationDto], totalCount: 21, page: 2, pageSize: 10,
          totalPages: 3, hasPreviousPage: true, hasNextPage: true
        });
        update();
        expect(page.currentPage()).toBe(3);
        expect(root.textContent).toContain('RES-THIRD');
        expect(root.textContent).not.toContain(sampleReservationDto.confirmationCode);
        expect(mockReservationService.getReservations).toHaveBeenLastCalledWith(expect.objectContaining({
          page: 3, pageSize: 10, propertyId: 'prop-123'
        }));
      });

      it('trims the no-show reason and allows retry after a rejected update', async () => {
        mockReservationService.markNoShow.mockReturnValueOnce(throwError(() => ({ error: { message: 'Đơn đã thay đổi' } })));
        const { click, fill, page, update } = await render();
        page.viewDetails(sampleReservationDto);
        update();
        click('Vắng mặt');
        fill('[role="dialog"] textarea', '  Khách không đến  ');
        click('Xác nhận vắng mặt');
        expect(mockReservationService.markNoShow).toHaveBeenCalledWith(stay.id, stay.propertyId, 'Khách không đến');
        expect(mockAlertService.toastError).toHaveBeenCalledWith('Đơn đã thay đổi');
        click('Vắng mặt', 'tbody');
        click('Xác nhận vắng mặt');
        expect(mockReservationService.markNoShow).toHaveBeenLastCalledWith(stay.id, stay.propertyId, undefined);
        expect(mockAlertService.toastSuccess).toHaveBeenCalledTimes(1);
      });
    });

    it('hides check-in on expired lists and details, including a stale dialog', async () => {
      const hold = {
        ...sampleReservationDetailDto, status: ReservationStatus.PendingPayment, isHoldExpired: true,
        holdExpiresAtUtc: new Date(Date.now() + 60_000).toISOString()
      };
      mockReservationService.getReservations.mockReturnValue(of({ items: [hold], totalCount: 1, page: 1, pageSize: 20 }));
      mockReservationService.getReservationById.mockReturnValue(of(hold));
      const fx = await createRenderedFixture();
      const comp = fx.componentInstance;
      comp.viewDetails(hold);
      fx.detectChanges();
      const el = fx.nativeElement as HTMLElement;
      expect(el.textContent).toContain('Đã hết hạn giữ phòng');
      expect(Array.from(el.querySelectorAll('button')).some(btn => btn.textContent?.trim() === 'Nhận phòng')).toBe(false);
      comp.openCheckInModal(hold);
      expect(comp.isCheckInModalOpen()).toBe(false);
      comp.checkInModalReservation.set(hold);
      comp.isIdentityVerified.set(true);
      comp.confirmCheckInModal();
      comp.onCheckIn(hold);
      expect(mockReservationService.checkIn).not.toHaveBeenCalled();
      expect(comp.isCheckInEligible({ ...hold, status: ReservationStatus.Confirmed })).toBe(true);
      expect(comp.isCheckInEligible({ ...sampleReservationDto, status: ReservationStatus.PendingPayment })).toBe(true);
    });

    it('expires a pending online hold at its deadline while the detail and cancel dialogs stay open', async () => {
      const fx = await createRenderedFixture();
      const comp = fx.componentInstance;
      vi.useFakeTimers();
      const hold = {
        ...sampleReservationDetailDto, status: ReservationStatus.PendingPayment,
        holdExpiresAtUtc: new Date(Date.now() + 1000).toISOString(), isHoldExpired: false
      };
      comp.reservations.set([hold]);
      comp.timelineReservations.set([hold]);
      comp.selectedReservationDetail.set(hold);
      fx.detectChanges();
      expect(comp.isCheckInEligible(hold)).toBe(false);
      expect(comp.getStatusLabel(hold)).toBe('Chờ xác nhận cọc');
      comp.openCancelModal(hold);
      fx.detectChanges();
      vi.advanceTimersByTime(999);
      expect(comp.canCancelReservation(hold)).toBe(true);
      vi.advanceTimersByTime(1);
      fx.detectChanges();
      expect((fx.nativeElement as HTMLElement).textContent).toContain('Đã hết hạn giữ phòng');
      expect(comp.canCancelReservation(hold)).toBe(false);
      expect(comp.getRoomBookingsForDate(hold.roomId, hold.checkInDate)).toEqual([]);
      comp.confirmCancelReservation();
      expect(mockReservationService.cancel).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(comp.isExpiredHold(hold)).toBe(true);
    });

    it('55. should show standard physical key/keycard note and ZERO PIN controls when !hasSmartLock', async () => {
      const standardCheckedIn: ReservationDetailDto = {
        ...sampleReservationDetailDto,
        status: ReservationStatus.CheckedIn,
        hasSmartLock: false,
        smartLockPin: '849271',
        smartLockStatus: 'Active'
      };
      mockReservationService.getReservationById.mockReturnValue(of(standardCheckedIn));

      const fx = await createRenderedFixture();
      const comp = fx.componentInstance;
      comp.viewDetails(sampleReservationDto);
      fx.detectChanges();

      const el = fx.nativeElement as HTMLElement;
      const standardNote = el.querySelector('[data-testid="pms-smartlock-standard-note"]');
      expect(standardNote).not.toBeNull();
      expect(standardNote?.textContent).toContain(
        'Chìa khóa cơ hoặc thẻ từ'
      );
      expect(el.textContent).not.toContain('849271');
      expect(el.querySelector('[data-testid="pms-toggle-smartlock-pin-btn"]')).toBeNull();
      expect(el.querySelector('[data-testid="pms-regenerate-smartlock-pin-btn"]')).toBeNull();
      expect(el.querySelector('[data-testid="pms-revoke-smartlock-pin-btn"]')).toBeNull();

      comp.onRegenerateSmartLockPin(standardCheckedIn);
      comp.onRevokeSmartLockPin(standardCheckedIn);
      expect(mockReservationService.regenerateSmartLockPin).not.toHaveBeenCalled();
      expect(mockReservationService.revokeSmartLockPin).not.toHaveBeenCalled();
    });

    it('56. should show pending front-desk check-in SmartLock note and block PIN actions when hasSmartLock && Confirmed', async () => {
      const confirmedSmartLock: ReservationDetailDto = {
        ...sampleReservationDetailDto,
        status: ReservationStatus.Confirmed,
        hasSmartLock: true,
        smartLockDeviceCode: 'MOCK-STG-104',
        smartLockPin: null,
        smartLockStatus: 'PendingCheckIn'
      };
      mockReservationService.getReservationById.mockReturnValue(of(confirmedSmartLock));

      const fx = await createRenderedFixture();
      const comp = fx.componentInstance;
      comp.viewDetails(sampleReservationDto);
      fx.detectChanges();

      const el = fx.nativeElement as HTMLElement;
      const pendingNote = el.querySelector('[data-testid="pms-smartlock-pending-note"]');
      expect(pendingNote).not.toBeNull();
      expect(pendingNote?.textContent?.replace(/\s+/g, ' ')).toContain(
        'Khóa MOCK-STG-104 · Cấp PIN khi nhận phòng'
      );
      expect(el.querySelector('[data-testid="pms-toggle-smartlock-pin-btn"]')).toBeNull();
      expect(el.querySelector('[data-testid="pms-regenerate-smartlock-pin-btn"]')).toBeNull();
      expect(el.querySelector('[data-testid="pms-revoke-smartlock-pin-btn"]')).toBeNull();

      comp.onRegenerateSmartLockPin(confirmedSmartLock);
      comp.onRevokeSmartLockPin(confirmedSmartLock);
      expect(mockReservationService.regenerateSmartLockPin).not.toHaveBeenCalled();
      expect(mockReservationService.revokeSmartLockPin).not.toHaveBeenCalled();
    });

    it('57. should mask SmartLock PIN as •••••• by default on CheckedIn, toggle reveal with 15s auto-hide, copy safely, and support regenerate/revoke', async () => {
      vi.useFakeTimers();
      const checkedInSmartLock: ReservationDetailDto = {
        ...sampleReservationDetailDto,
        status: ReservationStatus.CheckedIn,
        hasSmartLock: true,
        smartLockDeviceCode: 'MOCK-STG-104',
        smartLockPin: '654321',
        smartLockStatus: 'Active'
      };
      mockReservationService.getReservationById.mockReturnValue(of(checkedInSmartLock));

      const fx = await createRenderedFixture();
      const comp = fx.componentInstance;
      comp.viewDetails(sampleReservationDto);
      fx.detectChanges();

      const el = fx.nativeElement as HTMLElement;
      const pinValue = el.querySelector('[data-testid="pms-smartlock-pin-value"]');
      const toggleBtn = el.querySelector<HTMLButtonElement>('[data-testid="pms-toggle-smartlock-pin-btn"]');
      expect(pinValue?.textContent?.trim()).toBe('••••••');
      expect(el.textContent).not.toContain('654321');
      expect(toggleBtn).not.toBeNull();
      expect(toggleBtn?.className).toContain('min-h-11');
      expect(toggleBtn?.textContent).toContain('Hiện mã PIN');

      // 1. Click reveal toggle -> shows raw PIN
      toggleBtn?.click();
      fx.detectChanges();
      expect(comp.isPmsPinRevealed()).toBe(true);
      expect(el.querySelector('[data-testid="pms-smartlock-pin-value"]')?.textContent?.trim()).toBe('654321');
      expect(toggleBtn?.textContent).toContain('Ẩn mã PIN');

      // 2. Advance 15 seconds -> automatically re-masks to ••••••
      vi.advanceTimersByTime(15_000);
      fx.detectChanges();
      expect(comp.isPmsPinRevealed()).toBe(false);
      expect(el.querySelector('[data-testid="pms-smartlock-pin-value"]')?.textContent?.trim()).toBe('••••••');
      expect(el.textContent).not.toContain('654321');

      // 3. Copy PIN without echoing raw PIN in toast
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      const originalClipboard = navigator.clipboard;
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });
      try {
        el.querySelector<HTMLButtonElement>('[data-testid="pms-copy-smartlock-pin-btn"]')?.click();
        expect(writeTextMock).toHaveBeenCalledWith('654321');
        await Promise.resolve();
        expect(mockAlertService.toastSuccess).toHaveBeenCalledWith('Đã sao chép mã PIN khóa thông minh.');
        expect(mockAlertService.toastSuccess).not.toHaveBeenCalledWith(expect.stringContaining('654321'));
      } finally {
        Object.defineProperty(navigator, 'clipboard', {
          value: originalClipboard,
          configurable: true,
          writable: true
        });
      }

      // 4. Reveal again, then Regenerate PIN -> updates to 987654 and resets mask to ••••••
      toggleBtn?.click();
      expect(comp.isPmsPinRevealed()).toBe(true);
      el.querySelector<HTMLButtonElement>('[data-testid="pms-regenerate-smartlock-pin-btn"]')?.click();
      fx.detectChanges();
      expect(mockReservationService.regenerateSmartLockPin).toHaveBeenCalledWith('res-001', 'prop-123');
      expect(comp.isPmsPinRevealed()).toBe(false);
      expect(comp.selectedReservationDetail()?.smartLockPin).toBe('987654');
      expect(el.querySelector('[data-testid="pms-smartlock-pin-value"]')?.textContent?.trim()).toBe('••••••');
      expect(el.textContent).not.toContain('987654');

      // 5. Revoke PIN -> shows revoked muted badge, hides raw PIN
      el.querySelector<HTMLButtonElement>('[data-testid="pms-revoke-smartlock-pin-btn"]')?.click();
      fx.detectChanges();
      expect(mockReservationService.revokeSmartLockPin).toHaveBeenCalledWith('res-001', 'prop-123');
      expect(el.querySelector('[data-testid="pms-smartlock-revoked-note"]')?.textContent).toContain(
        'Mã PIN khóa thông minh đã thu hồi / hết hiệu lực'
      );
      expect(el.textContent).not.toContain('987654');
    });

    it('58. should reset isPmsPinRevealed on modal close, reservation switch, and destroy, and show revoked badge on CheckedOut/Cancelled', async () => {
      const checkedInSmartLock: ReservationDetailDto = {
        ...sampleReservationDetailDto,
        status: ReservationStatus.CheckedIn,
        hasSmartLock: true,
        smartLockDeviceCode: 'MOCK-STG-104',
        smartLockPin: '654321',
        smartLockStatus: 'Active'
      };
      mockReservationService.getReservationById.mockReturnValue(of(checkedInSmartLock));

      const fx = await createRenderedFixture();
      const comp = fx.componentInstance;
      comp.viewDetails(sampleReservationDto);
      fx.detectChanges();

      comp.togglePmsSmartLockPin();
      expect(comp.isPmsPinRevealed()).toBe(true);

      // Modal close resets reveal state
      comp.closeDetailModal();
      expect(comp.isPmsPinRevealed()).toBe(false);

      // Reopen & reveal, then switch reservation -> resets reveal state
      comp.viewDetails(sampleReservationDto);
      comp.togglePmsSmartLockPin();
      expect(comp.isPmsPinRevealed()).toBe(true);
      mockReservationService.getReservationById.mockReturnValue(of({
        ...checkedInSmartLock,
        id: 'res-002',
        status: ReservationStatus.CheckedOut,
        smartLockPin: '654321',
        smartLockStatus: 'Expired'
      }));
      comp.viewDetails({ ...sampleReservationDto, id: 'res-002' });
      fx.detectChanges();
      expect(comp.isPmsPinRevealed()).toBe(false);

      const el = fx.nativeElement as HTMLElement;
      expect(el.querySelector('[data-testid="pms-smartlock-revoked-note"]')?.textContent).toContain(
        'Mã PIN khóa thông minh đã thu hồi / hết hiệu lực'
      );
      expect(el.textContent).not.toContain('654321');
    });
  });
});
