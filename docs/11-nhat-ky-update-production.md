# Nhật Ký Cập Nhật Production & Migration (`docs/11-nhat-ky-update-production.md`)

> Tài liệu bắt buộc cập nhật mỗi khi có thay đổi về Database/Migration, Auth, Biến môi trường, API/Runtime hoặc Deploy. Mục mới nhất luôn đặt ở trên cùng.

---

## [2026-12-02] Giai đoạn 1 – SQL Migrations (`0001`..`0007`), Seed & Script chuyển đổi từ MySQL

### 1. Phạm vi thay đổi
- Tạo đủ 7 file SQL Migration trong `supabase/migrations/` cô lập 100% trong schema `cic_netzero` (29 bảng, 100% bật RLS, mọi hàm gắn `SET search_path = cic_netzero, public`, trigger `set_updated_at` & `log_audit_event`, 2 bucket `cic-netzero-public` / `cic-netzero-private-docs`, 4 RPC atomic & dashboard aggregation).
- Tạo bộ CLI script: `scripts/migrate-db.mjs` (`db:migrate`, `db:migrate:dry`, `db:reset`), `scripts/migrate-from-mysql-dump.mjs` (`db:extract-mysql`), `scripts/backup-restore-db.mjs` (`db:backup`, `db:restore`).
- Trích xuất dữ liệu chuẩn hóa từ `d:\Workspace\netzero\database\netzerlwfeoj_db_2026-12-02.sql` → `supabase/seed.sql` và 24 tệp `src/mocks/data/*.json` (giữ đủ 10 bảng hệ số phát thải, 160 `emission_records`, 45 `emission_detail_items`, 45 `emission_steel_items`, 29 `articles` gồm cả `contents` + `services`, `customer_article_reads`; ẩn danh PII an toàn cho Git).
- Bổ sung `src/lib/db-schemas.ts` + 4 bộ test tự động (`db.schema.test.ts`, `db.rls.test.ts`, `db.audit.test.ts`, `seed.test.ts`) và tích hợp `db:seed:check` vào `npm run ci:gate`.

### 2. Lệnh chạy khi kết nối Supabase Cloud (hoặc sau này là Viettel Self-Host)
```bash
# 1. Điền DATABASE_URL (PostgreSQL URI) vào .env.local
# 2. Trên Supabase Dashboard -> Settings -> API -> Exposed schemas: thêm `cic_netzero`
# 3. Chạy migration + seed an toàn (idempotent, chỉ tác động schema cic_netzero):
npm run db:migrate -- --seed
```
- **Lưu ý Cutover dữ liệu thật (chứa email/SĐT thật):** Chạy cục bộ `node scripts/migrate-from-mysql-dump.mjs --include-pii --no-mocks --sql-out supabase/backups/prod-seed.sql` (thư mục `supabase/backups/` đã nằm trong `.gitignore`, tuyệt đối không commit).

---

## [2026-12-02] Giai đoạn 0 – Khởi tạo Dự án `cic-netzero-web` (Next.js 14 + Supabase)

### 1. Phạm vi thay đổi
- Khởi tạo repository mới tại `D:\Workspace\netzero-web` (tách biệt hoàn toàn với bản Laravel tham chiếu `d:\Workspace\netzero`).
- Đồng bộ chuẩn quản trị & chất lượng từ `D:\Workspace\robot-web`:
  - Kiến trúc 4 lớp (`UI → service → repository → mock|db`) + `src/lib/repo-factory.ts`.
  - Hỗ trợ song song **Supabase Cloud** (hiện tại) và **Supabase Self-Host Viettel** (sau này) qua `SUPABASE_DB_SCHEMA=cic_netzero` và `SUPABASE_AUTH_URL` optional.
  - Structured JSON Logger (`src/lib/logger.ts`) tự động ẩn secret/PII, gắn `requestId`, hỗ trợ error sink.
  - Bộ CI Gate (`npm run ci:gate`): Secret Scan, Dependency Audit, Typecheck, ESLint (`--max-warnings=0`), Vitest (Architecture + Env/Logger + Health), Smoke Test.
  - Endpoint giám sát sức khỏe hệ thống: `GET /api/health`.

### 2. Lưu ý DB & Hạ tầng đã xác minh trước khi sang Giai đoạn 1
- Đã trích xuất bản production DB mới nhất từ HostingViet (`netzerlwfeoj_db`, 31 bảng, 840 dòng, cập nhật tới 18/11/2026) lưu tại `d:\Workspace\netzero\database\netzerlwfeoj_db_2026-12-02.sql`.
- Đã kiểm chứng chéo toàn bộ source code: **giữ lại** bảng `services` (Hướng dẫn & Điều khoản) và `customer_contents` (trạng thái đã đọc bài viết); loại bỏ 5 bảng thực sự chết (`orders`, `contacts`, `analytics`, `excels`, `file_items`).
- Đã kiểm chứng SMTP Gmail cũ (`noreplymail.info68@gmail.com`) bị lỗi `535-5.7.8 BadCredentials` → cấu hình `MAIL_MODE=mock` cho dev cho tới khi được cấp SMTP mới.

### 3. Biến môi trường mới (`.env.example`)
- `DATA_SOURCE`, `NEXT_PUBLIC_SITE_URL`, `LOG_LEVEL`
- `SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_AUTH_URL`, `SUPABASE_PUBLIC_URL`, `SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_SCHEMA=cic_netzero`, `SUPABASE_STORAGE_BUCKET=cic-netzero-public`, `SUPABASE_PRIVATE_DOCS_BUCKET=cic-netzero-private-docs`, `DATABASE_URL`
- `ADMIN_SESSION_SECRET`, `CUSTOMER_SESSION_SECRET`
- `GOOGLE_OAUTH_ENABLED`, `FACEBOOK_OAUTH_ENABLED`
- `MAIL_MODE`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM_NAME`, `MAIL_FROM_ADDRESS`

### 4. Tác động tới Production đang chạy
- **Chưa tác động** tới `app.netzero2050.vn` (HostingViet) hay VM Viettel (`171.244.61.130`).
- **Bước tiếp theo (Giai đoạn 1):** Viết 7 migration SQL (`0001`..`0007`) cho schema `cic_netzero` và script chuyển đổi dữ liệu từ dump production.
