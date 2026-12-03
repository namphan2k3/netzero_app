# Giai đoạn 5: Admin CMS 3 Vai trò & Triển khai Production (Cloud → Viettel Self-Host)

- **Trạng thái:** 📋 Đã khảo sát trực tiếp `https://app.netzero2050.vn/admin` & lập đặc tả chi tiết chia 3 đợt `5A → 5B → 5C` (`2026-12-03` — Chờ phê duyệt Phase-Gate trước khi viết code)
- **Thời gian dự kiến:** 8–10 ngày
- **Đầu vào:** Hoàn thành 100% Giai đoạn 0, 1, 2, 3 (`3A+3B+3C`) và 4 (`4A+4B`).

---

## 1. Kết quả Khảo sát Trực tiếp `https://app.netzero2050.vn/admin` & Các Lỗi Cũ Cần Sửa Triệt Để

Qua khảo sát trực tiếp bằng Chrome DevTools MCP (`admin` / `admin_cic`) và đối chiếu `routes/web.php` + 25 Admin Controllers:

### 1.1. Cấu trúc Menu Sidebar & 3 Vai trò gốc (`checkRole`)
- **Logo & Tông màu:** Nền trắng, logo `NetZero 2050` xanh (`logo-app-green.png`), điểm nhấn xanh NetZero `#079E7A`, nhãn chào `"Welcome, {username}"`, nhóm `"THÔNG TIN CHUNG"`.
- **Cây menu đầy đủ:**
  1. **Tổng quan (`/admin/dashboards`)** — `admin`, `staff`
  2. **6 Danh mục Hệ số trực tiếp (`admin`, `staff`):** `Quản lý nhiên liệu` (`fueles`), `Quản lý hệ số GWP` (`gases`), `Quản lý hệ số phát thải năm` (`annuals`), `Quản lý loại hình phát thải` (`emissions` + 3 bảng liên kết `factors`, `leakages`, `processes`), `Quản lý hệ số hấp thụ cây` (`green_trees`), `Quản lý hệ số QTSX thép` (`steels`).
  3. **Nhóm `Quản lý phạm vi` (`admin`, `staff`):** `Phạm vi 1` (`?id=1`), `Phạm vi 2` (`?id=2`), `Phạm vi 3` (`?id=3`), `Kết quả` (`?id=12`).
  4. **`Quản lý khách hàng`** (`/admin/customers` + `customer_childs` + `companies`, nút **`Tải danh sách`** xuất Excel 9 cột đã sẵn ở Đợt 4B) — `admin` *(duyệt trạng thái: `admin`, `staff`)*.
  5. **Nhóm `Quản lý website`:**
     - `Quản lý banner` (`/admin/banners`), `Quản lý tin tức` (`/admin/news`), `Quản lý hướng dẫn` (`/admin/guides`), `Quản lý chính sách` (`/admin/terms`), `Quản lý meta description` (`/admin/pages`), `Quản lý chuyển hướng` (`/admin/redirects`) — `admin`, `staff`, `user`.
     - `Quản lý sitemap` (`/admin/sitemaps`), `Quản lý người dùng` (`/admin/users`) — `admin`.
     - `Cài đặt` (`/admin/info`: thông tin website, logo, `export_description`, `export_footer`, `mail_setup`) — `admin`, `staff`.
  6. **Tài khoản cá nhân (`/admin/profile`)** — mọi vai trò đã đăng nhập.

### 1.2. 6 Lỗi Thực tế Phát hiện trên Production `app.netzero2050.vn/admin` (Sẽ Sửa Triệt Để)
1. **`/admin/dashboards` lỗi HTTP `500 Server Error`** (đăng nhập xong bị đẩy sang `/admin/banners`).
2. **`/admin/factors` lỗi HTTP `500`** khi truy cập không kèm `?emission_id`.
3. **`/admin/sitemaps` lỗi HTTP `500`** ở trang danh sách.
4. **3–6 lỗi Console JS trên mọi trang quản trị** (`Uncaught TypeError`, `Uncaught SyntaxError: Unexpected token ')'`, 404 asset).
5. **Tràn ngang nghiêm trọng trên Desktop `1280px`:** Trang `/admin/customers` bị cắt khuất các cột `Quyền tạo account`, `Trạng thái`, `Hành động` phải kéo thanh cuộn ngang; `/admin/banners` ép cột `Tên banner` xuống 1 chữ/dòng.
6. **Lẫn tiếng Anh / nhãn mặc định:** DataTables hiện `"Show 15 entries / Search:"`, thẻ `<title>` còn `"Quản lý khách hàng | Laravel"`, `"Quản lý người dùng | Laravel"`.

---

## 2. Lộ trình Tách 3 Đợt Triển khai & Kiểm chứng Độc lập (`5A → 5B → 5C`)

| Đợt | Tài liệu đặc tả chi tiết | Phạm vi bàn giao cốt lõi | Trạng thái |
| :-: | :--- | :--- | :---: |
| **Đợt 5A** | [phase-05a-admin-auth-and-catalogs.md](./phase-05a-admin-auth-and-catalogs.md) | Admin Auth tách biệt (`nz_admin_session`, `admin_profiles`, 3 vai trò `admin`/`staff`/`user`), Middleware `/admin/*`, `AdminWorkspaceShell` + `AdminDataTable` (không cuộn ngang Desktop, Mobile cards), `/admin/dashboards` (sửa lỗi 500 cũ), `/admin/profile` & **Generic CRUD cho đủ 10 danh mục Hệ số phát thải + Phạm vi** | 📋 Spec chờ duyệt |
| **Đợt 5B** | [phase-05b-admin-customers-cms-and-settings.md](./phase-05b-admin-customers-cms-and-settings.md) | Quản lý Khách hàng / Tài khoản con / Cơ sở (nối nút Export Excel Đợt 4B + duyệt trạng thái + quota), Quản lý Người dùng Admin (chống tự xóa/hạ quyền), CMS Tin tức / Hướng dẫn / Chính sách / Banner / Meta Pages / Redirects / Sitemap (`/sitemap.xml`), Media Library (`cic-netzero-public`), Cấu hình Website & Báo cáo (`/admin/info` nối trực tiếp Word Đợt 4B) | 📋 Spec chờ duyệt |
| **Đợt 5C** | [phase-05c-viettel-deploy-and-cutover.md](./phase-05c-viettel-deploy-and-cutover.md) | Bộ kịch bản triển khai `deploy/viettel/` cô lập (systemd cổng `3011`, GoTrue `supabase-auth-netzero` cổng `9997` DB `cic_netzero_auth`, Apache SSL, `backup-netzero.sh`, `deploy-release.sh --rollback`, `env.production.example`), Runbook Staging Cloud → Viettel Cutover & Full Regression E2E | 📋 Spec chờ duyệt |

---

## 3. Tiêu chí Nghiệm thu Tổng thể Giai đoạn 5
- [ ] Hoàn thành 100% Đợt 5A (Admin Auth 3 vai trò + Shell + Dashboard + 10 Danh mục Hệ số + Unit/RBAC Tests + MCP E2E).
- [ ] Hoàn thành 100% Đợt 5B (Khách hàng/Công ty + Users Admin + CMS 7 mục + Media Library + `/admin/info` + Unit/API Tests + MCP E2E).
- [ ] Hoàn thành 100% Đợt 5C (Bộ `deploy/viettel/` + Runbook Cutover + Full Regression Smoke & MCP Audit).
- [ ] `npm run ci:gate` và `npm run build` PASS 100%; 0 lỗi Console, 0 lỗi Network, `overflowX: false` cả Desktop (`1280×800`) và Mobile (`390×844`).
- [ ] Cập nhật `docs/04-task-board.md`, `docs/phases/README.md`, `docs/11-nhat-ky-update-production.md`.
