import { JSDOM } from 'jsdom';

if (typeof document === 'undefined') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost'
  });
  const win = dom.window;
  (globalThis as any).window = win;
  (globalThis as any).document = win.document;
  (globalThis as any).HTMLElement = win.HTMLElement;
  (globalThis as any).customElements = win.customElements;
  (globalThis as any).Node = win.Node;
  (globalThis as any).MutationObserver = win.MutationObserver;
}

import '@angular/compiler';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { signal, WritableSignal } from '@angular/core';
import { Subject, of } from 'rxjs';
import { RoomsPage, ExtendedRoomDto } from './rooms.page';
import { RoomService } from '../../core/services/room.service';
import { SmartLockService } from '../../core/services/smart-lock.service';
import { SmartLockAccessLogDto } from '../../core/models/smart-lock.model';
import { ReservationService } from '../../core/services/reservation.service';
import { RoomTypeService } from '../../core/services/room-type.service';
import { PaymentService } from '../../core/services/payment.service';
import { ServiceCatalogService } from '../../core/services/service-catalog.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import { RoomStatus } from '../../core/models/enums';
import { ReservationDto, RentalType, ReservationStatus } from '../../core/models/reservation.model';
import { FolioDto } from '../../core/models/payment.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('RoomsPage — Timeline Gantt Chart & Minibar Folio Tests', () => {
  let fixture: ComponentFixture<RoomsPage>;
  let component: RoomsPage;
  let mockRoomService: any;
  let mockReservationService: any;
  let mockRoomTypeService: any;
  let mockPaymentService: any;
  let mockAuthService: any;
  let mockAlertService: any;
  let activePropertyIdSignal: WritableSignal<string | null>;
  const smartLock = { getDevices: () => of({ items: [] }), getAccessLogs: vi.fn(() => of<SmartLockAccessLogDto[]>([])) };

  const sampleRooms: ExtendedRoomDto[] = [
    {
      id: 'room-101',
      roomNumber: '101',
      floor: 1,
      roomTypeId: 'rt-std',
      roomTypeName: 'Standard Double',
      roomTypeCode: 'STD',
      notes: null,
      isActive: true,
      status: RoomStatus.Clean,
      basePrice: 500000,
      createdAtUtc: '2026-10-01T00:00:00Z'
    },
    {
      id: 'room-102',
      roomNumber: '102',
      floor: 1,
      roomTypeId: 'rt-dlx',
      roomTypeName: 'Deluxe Suite',
      roomTypeCode: 'DLX',
      notes: null,
      isActive: true,
      status: RoomStatus.Occupied,
      basePrice: 900000,
      createdAtUtc: '2026-10-01T00:00:00Z',
      activeReservation: {
        id: 'res-999',
        tenantId: 'tenant-1',
        propertyId: 'prop-1',
        roomId: 'room-102',
        roomNumber: '102',
        roomTypeId: 'rt-dlx',
        roomTypeName: 'Deluxe Suite',
        numberOfGuests: 2,
        confirmationCode: 'RES-102-ABC',
        guestName: 'Nguyễn Văn A',
        guestEmail: 'nguyenvana@gmail.com',
        rentalType: RentalType.Overnight,
        status: ReservationStatus.CheckedIn,
        checkInDate: '2026-10-18',
        checkOutDate: '2026-10-20',
        startAtUtc: '2026-10-18T14:00:00Z',
        endAtUtc: '2026-10-20T12:00:00Z',
        totalAmount: 1800000,
        currency: 'VND',
        createdAtUtc: '2026-10-18T10:00:00Z'
      }
    }
  ];

  const sampleFolio: FolioDto = {
    reservationId: 'res-999',
    confirmationCode: 'RES-102-ABC',
    guestName: 'Nguyễn Văn A',
    guestEmail: 'nguyenvana@gmail.com',
    roomId: 'room-102',
    roomNumber: '102',
    status: 3,
    statusName: 'CheckedIn',
    rentalType: 3,
    checkInDate: '2026-10-18',
    checkOutDate: '2026-10-20',
    startAtUtc: '2026-10-18T14:00:00Z',
    endAtUtc: '2026-10-20T12:00:00Z',
    totalAmount: 1800000,
    paidAmount: 500000,
    remainingBalance: 1300000,
    isFullyPaid: false,
    payments: [],
    baseRoomAmount: 1800000,
    surchargesAmount: 0,
    servicesAmount: 0,
    breakdown: [
      { description: 'Tiền phòng Deluxe Suite 2 đêm', unitPrice: 900000, quantity: 2, amount: 1800000, category: 'Room' }
    ]
  };

  beforeEach(() => {
    activePropertyIdSignal = signal<string | null>('prop-1');

    mockRoomService = {
      getRooms: vi.fn().mockReturnValue(of({ items: sampleRooms, totalCount: 2 })),
      updateRoomStatus: vi.fn().mockReturnValue(of({}))
    };

    mockReservationService = {
      getTimelineReservations: vi.fn(() => of([sampleRooms[1].activeReservation!])),
      getReservations: vi.fn().mockReturnValue(of({ items: [sampleRooms[1].activeReservation!], totalCount: 1 })),
      createReservation: vi.fn().mockReturnValue(of(sampleRooms[1].activeReservation!)),
      addFolioItem: vi.fn().mockReturnValue(of({
        ...sampleFolio,
        totalAmount: 1825000,
        surchargesAmount: 25000,
        remainingBalance: 1325000,
        breakdown: [
          ...sampleFolio.breakdown!,
          { description: 'Nước tăng lực Redbull (Bò Húc)', unitPrice: 25000, quantity: 1, amount: 25000, category: 'Minibar' }
        ]
      }))
    };

    mockRoomTypeService = {
      getRoomTypes: vi.fn().mockReturnValue(of({ items: [{ id: 'rt-std', name: 'Standard Double' }], totalCount: 1 }))
    };

    mockPaymentService = {
      getFolio: vi.fn().mockReturnValue(of(sampleFolio))
    };

    mockAuthService = {
      activeRoleName: signal('Manager'),
      activePropertyId: activePropertyIdSignal,
      hasPermission: vi.fn((code: string, mask: number) => code === 'HOUSEKEEPING' && mask === 4),
      currentUser$: of({ email: 'reception@hotel.com', role: 'Staff' })
    };

    mockAlertService = {
      toastSuccess: vi.fn(),
      toastError: vi.fn(),
      toastInfo: vi.fn()
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [RoomsPage],
      providers: [
        { provide: SmartLockService, useValue: smartLock },
        { provide: RoomService, useValue: mockRoomService },
        { provide: ReservationService, useValue: mockReservationService },
        { provide: RoomTypeService, useValue: mockRoomTypeService },
        { provide: PaymentService, useValue: mockPaymentService },
        { provide: ServiceCatalogService, useValue: { list: () => of([{ isActive: true, code: 'MINI-REDBULL', name: 'Nước tăng lực Redbull (Bò Húc)', unitPrice: 25000, category: 'Minibar', unit: 'lon' }, { isActive: false, code: 'DISABLED' }]) } },
        { provide: AuthService, useValue: mockAuthService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    });

    fixture = TestBed.createComponent(RoomsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('blocks whitespace, fractional floors and excessive lengths until the room is valid', () => {
    mockRoomService.createRoom = vi.fn(() => of({}));
    component.openCreateRoomModal();
    component.roomCrudForm.patchValue({ roomTypeId: 'rt-std', roomNumber: 'A'.repeat(20), floor: 0, notes: 'B'.repeat(500) });
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const form = root.querySelector<HTMLInputElement>('#room-crud-floor')!.form!;
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(submit.disabled).toBe(false);
    for (const [field, invalid] of [
      ['roomNumber', '    '], ['roomNumber', 'A'.repeat(21)], ['notes', 'B'.repeat(501)],
      ['floor', '1.2'], ['floor', '-1'], ['floor', '2147483648']
    ] as const) {
      const control = component.roomCrudForm.controls[field];
      const previous = control.value;
      const input = form.querySelector<HTMLInputElement>('input[formControlName="' + field + '"]')!;
      input.value = invalid;
      input.dispatchEvent(new input.ownerDocument.defaultView!.Event('input'));
      input.dispatchEvent(new input.ownerDocument.defaultView!.Event('blur'));
      fixture.detectChanges();
      expect(submit.disabled).toBe(true);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(root.querySelector('#' + input.getAttribute('aria-describedby'))?.textContent).toBeTruthy();
      component.submitRoomCrud();
      expect(mockRoomService.createRoom).not.toHaveBeenCalled();
      control.setValue(previous);
      expect(component.roomCrudForm.valid).toBe(true);
    }
    component.roomCrudForm.patchValue({ roomNumber: '  A-101 ', floor: 100 });
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(submit.disabled).toBe(false);
    submit.click();
    expect(mockRoomService.createRoom).toHaveBeenCalledWith({
      roomNumber: 'A-101', floor: 100, roomTypeId: 'rt-std', notes: 'B'.repeat(500)
    });
  });

  it('keeps the 101st room, room type, active stay and calendar booking', () => {
    const result = <T>(items: T[], page: number) => of({
      items: items.slice((page - 1) * 100, page * 100), page, pageSize: 100,
      totalCount: items.length, totalPages: Math.ceil(items.length / 100)
    });
    const rooms = Array.from({ length: 101 }, (_, i) =>
      ({ ...sampleRooms[0], id: 'r' + i, roomNumber: String(i + 1) }));
    const bookings = rooms.map(room => ({ ...sampleRooms[1].activeReservation!, roomId: room.id }));
    mockRoomService.getRooms.mockImplementation(({ page }: { page: number }) => result(rooms, page));
    mockRoomTypeService.getRoomTypes.mockImplementation((_: unknown, page: number) =>
      result(rooms.map(room => ({ id: room.id, name: room.roomNumber })), page));
    mockReservationService.getReservations.mockImplementation(({ page }: { page: number }) =>
      result(bookings, page));

    mockReservationService.getTimelineReservations.mockReturnValue(of(bookings));
    component.loadData();
    expect(component.rooms()).toHaveLength(101);
    expect(component.tableList.rows()).toHaveLength(10);
    component.tableList.setSort('roomNumber', 'desc');
    expect(component.tableList.rows()[0].roomNumber).toBe('101');
    component.tableList.page.set(2);
    component.searchQuery.set('101');
    expect(component.tableList.current()).toBe(1);
    expect(component.tableList.rows().map(room => room.id)).toEqual(['r100']);
    component.resetRoomFilters();
    expect(component.roomsByFloor()[0].rooms).toHaveLength(101);
    expect(component.rooms()[100].activeReservation?.roomId).toBe('r100');
    expect(component.allTimelineReservations()).toHaveLength(101);
    expect(component.roomTypes()).toHaveLength(101);
    expect(component.isLoading()).toBe(false);
  });

  it('requests the visible calendar range again when the dates or day count change', () => {
    component.timelineStartDate.set('2026-12-26');
    component.setTimelineDays(14);
    expect(mockReservationService.getTimelineReservations).toHaveBeenLastCalledWith(
      'prop-1', '2026-12-26', '2027-01-08');
    component.nextTimeline();
    expect(mockReservationService.getTimelineReservations).toHaveBeenLastCalledWith(
      'prop-1', '2027-01-09', '2027-01-22');
  });

  it('does not expose walk-in slots until the calendar loads successfully', () => {
    fixture.detectChanges();
    const pending = new Subject<never>();
    mockReservationService.getTimelineReservations.mockReturnValueOnce(pending);
    component.viewMode.set('timeline');
    component.loadTimelineReservations();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Đang tải lịch đặt phòng');
    expect(root.querySelector('button[aria-label^="Nhận phòng nhanh cho phòng"]')).toBeNull();
    pending.error(new Error('offline'));
    fixture.detectChanges();
    expect(root.textContent).toContain('Không thể tải lịch đặt phòng');
    expect(root.querySelector('button[aria-label^="Nhận phòng nhanh cho phòng"]')).toBeNull();
    component.loadTimelineReservations();
    fixture.detectChanges();
    expect(component.timelineState()).toBe('ready');
    expect(root.querySelector('button[aria-label^="Nhận phòng nhanh cho phòng"]')).not.toBeNull();
  });

  it('distinguishes a missing rate from a zero rate on the room board', () => {
    const root = fixture.nativeElement as HTMLElement;
    const room = { ...sampleRooms[0] };
    component.rooms.set([{ ...room, basePrice: undefined } as unknown as ExtendedRoomDto]);
    fixture.detectChanges();
    expect(root.textContent).toContain('Chưa có giá');
    component.rooms.set([{ ...room, basePrice: 0 }]);
    fixture.detectChanges();
    expect(root.textContent).not.toContain('Chưa có giá');
    expect(root.textContent).toMatch(/0\s*₫/);
  });

  it('groups numeric and serialized floors together when filtering and clearing', () => {
    mockRoomService.getRooms.mockReturnValue(of({ items: [
      sampleRooms[0],
      { ...sampleRooms[1], floor: '2' },
      { ...sampleRooms[0], id: 'room-201', roomNumber: '201', floor: 2 },
    ] }));
    component.loadData();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const toggle = root.querySelector<HTMLButtonElement>('[data-testid="room-more-filters"]')!;
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(component.availableFloors()).toEqual([1, 2]);
    const select = root.querySelector<HTMLSelectElement>('select[aria-label="Lọc theo tầng"]')!;
    select.value = '2';
    select.dispatchEvent(new select.ownerDocument.defaultView!.Event('change'));
    expect(component.filteredRooms()).toHaveLength(2);
    expect(component.roomsByFloor().map(group => group.floor)).toEqual([2]);
    component.resetRoomFilters();
    expect(component.filteredRooms()).toHaveLength(3);
  });

  it('withholds a clean room from walk-in until turnover ends', () => {
    fixture.detectChanges();
    const room = { ...component.rooms()[0], isActive: true, status: RoomStatus.Clean,
      turnoverEndsAtUtc: new Date(Date.now() + 60_000).toISOString() };
    component.rooms.set([room]);
    expect(component.isWaiting(room)).toBe(true);
    expect(component.getRoomStatusLabel(room)).toContain('Chờ đến');
    expect(component.cleanRoomsCount()).toBe(0);
    expect(component.cleanRoomsList()).toEqual([]);
    expect(component.isReady({ ...room, turnoverEndsAtUtc: new Date(Date.now() - 1).toISOString() })).toBe(true);
  });

  it('filters the rack by status and allows clearing all filters after an empty search', () => {
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('[data-testid="room-filter-Clean"]')!.click();
    fixture.detectChanges();
    expect(component.selectedStatus()).toBe('Clean');
    expect(component.filteredRooms()).toEqual(component.rooms().filter(room => room.status === RoomStatus.Clean));
    component.searchQuery.set('no such room');
    component.selectedFloor.set(1);
    component.selectedRoomTypeId.set('rt-std');
    fixture.detectChanges();
    expect(component.filteredRooms()).toHaveLength(0);
    root.querySelector<HTMLButtonElement>('app-empty-state button')!.click();
    expect(component.hasRoomFilters()).toBe(false);
    expect(component.filteredRooms()).toEqual(component.rooms());
  });

  it.each([
    [409, 'Trạng thái đã thay đổi'],
    [403, 'Liên hệ quản lý ca']
  ] as const)('explains a room status error (%s) before the next action', (status, hint) => {
    mockAuthService.hasPermission = vi.fn().mockReturnValue(true);
    const room = { ...component.rooms()[0], status: RoomStatus.Dirty };
    const result = new Subject<never>();
    mockRoomService.updateRoomStatus.mockReturnValueOnce(result);
    component.changeRoomStatus(room, RoomStatus.Cleaning);
    result.error({ status });
    expect(component.roomUpdateErrors().get(room.id)).toContain(hint);
    expect(component.updatingRooms().has(room.id)).toBe(false);
  });

  it('prevents duplicate room updates and provides a recovery path after failure', () => {
    mockAuthService.hasPermission = vi.fn().mockReturnValue(true);
    const room = { ...component.rooms()[0], status: RoomStatus.Dirty };
    const result = new Subject<never>();
    mockRoomService.updateRoomStatus.mockReturnValueOnce(result);
    component.changeRoomStatus(room, RoomStatus.Cleaning);
    component.changeRoomStatus(room, RoomStatus.Cleaning);
    expect(mockRoomService.updateRoomStatus).toHaveBeenCalledTimes(1);
    expect(component.updatingRooms().has(room.id)).toBe(true);
    result.error(new Error('offline'));
    expect(component.updatingRooms().has(room.id)).toBe(false);
    expect(component.roomUpdateErrors().get(room.id)).toContain('Làm mới');
    component.changeRoomStatus(room, RoomStatus.Cleaning);
    expect(mockRoomService.updateRoomStatus).toHaveBeenCalledTimes(1);
    component.loadData();
    expect(component.roomUpdateErrors().has(room.id)).toBe(false);
  });

  it('opens room actions without changing housekeeping status and closes the previous room', () => {
    const root = fixture.nativeElement as HTMLElement;
    const statusChange = vi.spyOn(component, 'changeRoomStatus');
    const cards = root.querySelectorAll<HTMLButtonElement>('[data-testid="room-rack-card"] > button');
    expect(cards.length).toBe(2);
    cards[0].click();
    fixture.detectChanges();
    expect(cards[0].getAttribute('aria-expanded')).toBe('true');
    cards[1].click();
    fixture.detectChanges();
    expect(cards[0].getAttribute('aria-expanded')).toBe('false');
    expect(cards[1].getAttribute('aria-expanded')).toBe('true');
    cards[1].click();
    expect(component.expandedRoomId()).toBeNull();
    expect(statusChange).not.toHaveBeenCalled();
  });

  it('1. should mount with Rack view and load initial rooms and reservations', () => {
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Theo tầng');
    expect(root.textContent).toContain('Lịch phòng');
    expect(root.textContent).toContain('Khách tại quầy');
    expect(root.textContent).not.toMatch(/Rack|Gantt|Walk-in/i);
    expect(root.querySelector('[data-testid="room-filter-Clean"]')?.textContent).toContain('Sẵn sàng');
    expect(component.viewMode()).toBe('rack');
    expect(component.rooms().length).toBe(2);
    expect(component.cleanRoomsCount()).toBe(1);
  });

  it('2. should toggle viewMode to timeline Gantt chart and compute 7-day columns', () => {
    component.viewMode.set('timeline');
    expect(component.viewMode()).toBe('timeline');
    expect(component.timelineDaysCount()).toBe(7);

    const dates = component.timelineDates();
    expect(dates.length).toBe(7);
    expect(dates[0].dateStr).toBeDefined();
    expect(dates[0].dayOfWeek).toBeDefined();
  });

  it('3. should support Timeline 14-day zoom and navigation', () => {
    component.timelineDaysCount.set(14);
    expect(component.timelineDates().length).toBe(14);

    const initialStart = component.timelineStartDate();
    component.nextTimeline();
    expect(component.timelineStartDate()).not.toBe(initialStart);

    component.todayTimeline();
    expect(component.timelineStartDate()).toBe(initialStart);
  });

  it('4. should match cell booking on timeline date intervals correctly', () => {
    component.allTimelineReservations.set([sampleRooms[1].activeReservation!]);

    // Room 102 has booking from 2026-10-18 to 2026-10-20
    const bookingOn18 = component.getCellBooking(sampleRooms[1], '2026-10-18');
    expect(bookingOn18).not.toBeNull();
    expect(bookingOn18?.confirmationCode).toBe('RES-102-ABC');

    const bookingOn19 = component.getCellBooking(sampleRooms[1], '2026-10-19');
    expect(bookingOn19).not.toBeNull();

    // After checkout date
    const bookingOn25 = component.getCellBooking(sampleRooms[1], '2026-10-25');
    expect(bookingOn25).toBeNull();
  });

  it('5. should open Minibar Folio modal and fetch live folio balance', () => {
    component.allTimelineReservations.set([sampleRooms[1].activeReservation!]);
    component.openFolioModalForRoom(sampleRooms[1]);

    expect(component.isFolioModalOpen()).toBe(true);
    expect(component.selectedFolioRoom()?.id).toBe('room-102');
    expect(mockPaymentService.getFolio).toHaveBeenCalledWith('res-999', 'prop-1');
    expect(component.currentFolio()?.totalAmount).toBe(1800000);
  });

  it('rejects an old branch item and manual charges by reception', () => {
    mockAuthService.hasPermission = vi.fn().mockReturnValue(false);
    component.openFolioModalForReservation(sampleRooms[1].activeReservation!);
    const item = component.catalog.items()[0];
    component.customItemName.set('Phí');
    component.customItemPrice.set(10000);
    component.submitCustomFolioItem();
    activePropertyIdSignal.set('other');
    expect(component.catalog.items()).toEqual([]);
    component.addQuickMinibarItem(item);
    expect(mockReservationService.addFolioItem).not.toHaveBeenCalled();
  });

  it('6. should add quick Minibar item and update folio state with new balance', () => {
    mockAuthService.hasPermission = vi.fn().mockReturnValue(true);
    component.openFolioModalForReservation(sampleRooms[1].activeReservation!);

    expect(component.catalog.items()).toHaveLength(1);
    const redbullItem = component.catalog.items().find(i => i.code === 'MINI-REDBULL')!;
    component.addQuickMinibarItem(redbullItem);

    expect(mockReservationService.addFolioItem).toHaveBeenCalledWith(
      'res-999',
      expect.objectContaining({
        itemCode: 'MINI-REDBULL',
        unitPrice: 25000,
        category: 'Minibar'
      })
    );

    expect(mockAlertService.toastSuccess).toHaveBeenCalled();
    expect(component.currentFolio()?.totalAmount).toBe(1825000);
  });

  it('7. should submit custom incidental item into Folio', () => {
    mockAuthService.hasPermission = vi.fn().mockReturnValue(true);
    component.openFolioModalForReservation(sampleRooms[1].activeReservation!);

    component.customItemName.set('Đền bù vỡ cốc thủy tinh');
    component.customItemPrice.set(50000);

    component.submitCustomFolioItem();

    expect(mockReservationService.addFolioItem).toHaveBeenCalledWith(
      'res-999',
      expect.objectContaining({
        itemCode: 'CUSTOM-INCIDENTAL',
        description: 'Đền bù vỡ cốc thủy tinh',
        unitPrice: 50000
      })
    );
  });

  it('8. should submit Walk-in atomically with immediateCheckIn=true, without fake email or separate updateRoomStatus call', () => {
    component.openQuickWalkinForRoom(sampleRooms[0]);
    component.walkinForm.patchValue({
      guestName: 'Trần Văn Walkin',
      guestPhone: '0909888777',
      guestEmail: ''
    });

    component.submitWalkin();

    expect(mockReservationService.createReservation).toHaveBeenCalledWith(
      expect.objectContaining({
        roomId: 'room-101',
        guestName: 'Trần Văn Walkin',
        guestEmail: undefined,
        immediateCheckIn: true
      })
    );
    expect(mockRoomService.updateRoomStatus).not.toHaveBeenCalled();
    expect(mockAlertService.toastSuccess).toHaveBeenCalled();
  });

  it('9. should forward trimmed optional guestEmail when entered on Walk-in form', () => {
    component.openQuickWalkinForRoom(sampleRooms[0]);
    component.walkinForm.patchValue({
      guestName: 'Lê Thị Email',
      guestEmail: '  le.thi@example.com  '
    });

    component.submitWalkin();

    expect(mockReservationService.createReservation).toHaveBeenCalledWith(
      expect.objectContaining({
        guestName: 'Lê Thị Email',
        guestEmail: 'le.thi@example.com',
        immediateCheckIn: true
      })
    );
  });

  it('10. should allow Receptionist with HOUSEKEEPING:Update (4) to toggle Dirty/Cleaning 1-click and hide buttons for view-only roles', () => {
    const dirtyRoom: ExtendedRoomDto = {
      ...sampleRooms[0],
      id: 'room-103',
      roomNumber: '103',
      status: RoomStatus.Dirty
    };
    const cleaningRoom: ExtendedRoomDto = {
      ...sampleRooms[0],
      id: 'room-104',
      roomNumber: '104',
      status: RoomStatus.Cleaning
    };

    component.rooms.set([dirtyRoom, cleaningRoom]);
    component.viewMode.set('rack');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(component.canUpdateHousekeeping()).toBe(true);
    expect(el.querySelector('[data-testid="rack-start-cleaning-btn"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="rack-complete-cleaning-btn"]')).not.toBeNull();

    component.changeRoomStatus(dirtyRoom, RoomStatus.Cleaning);
    expect(mockRoomService.updateRoomStatus).toHaveBeenCalledWith('room-103', RoomStatus.Cleaning, RoomStatus.Dirty);

    // View-only role: neither HOUSEKEEPING:4 nor ROOMS:4
    mockRoomService.updateRoomStatus.mockClear();
    mockAuthService.hasPermission = vi.fn().mockReturnValue(false);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [RoomsPage],
      providers: [
        { provide: RoomService, useValue: mockRoomService },
        { provide: ReservationService, useValue: mockReservationService },
        { provide: RoomTypeService, useValue: mockRoomTypeService },
        { provide: PaymentService, useValue: mockPaymentService },
        { provide: ServiceCatalogService, useValue: { list: () => of([{ isActive: true, code: 'MINI-REDBULL', name: 'Nước tăng lực Redbull (Bò Húc)', unitPrice: 25000, category: 'Minibar', unit: 'lon' }, { isActive: false, code: 'DISABLED' }]) } },
        { provide: AuthService, useValue: mockAuthService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    });
    const viewOnlyFixture = TestBed.createComponent(RoomsPage);
    const viewOnlyComp = viewOnlyFixture.componentInstance;
    viewOnlyComp.rooms.set([dirtyRoom, cleaningRoom]);
    viewOnlyComp.viewMode.set('rack');
    viewOnlyFixture.detectChanges();

    expect(viewOnlyComp.canUpdateHousekeeping()).toBe(false);
    const viewOnlyEl = viewOnlyFixture.nativeElement as HTMLElement;
    expect(viewOnlyEl.querySelector('[data-testid="rack-start-cleaning-btn"]')).toBeNull();
    expect(viewOnlyEl.querySelector('[data-testid="rack-complete-cleaning-btn"]')).toBeNull();

    viewOnlyComp.onRoomCardClicked(dirtyRoom);
    expect(mockRoomService.updateRoomStatus).not.toHaveBeenCalled();
  });

  it('discards pending lock events when another room opens or the drawer closes', () => {
    const first = new Subject<SmartLockAccessLogDto[]>();
    const second = new Subject<SmartLockAccessLogDto[]>();
    smartLock.getAccessLogs.mockReturnValueOnce(first).mockReturnValueOnce(second);
    component.openSmartLockDrawer(sampleRooms[0]);
    expect(first.observed).toBe(true);
    component.openSmartLockDrawer(sampleRooms[1]);
    expect(first.observed).toBe(false);
    expect(second.observed).toBe(true);
    second.next([{
      id: 'event-2', roomId: sampleRooms[1].id, action: 'TestConnection',
      actorName: 'Lễ tân', maskedPin: '******', createdAtUtc: '2026-12-05T08:45:00Z'
    }]);
    first.next([]);
    expect(component.smartLockAccessLogs()[0].roomId).toBe(sampleRooms[1].id);
    component.closeSmartLockDrawer();
    expect(second.observed).toBe(false);
    expect(component.smartLockAccessLogs()).toEqual([]);
  });

  it('11. should keep SmartLock and edit controls contained inside wrap-safe room rack cards (BUG-W10-05)', () => {
    const longCodeRoom: ExtendedRoomDto = {
      ...sampleRooms[0],
      id: 'room-w10-101',
      roomNumber: 'W10-101',
      roomTypeName: 'Garden View Balcony Deluxe Suite'
    };
    const siblingRoom: ExtendedRoomDto = {
      ...sampleRooms[1],
      id: 'room-w10-102',
      roomNumber: 'W10-102'
    };

    component.rooms.set([longCodeRoom, siblingRoom]);
    component.viewMode.set('rack');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const grid = el.querySelector<HTMLElement>('[data-testid="rooms-rack-grid"]');
    const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-testid="room-rack-card"]'));
    const smartLockButtons = Array.from(el.querySelectorAll<HTMLButtonElement>('[data-testid="room-smartlock-btn"]'));

    expect(grid).not.toBeNull();
    expect(grid?.className).toContain('grid-cols-1');
    expect(grid?.className).toContain('xl:grid-cols-4');
    expect(grid?.className).not.toContain('xl:grid-cols-6');

    expect(cards.length).toBe(2);
    expect(smartLockButtons.length).toBe(2);

    for (const card of cards) {
      expect(card.className).toContain('min-w-0');
      expect(card.className).toContain('overflow-hidden');
      const smartLockBtn = card.querySelector<HTMLButtonElement>('[data-testid="room-smartlock-btn"]');
      expect(smartLockBtn).not.toBeNull();
      expect(smartLockBtn?.className).toContain('min-h-11');
      expect(smartLockBtn?.className).toContain('min-w-11');
      expect(smartLockBtn?.closest('div.flex-wrap')).not.toBeNull();
    }

    const drawerSpy = vi.spyOn(component, 'openSmartLockDrawer').mockImplementation(() => {});
    smartLockButtons[0].click();
    expect(drawerSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'room-w10-101' }));
  });
});
