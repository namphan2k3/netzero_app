# Giai đoạn 5A: Admin Auth 3 Vai trò, Admin Shell, Dashboard & 10 Danh mục Hệ số Phát thải

- **Trạng thái:** ✅ Hoàn thành (`2026-12-03` — PASS 100% `ci:gate` 68/68 tests, `next build` & Chrome DevTools MCP E2E live trên Docker Supabase `cic_netzero`)
- **Thời gian dự kiến:** 3–4 ngày
- **Phụ thuộc mới:** Không cần cài thêm thư viện ngoài (dùng sẵn Next.js 14, Zod, Lucide, Tailwind, Supabase `cic_netzero`).

---

## 1. Admin Auth & RBAC 3 Vai trò Tách biệt (`src/features/admin-users/`)

### 1.1. Feature Module chuẩn 5 file (`AQ-09`)
- `src/features/admin-users/schema.ts` — Zod schemas cho `AdminProfileEntity` (`cic_netzero.admin_profiles`), `adminLoginInputSchema`, `adminProfileUpdateSchema`, `adminCreateUpdateSchema` (chuẩn bị luôn cho Đợt 5B).
- `src/features/admin-users/repository.ts`, `mock.repo.ts`, `db.repo.ts`, `service.ts` — nối qua `src/lib/repo-factory.ts` (`getAdminUserRepo()`).
- Xác thực đăng nhập bằng `username` hoặc `email` (`admin_1` / `admin-1@mock.netzero.local` ở dev/local, Supabase Auth trên production), kiểm tra `status === 1`, `deleted_at === null`, ghi nhận `session_revoked_at` khi đổi mật khẩu hoặc thu hồi phiên.

### 1.2. Cookie & Middleware tách biệt tuyệt đối với Khách hàng SaaS
- Cookie riêng **`nz_admin_session`** (`ADMIN_SESSION_COOKIE`, ký bằng `ADMIN_SESSION_SECRET`), tách hoàn toàn khỏi `nz_customer_session`.
- Nâng cấp `src/lib/auth/tenant-guard.ts` (`requireAdminSession`): kiểm tra thêm trạng thái hoạt động & `session_revoked_at` trong `admin_profiles` tương tự `requireCustomerSession`.
- Nâng cấp `src/middleware.ts`: mọi tuyến `/admin/*` (trừ `/admin/login`) bắt buộc có `nz_admin_session` hợp lệ, nếu không → chuyển hướng `/admin/login?next=...`; `/admin` tự chuyển sang `/admin/dashboards`.

### 1.3. API Auth & Hồ sơ Admin (`src/app/api/admin/`)
- `POST /api/admin/auth/login` — Đăng nhập & đặt cookie `HttpOnly`, `SameSite=Lax`.
- `POST /api/admin/auth/logout` — Xóa cookie `nz_admin_session`.
- `GET /api/admin/auth/me` — Trả thông tin admin hiện tại + danh sách quyền.
- `GET/PATCH /api/admin/profile` — Cập nhật họ tên, SĐT, giới thiệu & đổi mật khẩu (cập nhật `session_revoked_at` + cấp lại cookie phiên hiện tại).
- `GET /api/admin/dashboard` (`admin`, `staff`) — Tổng hợp KPI thật từ `cic_netzero`: số khách hàng, số cơ sở, tổng bản ghi kiểm kê Hoàn thiện, tổng lượng phát thải toàn hệ thống, số bài viết, và 10 bản ghi `audit_logs` gần nhất.

---

## 2. Khung Admin Shell & Bộ Bảng Quản trị Không Cuộn Ngang (`src/components/admin/`)

- **`AdminWorkspaceShell` + `AdminSidebar` + `AdminTopbar`:**
  - Giữ đúng nhận diện `app.netzero2050.vn/admin` (logo `logo-app-green.png`, tông xanh NetZero `#079E7A`, cấu trúc menu 1:1 bản gốc), bổ sung thu gọn Sidebar `w-64 ↔ w-16` trên Desktop + Mobile Drawer.
  - Tự ẩn các nhóm menu vượt quá vai trò (`user` chỉ thấy `Quản lý website` nội dung + `Hồ sơ`; `staff` thấy thêm `Dashboard`, 10 danh mục Hệ số, `Phạm vi`, `Cài đặt`; `admin` thấy toàn bộ).
  - Topbar hiển thị nút `"Truy cập trang web"` (`/`), dropdown tên Admin (`Hồ sơ cá nhân`, `Đổi mật khẩu`, `Đăng xuất`).
- **`AdminDataTable` (Sửa triệt để lỗi tràn ngang & đứt chữ DataTables bản cũ):**
  - 100% tiếng Việt (`Hiển thị 10 / 25 / 50 dòng`, ô tìm kiếm tiếng Việt, phân trang rõ ràng).
  - Bố cục cột thông minh (`table-auto`, badge trạng thái gọn, nhóm nút hành động sạch sẽ) đảm bảo **`overflowX: false` ở Desktop `1280px`**, tự động chuyển sang **thẻ xếp tầng (stacked cards)** trên Mobile `390px`.
  - Dùng `ConfirmDialog` & `ToastBanner` (tuyệt đối cấm `window.confirm` / `alert`).

---

## 3. Generic CRUD cho Đủ 10 Danh mục Hệ số Phát thải & Phạm vi (`admin`, `staff`)

Thay thế ~100 file Blade lặp của Laravel bằng kiến trúc cấu hình khai báo gọn (`src/features/admin-catalogs/registry.ts` + `service.ts`, mỗi file `<= 350` dòng):

- **API thống nhất:**
  - `GET/POST /api/admin/catalogs/[resource]`
  - `PATCH/DELETE /api/admin/catalogs/[resource]/[id]`
  - Kiểm tra bắt buộc `requireAdminSession(["admin", "staff"])`, validate đầu vào bằng Zod riêng cho từng danh mục, kiểm tra FK rõ ràng khi xóa (trả thông báo tiếng Việt thân thiện nếu hệ số đang được bản ghi kiểm kê tham chiếu).
- **Đủ 10 tuyến quản trị (`/admin/...`):**
  1. `/admin/fueles` — Nhiên liệu (`name`, `unit`, `value` TJ/1000 tấn, `value_lit` TJ/triệu lít, `sort`, `status`).
  2. `/admin/gases` — Hệ số GWP (tab/lọc cha AR5/AR6 & khí con CO₂/CH₄/N₂O/MCL có `gwp_value`, `parent_id`).
  3. `/admin/annuals` — Hệ số phát thải lưới điện theo năm (`year`, `value`, `sort`).
  4. `/admin/emissions` — Loại hình phát thải (cha/con theo `scope_id`, có nút đi nhanh tới `Hệ số phát thải`, `Hệ số rò rỉ`, `Quá trình SX`).
  5. `/admin/factors` — Hệ số phát thải (`emission_id`, `fuel_id`, `co2`, `ch4`, `n2o`, `unit`, `source_ef`, `sort`, `status`) — **hoạt động bình thường cả khi không có `?emission_id` (sửa lỗi 500 bản cũ)** và hỗ trợ lọc theo loại hình phát thải.
  6. `/admin/leakages` — Hệ số rò rỉ thiết bị MCL (`gas_id`, `install_factor`, `operating_factor`, `disposal_factor`, `sort`, `status`).
  7. `/admin/processes` — Hệ số quá trình sản xuất xi măng/than (`emission_id`, `name`, `slug`, `co2_factor`, `ch4_factor`, `sort`, `status`).
  8. `/admin/steels` — Hệ số QTSX thép (4 giai đoạn cha + hệ số con `co2_factor`, `ch4_factor`).
  9. `/admin/green_trees` — Hệ số hấp thụ cây xanh (`age`, `hw_slow`, `hw_moderate`, `hw_fast`, `conifer_slow`, `conifer_moderate`, `conifer_fast`, `sort`, `status`).
  10. `/admin/scopes` — Quản lý phạm vi (hỗ trợ `?id=1|2|3|12` đúng link sidebar cũ: sửa `name`, `intro`, `note`, `background_url`, `sort`, `status`).

---

## 4. Kế hoạch Kiểm thử Bắt buộc (DoD Đợt 5A)
1. **Unit & RBAC Security Tests (`tests/unit/phase5a-admin-catalogs.test.ts`):**
   - Test đăng nhập Admin, từ chối cookie Customer (`401`), từ chối role `user` khi gọi `/api/admin/dashboard` hoặc `/api/admin/catalogs/*` (`403`).
   - Test đổi mật khẩu Admin → token cũ bị từ chối (`401 SESSION_REVOKED`).
   - Test CRUD (Create → Read → Update → Delete) trên các danh mục tiêu biểu (`fueles`, `annuals`, `factors`, `green_trees`, `scopes`) và validation Zod (`400`).
2. **`npm run ci:gate` & `npm run build`:** PASS 100% (`AQ-01..AQ-09`, 0 cảnh báo ESLint).
3. **Chrome DevTools MCP E2E trên Docker Supabase (`DATA_SOURCE=db`):**
   - Đăng nhập `/admin/login` bằng tài khoản admin trong `cic_netzero.admin_profiles` (`admin_1`).
   - Mở `/admin/dashboards`, `/admin/fueles`, `/admin/gases`, `/admin/emissions`, `/admin/factors`, `/admin/green_trees`, `/admin/steels`, `/admin/scopes`, `/admin/profile` → xác nhận **0 lỗi HTTP 500**, **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`** cả Desktop (`1280×800`) và Mobile (`390×844`).
   - Test thực tế Thêm → Sửa → Xóa 1 bản ghi hệ số năm (`annuals`) trong PostgreSQL `cic_netzero` rồi dọn sạch.
