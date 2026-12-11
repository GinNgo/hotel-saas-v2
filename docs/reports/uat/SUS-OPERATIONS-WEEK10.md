# KHẢO SÁT MỨC ĐỘ KHẢ DỤNG HỆ THỐNG (SUS) — NHÓM VẬN HÀNH TUẦN 10
## LuxeStay Cloud — Hotel SaaS Platform v2 (Đề tài 578 — HCMUTE)

| Hạng mục | Thông tin |
|---|---|
| **Sinh viên phụ trách** | Trần Trọng Tân — MSSV `24TX810025` (`trantrongtan096`) |
| **Nhóm đối tượng khảo sát (Tân)** | Người dùng trực tiếp trải nghiệm 3 vai trò vận hành: **Lễ tân**, **Thu ngân**, **Nhân viên buồng phòng** |
| **Mục tiêu số phiếu cá nhân (Tân)** | Tối thiểu **5 phiếu hợp lệ** |
| **Phối hợp với Nguyễn Khôi Nguyên** | Nguyên thu thập tối thiểu **5 phiếu hợp lệ** (Khách B2C & Quản lý) → Tổng nhóm tối thiểu **10 phiếu hợp lệ**, mục tiêu trung bình nhóm **`SUS ≥ 80 / 100`** |
| **Trạng thái hiện tại (`11/12/2026`)** | **`SUS PREPARED — 0 VALID RESPONSES COLLECTED`** *(chưa có người tham gia thực tế; tuyệt đối không tạo phiếu giả hoặc dùng AI giả lập người dùng)* |

---

## 1. Bảng Câu Hỏi SUS Chuẩn (10 Câu — Thang Likert 1–5)

> **Lưu ý thống nhất với Nguyên:** Giữ nguyên cấu trúc System Usability Scale (Brooke, 1996) gồm 10 câu hỏi xen kẽ câu tích cực (câu lẻ: `Q1, Q3, Q5, Q7, Q9`) và câu tiêu cực (câu chẵn: `Q2, Q4, Q6, Q8, Q10`). Không đảo chiều câu hỏi và không thay bằng câu hỏi đánh giá tính năng khác.

**Thang đánh giá cho mỗi câu:**
- `1` — Hoàn toàn không đồng ý
- `2` — Không đồng ý
- `3` — Trung lập
- `4` — Đồng ý
- `5` — Hoàn toàn đồng ý

| STT | Chiều | Nội dung câu hỏi (Tiếng Việt chuẩn hóa) |
|---:|:---:|---|
| **Q1** | Tích cực (lẻ) | Tôi nghĩ rằng tôi sẽ muốn sử dụng hệ thống này thường xuyên trong công việc. |
| **Q2** | Tiêu cực (chẵn) | Tôi thấy hệ thống này phức tạp một cách không cần thiết. |
| **Q3** | Tích cực (lẻ) | Tôi thấy hệ thống này dễ sử dụng. |
| **Q4** | Tiêu cực (chẵn) | Tôi nghĩ rằng tôi cần sự hỗ trợ của nhân viên kỹ thuật mới có thể sử dụng được hệ thống này. |
| **Q5** | Tích cực (lẻ) | Tôi thấy các chức năng trong hệ thống được tích hợp với nhau rất tốt. |
| **Q6** | Tiêu cực (chẵn) | Tôi thấy hệ thống có quá nhiều điểm không nhất quán. |
| **Q7** | Tích cực (lẻ) | Tôi cho rằng hầu hết mọi người sẽ học cách sử dụng hệ thống này rất nhanh. |
| **Q8** | Tiêu cực (chẵn) | Tôi thấy hệ thống này rất cồng kềnh / rườm rà khi sử dụng. |
| **Q9** | Tích cực (lẻ) | Tôi cảm thấy rất tự tin khi sử dụng hệ thống này. |
| **Q10** | Tiêu cực (chẵn) | Tôi cần phải học rất nhiều thứ trước khi có thể bắt đầu làm việc với hệ thống này. |

### Câu hỏi phản hồi tự do (Tách riêng khỏi công thức tính điểm SUS)
- **F1:** Chức năng hoặc màn hình nào dễ thao tác nhất trong quá trình trải nghiệm?
- **F2:** Điểm nào gây khó hiểu, chậm thao tác hoặc cần cải thiện thêm?

---

## 2. Công Thức Tính Điểm & Tiêu Chí Phiếu Hợp Lệ

### 2.1. Công thức chuẩn
- Với **câu lẻ (`Q1, Q3, Q5, Q7, Q9`)**: `Adjusted_i = Score_i - 1`
- Với **câu chẵn (`Q2, Q4, Q6, Q8, Q10`)**: `Adjusted_i = 5 - Score_i`
- **Điểm SUS của từng người tham gia (thang `0–100`):**
  $$\text{SUS} = \left(\sum_{i=1}^{10} \text{Adjusted}_i\right) \times 2.5$$
- **Điểm SUS trung bình nhóm:**
  $$\overline{\text{SUS}} = \frac{\sum_{k=1}^{N} \text{SUS}_k}{N}$$
  *(Lưu ý: Điểm `80/100` là điểm khả dụng chuẩn hóa trên thang SUS, **không phải** "80% người dùng hài lòng".)*

### 2.2. Điều kiện xác định phiếu hợp lệ
1. Người tham gia đã trực tiếp thao tác trên hệ thống trước khi trả lời.
2. Trả lời đầy đủ cả `10/10` câu hỏi với giá trị nguyên trong khoảng `1..5`.
3. Mỗi mã người tham gia (`P01..P05`, đối chiếu khử trùng với nhóm `P06..P10` của Nguyên) chỉ được tính **duy nhất 1 lần**.
4. Không chỉnh sửa điểm trả lời của người tham gia sau khi thu thập.

---

## 3. Quy Trình Thu Thập Thực Tế Dành Cho Sinh Viên

1. Giải thích ngắn gọn mục đích khảo sát cải thiện giao diện và cam kết ẩn danh thông tin cá nhân.
2. Mời người tham gia tự thao tác trọn vẹn 1 luồng nghiệp vụ tương ứng (Lễ tân: walk-in + check-in/out; Thu ngân: mở ca + đối soát + đóng ca; Buồng phòng: nhận việc + dọn phòng trên Mobile `375×812`).
3. Không đứng cạnh gợi ý đáp án hoặc thúc ép chọn điểm cao.
4. Người tham gia tự điền bảng 10 câu SUS ngay sau khi hoàn tất trải nghiệm.
5. Ghi nhận dữ liệu ẩn danh vào bảng Mục 4, tính đúng công thức và đồng bộ tổng hợp với Nguyên.

---

## 4. Biểu Mẫu Thu Thập Kết Quả Khảo Sát (Nhóm Vận Hành — Tân)

> **Trạng thái hiện tại:** **`SUS PREPARED — 0 VALID RESPONSES COLLECTED`** *(giữ trống toàn bộ dòng `P01..P05` cho đến khi có phiếu thật)*.

| Participant ID | Vai trò trải nghiệm | Ngày trải nghiệm | Nghiệp vụ đã thực hiện | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Raw Sum | SUS Score (`/100`) | Nhận xét tự nguyện |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `P01` | Lễ tân | *(Chờ thu thập)* | — | — | — | — | — | — | — | — | — | — | — | — | — | — |
| `P02` | Lễ tân | *(Chờ thu thập)* | — | — | — | — | — | — | — | — | — | — | — | — | — | — |
| `P03` | Thu ngân | *(Chờ thu thập)* | — | — | — | — | — | — | — | — | — | — | — | — | — | — |
| `P04` | Buồng phòng | *(Chờ thu thập)* | — | — | — | — | — | — | — | — | — | — | — | — | — | — |
| `P05` | Buồng phòng / Vận hành | *(Chờ thu thập)* | — | — | — | — | — | — | — | — | — | — | — | — | — | — |

### Tổng hợp cá nhân & phối hợp nhóm
- **Số phiếu hợp lệ đã thu thập (Tân):** **`0 / 5`**
- **Điểm SUS trung bình (Tân):** **Chưa có dữ liệu** (`0` phiếu hợp lệ)
- **Tình trạng phối hợp với Nguyên:** Cần xác nhận dùng chung bộ 10 câu tiếng Việt ở Mục 1 và quy ước mã ẩn danh không trùng lặp (`Tân: OPS-P01..P05`, `Nguyên: B2C-P01..P05`) trước khi gộp bảng tổng hợp nhóm (`≥ 10` phiếu, mục tiêu `≥ 80/100`).
