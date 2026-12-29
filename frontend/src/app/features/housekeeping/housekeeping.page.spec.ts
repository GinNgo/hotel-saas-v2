import '@angular/compiler';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError, Subject } from 'rxjs';
import { HousekeepingPage } from './housekeeping.page';
import { RoomService } from '../../core/services/room.service';
import { HousekeepingService } from '../../core/services/housekeeping.service';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { NotificationItem, RealtimeConnectionState } from '../../shared/components/notification-bell/notification-bell.model';
import { RoomDto } from '../../core/models/room.model';
import { RoomStatus } from '../../core/models/enums';
import { HousekeepingPriority, HousekeepingStaffOptionDto, HousekeepingTaskDto, HousekeepingTaskStatus } from '../../core/models/housekeeping.model';
import { HttpErrorResponse } from '@angular/common/http';

describe('HousekeepingPage Logic, Pagination & Server-Side Filtering', () => {
  let mockRoomService: any;
  let mockAlertService: any;
  let mockAuthService: any;

  const samplePage1Rooms: RoomDto[] = [
    {
      id: 'room-1',
      roomNumber: '101',
      floor: 1,
      status: RoomStatus.Clean,
      isActive: true,
      roomTypeId: 'type-1',
      roomTypeName: 'Deluxe Double',
      roomTypeCode: 'DLX',
      basePrice: 1200000,
      notes: null,
      createdAtUtc: '2026-10-09T10:00:00Z'
    },
    {
      id: 'room-2',
      roomNumber: '102',
      floor: 1,
      status: RoomStatus.Dirty,
      isActive: true,
      roomTypeId: 'type-2',
      roomTypeName: 'Standard Twin',
      roomTypeCode: 'STD',
      basePrice: 800000,
      notes: null,
      createdAtUtc: '2026-10-09T10:00:00Z'
    },
    {
      id: 'room-3',
      roomNumber: '201',
      floor: 2,
      status: RoomStatus.Cleaning,
      isActive: true,
      roomTypeId: 'type-1',
      roomTypeName: 'Deluxe Double',
      roomTypeCode: 'DLX',
      basePrice: 1200000,
      notes: null,
      createdAtUtc: '2026-10-09T10:00:00Z'
    },
    {
      id: 'room-4',
      roomNumber: '202',
      floor: 2,
      status: RoomStatus.Occupied,
      isActive: true,
      roomTypeId: 'type-2',
      roomTypeName: 'Standard Twin',
      roomTypeCode: 'STD',
      basePrice: 800000,
      notes: null,
      createdAtUtc: '2026-10-09T10:00:00Z'
    },
    {
      id: 'room-5',
      roomNumber: '301',
      floor: 3,
      status: RoomStatus.OutOfService,
      isActive: true,
      roomTypeId: 'type-3',
      roomTypeName: 'Suite',
      roomTypeCode: 'SUI',
      basePrice: 2000000,
      notes: null,
      createdAtUtc: '2026-10-09T10:00:00Z'
    }
  ];

  const samplePage2Rooms: RoomDto[] = [
    {
      id: 'room-101-deep',
      roomNumber: '501',
      floor: 5,
      status: RoomStatus.Dirty,
      isActive: true,
      roomTypeId: 'type-1',
      roomTypeName: 'Deluxe Double',
      roomTypeCode: 'DLX',
      basePrice: 1500000,
      notes: null,
      createdAtUtc: '2026-10-09T10:00:00Z'
    }
  ];

  const pages: HousekeepingPage[] = [];
  afterEach(() => {
    for (const page of pages.splice(0)) page.ngOnDestroy();
  });

  beforeEach(() => {
    mockRoomService = {
      getRooms: vi.fn().mockReturnValue(of({ items: samplePage1Rooms, totalCount: 150 })),
      updateRoomStatus: vi.fn(),
      roomStatusChanged: signal<any>(null)
    };

    mockAlertService = {
      confirmAction: vi.fn().mockResolvedValue(true),
      toastSuccess: vi.fn(),
      toastWarning: vi.fn(),
      toastError: vi.fn()
    };

    mockAuthService = {
      hasPermission: vi.fn().mockReturnValue(true),
      activePropertyId: signal<string | null>('prop-1')
    };
  });

  function createComponent(): HousekeepingPage {
    const injector = Injector.create({
      providers: [
        { provide: RoomService, useValue: mockRoomService },
        { provide: AlertService, useValue: mockAlertService },
        { provide: AuthService, useValue: mockAuthService }
      ]
    });
    const page = runInInjectionContext(injector, () => new HousekeepingPage());
    pages.push(page);
    return page;
  }

  it('loads rooms and calculates KPI counts strictly on current page ("trên trang đang hiển thị")', () => {
    const comp = createComponent();
    comp.ngOnInit();

    // 5 rooms on current page out of 150 total
    expect(comp.rooms().length).toBe(5);
    expect(comp.pageRoomsCount()).toBe(5);
    expect(comp.totalCount()).toBe(150);
    expect(comp.cleanCount()).toBe(1);
    expect(comp.dirtyCount()).toBe(1);
    expect(comp.cleaningCount()).toBe(1);
    expect(comp.occupiedCount()).toBe(1);
    expect(comp.outOfServiceCount()).toBe(1);
  });

  it('groups rooms correctly by floor in ascending order on the current page', () => {
    const comp = createComponent();
    comp.ngOnInit();

    const groups = comp.groupedRoomsByFloor();
    expect(groups.length).toBe(3);
    expect(groups[0].floor).toBe(1);
    expect(groups[0].rooms.length).toBe(2);
    expect(groups[1].floor).toBe(2);
    expect(groups[1].rooms.length).toBe(2);
    expect(groups[2].floor).toBe(3);
    expect(groups[2].rooms.length).toBe(1);
  });

  it('retains the selected room order across floors and reloads even on page one', () => {
    const comp = createComponent();
    comp.ngOnInit();
    const rooms = [3, 1, 3].map((floor, i) => ({ ...comp.rooms()[0], floor, roomNumber: String(101 + i) }));
    mockRoomService.getRooms.mockReturnValue(of({ items: rooms, totalCount: rooms.length }));
    comp.roomList.sort('roomNumber');
    comp.reloadRoomsInOrder();
    expect(mockRoomService.getRooms).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, pageSize: 10, sortBy: 'roomNumber', sortDirection: 'asc' })
    );
    expect(comp.groupedRoomsByFloor().flatMap(group => group.rooms.map(room => room.roomNumber)))
      .toEqual(['101', '102', '103']);
  });

  it('navigates to page 2 and passes page=2 to backend query', () => {
    const comp = createComponent();
    comp.ngOnInit();

    mockRoomService.getRooms.mockReturnValue(of({ items: samplePage2Rooms, totalCount: 150 }));
    comp.onPageChange(2);

    expect(comp.currentPage()).toBe(2);
    expect(mockRoomService.getRooms).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2, pageSize: 10 })
    );
    expect(comp.rooms().length).toBe(1);
    expect(comp.rooms()[0].roomNumber).toBe('501');
  });

  it('sends status filter to backend before pagination and resets page to 1', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.currentPage.set(3); // giả lập đang ở trang 3

    comp.setStatusFilter(RoomStatus.Dirty);

    expect(comp.currentPage()).toBe(1);
    expect(comp.activeStatusFilter()).toBe(RoomStatus.Dirty);
    expect(mockRoomService.getRooms).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: RoomStatus.Dirty, page: 1 })
    );
  });

  it('sends floor filter to backend before pagination and resets page to 1', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.currentPage.set(2);

    comp.onFloorChange(5);

    expect(comp.currentPage()).toBe(1);
    expect(comp.selectedFloor()).toBe(5);
    expect(mockRoomService.getRooms).toHaveBeenLastCalledWith(
      expect.objectContaining({ floor: 5, page: 1 })
    );
  });

  it('finds rooms outside the first 100 records by sending search query to backend before pagination', () => {
    const comp = createComponent();
    comp.ngOnInit();

    // Giả lập phòng '501' nằm ở bản ghi thứ 120 ngoài 100 records đầu tiên
    mockRoomService.getRooms.mockReturnValue(of({ items: samplePage2Rooms, totalCount: 1 }));

    comp.searchRoomNumber.set('501');
    comp.onSearchSubmit();

    expect(comp.currentPage()).toBe(1);
    expect(mockRoomService.getRooms).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: '501', page: 1 })
    );
    expect(comp.rooms().length).toBe(1);
    expect(comp.rooms()[0].roomNumber).toBe('501');
  });

  it('resets page to 1 when changing page size or clicking resetFilters', () => {
    const comp = createComponent();
    comp.ngOnInit();
    comp.currentPage.set(4);

    comp.onPageSizeChange(50);
    expect(comp.currentPage()).toBe(1);
    expect(comp.currentPageSize()).toBe(50);

    comp.currentPage.set(3);
    comp.resetFilters();
    expect(comp.currentPage()).toBe(1);
    expect(comp.activeStatusFilter()).toBe('ALL');
    expect(comp.selectedFloor()).toBeNull();
    expect(comp.searchRoomNumber()).toBe('');
  });

  it('sends correct expectedOldStatus with PATCH to update status', () => {
    const comp = createComponent();
    comp.ngOnInit();

    const dirtyRoom = samplePage1Rooms[1]; // room-2, status Dirty
    const updatedRoom: RoomDto = { ...dirtyRoom, status: RoomStatus.Cleaning };
    mockRoomService.updateRoomStatus.mockReturnValue(of(updatedRoom));

    comp.changeRoomStatus(dirtyRoom, RoomStatus.Cleaning);

    expect(mockRoomService.updateRoomStatus).toHaveBeenCalledWith(
      'room-2',
      RoomStatus.Cleaning,
      RoomStatus.Dirty
    );
    expect(mockAlertService.toastSuccess).toHaveBeenCalled();
    const roomInList = comp.rooms().find(r => r.id === 'room-2');
    expect(roomInList?.status).toBe(RoomStatus.Cleaning);
  });

  it('handles 409 ERR_STALE_STATE by warning user and re-fetching authoritative data', () => {
    const comp = createComponent();
    comp.ngOnInit();

    const dirtyRoom = samplePage1Rooms[1]; // room-2, status Dirty
    const conflictError = new HttpErrorResponse({
      status: 409,
      error: { code: 'ERR_STALE_STATE', message: 'Trạng thái phòng đã thay đổi trước đó.' }
    });
    mockRoomService.updateRoomStatus.mockReturnValue(throwError(() => conflictError));

    comp.changeRoomStatus(dirtyRoom, RoomStatus.Cleaning);

    expect(mockAlertService.toastWarning).toHaveBeenCalledWith(
      expect.stringContaining('Trạng thái phòng đã thay đổi trước đó')
    );
    // Should re-fetch data (getRooms called again)
    expect(mockRoomService.getRooms).toHaveBeenCalledTimes(2);
  });

  it('prevents update when user does not have update permission', () => {
    mockAuthService.hasPermission.mockReturnValue(false);
    const comp = createComponent();
    comp.ngOnInit();

    const dirtyRoom = samplePage1Rooms[1];
    comp.changeRoomStatus(dirtyRoom, RoomStatus.Cleaning);

    expect(mockRoomService.updateRoomStatus).not.toHaveBeenCalled();
  });

  describe('Race condition & Latest-request-wins via switchMap stream', () => {
    it('guarantees latest-request-wins: slow page 1 resolving after page 2 does not overwrite page 2 state', () => {
      const comp = createComponent();
      const page1Subject$ = new Subject<any>();
      const page2Subject$ = new Subject<any>();

      let callCount = 0;
      mockRoomService.getRooms.mockImplementation((filter: any) => {
        callCount++;
        if (filter.page === 1) {
          return page1Subject$;
        } else if (filter.page === 2) {
          return page2Subject$;
        }
        return of({ items: [], totalCount: 0 });
      });

      comp.ngOnInit(); // triggers initial loadRooms() for page 1
      expect(callCount).toBe(1);
      expect(comp.loading()).toBe(true);

      // User navigates to page 2 before page 1 resolves
      comp.onPageChange(2);
      expect(callCount).toBe(2);
      expect(comp.currentPage()).toBe(2);

      // Page 2 resolves first
      page2Subject$.next({ items: samplePage2Rooms, totalCount: 150 });
      page2Subject$.complete();

      expect(comp.loading()).toBe(false);
      expect(comp.rooms().length).toBe(1);
      expect(comp.rooms()[0].roomNumber).toBe('501');

      // Page 1 resolves later (stale response)
      page1Subject$.next({ items: samplePage1Rooms, totalCount: 150 });
      page1Subject$.complete();

      // Page 2 data must remain intact and NOT be overwritten by page 1
      expect(comp.rooms().length).toBe(1);
      expect(comp.rooms()[0].roomNumber).toBe('501');
      expect(comp.totalCount()).toBe(150);
    });

    it('ensures stale request errors do not corrupt or overwrite fresh state', () => {
      const comp = createComponent();
      const page1Subject$ = new Subject<any>();
      const page2Subject$ = new Subject<any>();

      mockRoomService.getRooms.mockImplementation((filter: any) => {
        if (filter.page === 1) return page1Subject$;
        if (filter.page === 2) return page2Subject$;
        return of({ items: [], totalCount: 0 });
      });

      comp.ngOnInit(); // triggers page 1 request

      // User navigates to page 2
      comp.onPageChange(2);

      // Page 2 resolves successfully
      page2Subject$.next({ items: samplePage2Rooms, totalCount: 150 });
      page2Subject$.complete();

      expect(comp.rooms()[0].roomNumber).toBe('501');
      expect(comp.loadError()).toBeNull();

      // Now page 1 fails with an error (stale request error)
      page1Subject$.error(new HttpErrorResponse({ status: 500, statusText: 'Internal Server Error' }));

      // Page 2 data and error state must remain completely unaffected
      expect(comp.rooms().length).toBe(1);
      expect(comp.rooms()[0].roomNumber).toBe('501');
      expect(comp.loadError()).toBeNull();
      expect(mockAlertService.toastError).not.toHaveBeenCalled();
    });

    it('handles current request error gracefully and recovers cleanly on subsequent retry', () => {
      const comp = createComponent();
      const errorSubject$ = new Subject<any>();

      mockRoomService.getRooms.mockReturnValueOnce(errorSubject$);
      comp.ngOnInit();

      expect(comp.loading()).toBe(true);
      expect(comp.loadError()).toBeNull();

      // Trigger error on active request
      errorSubject$.error(new HttpErrorResponse({ status: 500, statusText: 'Server Error' }));

      expect(comp.loading()).toBe(false);
      expect(comp.loadError()).toBe('Lỗi kết nối máy chủ hoặc chưa chọn chi nhánh.');
      expect(mockAlertService.toastError).toHaveBeenCalledWith('Không thể tải danh sách buồng phòng.');

      // User retries loading
      mockRoomService.getRooms.mockReturnValueOnce(of({ items: samplePage1Rooms, totalCount: 150 }));
      comp.loadRooms();

      expect(comp.loading()).toBe(false);
      expect(comp.loadError()).toBeNull();
      expect(comp.rooms().length).toBe(5);
      expect(comp.rooms()[0].roomNumber).toBe('101');
    });

    it('cancels in-flight requests and avoids updating UI state after component destruction', () => {
      const comp = createComponent();
      const pendingSubject$ = new Subject<any>();

      mockRoomService.getRooms.mockReturnValue(pendingSubject$);
      comp.ngOnInit();

      expect(comp.loading()).toBe(true);
      expect(comp.rooms().length).toBe(0);

      // Component is destroyed while request is still pending
      comp.ngOnDestroy();

      // Subject emits after destroy
      pendingSubject$.next({ items: samplePage1Rooms, totalCount: 150 });
      pendingSubject$.complete();

      // State should not have been updated with emitted data
      expect(comp.rooms().length).toBe(0);
    });
  });

  describe('Multi-Device Server Synchronization & Network Resilience', () => {
    it('pollServerSync fetches server state and detects room transitioned to Dirty after checkout on another device', () => {
      const comp = createComponent();
      comp.ngOnInit();
      expect(comp.rooms().length).toBe(5);
      // Initially room-4 (202) is Occupied
      expect(comp.rooms().find(r => r.id === 'room-4')?.status).toBe(RoomStatus.Occupied);

      // On server, receptionist on Machine A checks out room 202 -> status becomes Dirty in database
      const updatedServerRooms = samplePage1Rooms.map(r =>
        r.id === 'room-4' ? { ...r, status: RoomStatus.Dirty } : r
      );
      mockRoomService.getRooms.mockReturnValue(of({ items: updatedServerRooms, totalCount: 150 }));

      // Housekeeping screen on Machine B performs periodic sync poll
      comp.pollServerSync();

      expect(comp.rooms().find(r => r.id === 'room-4')?.status).toBe(RoomStatus.Dirty);
      expect(comp.syncStatus()).toBe('connected');
      expect(comp.lastSyncTime()).not.toBeNull();
      expect(mockAlertService.toastWarning).toHaveBeenCalledWith(
        expect.stringContaining('202')
      );
      comp.ngOnDestroy();
    });

    it('pauses polling and sets syncStatus to offline when network is disconnected', () => {
      const comp = createComponent();
      comp.ngOnInit();

      // Mock offline
      const nav = typeof globalThis !== 'undefined' ? (globalThis as any).navigator : navigator;
      Object.defineProperty(nav, 'onLine', { value: false, configurable: true, writable: true });

      comp.pollServerSync();
      expect(comp.syncStatus()).toBe('offline');

      // Restore
      Object.defineProperty(nav, 'onLine', { value: true, configurable: true, writable: true });
      comp.ngOnDestroy();
    });

    it('toggles autoSyncEnabled on and off cleanly', () => {
      const comp = createComponent();
      comp.ngOnInit();

      expect(comp.autoSyncEnabled()).toBe(true);
      comp.toggleAutoSync();
      expect(comp.autoSyncEnabled()).toBe(false);

      comp.toggleAutoSync();
      expect(comp.autoSyncEnabled()).toBe(true);
      comp.ngOnDestroy();
    });

    it('marks syncStatus as reconnecting when server returns HTTP error during sync poll', () => {
      const comp = createComponent();
      comp.ngOnInit();

      mockRoomService.getRooms.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
      comp.pollServerSync();

      expect(comp.syncStatus()).toBe('reconnecting');
      comp.ngOnDestroy();
    });

    it('initializes auto-sync timer with 10-second default interval and formats lastSyncTime', () => {
      const comp = createComponent();
      const spy = vi.spyOn(comp, 'startAutoSync');
      comp.ngOnInit();

      // Verify startAutoSync was called on init with default interval 10000ms
      expect(spy).toHaveBeenCalledWith();

      // Verify formatLastSyncTime formatting
      comp.lastSyncTime.set(new Date('2026-10-16T14:30:45'));
      const formatted = comp.formatLastSyncTime();
      expect(formatted).toMatch(/^\d{2}:\d{2}:\d{2}$/);

      comp.ngOnDestroy();
    });
  });

  describe('Housekeeping Polling Stale Response Prevention (TAN-OPS-FIX-01)', () => {
    it('1. Request A pending, request B success, then A arrives late: A is discarded and B is preserved', () => {
      const comp = createComponent();
      comp.ngOnInit();
      expect(comp.rooms().length).toBe(5);

      const subjectA = new Subject<any>();
      mockRoomService.getRooms.mockReturnValueOnce(subjectA);
      comp.pollServerSync(); // Request A

      // Request B fires and succeeds with 1 room
      mockRoomService.getRooms.mockReturnValueOnce(of({ items: [samplePage1Rooms[0]], totalCount: 1 }));
      comp.pollServerSync(); // Request B
      expect(comp.rooms().length).toBe(1);
      expect(comp.totalCount()).toBe(1);

      // Request A emits late with 1 room from page 2 (totalCount: 999)
      subjectA.next({ items: samplePage2Rooms, totalCount: 999 });
      subjectA.complete();

      // Request A must be ignored, B's state remains intact
      expect(comp.rooms().length).toBe(1);
      expect(comp.rooms()[0].id).toBe(samplePage1Rooms[0].id);
      expect(comp.totalCount()).toBe(1);
      comp.ngOnDestroy();
    });

    it('2. Request A pending, request B success, then A error arrives late: A error is blocked and syncStatus is preserved', () => {
      const comp = createComponent();
      comp.ngOnInit();

      const subjectA = new Subject<any>();
      mockRoomService.getRooms.mockReturnValueOnce(subjectA);
      comp.pollServerSync(); // Request A

      // Request B succeeds
      mockRoomService.getRooms.mockReturnValueOnce(of({ items: samplePage1Rooms, totalCount: 5 }));
      comp.pollServerSync(); // Request B
      expect(comp.syncStatus()).toBe('connected');

      // Request A fails late with HTTP 500
      subjectA.error(new HttpErrorResponse({ status: 500 }));

      // Late error must not degrade syncStatus to reconnecting
      expect(comp.syncStatus()).toBe('connected');
      comp.ngOnDestroy();
    });

    it('3. Discards in-flight poll response if property context changes before response arrives', () => {
      const comp = createComponent();
      comp.ngOnInit();

      comp.rooms.set([]);
      const pendingSubject = new Subject<any>();
      mockRoomService.getRooms.mockReturnValueOnce(pendingSubject);
      comp.pollServerSync();

      // Property changes to prop-2
      mockAuthService.activePropertyId.set('prop-2');

      // Stale response for prop-1 emits
      pendingSubject.next({ items: samplePage1Rooms, totalCount: 5 });
      pendingSubject.complete();

      // Old rooms should not be applied under new property
      expect(comp.rooms().length).toBe(0);
      comp.ngOnDestroy();
    });

    it('4. Discards in-flight poll response if filter or pagination changes before response arrives', () => {
      const comp = createComponent();
      comp.ngOnInit();

      const pendingSubject = new Subject<any>();
      mockRoomService.getRooms.mockReturnValueOnce(pendingSubject);
      comp.pollServerSync();

      // User changes status filter to Dirty
      mockRoomService.getRooms.mockReturnValueOnce(of({ items: [samplePage1Rooms[1]], totalCount: 1 }));
      comp.setStatusFilter(RoomStatus.Dirty);

      // Stale unfiltered poll response emits late
      pendingSubject.next({ items: samplePage1Rooms, totalCount: 150 });
      pendingSubject.complete();

      // Filtered room list must remain
      expect(comp.rooms().length).toBe(1);
      expect(comp.rooms()[0].status).toBe(RoomStatus.Dirty);
      comp.ngOnDestroy();
    });

    it('5. Discards poll response safely when component is destroyed before response returns', () => {
      const comp = createComponent();
      comp.ngOnInit();

      const pendingSubject = new Subject<any>();
      mockRoomService.getRooms.mockReturnValueOnce(pendingSubject);
      comp.pollServerSync();

      comp.rooms.set([]);
      comp.ngOnDestroy();

      // Emitting after destroy must not resurrect state or throw
      pendingSubject.next({ items: samplePage1Rooms, totalCount: 150 });
      pendingSubject.complete();

      expect(comp.rooms().length).toBe(0);
    });

    it('6. Does not allow stale poll to overwrite room state updated by mutation', () => {
      const comp = createComponent();
      comp.ngOnInit();

      const pendingPollSubject = new Subject<any>();
      mockRoomService.getRooms.mockReturnValueOnce(pendingPollSubject);
      comp.pollServerSync();

      // Housekeeper updates room-2 from Dirty to Clean
      mockRoomService.updateRoomStatus.mockReturnValue(of({ ...samplePage1Rooms[1], status: RoomStatus.Clean }));
      comp.changeRoomStatus(samplePage1Rooms[1], RoomStatus.Clean);

      expect(comp.rooms().find(r => r.id === 'room-2')?.status).toBe(RoomStatus.Clean);

      // Stale poll arrives late containing the old Dirty status
      pendingPollSubject.next({ items: samplePage1Rooms, totalCount: 150 });
      pendingPollSubject.complete();

      // Room-2 must stay Clean, not overwritten by stale Dirty status
      expect(comp.rooms().find(r => r.id === 'room-2')?.status).toBe(RoomStatus.Clean);
      comp.ngOnDestroy();
    });
  });

  describe('Housekeeping task queue and receptionist coordination', () => {
    const sampleTask: HousekeepingTaskDto = {
      id: 'task-101',
      roomId: 'room-2',
      roomNumber: '102',
      floor: 1,
      roomTypeName: 'Standard Twin',
      roomStatus: RoomStatus.Dirty,
      status: HousekeepingTaskStatus.Pending,
      priority: HousekeepingPriority.Normal,
      effectivePriority: HousekeepingPriority.Normal,
      hasUpcomingCheckIn: false,
      assignedToUserId: null,
      assignedToName: null,
      notes: null,
      createdAtUtc: '2026-10-18T08:00:00Z',
      updatedAtUtc: '2026-10-18T08:00:00Z'
    };

    function taskService(staffList: HousekeepingStaffOptionDto[]) {
      return {
        getTasks: vi.fn().mockReturnValue(of([sampleTask])),
        getAssignableStaff: vi.fn().mockReturnValue(of(staffList)),
        createTask: vi.fn(),
        assignTask: vi.fn(),
        claimTask: vi.fn(),
        startTask: vi.fn().mockReturnValue(of({
          ...sampleTask,
          status: HousekeepingTaskStatus.InProgress,
          roomStatus: RoomStatus.Cleaning,
          notes: 'Cô Lan đang dọn'
        })),
        completeTask: vi.fn().mockReturnValue(of({
          ...sampleTask,
          status: HousekeepingTaskStatus.Completed,
          roomStatus: RoomStatus.Clean,
          notes: 'Cô Lan đã dọn xong'
        }))
      };
    }

    function createWithHousekeepingService(staffList: HousekeepingStaffOptionDto[]) {
      const mockHkService = taskService(staffList);
      const injector = Injector.create({
        providers: [
          { provide: RoomService, useValue: mockRoomService },
          { provide: HousekeepingService, useValue: mockHkService },
          { provide: AlertService, useValue: mockAlertService },
          { provide: AuthService, useValue: mockAuthService }
        ]
      });

      const comp = runInInjectionContext(injector, () => new HousekeepingPage());
      return { comp, mockHkService };
    }

    const staff = { userId: 'hk-1', fullName: 'Lan', staffRole: 'Housekeeper' };
    const claimed = {
      ...sampleTask, status: HousekeepingTaskStatus.Claimed,
      assignedToUserId: staff.userId, assignedToName: staff.fullName
    };

    async function renderQueue(tasks: HousekeepingTaskDto[] = [sampleTask]) {
      const service = taskService([staff]);
      service.getTasks.mockReturnValue(of(tasks));
      const events = signal<readonly NotificationItem[]>([]);
      const hub = {
        connectionState: signal<RealtimeConnectionState>('connected'),
        activePropertyId: signal('prop-1'), activeTenantId: signal('tenant-1'), notifications: events
      };
      TestBed.configureTestingModule({
        imports: [HousekeepingPage],
        providers: [
          { provide: RoomService, useValue: mockRoomService },
          { provide: AlertService, useValue: mockAlertService },
          { provide: AuthService, useValue: mockAuthService },
          { provide: NotificationService, useValue: hub },
          { provide: HousekeepingService, useValue: service }
        ]
      });
      const fixture = TestBed.createComponent(HousekeepingPage);
      const root: HTMLElement = fixture.nativeElement;
      const find = (selector: string) => {
        const element = root.querySelector<HTMLElement>(selector);
        if (!element) throw new Error('Missing control ' + selector);
        return element;
      };
      const click = (selector: string) => {
        find(selector).click();
        fixture.detectChanges();
      };
      const fill = (selector: string, value: string) => {
        const input = find(selector) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
        input.value = value;
        input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
        fixture.detectChanges();
      };
      fixture.detectChanges();
      await fixture.whenStable();
      return { service, events, hub, fixture, root, find, click, fill };
    }

    const claim = '[aria-label="Tự nhận việc phòng 102"]';
    const start = '[aria-label="Bắt đầu dọn phòng 102"]';
    const finish = '[aria-label="Hoàn tất dọn phòng 102"]';
    const note = '[data-testid="task-quick-note-input"]';
    const assign = '[aria-label="Phân công nhân viên cho phòng 102"]';
    const create = 'button[aria-label="Tạo nhiệm vụ dọn phòng mới"]';
    const refresh = '[aria-label="Làm mới dữ liệu buồng phòng"]';
    const board = '[role="tab"]:nth-child(2)';

    it('receives checkout via SignalR with polling off, claims once and hands a clean room back to reception', async () => {
      const { service, events, fixture, root, find, click, fill } = await renderQueue([]);
      click('[aria-label^="Tự làm mới"]');
      expect(root.textContent).toContain('Hàng đợi buồng phòng đang trống');
      service.getTasks.mockReturnValue(of([{ ...sampleTask, effectivePriority: HousekeepingPriority.Urgent }]));
      events.set([{
        id: 'checkout', type: 'RoomNeedsCleaning', propertyId: 'prop-1', tenantId: 'tenant-1',
        title: 'Trả phòng', message: 'Phòng 102', isRead: false, createdAtUtc: sampleTask.createdAtUtc
      }]);
      fixture.detectChanges();
      expect(find('progress').getAttribute('aria-label')).toBe('Nhiệm vụ đã hoàn tất');
      expect(find('[data-testid="task-arrival-unknown"]').textContent).toContain('Xác nhận giờ bàn giao');
      const response = new Subject<HousekeepingTaskDto>();
      service.claimTask.mockReturnValue(response);
      click(claim);
      expect(find(claim).matches(':disabled')).toBe(true);
      click(claim);
      expect(service.claimTask).toHaveBeenCalledExactlyOnceWith(sampleTask.id, 'prop-1');
      response.next(claimed);
      fixture.detectChanges();
      expect(root.querySelector(claim)).toBeNull();
      expect(root.textContent).toContain('Đã nhận việc');
      click(start);
      expect(service.startTask).toHaveBeenCalledExactlyOnceWith(sampleTask.id, 'prop-1');
      expect(root.querySelector(start)).toBeNull();
      fill(note, '  Đã thay khăn  ');
      service.completeTask.mockReturnValueOnce(of({
        ...claimed, status: HousekeepingTaskStatus.Completed, roomStatus: RoomStatus.Clean, notes: 'Đã thay khăn'
      }));
      click(finish);
      expect(service.completeTask).toHaveBeenCalledExactlyOnceWith(sampleTask.id, 'prop-1', 'Đã thay khăn');
      expect(root.querySelector(finish)).toBeNull();
      expect(root.textContent).toContain('Ghi chú: Đã thay khăn');
      expect(root.textContent).toContain('Sẵn sàng');
      expect(root.querySelector('progress')?.value).toBe(1);
      expect(fixture.componentInstance.rooms().find(r => r.id === sampleTask.roomId)?.status).toBe(RoomStatus.Clean);
    });

    it('hides task controls and room transitions for read-only staff on both tabs', async () => {
      mockAuthService.hasPermission.mockReturnValue(false);
      const { root, click } = await renderQueue();
      expect(root.textContent).toContain('Phòng 102');
      for (const selector of [create, assign, claim, start, note]) expect(root.querySelector(selector)).toBeNull();
      click(board);
      expect(root.textContent).toContain('Chỉ xem (Không có quyền cập nhật)');
      expect(root.querySelector('button[title="Bắt đầu dọn dẹp"]')).toBeNull();
      expect(root.querySelector('[aria-label*="bảo trì"]')).toBeNull();
    });

    it('shows who won a conflicting claim and preserves handover notes on action failures', async () => {
      const { service, root, click, fill, find } = await renderQueue();
      service.claimTask.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 409 })));
      service.getTasks.mockReturnValueOnce(of([claimed]));
      click(claim);
      expect(root.querySelector(claim)).toBeNull();
      expect(root.textContent).toContain('Phụ trách: Lan');
      fill(note, 'Cần thêm khăn');
      service.startTask.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
      click(start);
      expect(mockAlertService.toastError).toHaveBeenCalledWith('Không thể bắt đầu dọn phòng.');
      expect(find(start).matches(':disabled')).toBe(false);
      click(start);
      expect(service.startTask).toHaveBeenLastCalledWith(sampleTask.id, 'prop-1', 'Cần thêm khăn');
      fill(note, 'Đã đủ khăn');
      service.completeTask.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
        status: 409, error: { message: 'Phòng đang bảo trì' }
      })));
      click(finish);
      expect(mockAlertService.toastError).toHaveBeenLastCalledWith('Phòng đang bảo trì');
      expect((find(note) as HTMLInputElement).value).toBe('Đã đủ khăn');
      expect(find(finish).matches(':disabled')).toBe(false);
      expect(root.querySelector('progress')?.value).toBe(0);
    });

    it('combines compact filters, retries a failed request and clears the empty result in one click', async () => {
      const { service, root, click, fill, find } = await renderQueue();
      const more = 'button[aria-expanded]';
      click(more);
      expect(find(more).getAttribute('aria-expanded')).toBe('true');
      fill('[aria-label^="Lọc theo trạng thái"]', 'Claimed');
      fill('[aria-label="Lọc theo mức độ ưu tiên"]', 'High');
      service.getTasks.mockReturnValueOnce(throwError(() => new Error('offline'))).mockReturnValueOnce(of([]));
      click('[aria-label="Chỉ hiện việc được giao cho tôi"]');
      expect(find(more).textContent).toContain('Lọc thêm (2)');
      expect(find('[role="alert"]').textContent).toContain('Không thể tải hàng đợi');
      click('app-empty-state button');
      expect(service.getTasks).toHaveBeenLastCalledWith('prop-1', {
        status: 'Claimed', priority: 'High', assignedToMe: true
      });
      expect(root.textContent).toContain('Không có nhiệm vụ phù hợp');
      click('app-empty-state button');
      expect(service.getTasks).toHaveBeenLastCalledWith('prop-1', {
        status: null, priority: null, assignedToMe: null
      });
      expect(find(more).textContent?.trim()).toBe('Lọc thêm');
      expect(root.textContent).toContain('Phòng 102');
    });

    it('offers rooms beyond page one independently of board filters', async () => {
      const { click, fixture, find } = await renderQueue([]);
      const page = fixture.componentInstance;
      page.activeStatusFilter.set(RoomStatus.Clean);
      const rooms = Array.from({ length: 100 }, (_, i) => ({
        ...samplePage1Rooms[0], id: 'option-' + i, roomNumber: String(1000 + i)
      }));
      mockRoomService.getRooms.mockReturnValueOnce(of({ items: rooms, page: 1, pageSize: 100, totalCount: 101 }))
        .mockReturnValueOnce(of({ items: samplePage2Rooms, page: 2, pageSize: 100, totalCount: 101 }));
      click(create);
      expect(mockRoomService.getRooms).toHaveBeenLastCalledWith({ page: 2, pageSize: 100 });
      expect(find('[aria-label="Chọn phòng cần dọn"]').textContent).toContain('Phòng 501');
      expect(page.rooms()).toEqual(samplePage1Rooms);
      expect(page.activeStatusFilter()).toBe(RoomStatus.Clean);
    });

    it('filters all tasks before slicing and computes progress from the matches', async () => {
      const tasks = Array.from({ length: 11 }, (_, i) => ({
        ...sampleTask, id: 'task-' + i, roomNumber: String(201 + i),
        notes: i === 10 ? 'Thay khăn' : null,
        status: i === 10 ? HousekeepingTaskStatus.Completed : HousekeepingTaskStatus.Pending
      }));
      const { fixture } = await renderQueue(tasks);
      const page = fixture.componentInstance;
      expect(page.taskList.rows()).toHaveLength(10);
      page.taskList.page.set(2);
      page.taskList.setSearch('thay khan');
      expect(page.taskList.current()).toBe(1);
      expect(page.taskList.rows()).toEqual([tasks[10]]);
      expect(page.completedTasksCount()).toBe(1);
      expect(page.activeTasksCount()).toBe(0);
      page.resetTaskFilters();
      expect(page.taskList.count()).toBe(11);
    });

    it('keeps a failed task draft, prevents double submission and clears the draft on reopen', async () => {
      const { service, root, find, click, fill, fixture } = await renderQueue([]);
      const submit = '[role="dialog"] button:last-child:not([aria-label])';
      click(create);
      fill('[aria-label="Chọn phòng cần dọn"]', '');
      expect(find(submit).matches(':disabled')).toBe(true);
      fill('[aria-label="Chọn phòng cần dọn"]', sampleTask.roomId);
      fill('[aria-label="Chọn mức độ ưu tiên"]', 'High');
      fill('[aria-label="Chọn nhân viên phụ trách"]', staff.userId);
      fill('textarea', '  Thay ga  ');
      const retry = new Subject<HousekeepingTaskDto>();
      service.createTask.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })))
        .mockReturnValueOnce(retry);
      click(submit);
      expect(mockAlertService.toastError).toHaveBeenCalledWith('Không thể tạo nhiệm vụ dọn phòng.');
      click(submit);
      expect(find(submit).matches(':disabled')).toBe(true);
      click(submit);
      expect(service.createTask).toHaveBeenCalledTimes(2);
      expect(service.createTask).toHaveBeenLastCalledWith({
        propertyId: 'prop-1', roomId: sampleTask.roomId, priority: 'High',
        assignedToUserId: staff.userId, notes: 'Thay ga'
      });
      retry.next({ ...claimed, effectivePriority: HousekeepingPriority.High, notes: 'Thay ga' });
      const dialog = '[role="dialog"]';
      fixture.detectChanges();
      expect(root.querySelector(dialog)).toBeNull();
      expect(root.textContent).toContain('Ghi chú: Thay ga');
      click(create);
      expect(root.querySelector('textarea')?.value).toBe('');
      click('[aria-label="Đóng hộp thoại tạo nhiệm vụ"]');
      expect(root.querySelector(dialog)).toBeNull();
    });

    it('blocks unverified rooms until reload, then assigns staff and shows the local handover deadline', async () => {
      const { service, root, find, click, fill } = await renderQueue([
        { ...sampleTask, roomStatus: null, hasUpcomingCheckIn: true }
      ]);
      expect(root.textContent).toContain('Chờ xác minh');
      expect(root.querySelector(assign)).toBeNull();
      service.getTasks.mockReturnValueOnce(of([{ ...sampleTask, nextCheckInAtUtc: '2027-01-16T07:30:00Z' }]));
      click('[aria-label="Tải lại trạng thái phòng 102"]');
      expect(find('[data-testid="task-arrival"]').textContent).toContain('14:30');
      service.assignTask.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 403 })))
        .mockReturnValueOnce(of(claimed));
      fill(assign, staff.userId);
      expect(mockAlertService.toastError).toHaveBeenCalledWith('Không thể phân công nhiệm vụ.');
      expect(root.textContent).toContain('Chưa phân công');
      fill(assign, '');
      fill(assign, staff.userId);
      expect(service.assignTask).toHaveBeenCalledTimes(2);
      expect(service.assignTask).toHaveBeenLastCalledWith(sampleTask.id, 'prop-1', staff.userId);
      expect(root.textContent).toContain('Phụ trách: Lan');
    });

    it.each([
      [403, {}, 'Bạn không có quyền cập nhật trạng thái buồng phòng.'],
      [400, { title: 'Phòng bận' }, 'Phòng bận'],
      [400, { message: 'Đã có khách' }, 'Đã có khách'],
      [500, {}, 'Đã có lỗi xảy ra khi cập nhật trạng thái buồng phòng.']
    ] as const)('leaves the room dirty and releases the update lock after HTTP %i (%s)', async (status, error, message) => {
      const { fixture, root, click } = await renderQueue();
      click(board);
      expect(root.textContent).toContain('Đang có khách lưu trú');
      mockRoomService.updateRoomStatus.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status, error })));
      click('[title="Bắt đầu dọn dẹp"]');
      expect(mockAlertService.toastError).toHaveBeenCalledWith(message);
      expect(fixture.componentInstance.updatingRoomId()).toBeNull();
      expect(fixture.componentInstance.dirtyCount()).toBe(1);
      expect(root.querySelector('[title="Bắt đầu dọn dẹp"]')).not.toBeNull();
    });

    it('requires another cleaning after maintenance and handles a live room status update without reloading', async () => {
      const { fixture, root, click } = await renderQueue();
      click(board);
      mockRoomService.updateRoomStatus.mockReturnValueOnce(of({ ...samplePage1Rooms[4], status: RoomStatus.Dirty }));
      click('[title^="Hoàn tất bảo trì"]');
      expect(mockRoomService.updateRoomStatus).toHaveBeenCalledExactlyOnceWith(
        'room-5', RoomStatus.Dirty, RoomStatus.OutOfService
      );
      expect(fixture.componentInstance.dirtyCount()).toBe(2);
      mockRoomService.getRooms.mockClear();
      mockRoomService.roomStatusChanged.set({ roomId: 'room-5', status: RoomStatus.Cleaning });
      fixture.detectChanges();
      expect(root.querySelector('[aria-label="Yêu cầu dọn lại phòng 301"]')).not.toBeNull();
      expect(fixture.componentInstance.dirtyCount()).toBe(1);
      expect(mockRoomService.getRooms).not.toHaveBeenCalled();
    });

    it('drops pending queue and staff reads when switching branches', async () => {
      const { service, hub, fixture, root, click } = await renderQueue();
      const oldQueue = new Subject<HousekeepingTaskDto[]>();
      const oldStaff = new Subject<HousekeepingStaffOptionDto[]>();
      service.getTasks.mockReturnValueOnce(oldQueue).mockReturnValue(of([]));
      service.getAssignableStaff.mockReturnValueOnce(oldStaff).mockReturnValue(of([]));
      click(refresh);
      fixture.componentInstance.loadAssignableStaff();
      expect(oldQueue.observed && oldStaff.observed).toBe(true);
      mockAuthService.activePropertyId.set('prop-2');
      hub.activePropertyId.set('prop-2');
      fixture.detectChanges();
      expect(service.getTasks).toHaveBeenLastCalledWith('prop-2', expect.objectContaining({ status: null }));
      expect(service.getAssignableStaff).toHaveBeenLastCalledWith('prop-2');
      expect(oldQueue.observed || oldStaff.observed).toBe(false);
      oldQueue.next([claimed]);
      oldStaff.next([staff]);
      fixture.detectChanges();
      expect(root.textContent).toContain('Hàng đợi buồng phòng đang trống');
      expect(fixture.componentInstance.housekeepingStaff()).toEqual([]);
    });

    it('formats the arrival in Vietnam time and leaves an unknown handover time blank', () => {
      const { comp } = createWithHousekeepingService([]);
      expect(comp.formatNextCheckIn('2027-01-16T07:30:00Z')).toContain('14:30');
      const nextDay = comp.formatNextCheckIn('2027-01-16T18:15:00Z');
      expect(nextDay).toContain('01:15');
      expect(nextDay).toMatch(/\b17[-/]01\b/);
      expect(comp.formatNextCheckIn(null)).toBe('');
      expect(comp.formatNextCheckIn('invalid')).toBe('');
    });

    it('distinguishes a failed queue from an empty result and clears filters in one request', () => {
      const { comp, mockHkService } = createWithHousekeepingService([]);
      comp.taskAssignedToMe.set(true);
      comp.taskPriorityFilter.set(HousekeepingPriority.High);
      expect(comp.extraFilterCount()).toBe(2);
      mockHkService.getTasks.mockReturnValueOnce(throwError(() => new Error('offline')));
      comp.onTaskStatusFilterChange(HousekeepingTaskStatus.Pending);
      expect(comp.tasksError()).toBe(true);
      expect(comp.hasTaskFilters()).toBe(true);
      comp.resetTaskFilters();
      expect(comp.extraFilterCount()).toBe(0);
      expect(mockHkService.getTasks).toHaveBeenCalledTimes(2);
      expect(mockHkService.getTasks).toHaveBeenLastCalledWith('prop-1', {
        status: null, priority: null, assignedToMe: null
      });
      expect(comp.tasksError()).toBe(false);
      expect(comp.hasTaskFilters()).toBe(false);
      expect(comp.unassignedTasksCount()).toBe(1);
      comp.tasks.set([{ ...sampleTask, status: HousekeepingTaskStatus.Completed }]);
      expect(comp.unassignedTasksCount()).toBe(0);
      expect(comp.completedTasksCount()).toBe(1);
      comp.ngOnDestroy();
    });

    it('keeps task completion independent of room readiness and reloads missing status safely', async () => {
      const { comp, mockHkService } = createWithHousekeepingService([]);
      const unknown = { ...sampleTask, roomStatus: null };
      mockHkService.getTasks.mockReturnValueOnce(of([unknown]));
      comp.loadTasks();
      expect(comp.getStatusLabel(comp.tasks()[0].roomStatus)).toBe('Chưa rõ trạng thái');
      expect(comp.getTaskStatusLabel(HousekeepingTaskStatus.Completed)).toBe('Đã dọn xong');
      expect(comp.getStatusLabel(RoomStatus.Clean)).toBe('Sẵn sàng');
      for (const roomStatus of [null, RoomStatus.Occupied, RoomStatus.OutOfService]) {
        const blocked = { ...sampleTask, roomStatus };
        comp.startTask(blocked);
        comp.completeTask(blocked);
        comp.assignTask(blocked, 'staff');
        comp.claimTask(blocked);
      }
      expect(mockHkService.startTask).not.toHaveBeenCalled();
      expect(mockHkService.completeTask).not.toHaveBeenCalled();
      expect(mockHkService.assignTask).not.toHaveBeenCalled();
      expect(mockHkService.claimTask).not.toHaveBeenCalled();
      comp.loadTasks();
      expect(comp.canWorkOnTask(comp.tasks()[0])).toBe(true);
      const reload = vi.spyOn(comp, 'loadRooms').mockImplementation(() => {});
      mockHkService.completeTask.mockReturnValueOnce(of({ ...unknown, status: HousekeepingTaskStatus.Completed }));
      await comp.completeTask(comp.tasks()[0]);
      expect(mockAlertService.confirmAction).toHaveBeenCalledWith(expect.objectContaining({
        text: expect.stringContaining('Phòng 102')
      }));
      expect(reload).toHaveBeenCalledTimes(1);
      expect(comp.tasks()[0].roomStatus).toBeNull();
      expect(comp.completedTasksCount()).toBe(1);
      comp.ngOnDestroy();
    });

    it('keeps the note on cancellation and rejects a changed room while confirming a claimed task', async () => {
      const { comp, mockHkService } = createWithHousekeepingService([]);
      const claimed = { ...sampleTask, status: HousekeepingTaskStatus.Claimed };
      comp.tasks.set([claimed]);
      comp.setTaskQuickNote(claimed.id, 'Cô Lan');
      mockAlertService.confirmAction.mockResolvedValueOnce(false);
      await comp.completeTask(claimed);
      expect(mockHkService.completeTask).not.toHaveBeenCalled();
      expect(comp.getTaskQuickNote(claimed.id)).toBe('Cô Lan');
      const pending = comp.completeTask(claimed);
      comp.tasks.set([{ ...claimed, roomStatus: RoomStatus.Occupied }]);
      await pending;
      expect(mockHkService.completeTask).not.toHaveBeenCalled();
      expect(mockAlertService.toastWarning).toHaveBeenCalledOnce();
      comp.ngOnDestroy();
    });

    it('detects direct receptionist mode when no Housekeeper accounts exist', () => {
      const { comp } = createWithHousekeepingService([
        { userId: 'u-rec', fullName: 'Lễ Tân Lan', staffRole: 'Receptionist' }
      ]);
      comp.ngOnInit();

      expect(comp.hasHousekeeperAccounts()).toBe(false);

      comp.housekeepingStaff.set([
        { userId: 'u-hk', fullName: 'Nhân viên Dọn', staffRole: 'Housekeeper' }
      ]);
      expect(comp.hasHousekeeperAccounts()).toBe(true);
      comp.ngOnDestroy();
    });

    it('forwards inline quick cleaner note on startTask and completeTask without needing cleaner user account', () => {
      const { comp, mockHkService } = createWithHousekeepingService([]);
      comp.ngOnInit();

      comp.setTaskQuickNote(sampleTask.id, '  Cô Lan đang dọn  ');
      expect(mockHkService.assignTask).not.toHaveBeenCalled();
      comp.startTask(sampleTask);

      expect(mockHkService.startTask).toHaveBeenCalledWith('task-101', 'prop-1', 'Cô Lan đang dọn');
      expect(comp.getTaskQuickNote(sampleTask.id)).toBe('');
      expect(comp.tasks()[0].status).toBe(HousekeepingTaskStatus.InProgress);

      comp.setTaskQuickNote(sampleTask.id, 'Cô Lan đã dọn xong');
      comp.completeTask(comp.tasks()[0]);

      expect(mockHkService.completeTask).toHaveBeenCalledWith('task-101', 'prop-1', 'Cô Lan đã dọn xong');
      expect(mockAlertService.confirmAction).not.toHaveBeenCalled();
      expect(comp.getTaskQuickNote(sampleTask.id)).toBe('');
      expect(comp.tasks()[0].status).toBe(HousekeepingTaskStatus.Completed);
      comp.ngOnDestroy();
    });

    it('formats VND currency uniformly using VndCurrencyPipe', () => {
      const comp = createComponent();
      expect(comp.formatCurrency(1200000)).toBe('1.200.000 ₫');
    });
  });

  describe('HousekeepingPage SignalR Realtime & Fallback Polling (Week 08 T02)', () => {
    function createRealtimeContext() {
      const notifications = {
        connectionState: signal<RealtimeConnectionState>('disconnected'),
        activePropertyId: signal<string | null>('prop-1'),
        activeTenantId: signal<string | null>('tenant-1'),
        notifications: signal<readonly NotificationItem[]>([])
      };

      const injector = Injector.create({
        providers: [
          { provide: RoomService, useValue: mockRoomService },
          { provide: AlertService, useValue: mockAlertService },
          { provide: AuthService, useValue: mockAuthService },
          { provide: NotificationService, useValue: notifications }
        ]
      });

      const comp = runInInjectionContext(injector, () => new HousekeepingPage());
      const loadRoomsSpy = vi.spyOn(comp, 'loadRooms').mockImplementation(() => {});
      const loadTasksSpy = vi.spyOn(comp, 'loadTasks').mockImplementation(() => {});
      const pollSpy = vi.spyOn(comp, 'pollServerSync').mockImplementation(() => {});

      return { comp, notifications, loadRoomsSpy, loadTasksSpy, pollSpy };
    }

    it('1-2. receives mapped ReceiveHousekeepingAlert / ReceiveReservationStatusUpdated events, refreshes data, and filters out other branches/tenants', () => {
      const { comp, notifications, loadRoomsSpy, loadTasksSpy } = createRealtimeContext();
      notifications.connectionState.set('connected');
      comp.syncRealtime();
      loadRoomsSpy.mockClear();
      loadTasksSpy.mockClear();

      const baseEvent: NotificationItem = {
        id: 'evt-hk-1',
        tenantId: 'tenant-1',
        propertyId: 'prop-1',
        type: 'RoomNeedsCleaning',
        title: 'Phòng 201 cần dọn',
        message: 'Khách vừa trả phòng',
        createdAtUtc: new Date().toISOString(),
        isRead: false
      };

      // Cross-property & cross-tenant events must be ignored (no data leak / no spurious refresh)
      notifications.notifications.set([
        { ...baseEvent, id: 'evt-other-branch', propertyId: 'prop-2' },
        { ...baseEvent, id: 'evt-other-tenant', tenantId: 'tenant-2' }
      ]);
      comp.syncRealtime();
      expect(loadRoomsSpy).not.toHaveBeenCalled();
      expect(loadTasksSpy).not.toHaveBeenCalled();

      // Valid housekeeping alert triggers refresh once
      notifications.notifications.set([baseEvent]);
      comp.syncRealtime();
      expect(loadRoomsSpy).toHaveBeenCalledTimes(1);
      expect(loadTasksSpy).toHaveBeenCalledTimes(1);

      // Marking same notification as read does not trigger duplicate refresh
      notifications.notifications.set([{ ...baseEvent, isRead: true }]);
      comp.syncRealtime();
      expect(loadRoomsSpy).toHaveBeenCalledTimes(1);

      // Reservation status update (NewReservation / ReservationCancelled) triggers refresh
      notifications.notifications.set([
        { ...baseEvent, id: 'evt-res-2', type: 'ReservationCancelled' },
        baseEvent
      ]);
      comp.syncRealtime();
      expect(loadRoomsSpy).toHaveBeenCalledTimes(2);
      expect(loadTasksSpy).toHaveBeenCalledTimes(2);

      comp.ngOnDestroy();
    });

    it('3-6. disables 10s polling when connected, enables fallback when disconnected without duplicate intervals, syncs on reconnect, and cleans up on destroy', () => {
      vi.useFakeTimers();
      try {
        const { comp, notifications, loadRoomsSpy, loadTasksSpy, pollSpy } = createRealtimeContext();

        // Disconnected -> fallback 10s polling enabled (calling syncRealtime twice must not stack timers)
        comp.syncRealtime();
        comp.syncRealtime();
        vi.advanceTimersByTime(10_000);
        expect(pollSpy).toHaveBeenCalledTimes(1);

        // Connected (Reconnected) -> stops polling and immediately syncs rooms & tasks
        loadRoomsSpy.mockClear();
        loadTasksSpy.mockClear();
        notifications.connectionState.set('connected');
        comp.syncRealtime();
        expect(loadRoomsSpy).toHaveBeenCalledTimes(1);
        expect(loadTasksSpy).toHaveBeenCalledTimes(1);

        vi.advanceTimersByTime(30_000);
        expect(pollSpy).toHaveBeenCalledTimes(1);

        // Disconnected again -> resumes 10s fallback polling
        notifications.connectionState.set('disconnected');
        comp.syncRealtime();
        vi.advanceTimersByTime(10_000);
        expect(pollSpy).toHaveBeenCalledTimes(2);

        // Destroy -> cleans up interval and prevents further polling ticks
        comp.ngOnDestroy();
        vi.advanceTimersByTime(30_000);
        expect(pollSpy).toHaveBeenCalledTimes(2);
      } finally {
        vi.useRealTimers();
      }
    });

    it('7. ignores stale events on branch context switch and prevents duplicate intervals on repeated startAutoSync', () => {
      vi.useFakeTimers();
      try {
        const { comp, notifications, loadRoomsSpy, loadTasksSpy, pollSpy } = createRealtimeContext();

        // Repeated startAutoSync calls must replace previous timer instead of stacking intervals
        comp.startAutoSync(10_000);
        comp.startAutoSync(10_000);
        vi.advanceTimersByTime(10_000);
        expect(pollSpy).toHaveBeenCalledTimes(1);

        // Connected on prop-1 with existing event
        notifications.connectionState.set('connected');
        comp.syncRealtime();
        loadRoomsSpy.mockClear();
        loadTasksSpy.mockClear();

        // Switch context to prop-2 where old notifications are already present -> contextChanged suppresses spurious event reload
        (comp as unknown as { authService: { activePropertyId: ReturnType<typeof signal<string | null>> } }).authService.activePropertyId.set('prop-2');
        notifications.activePropertyId.set('prop-2');
        const staleEvt = {
          id: 'stale-prop2-evt',
          type: 'RoomNeedsCleaning' as const,
          title: 'Stale room alert',
          message: 'Room 201 dirty',
          createdAtUtc: '2026-11-29T00:00:00Z',
          tenantId: 'tenant-1',
          propertyId: 'prop-2',
          isRead: false
        };
        notifications.notifications.set([staleEvt]);
        comp.syncRealtime();
        expect(loadRoomsSpy).not.toHaveBeenCalled();
        expect(loadTasksSpy).not.toHaveBeenCalled();

        // Subsequent brand-new event in prop-2 DOES trigger reload
        notifications.notifications.set([
          { ...staleEvt, id: 'fresh-prop2-evt', title: 'Fresh room alert' },
          staleEvt
        ]);
        comp.syncRealtime();
        expect(loadRoomsSpy).toHaveBeenCalledTimes(1);
        expect(loadTasksSpy).toHaveBeenCalledTimes(1);

        comp.ngOnDestroy();
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
