# Hướng dẫn Lưu trữ File, Hình ảnh & Chuyển sang Supabase Production

> [!IMPORTANT]
> Tài liệu này giải thích rõ cách hệ thống đang lưu 6 loại tệp tin và **quy trình 4 bước bắt buộc** khi chuyển sang một dự án **Supabase Production** mới để giữ nguyên **100% hình ảnh, minh chứng và cấu hình SEO** (không bị gãy link).
> Xem thêm Runbook tổng hợp cho DevOps về cấu hình DB, biến môi trường và chạy migration tại [docs/14-huong-dan-devops-setup-db-migrate-va-deploy.md](./14-huong-dan-devops-setup-db-migrate-va-deploy.md).

---

## 1. Tổng quan cơ chế lưu trữ 6 nhóm tệp tin

| # | Nhóm tệp | Nơi lưu & Định dạng đường dẫn trong DB | Khả năng di chuyển sang Supabase mới | Tệp mã nguồn chính |
|---|---|---|---|---|
| **1** | **Ảnh gốc migrate từ Laravel** *(70 tệp ~ 38.99 MB: logo, favicon, banner, tin tức, hướng dẫn, logo công ty cũ)* | Lưu tĩnh trong thư mục **`public/images/`** (đi theo Git).<br>DB lưu đường dẫn tương đối (VD: `images/uploads/news/...`, có map xử lý file không đuôi). | **Tự động 100%** theo source code Git (`npm run storage:sync` cũng có thể đẩy dự phòng lên `legacy/images/`). | `src/lib/format.ts` (`LEGACY_ASSET_MAP`, `resolvePublicAssetUrl`) |
| **2** | **Ảnh CMS tải lên mới** *(Thư viện ảnh Admin, RichText, Banner, Tin tức, Logo site — JPEG/PNG/WEBP/SVG ≤ 5MB)* | Đẩy lên **Supabase Storage** bucket `cic-netzero-public` (`media/YYYY-MM/{ts}-{slug}.{ext}`).<br>DB lưu **đường dẫn độc lập domain**: `/media/cic-netzero-public/media/...`.<br>• Nếu dev local chưa bật `supabase-storage`, tự **fallback lưu vào `public/images/uploads/media/`**. | **Không gãy link 100%** vì DB không lưu cứng domain `<project-cu>.supabase.co`. Route `/media/[...path]` tự lấy từ `NEXT_PUBLIC_SUPABASE_URL` hiện tại. | `src/app/media/[...path]/route.ts`, `src/lib/storage/public-media.ts`, `src/features/cms/service.ts` |
| **3** | **Minh chứng kiểm kê GHG** *(PDF, Excel, Ảnh ≤ 5MB)* | Đẩy lên private bucket `cic-netzero-private-docs` (`evidences/{companyId}/{uuid}.{ext}`), tải về bằng **Signed URL 15 phút** có kiểm tra quyền công ty.<br>• Fallback local: `.local-private-docs/evidences/...` (tiền tố `local:` trong DB). | **Tương đối sẵn**, chạy `npm run storage:sync` (với `--rewrite-db-urls`) sẽ tự đẩy `.local-private-docs/` lên bucket `cic-netzero-private-docs` của Supabase mới. | `src/lib/storage/private-docs.ts`, `src/app/api/private-docs/**` |
| **4** | **Avatar khách hàng & Logo cơ sở mới** *(≤ 3MB)* | Lưu dạng Google Avatar URL hoặc **Base64 Data URL** (`data:image/...`) trong `customer_profiles.avatar_url` / `companies.logo_url`. | **Tự động 100%** theo bản dump/restore database Postgres. | `src/components/account/companies-manager.tsx`, `edit-company-view.tsx` |
| **5** | **File `sitemap.xml` upload từ Admin** *(≤ 2MB)* | Lưu trực tiếp nội dung XML vào JSONB `cic_netzero.site_settings.social_links._sitemap_xml`. | **Tự động 100%** theo database, chạy tốt trên Serverless/Docker không phụ thuộc ổ đĩa. | `src/features/cms/sitemap-store.ts`, `src/app/sitemap.xml/route.ts` |
| **6** | **Import Excel & Xuất PDF / Excel / Biểu mẫu** | Xử lý hoàn toàn trên **RAM** (`exceljs` / `pdf-lib`) và stream trực tiếp về trình duyệt. | Không phát sinh file rác cần di chuyển. | `src/app/api/spreadsheets/**`, `src/app/api/reports/results/**` |

> [!NOTE]
> Quy tắc tương thích ngược: Nếu trong DB có dữ liệu cũ lỡ lưu URL dạng `https://<project-cu>.supabase.co/storage/v1/object/public/cic-netzero-public/...`, hàm `resolvePublicAssetUrl()` (`src/lib/format.ts`) và `resolveSafePublicImageUrl()` (`src/features/articles/sanitize.ts`) sẽ **tự động quy đổi về `/media/cic-netzero-public/...`** ngay khi render.

---

## 2. Quy trình 4 bước chuyển sang Supabase Production mới

Khi khởi tạo một dự án Supabase Production mới (Cloud hoặc Self-Host), thực hiện đúng 4 bước dưới đây:

### Bước 1 — Cấu hình biến môi trường Production
Cập nhật `.env.production` (hoặc cấu hình Environment Variables trên host deploy) trỏ tới Supabase mới:
- `DATA_SOURCE=db`
- `DATABASE_URL=<DATABASE_URL_CUA_SUPABASE_MOI>`
- `NEXT_PUBLIC_SUPABASE_URL=<URL_CUA_SUPABASE_MOI>`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY_CUA_SUPABASE_MOI>`
- `SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY_CUA_SUPABASE_MOI>`
- `NEXT_PUBLIC_SITE_URL=https://app.netzero2050.vn` *(domain thật để canonical, OG, `robots.txt` và `sitemap.xml` trỏ đúng)*

### Bước 2 — Chạy SQL Migrations tạo Schema `cic_netzero` & Storage Buckets
```bash
npm run db:migrate
```
*(Lệnh sẽ chạy tuần tự `supabase/migrations/0001` → `0010`, trong đó `0006_rls_and_storage.sql` tạo sẵn 2 bucket `cic-netzero-public` và `cic-netzero-private-docs` cùng các RLS policy bảo mật, còn `0010_preserve_explicit_updated_at.sql` bảo toàn timestamp gốc khi import/restore.)*

### Bước 3 — Backup từ DB cũ & Restore sang DB Production mới
```bash
# Tại môi trường cũ (chỉ dùng DATABASE_URL cũ):
npm run db:backup

# Tại môi trường mới (với DATABASE_URL mới):
npm run db:restore
```
*(Lưu ý: Nếu trước đó đã upload ảnh mới lên Storage của Supabase cũ và muốn chuyển sang Supabase mới, hãy tải thư mục `media/` từ bucket cũ về `public/images/uploads/media/` và `evidences/` về `.local-private-docs/evidences/` trước khi chạy Bước 4.)*

### Bước 4 — Đồng bộ toàn bộ ảnh & minh chứng lên Storage của Supabase mới
```bash
# 1. Xem trước danh sách tệp sẽ đẩy lên (an toàn, không ghi dữ liệu):
npm run storage:sync:dry

# 2. Đẩy toàn bộ tệp lên 2 bucket mới và chuẩn hóa URL cũ trong DB (nếu có):
node scripts/sync-storage-to-supabase.mjs --rewrite-db-urls
```
Script [scripts/sync-storage-to-supabase.mjs](../scripts/sync-storage-to-supabase.mjs) sẽ thực hiện:
- Đẩy `public/images/uploads/media/**` → bucket `cic-netzero-public` với path `media/**`.
- Đẩy `public/images/**` (70 ảnh gốc) → bucket `cic-netzero-public` với path `legacy/images/**` để lưu dự phòng.
- Đẩy `.local-private-docs/**` → private bucket `cic-netzero-private-docs` với path `evidences/**`.
- Khi truyền `--rewrite-db-urls`: tự chuẩn hóa các URL Supabase cũ về `/media/cic-netzero-public/...` và gỡ tiền tố `local:` ở `emission_records.document_path`.

---

## 3. Checklist kiểm tra sau khi chuyển Production

1. **Ảnh cũ & Ảnh mới:**
   - Mở `/customer/login` (banner + logo CIC/NetZero), mở `/tin-tuc` và chi tiết bài viết → đảm bảo **tất cả ảnh hiển thị 200 OK**.
   - Đăng nhập `/admin/login` → vào **Bài viết / Banner / Thư viện ảnh** tải thử 1 ảnh PNG/JPG mới → kiểm tra URL lưu về dạng `/media/cic-netzero-public/media/...` và ảnh xem trực tiếp được (khi mở URL ảnh ở tab ẩn danh trả `200 OK`).
2. **Bảo mật Private Bucket:**
   - Thử gọi `/media/cic-netzero-private-docs/evidences/test.pdf` khi chưa đăng nhập → bắt buộc trả **`403 Forbidden`**.
   - Vào **Phạm vi 1 → Nguồn cố định**, tải thử 1 tệp minh chứng và bấm tải xuống lại từ bảng → xác nhận tải được qua **Signed URL** của Supabase mới.
3. **SEO Production:**
   - Kiểm tra `/robots.txt` và `/sitemap.xml`: domain khớp `https://app.netzero2050.vn`, 100% URL trong `sitemap.xml` trả **`200 OK`**.
   - Kiểm tra **Admin → Thông tin website → Cho phép lập chỉ mục (`set_index`)**: bật **Hiển thị / Cho phép** nếu là domain chính thức, tắt **Không index** nếu là môi trường staging/test.
