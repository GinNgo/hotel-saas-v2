import type { ParamMap } from '@angular/router';

/** A booking return takes precedence over a stale management portal parameter. */
export function isManagementPortal(params: ParamMap): boolean {
  return params.get('portal')?.trim().toLowerCase() === 'admin'
    && !/^\/booking(?:[/?#]|$)/.test(params.get('returnUrl')?.trim() ?? '');
}
