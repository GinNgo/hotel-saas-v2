import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { RoomTypeDto, UpdateRoomTypeRequest } from '../../core/models/room-type.model';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../core/services/auth.service';
import { RoomTypeService } from '../../core/services/room-type.service';
import { RoomTypesPage } from './room-types.page';

describe('Room type validation', () => {
  it('blocks invalid values with inline feedback and submits corrected, normalized values', () => {
    const createRoomType = vi.fn(() => of({}));
    TestBed.configureTestingModule({
      imports: [RoomTypesPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { activePropertyId: () => 'p', hasPermission: () => true } },
        { provide: AlertService, useValue: { toastSuccess: vi.fn() } },
        { provide: RoomTypeService, useValue: { getRoomTypes: () => of({ items: [] }), createRoomType } }
      ]
    });
    const fixture = TestBed.createComponent(RoomTypesPage);
    const page = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;
    page.openCreateModal();
    fixture.detectChanges();
    const submit = el.querySelector<HTMLButtonElement>('form button[type="submit"]')!;
    const form = page.roomTypeForm;
    form.patchValue({ code: 'DLX-Q1', name: 'Đôi', maxOccupancy: 1, bedType: 'B'.repeat(50), description: 'D'.repeat(500) });
    expect(form.valid).toBe(true);
    for (const [field, invalid] of [
      ['name', '    '], ['name', 'Á'.repeat(101)], ['code', 'QA@TEST'], ['code', 'A'.repeat(21)],
      ['code', '-DLX'], ['code', 'DLX-'], ['code', 'A--B'], ['bedType', 'B'.repeat(51)], ['description', 'D'.repeat(501)],
      ['maxOccupancy', '0'], ['maxOccupancy', '2.5'], ['maxOccupancy', '21']
    ] as const) {
      const control = form.controls[field];
      const previous = control.value;
      const input = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[formControlName="${field}"]`)!;
      input.value = invalid;
      input.dispatchEvent(new input.ownerDocument.defaultView!.Event('input'));
      input.dispatchEvent(new input.ownerDocument.defaultView!.Event('blur'));
      fixture.detectChanges();
      expect(submit.disabled).toBe(true);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(el.querySelector(`#${input.getAttribute('aria-describedby')}`)?.textContent).toBeTruthy();
      page.submitRoomType();
      expect(createRoomType).not.toHaveBeenCalled();
      control.setValue(previous);
      expect(form.valid).toBe(true);
    }
    form.patchValue({ code: ' qa_1-q1 ', name: 'Đ'.repeat(100), maxOccupancy: 20 });
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(el.querySelector('form [role=alert]')).toBeNull();
    expect(submit.disabled).toBe(false);
    submit.click();
    expect(createRoomType).toHaveBeenCalledWith(expect.objectContaining({ code: 'QA_1-Q1', name: 'Đ'.repeat(100), maxOccupancy: 20 }));
  });
});

describe('Room type gallery', () => {
  it('allows cancelling an invalid room type and blocks all dismissals during a save', () => {
    TestBed.configureTestingModule({
      imports: [RoomTypesPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { activePropertyId: () => 'p', hasPermission: () => true } },
        { provide: AlertService, useValue: {} },
        { provide: RoomTypeService, useValue: { getRoomTypes: () => of({ items: [] }) } }
      ]
    });
    const fixture = TestBed.createComponent(RoomTypesPage);
    const page = fixture.componentInstance;
    page.openCreateModal();
    fixture.detectChanges();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[role="dialog"]')!;
    const submit = dialog.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const cancel = dialog.querySelector<HTMLButtonElement>('app-dialog-actions button[type="button"]')!;
    const close = dialog.querySelector<HTMLButtonElement>('button[aria-label="Đóng hộp thoại loại phòng"]')!;
    expect(submit.disabled).toBe(true);
    expect(cancel.disabled).toBe(false);
    page.isSubmitting.set(true);
    fixture.detectChanges();
    expect(close.disabled).toBe(true);
    expect(cancel.disabled).toBe(true);
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(page.isModalOpen()).toBe(true);
    page.isSubmitting.set(false);
    fixture.detectChanges();
    cancel.click();
    expect(page.isModalOpen()).toBe(false);
  });

  it('reports errors, updates the cover, reorders photos and restores the album when reopened', () => {
    let room: RoomTypeDto = {
      id: 'room-1', code: 'DLX', name: 'Deluxe', basePrice: 800000, maxOccupancy: 2,
      imageUrl: '/uploads/broken.jpg', description: null, squareMeters: 28,
      bedType: null, roomCount: 1, createdAtUtc: '2026-01-01T00:00:00Z'
    };
    const updateRoomType = vi.fn((_id: string, request: UpdateRoomTypeRequest) => {
      room = { ...room, imageUrl: request.imageUrl ?? null, images: request.images };
      return of(room);
    });
    TestBed.configureTestingModule({
      imports: [RoomTypesPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { activePropertyId: () => 'p', hasPermission: () => true } },
        { provide: AlertService, useValue: { toastSuccess: vi.fn() } },
        { provide: RoomTypeService, useValue: { getRoomTypes: () => of({ items: [room] }), updateRoomType } }
      ]
    });
    const fixture = TestBed.createComponent(RoomTypesPage);
    const page = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;
    page.openEditModal(room);
    fixture.detectChanges();
    const card = el.querySelector<HTMLImageElement>('img[alt="Deluxe"]')!;
    card.dispatchEvent(new Event('error'));
    expect(card.hidden).toBe(true);
    expect(card.getAttribute('src')).toBe(room.imageUrl);
    const preview = () => el.querySelector<HTMLImageElement>('form img')!;
    preview().dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el.querySelector('form')?.textContent).toContain('Không tải được ảnh xem trước');
    expect(preview().hidden).toBe(true);
    page.removePhoto(0);
    const presets = el.querySelectorAll<HTMLButtonElement>('fieldset details button');
    presets[0].click();
    fixture.detectChanges();
    presets[1].click();
    fixture.detectChanges();
    expect(page.photos()).toHaveLength(2);
    page.movePhoto(1, 0);
    fixture.detectChanges();
    const [first, second] = page.presetRoomImages;
    expect(preview().getAttribute('src')).toBe(second.url);
    page.submitRoomType();
    fixture.detectChanges();
    expect(updateRoomType).toHaveBeenCalledWith('room-1', expect.objectContaining({
      imageUrl: second.url, images: [second.url, first.url]
    }));
    page.openEditModal(page.roomTypes()[0]);
    fixture.detectChanges();
    expect(page.photos().map(p => p.url)).toEqual([second.url, first.url]);
    expect(page.addLink(second.url)).toBe(false);
    expect(page.addLink('javascript:alert(1)')).toBe(false);
    page.addFiles([new File(['bad'], 'bad.txt', { type: 'text/plain' })] as unknown as FileList);
    expect(page.photoError()).toContain('JPG');
    expect(page.photos()).toHaveLength(2);
    const file = new File(['png'], 'photo.png', { type: 'image/png' });
    const oldUrl = globalThis.URL;
    class PreviewURL extends oldUrl {
      static override createObjectURL = vi.fn(() => 'blob:local');
      static override revokeObjectURL = vi.fn();
    }
    vi.stubGlobal('URL', PreviewURL);
    try {
      page.addFiles([file] as unknown as FileList);
      page.movePhoto(2, 1);
      page.submitRoomType();
      expect(updateRoomType).toHaveBeenLastCalledWith('room-1', expect.objectContaining({
        images: [second.url, 'upload:0', first.url], uploads: [file]
      }));
      expect(PreviewURL.revokeObjectURL).toHaveBeenCalledWith('blob:local');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
