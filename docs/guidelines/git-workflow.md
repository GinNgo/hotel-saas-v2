# Quy trình Làm việc với Git & Chiến lược Nhánh (Git Workflow)

> **Tài liệu:** `docs/guidelines/git-workflow.md` | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ quy chuẩn `AGENTS.md` §4 và phê duyệt của GVHD Tuần 09)

---

## 1. Chiến lược Phân nhánh (Branch Strategy)

Kho mã nguồn [`GinNgo/hotel-saas-v2`](https://github.com/GinNgo/hotel-saas-v2) vận hành theo mô hình nhánh tích hợp hai chặng (`feature/*` / `fix/*` -> `develop` -> `main`), bảo toàn nguyên vẹn lịch sử đóng góp của từng tài khoản GitHub cá nhân:

```mermaid
flowchart LR
    feature1["feature/nguyen-week10-..."] -->|"PR + CI 4/4 + merge --no-ff"| develop["develop<br/>Nhánh tích hợp nhóm"]
    feature2["feature/tan-week10-..."] -->|"PR + CI 4/4 + merge --no-ff"| develop
    bugfix1["fix/staging-firebase-auth"] -->|"PR + CI 4/4 + merge --no-ff"| develop
    docs1["docs/sync-rubric-..."] -->|"PR + CI + merge --no-ff"| develop

    develop -->|"PR phát hành + merge --no-ff"| main["main<br/>Staging / Production"]
    main -->|"GitHub Actions cd-vps.yml"| staging["VPS Staging<br/>luxustay.duckdns.org"]
```

## 2. Quy tắc Đặt tên Nhánh & Định danh Cá nhân

### 2.1. Mẫu đặt tên nhánh

| Loại công việc | Mẫu đặt tên | Ví dụ thực tế trên Repository |
| :--- | :--- | :--- |
| Tính năng mới | `feature/<ten-thanh-vien>-<pham-vi>` hoặc `feat/<pham-vi>` | `feature/week9-tan-phase2-wiring`, `feat/booking-hold-logged-in-and-return-url` |
| Sửa lỗi | `fix/<mo-ta-loi>` | `fix/staging-firebase-auth`, `fix/auth-google-500-and-ux` |
| Tài liệu | `docs/<mo-ta-tai-lieu>` | `docs/sync-rubric-srs-sdd-and-fix-broken-links` |
| Hạ tầng / Công cụ | `chore/<mo-ta>` | `chore/week9-ci-sdd` |

### 2.2. Định danh tài khoản GitHub cá nhân bắt buộc

Mỗi thành viên phải cấu hình `git config user.name` và `git config user.email` trùng khớp với email đã xác minh trên tài khoản GitHub cá nhân trước khi tạo commit để GitHub Compare API thống kê chính xác đóng góp:

| Thành viên | MSSV | Tài khoản GitHub | Định danh Git chuẩn (`Author Name <Email>`) |
| :--- | :---: | :--- | :--- |
| **Ngô Võ Tuấn An** | `24TX810001` | `GinNgo` | `GinNgo <90098665+GinNgo@users.noreply.github.com>` |
| **Nguyễn Khôi Nguyên** | `24TX810011` | `khoinguyen1310` | `KhoiNguyen <nguyendev13@gmail.com>` |
| **Trần Trọng Tân** | `24TX810025` | `trantrongtan096` | `Trần Trọng Tân <92417705+trantrongtan096@users.noreply.github.com>` |

## 3. Quy chuẩn Thông điệp Commit & Đồng tác giả (`Co-authored-by`)

### 3.1. Chuẩn Conventional Commits

```text
<type>(<scope>): <subject>

Types: feat | fix | perf | docs | style | refactor | test | chore | ci
Scope: auth | rbac | room | reservation | payment | housekeeping |
       invoice | report | rates | locations | brand | frontend | backend | deploy

Ví dụ thực tế:
perf(locations): cache serialized province response
fix(auth,deploy): harden Firebase RS256 JWKS verification, 503 mapping, and staging secret config
fix(frontend): resolve Week 10 UAT SmartLock/mobile overflow and WCAG 2.1 AA issues
docs(srs,sdd,rubric): sync technical docs with Week 10 main, fix advisor name and 29 broken links
```

### 3.2. Quy tắc ghi nhận đồng tác giả (`Co-authored-by`)

Khi một commit được thực hiện qua làm việc cặp (pair programming), tổng hợp báo cáo chung của cả nhóm, hoặc một thành viên viết bản vá trực tiếp từ biên bản chẩn đoán lỗi của thành viên khác, cuối thông điệp commit phải ghi dòng trailer chuẩn của GitHub:

```text
Co-authored-by: Nguyễn Khôi Nguyên <nguyendev13@gmail.com>
Co-authored-by: Trần Trọng Tân <92417705+trantrongtan096@users.noreply.github.com>
```

Khi thống kê tiến độ hàng tuần nộp GVHD, nhóm tách bạch rõ 3 con số từ mốc SHA cơ sở của tuần liền trước:
1. Số commit thường (`git shortlog -sne --no-merges <base_sha>..<head_sha>`) theo từng tài khoản tác giả.
2. Số commit hợp nhất (`git log --merges <base_sha>..<head_sha>`).
3. Danh sách các commit có ghi nhận `Co-authored-by`.

## 4. Quy trình Pull Request & Hợp nhất `Merge commit (--no-ff)`

```mermaid
flowchart TD
    Sync["Đồng bộ nhánh mới nhất<br/>git fetch origin && git pull origin develop"] --> Create["Phát triển trên nhánh riêng & mở PR<br/>feature/xxx -> develop"]
    Create --> Fill["Điền mô tả PR, phạm vi file,<br/>bằng chứng test & công cụ AI sử dụng"]
    Fill --> CI["CI Pipeline (.github/workflows/ci.yml)<br/>4/4 jobs GREEN + gitleaks 0 secrets"]
    CI --> Review["Tối thiểu 1 thành viên khác review"]
    Review --> Approve{"Đạt yêu cầu?"}
    Approve -->|Có| Merge["Hợp nhất bằng Merge commit (--no-ff)<br/>Giữ nguyên lịch sử commit cá nhân"]
    Approve -->|Chưa| Fix["Sửa theo góp ý trên nhánh riêng<br/>Push bổ sung commit"]
    Fix --> CI
```

### Các quy tắc bắt buộc khi mở và gộp Pull Request
1. **Không đẩy trực tiếp lên nhánh bảo vệ:** Mọi thay đổi mã nguồn và tài liệu đều đi qua Pull Request vào `develop`, sau đó mở PR phát hành từ `develop` sang `main`.
2. **Đồng bộ mã nguồn trước khi làm việc (Git-First Sync):** Luôn chạy `git status`, `git branch -vv`, `git fetch origin` và kéo bản mới nhất từ `origin/develop` trước khi tạo nhánh hoặc sửa tệp (theo `AGENTS.md` §4).
3. **Vượt qua toàn bộ cổng chất lượng tự động:**
   - `dotnet build backend/HotelSaas.slnx --verbosity minimal` (0 errors, 0 warnings) và `dotnet test backend/HotelSaas.slnx --no-build` (100% PASS).
   - `npm --prefix frontend run build` và Vitest (100% PASS).
   - Quét bảo mật `gitleaks` trên CI đạt `0` secret lộ lọt; kiểm tra `git diff` xác nhận không chứa mật khẩu, API Key, chuỗi kết nối hay PII trước khi commit.
4. **Bắt buộc dùng `Merge commit (--no-ff)`:** Khi gộp PR từ nhánh thành viên vào `develop` cũng như từ `develop` vào `main`, bắt buộc chọn chế độ **Create a merge commit (`git merge --no-ff`)**. Không gộp dồn một khối hoặc viết lại lịch sử commit trên nhánh chung để GitHub API luôn truy vết chính xác từng commit gốc của từng sinh viên.
5. **Khai báo minh bạch AI:** Ghi rõ công cụ, phiên bản model AI đã hỗ trợ và bước kiểm chứng độc lập của sinh viên trong mô tả PR cùng hồ sơ khai báo AI hàng tuần.

## 5. Quy trình Phát hành lên Staging VPS (`Release Process`)

```text
1. Kiểm tra tất cả nhánh thành viên trong tuần đã merge (--no-ff) vào develop và CI 4/4 xanh.
2. Mở Pull Request phát hành: develop -> main, kiểm tra danh sách commit và tệp thay đổi.
3. Hợp nhất bằng Merge commit (--no-ff) vào main -> tự động kích hoạt workflow cd-vps.yml.
4. Pipeline CD đóng gói Docker image gắn nhãn sha-<12 ký tự>, triển khai lên https://luxustay.duckdns.org.
5. Tự động chạy cổng kiểm chứng 6 bước sau triển khai (/health, /health/ready trả HTTP 200; /metrics, /swagger trả HTTP 403).
```

---

*Tài liệu này phục vụ Tiêu chí Rubric `TC2.4` (quản lý mã nguồn Git minh bạch, bảo toàn đóng góp cá nhân, review PR và kiểm soát bảo mật).*
