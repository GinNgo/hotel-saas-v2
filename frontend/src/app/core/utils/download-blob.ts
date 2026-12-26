/**
 * Save an already fetched file. A viewer/preview must manage its own URL lifetime.
 * Existing downloads revoke synchronously; a receipt can request a delay after a successful click.
 */
export function downloadBlob(blob: Blob, filename: string, revokeAfterMs = 0): void {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  let clicked = false;
  try {
    link.href = url;
    link.download = filename;
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    clicked = true;
  } finally {
    link.remove();
    if (clicked && revokeAfterMs > 0) {
      setTimeout(() => URL.revokeObjectURL(url), revokeAfterMs);
    } else {
      URL.revokeObjectURL(url);
    }
  }
}
