import { DestroyRef, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { defer, finalize, Observable } from 'rxjs';
import { AlertService } from '../core/services/alert.service';

/** Lock before opening the prompt, and cancel safely if the page disappears. */
export async function confirmedAction<T>(
  busy: WritableSignal<boolean>,
  destroyRef: DestroyRef,
  confirm: () => Promise<boolean>,
  request: () => Observable<T>,
  next: (result: T) => void,
  error: (reason: unknown) => void,
): Promise<void> {
  if (busy() || destroyRef.destroyed) return;
  busy.set(true);
  try {
    if (!(await confirm()) || destroyRef.destroyed) {
      busy.set(false);
      return;
    }
  } catch (reason) {
    busy.set(false);
    if (!destroyRef.destroyed) error(reason);
    return;
  }
  defer(request)
    .pipe(takeUntilDestroyed(destroyRef), finalize(() => busy.set(false)))
    .subscribe({ next, error });
}

export async function closeEditor(
  open: WritableSignal<boolean>, dirty: boolean, busy: WritableSignal<boolean>,
  alert: AlertService, destroyRef: DestroyRef,
): Promise<void> {
  if (!open() || busy()) return;
  if (!dirty) {
    open.set(false);
    return;
  }
  busy.set(true);
  try {
    const discard = await alert.confirmDelete({
      title: 'Bỏ thay đổi chưa lưu?',
      text: 'Nếu đóng biểu mẫu, các thay đổi vừa nhập sẽ bị mất.',
      confirmButtonText: 'Bỏ thay đổi',
      cancelButtonText: 'Tiếp tục chỉnh sửa'
    });
    if (discard && !destroyRef.destroyed) open.set(false);
  } catch {
    if (!destroyRef.destroyed) alert.error('Không thể mở hộp thoại xác nhận.');
  } finally {
    busy.set(false);
  }
}

export function actionError(reason: unknown, fallback: string): string {
  const data = (reason as { error?: { detail?: unknown; message?: unknown } } | null)?.error;
  return [data?.detail, data?.message].find((value): value is string =>
    typeof value === 'string' && !!value.trim()) ?? fallback;
}
