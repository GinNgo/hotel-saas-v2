import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface TrustPillar {
  icon: string;
  iconBg: string;
  iconColor: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-trust-pillars',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section aria-label="Nguyên tắc vận hành & Đặt phòng minh bạch">
      <div class="text-center max-w-2xl mx-auto mb-8">
        <h2 class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight text-balance">
          An Tâm Kiểm Tra Phòng Trống &amp; Báo Giá Trực Tiếp
        </h2>
        <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 text-pretty">
          Dữ liệu phòng trống, thuế phí và chính sách hủy phòng được đồng bộ trực tiếp từ từng cơ sở lưu trú.
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        @for (pillar of pillars; track pillar.title) {
          <div
            class="rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-5 shadow-2xs hover:shadow-md transition-all duration-200 group flex flex-col justify-between"
          >
            <div>
              <div class="mb-3.5">
                <div
                  class="w-11 h-11 rounded-xl flex items-center justify-center text-lg shadow-2xs group-hover:scale-105 transition-transform shrink-0 border border-[var(--border-subtle)]"
                  [ngClass]="pillar.iconBg + ' ' + pillar.iconColor"
                >
                  <i [class]="pillar.icon" aria-hidden="true"></i>
                </div>
              </div>

              <h3 class="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--brand-primary)] transition-colors text-balance">
                {{ pillar.title }}
              </h3>
              <p class="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed text-pretty">
                {{ pillar.description }}
              </p>
            </div>
          </div>
        }
      </div>
    </section>
  `
})
export class TrustPillarsComponent {
  readonly pillars: TrustPillar[] = [
    {
      icon: 'pi pi-clock',
      iconBg: 'bg-[var(--brand-primary-50)]',
      iconColor: 'text-[var(--brand-primary)]',
      title: 'Giữ Phòng Tạm Thời Theo Thời Gian Thực',
      description: 'Giữ chỗ trong 15 phút (có thể gia hạn 1 lần thêm 5 phút) trong lúc bạn kiểm tra thông tin và hoàn tất đặt phòng.'
    },
    {
      icon: 'pi pi-verified',
      iconBg: 'bg-[var(--status-success-bg)]',
      iconColor: 'text-[var(--status-success-fg)]',
      title: 'Xem Trước Điều Kiện Hủy Phòng',
      description: 'Hiển thị rõ mức phí hủy và số tiền dự kiến hoàn trả theo chính sách của cơ sở trước khi bạn xác nhận hủy.'
    },
    {
      icon: 'pi pi-wallet',
      iconBg: 'bg-[var(--status-warning-bg)]',
      iconColor: 'text-[var(--status-warning-fg)]',
      title: 'Báo Giá Theo Biểu Giá Cơ Sở',
      description: 'Tính giá trực tiếp theo giờ, qua đêm hoặc theo ngày cùng thuế VAT và phí dịch vụ do từng cơ sở cấu hình.'
    },
    {
      icon: 'pi pi-sparkles',
      iconBg: 'bg-[var(--surface-subtle)]',
      iconColor: 'text-[var(--text-primary)]',
      title: 'Tra Cứu Mã Đặt Phòng & Trợ Lý AI',
      description: 'Hỗ trợ tìm kiếm chỗ nghỉ theo khu vực, khoảng cách địa danh và tra cứu chi tiết đơn đặt phòng bằng mã bảo mật.'
    }
  ];
}
