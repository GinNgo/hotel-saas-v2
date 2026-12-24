import { Directive, ElementRef, effect, inject, input } from '@angular/core';
import { RoomTypeService } from '../../core/services/room-type.service';

/** Draft properties need the authenticated photo endpoint. Never send credentials to external hosts. */
@Directive({ selector: 'img[roomPhotoSrc]' })
export class RoomPhotoDirective {
  readonly roomPhotoSrc = input.required<string>();
  private readonly service = inject(RoomTypeService);
  private readonly image = inject<ElementRef<HTMLImageElement>>(ElementRef).nativeElement;

  constructor() {
    effect(cleanup => {
      const url = this.roomPhotoSrc();
      const id = /^\/api\/public\/room-photos\/([a-f0-9-]{36})$/i.exec(url)?.[1];
      this.image.hidden = false;
      if (!id) {
        this.image.src = url;
        return;
      }
      this.image.removeAttribute('src');
      let preview: string | undefined;
      const request = this.service.getPhoto(id).subscribe({
        next: blob => { this.image.src = preview = URL.createObjectURL(blob); },
        error: () => this.image.dispatchEvent(new Event('error'))
      });
      cleanup(() => {
        request.unsubscribe();
        if (preview) URL.revokeObjectURL(preview);
      });
    });
  }
}
