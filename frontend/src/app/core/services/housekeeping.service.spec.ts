import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { expect, it } from 'vitest';
import { RoomStatus } from '../models/enums';
import { HousekeepingPriority } from '../models/housekeeping.model';
import { HousekeepingService } from './housekeeping.service';

it('preserves explicit room states and never invents a state for incomplete tasks', () => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  let statuses: (RoomStatus | null)[] = [];
  TestBed.inject(HousekeepingService).getTasks('branch').subscribe(tasks => {
    statuses = tasks.map(task => task.roomStatus);
  });
  http.expectOne(req => req.params.get('propertyId') === 'branch').flush([
    { status: 'Completed' }, { roomStatus: null }, { roomStatus: 'Unknown' }, { roomStatus: 0 },
    { roomStatus: 'Clean' }, { roomStatus: '2' }, { roomStatus: 3 }, { roomStatus: 'Occupied' }, { roomStatus: 5 }
  ]);
  expect(statuses).toEqual([
    null, null, null, null, RoomStatus.Clean, RoomStatus.Dirty,
    RoomStatus.Cleaning, RoomStatus.Occupied, RoomStatus.OutOfService
  ]);
  http.verify();
});

it('preserves the original priority only when the server omits the effective priority', () => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  let priorities: HousekeepingPriority[] = [];
  TestBed.inject(HousekeepingService).getTasks('branch').subscribe(tasks => {
    priorities = tasks.map(task => task.effectivePriority);
  });
  http.expectOne(req => req.params.get('propertyId') === 'branch').flush([
    { priority: 'Urgent' },
    { priority: 3, effectivePriority: null },
    { priority: 'Normal', effectivePriority: 'Urgent' },
    { priority: 'High', effectivePriority: 1 },
  ]);
  expect(priorities).toEqual([
    HousekeepingPriority.Urgent, HousekeepingPriority.High,
    HousekeepingPriority.Urgent, HousekeepingPriority.Low,
  ]);
  http.verify();
});
