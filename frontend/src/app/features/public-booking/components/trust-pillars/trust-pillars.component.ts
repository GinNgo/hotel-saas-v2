import { GuestIconComponent, type GuestIconName } from '../../../../shared/components/guest-icon/guest-icon.component';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { CommonModule } from '@angular/common';

interface TrustPillar {
  icon: GuestIconName;
  iconBg: string;
  iconColor: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-trust-pillars',
  standalone: true,
  imports: [GuestIconComponent, CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section [attr.aria-label]="i18n.pick('Nguyên tắc vận hành & Đặt phòng minh bạch', 'Booking terms and policies')">
      <div class="text-center max-w-2xl mx-auto mb-8">
        <h2 class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight text-balance">
          {{ i18n.pick('An Tâm Kiểm Tra Phòng Trống & Báo Giá Trực Tiếp', 'Check live rates and availability with confidence') }}
        </h2>
        <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 text-pretty">
          {{ i18n.pick('Dữ liệu phòng trống, thuế phí và chính sách hủy phòng được đồng bộ trực tiếp từ từng cơ sở lưu trú.', 'Each property provides its availability, taxes, fees and cancellation terms.') }}
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        @for (pillar of pillars(); track $index) {
          <div
            class="rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-5 shadow-2xs hover:shadow-md transition-all duration-200 group flex flex-col justify-between"
          >
            <div>
              <div class="mb-3.5">
                <div
                  class="w-11 h-11 rounded-xl flex items-center justify-center text-lg shadow-2xs group-hover:scale-105 transition-transform shrink-0 border border-[var(--border-subtle)]"
                  [ngClass]="pillar.iconBg + ' ' + pillar.iconColor"
                >
                  <app-guest-icon [name]="pillar.icon" [size]="25" />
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
  readonly i18n = inject(I18nService);

  readonly pillars = computed<TrustPillar[]>(() => [
    {
      icon: 'time',
      iconBg: 'bg-[var(--brand-primary-50)]',
      iconColor: 'text-[var(--brand-primary)]',
      title: this.i18n.pick('Giữ Phòng Tạm Thời Theo Thời Gian Thực', 'Hold a room in real time'),
      description: this.i18n.pick('Giữ chỗ trong 15 phút (có thể gia hạn 1 lần thêm 5 phút) trong lúc bạn kiểm tra thông tin và hoàn tất đặt phòng.', 'Take 15 minutes to check your details and complete your booking. You can extend the hold once for five more minutes.')
    },
    {
      icon: 'secure',
      iconBg: 'bg-[var(--status-success-bg)]',
      iconColor: 'text-[var(--status-success-fg)]',
      title: this.i18n.pick('Xem Trước Điều Kiện Hủy Phòng', 'Review cancellation terms'),
      description: this.i18n.pick('Hiển thị rõ mức phí hủy và số tiền dự kiến hoàn trả theo chính sách của cơ sở trước khi bạn xác nhận hủy.', 'See the cancellation fee and estimated refund under the property policy before you confirm.')
    },
    {
      icon: 'wallet',
      iconBg: 'bg-[var(--status-warning-bg)]',
      iconColor: 'text-[var(--status-warning-fg)]',
      title: this.i18n.pick('Báo Giá Theo Biểu Giá Cơ Sở', 'Rates set by each property'),
      description: this.i18n.pick('Tính giá trực tiếp theo giờ, qua đêm hoặc theo ngày cùng thuế VAT và phí dịch vụ do từng cơ sở cấu hình.', 'See hourly, overnight and daily rates, including VAT and service fees set by the property.')
    },
    {
      icon: 'chat',
      iconBg: 'bg-[var(--surface-subtle)]',
      iconColor: 'text-[var(--text-primary)]',
      title: this.i18n.pick('Tra Cứu Mã Đặt Phòng & Trợ Lý AI', 'Booking lookup and AI assistance'),
      description: this.i18n.pick('Hỗ trợ tìm kiếm chỗ nghỉ theo khu vực, khoảng cách địa danh và tra cứu chi tiết đơn đặt phòng bằng mã bảo mật.', 'Find stays near a landmark or in a specific area and look up your booking with a secure code.')
    }
  ]);
}
