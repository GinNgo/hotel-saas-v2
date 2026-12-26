export type PublicationAction = 'submit' | 'open' | 'pause';

export interface PropertyPublication {
  reviewStatus?: 'Draft' | 'Pending' | 'ChangesRequested' | 'Approved';
  reviewNote?: string | null;
  isPublished?: boolean;
}

export function publicationLabel(property: PropertyPublication): string {
  switch (property.reviewStatus) {
    case 'Pending': return 'Chờ duyệt';
    case 'ChangesRequested': return 'Cần bổ sung';
    case 'Approved': return property.isPublished ? 'Đang mở bán' : 'Đã duyệt · Chưa mở bán';
    case 'Draft': return 'Bản nháp';
    default: return 'Chưa rõ trạng thái';
  }
}
