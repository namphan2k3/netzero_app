# Giai đoạn 3A: Tầng Dữ liệu 5-File, Session/OTP Auth & Multi-Tenant Guard

- **Trạng thái:** ✅ Hoàn thành (`2026-12-02` — `ci:gate` PASS `45/45` tests + Chrome DevTools MCP 0 Console errors / 15/15 Network 200 OK)
- **Thời gian dự kiến:** 3–4 ngày
- **Phạm vi:** Xây dựng toàn bộ tầng backend domain chuẩn 5 file (`schema.ts`, `repository.ts`, `mock.repo.ts`, `db.repo.ts`, `service.ts`) + tầng bảo mật Auth & Multi-tenant Guard + Mail/OTP abstraction, **chưa làm UI phức tạp** — kiểm thử 100% ở mức service/guard/repository trước khi gắn giao diện ở Đợt 3B & 3C.

---

## 1. Năm Feature Modules Chuẩn 5 File (`src/features/`)

Mọi module bắt buộc đặt trong `src/features/<name>/`, có đủ 5 file chuẩn `robot-web` (`schema.ts`, `repository.ts`, `mock.repo.ts`, `db.repo.ts`, `service.ts`), giới hạn `<= 500` dòng/file, chọn nguồn tại `src/lib/repo-factory.ts`:

| Feature Module | Bảng dữ liệu quản lý | Nghiệp vụ cốt lõi trong `service.ts` |
| :--- | :--- | :--- |
| `src/features/master-data/` | `scopes`, `emissions`, `gases`, `fuels`, `processes`, `factors`, `leakages`, `steels`, `green_trees`, `annuals` | Lấy cây phạm vi, danh mục hệ số đang hoạt động (`status = 1`), lọc nhiên liệu theo `emission_id`, trả bộ lookup chuẩn cho `ghg-engine` |
| `src/features/companies/` | `companies`, `company_memberships` | Lấy danh sách công ty khách hàng được gắn quyền, kiểm tra hạn mức `company_quota`, tạo/sửa/xóa công ty + tự gắn full 5 quyền cho chủ sở hữu |
| `src/features/customers/` | `customer_profiles`, `customer_otps` | Quản lý hồ sơ, tài khoản cha–con (`parent_customer_id`), phát/xác thực OTP (`activate` / `reset_password`), cập nhật `session_revoked_at` khi đổi mật khẩu |
| `src/features/emissions/` | `emission_records`, `emission_detail_items`, `emission_steel_items` | Lưu đơn lẻ & hàng loạt (gọi `ghg-engine` tính trước khi ghi qua `create_emission_batch`), lọc theo công ty/phạm vi/năm, sửa/xóa mềm/xóa hàng loạt, tổng hợp Dashboard tháng/năm/phạm vi |
| `src/features/articles/` | `articles` (`contents` + `services`), `categories`, `customer_article_reads` | Lấy tin tức, hướng dẫn (`guide`), chính sách (`term`) đã xuất bản (`status = 1`), lọc danh mục, ghi nhận & truy vấn trạng thái đã đọc (`customer_article_reads`) |

---

## 2. Hạ tầng Bảo mật, Auth & Mail (`src/lib/auth/`, `src/lib/mail.ts`)

### 2.1. Tách biệt Cookie Phiên & Chống Giả mạo (`src/lib/auth/session-token.ts`)
- Ký & xác thực token HMAC-SHA256 (Web Crypto API, tương thích cả Edge Middleware lẫn Node runtime) với 2 cookie tách biệt:
  - `nz_customer_session` (dùng `CUSTOMER_SESSION_SECRET`)
  - `nz_admin_session` (dùng `ADMIN_SESSION_SECRET`)
- Kiểm tra hạn (`exp`) và đối chiếu `session_revoked_at` để thu hồi phiên tức thì khi tài khoản bị khóa hoặc đổi mật khẩu.

### 2.2. Multi-Tenant Guard (`src/lib/auth/tenant-guard.ts`)
- `requireCustomerSession()`: xác thực cookie `nz_customer_session`, tải `customer_profiles`, kiểm tra `status === 1 && deleted_at === null`.
- `assertCompanyPermission(customerId, companyId, action)`: kiểm tra quyền trên `company_memberships` ứng với 5 hành động thật:
  - `"view"` → `can_view`
  - `"add"` → `can_add`
  - `"edit"` → `can_edit`
  - `"delete"` → `can_delete`
  - `"export"` → `can_export`
- `assertParentCustomer(customer)`: chỉ tài khoản cha (`parent_customer_id === null`) mới được tạo/sửa/xóa tài khoản con & cấp quyền công ty.
- `assertWithinCompanyQuota(customerId)`: kiểm tra tổng số công ty đang sở hữu `< customer_profiles.company_quota`.

### 2.3. Mail & OTP Abstraction (`src/lib/mail.ts`)
- `MAIL_MODE=mock` (mặc định dev): ghi structured log có mã hóa/masking (hoặc in mã OTP trong môi trường dev/test) để test trọn luồng đăng ký & quên mật khẩu mà không cần SMTP Gmail cũ (đã xác nhận bị `535 BadCredentials`).
- `MAIL_MODE=smtp`: gửi qua cấu hình `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` khi CIC cấp tài khoản SMTP mới.

### 2.4. Đăng ký Error Log Sink (`src/lib/logger-db-sink.ts`)
- Khi `DATA_SOURCE=db`, kết nối `registerLogSink` của `src/lib/logger.ts` để tự động lưu log `warn`/`error` vào `cic_netzero.system_error_logs`.

---

## 3. Kiểm thử & Tiêu chí Nghiệm thu (DoD Giai đoạn 3A)
- [ ] `AQ-01` mở rộng trong `tests/unit/architecture-quality.test.ts`: kiểm tra đủ cấu trúc 5 file chuẩn (`schema`, `repository`, `mock.repo`, `db.repo`, `service`) cho cả 5 feature module và cấm cross-feature repo import.
- [ ] `tests/unit/auth-and-tenant-guard.test.ts`: kiểm tra ký/xác thực token, thu hồi phiên (`session_revoked_at`), chặn truy cập chéo công ty ở cả 5 cờ quyền (`view/add/edit/delete/export`), chặn tài khoản con tạo user con, chặn vượt `company_quota`.
- [ ] `tests/unit/features-services.test.ts`: kiểm tra đầy đủ `masterDataService`, `companiesService`, `customersService`, `emissionsService` (kết nối `ghg-engine`), `articlesService` (kèm `customer_article_reads`) trên `mock.repo` với dữ liệu thật từ `src/mocks/data/*.json`.
- [ ] `npm run ci:gate` và `npm run build` PASS 100%.
