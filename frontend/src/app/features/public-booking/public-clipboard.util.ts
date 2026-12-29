import type { AlertService } from '../../core/services/alert.service';
import type { I18nService } from '../../core/i18n/i18n.service';

export async function tryCopyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export async function copyPromoCode(code: string, alerts: AlertService, i18n: I18nService): Promise<void> {
  if (await tryCopyText(code)) {
    alerts.toastSuccess(i18n.pick(`Đã sao chép mã ưu đãi ${code}.`, `Promo code ${code} copied.`));
  } else {
    alerts.info(
      i18n.pick(`Không thể tự động sao chép. Bạn có thể sao chép thủ công mã ${code}.`,
        `Automatic copying is unavailable. Copy the code ${code} manually.`),
      i18n.pick('Đã chọn mã ưu đãi', 'Promo code selected')
    );
  }
}
