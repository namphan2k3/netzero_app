# Giai đoạn 5B: Quản lý Khách hàng/Công ty, Tài khoản Admin, CMS Nội dung, Media & Cài đặt Website

- **Trạng thái:** ✅ Hoàn thành (`2026-12-03` — Đã nghiệm thu 100% `ci:gate`, `next build` và Chrome DevTools MCP E2E trên Docker Supabase `cic_netzero`)
- **Thời gian dự kiến:** 3–4 ngày

---

## 1. Quản lý Khách hàng, Tài khoản con & Cơ sở (`/admin/customers`, `/admin/companies`, `/admin/customer_childs`)

- **Phân quyền khớp 100% `routes/web.php`:**
  - Xem / Thêm / Sửa / Xóa khách hàng, cơ sở, tài khoản con & Export Excel (`GET /api/admin/customers/export` từ Đợt 4B): **`admin`**.
  - Duyệt bật/tắt trạng thái kích hoạt khách hàng (`PATCH /api/admin/customers/[id]/status`): **`admin`, `staff`**.
- **Giao diện `/admin/customers` (Khắc phục hoàn toàn lỗi tràn ngang & đứt chữ bản cũ):**
  - Thanh công cụ có nút **`+ Thêm khách hàng`**, **`Tải danh sách`** (gọi thẳng `/api/admin/customers/export` tải file `.xlsx` 9 cột), lọc theo trạng thái (`Tất cả / Kích hoạt / Chưa kích hoạt / Khóa`) và ô tìm kiếm tức thì.
  - Bảng chuẩn không cuộn ngang trên Desktop (`1280px`), tự chuyển thẻ xếp tầng trên Mobile (`390px`), gồm: STT, Khách hàng (Tên + Email + SĐT gom gọn dễ đọc), Hạn mức cơ sở (`company_quota`), Cơ sở & Tài khoản con (badge + nút mở quản lý nhanh), Trạng thái (toggle đổi nhanh), Hành động (`Sửa`, `Xóa` dùng `ConfirmDialog`).
- **Trang `/admin/companies` & `/admin/customer_childs`:** Quản trị tập trung toàn bộ công ty/cơ sở và tài khoản con của mọi doanh nghiệp, chỉnh sửa ma trận 5 quyền (`Xem/Thêm/Sửa/Xóa/Export`).

---

## 2. Quản lý Người dùng Quản trị (`/admin/users` — chỉ `admin`)

- API `/api/admin/users` & `/api/admin/users/[id]` (`GET/POST/PATCH/DELETE`):
  - Tạo, sửa thông tin, phân 3 vai trò (`admin`, `staff`, `user`), khóa/mở khóa và xóa mềm tài khoản quản trị.
  - **Chốt chặn an toàn bắt buộc:**
    1. Không cho phép Admin tự xóa hoặc tự hạ quyền (`admin → staff/user`) chính tài khoản đang đăng nhập (`400 SELF_DEMOTION_FORBIDDEN`).
    2. Đổi vai trò hoặc khóa tài khoản tự động cập nhật `session_revoked_at = now()` để ép đăng xuất ngay lập tức các phiên cũ.

---

## 3. CMS Nội dung, SEO & Thư viện Media (`admin`, `staff`, `user`)

### 3.1. Feature Module chuẩn 5 file `src/features/cms/`
Quản lý tập trung 5 bảng nội dung & cấu hình trong `cic_netzero`: `banners`, `pages`, `seo_redirects`, `site_settings`, `media_assets` (kèm mở rộng CRUD cho `src/features/articles/`).

### 3.2. Bộ Soạn thảo Bài viết & Thư viện Media (`cic-netzero-public`)
- API `GET/POST /api/admin/media` & `DELETE /api/admin/media/[id]`:
  - Upload ảnh (`JPEG`, `PNG`, `WEBP`, `SVG` không chứa script, `<= 5MB`) lên Storage bucket công khai `cic-netzero-public` (hoặc lưu local dev an toàn khi `mock`), ghi metadata vào `cic_netzero.media_assets`.
  - Component `AdminRichTextEditor` (soạn thảo định dạng chuẩn H2/H3, đậm/nghiêng, danh sách, bảng, chèn link, chèn ảnh từ `MediaPickerModal`, sanitize sạch HTML chống XSS) — nhẹ, ổn định, không gây phình bundle.

### 3.3. 7 Tuyến Quản lý Website & SEO
1. `/admin/banners` — CRUD Banner (`name`, `link`, `image_url`, `alt`, `banner_type`, `sort`, `status`), sửa lỗi bóp nghẹt cột tên banner.
2. `/admin/news` — CRUD Tin tức (`article_type = 'news'`), có toggle **`Hiển thị slide`** (`is_featured`, hiển thị ngay trên thanh Tin nhanh Topbar SaaS!) và `status`.
3. `/admin/guides` — CRUD Hướng dẫn (`article_type = 'guide'`, hiển thị ngay trên popover Hỗ trợ tai nghe Topbar!).
4. `/admin/terms` — CRUD Chính sách & Điều khoản (`article_type = 'term'`).
5. `/admin/pages` — Quản lý Meta Description & trang tĩnh (`title`, `slug`, `seo_title`, `summary`, `status`).
6. `/admin/redirects` — Quản lý chuyển hướng URL (`source_path`, `target_path`, `sort`, `status`).
7. `/admin/sitemaps` & route công khai `/sitemap.xml` — **Sửa lỗi HTTP 500 bản cũ**, hiển thị danh sách URL đã lập chỉ mục (trang chủ + bài viết công khai + trang tĩnh) và nút làm mới cache sitemap.

---

## 4. Cấu hình Website & Mẫu Báo cáo (`/admin/info` — `admin`, `staff`)

- API `GET/PATCH /api/admin/settings` quản lý `cic_netzero.site_settings`:
  - Thông tin doanh nghiệp CIC (`site_name`, `slogan`, `email`, `phone_number`, `address`, `tax_code`, `copyright_text`, `social_links`).
  - Logo hệ thống (`logo_cic_url`, `logo_app_url`, `logo_footer_url`).
  - **Cấu hình xuất báo cáo nối thẳng với Đợt 4B:** `export_enabled`, `export_description` (căn cứ pháp lý trang 1 Word `.docx`), `export_footer` (chân trang Word `.docx`).
  - Cấu hình `mail_setup` (ẩn/che mật khẩu SMTP khi trả về giao diện).

---

## 5. Kế hoạch Kiểm thử Bắt buộc (DoD Đợt 5B)
1. **Unit & RBAC API Tests (`tests/unit/phase5b-admin-cms.test.ts`):**
   - Kiểm chứng phân quyền 3 vai trò: `user` CRUD được `banners`/`news`/`guides`/`terms`/`pages`/`redirects`, nhưng bị `403` ở `customers`/`users`/`settings`; `staff` duyệt được trạng thái khách hàng & sửa `settings`, nhưng bị `403` ở `users` & xóa khách hàng.
   - Kiểm chứng chống tự xóa/tự hạ quyền Admin (`400`).
   - Kiểm chứng cập nhật `export_description` qua `/api/admin/settings` phản ánh tức thì trong file Word `.docx` xuất bởi `/api/reports/results?format=docx`.
2. **`npm run ci:gate` & `npm run build`:** PASS 100%.
3. **Chrome DevTools MCP E2E trên Docker Supabase (`DATA_SOURCE=db`):**
   - Test thực tế `/admin/customers` (bấm `"Tải danh sách"` HTTP `200`, kiểm tra không cuộn ngang), `/admin/users`, `/admin/banners`, `/admin/news` (tạo → sửa → xóa bài viết + kiểm tra phản ánh sang `/tin-tuc`), `/admin/info`, `/admin/sitemaps` + `/sitemap.xml`.
   - **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`** cả Desktop (`1280×800`) và Mobile (`390×844`).
