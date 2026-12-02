# Giai đoạn 5: Admin CMS 3 Vai trò & Triển khai Production (Cloud → Viettel Self-Host)

- **Trạng thái:** ⬜ Chờ Giai đoạn 4
- **Thời gian dự kiến:** 8–10 ngày
- **Đầu vào:** Hoàn thành Giai đoạn 0–4.

---

## 1. Kiến trúc Admin CMS (`/admin/*`) – Chuẩn hóa từ 172 Blade Views

Áp dụng đúng chuẩn CMS của `D:\Workspace\robot-web` (`AdminWorkspaceShell`, `AdminSidebar` hỗ trợ thu gọn & Mobile Drawer, `AdminDataTable` cấm cuộn ngang trên Desktop & thẻ xếp tầng trên Mobile, `AdminConfirmDialog`, `AdminAlertBanner` Floating Toast, CKEditor 5 + Media Library).

### Ma trận phân quyền 3 vai trò Admin (khớp `checkRole` trong `routes/web.php`)

| Nhóm Module Admin | Vai trò được phép | Tính năng chi tiết |
| :--- | :--- | :--- |
| **Dashboard Admin** (`/admin/dashboards`) | `admin`, `staff` | Tổng quan số doanh nghiệp, khách hàng, bản ghi kiểm kê, log lỗi hệ thống |
| **10 Danh mục Hệ số phát thải** (`/admin/scopes`, `emissions`, `factors`, `fuels`, `gases`, `leakages`, `processes`, `steels`, `green-trees`, `annuals`) | `admin`, `staff` | **Tái sử dụng chung 1 bộ Generic CRUD Table + Form** (thay ~100 file Blade lặp), có validation Zod, cảnh báo FK trước khi xóa, audit log tự động |
| **Cấu hình Website & Báo cáo** (`/admin/info`) | `admin`, `staff` | Quản lý `site_settings` (`logo_cic`, `logo_app`, `description_export`, `footer_export`, `export_status`, thông tin liên hệ, SEO toàn cục) |
| **CMS Nội dung & SEO** (`/admin/news`, `guides`, `terms`, `banners`, `pages`, `redirects`) | `admin`, `staff`, `user` | Quản trị Tin tức (`contents`), Hướng dẫn & Điều khoản (`services`), Banner, Trang tĩnh, Redirect 301/302; CKEditor 5 + Upload vào `cic-netzero-public` |
| **Khách hàng, Công ty & Quản trị hệ thống** (`/admin/customers`, `customer-childs`, `companies`, `users`, `sitemaps`) | `admin` *(duyệt trạng thái tài khoản: `admin`, `staff`)* | Duyệt kích hoạt khách hàng, đặt quota công ty, Export Excel khách hàng (`CustomersExport`), quản trị tài khoản Admin (chống tự hạ quyền / thu hồi phiên), sinh Sitemap |
| **Hồ sơ cá nhân** (`/admin/profile`) | Mọi vai trò đã đăng nhập | Cập nhật hồ sơ & đổi mật khẩu (tự động cập nhật `session_revoked_at` cho các phiên cũ) |

---

## 2. Lộ trình Triển khai & Chuyển đổi Hạ tầng

### 2.1. Giai đoạn Staging trên Supabase Cloud (chạy song song với HostingViet)
1. Bật Exposed Schema `cic_netzero` trên Supabase Cloud Dashboard.
2. Chạy `npm run db:migrate -- --seed` để nạp toàn bộ schema & dữ liệu mới nhất.
3. Cấu hình OAuth Google + Facebook Callback URL và Custom SMTP mới (thay tài khoản Gmail cũ bị `535`).
4. Triển khai bản staging (ví dụ `staging.netzero2050.vn`) để team CIC UAT đối chiếu trực tiếp với `app.netzero2050.vn`.

### 2.2. Giai đoạn Chuyển sang Supabase Self-Host Viettel (`171.244.61.130`)
Áp dụng đúng kiến trúc cô lập của `D:\Workspace\robot-web\deploy\viettel\`:
- **Bộ file vận hành trong `deploy/viettel/`:**
  - `cic-web-netzero.service` (systemd chạy dưới user riêng `netzeroweb`, cổng `127.0.0.1:3011`).
  - `docker-compose.netzero-auth.yml` (container GoTrue riêng `supabase-auth-netzero`, cổng `127.0.0.1:9997`, dùng DB riêng `cic_netzero_auth` — tuyệt đối không đụng `postgres.auth` của ERP2 hay `cic_robotics_auth`).
  - `apache-app.netzero2050.vn.conf` (proxy `/` → `127.0.0.1:3011/` và `/storage/v1/` → `127.0.0.1:8000/storage/v1/`, SSL Let's Encrypt).
  - `backup-netzero.sh`, `deploy-release.sh` (hỗ trợ `--rollback`), `env.production.example`.
- **Bổ sung `cic_netzero` vào `PGRST_DB_SCHEMAS`** trên `/opt/supabase/docker/.env` và chỉ reload riêng container `rest` (`--no-deps --pull never`).

### 2.3. Checklist Cutover Production (từ HostingViet → Viettel)
1. Backup toàn bộ `supabase-db` trên Viettel + chốt sổ dump cuối cùng từ `netzerlwfeoj_db` (HostingViet).
2. Chạy script đồng bộ dữ liệu delta lần cuối từ `netzerlwfeoj_db` → `cic_netzero` + đồng bộ ảnh upload/minh chứng vào 2 Storage Bucket.
3. Chạy Smoke Test + kiểm tra `GET /api/health` (`dataSource: "db"`, `dbSchema: "cic_netzero"`, `supabaseConfigured: true`).
4. Trỏ DNS `app.netzero2050.vn` & `netzero.vn` sang `171.244.61.130`, giữ HostingViet ở chế độ read-only 7 ngày để dự phòng rollback.

---

## 3. Tiêu chí Nghiệm thu (DoD Giai đoạn 5)
- [ ] 100% route Admin kiểm tra đúng ma trận quyền `admin`/`staff`/`user` (có unit test chống leo thang quyền & chống giả mạo `actorId`).
- [ ] Đủ bộ script `deploy/viettel/` và tài liệu bàn giao vận hành.
- [ ] `npm run ci:gate` và `npm run build` PASS 100%; cập nhật hoàn chỉnh `docs/11-nhat-ky-update-production.md`.
