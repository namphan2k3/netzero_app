# Giai đoạn 1: Thiết kế Database PostgreSQL (`cic_netzero`), Migrations, RLS & Chuyển dữ liệu từ MySQL

- **Trạng thái:** ✅ Hoàn thành code, migrations, seed, mock JSON & unit tests *(chờ `DATABASE_URL` Supabase Cloud để chạy `npm run db:migrate -- --seed`)*
- **Thời gian dự kiến:** 4–5 ngày
- **Đầu vào:** Hoàn thành Giai đoạn 0 + bản dump production mới nhất `d:\Workspace\netzero\database\netzerlwfeoj_db_2026-12-02.sql` (31 bảng, 840 dòng, cập nhật tới 18/11/2026).

---

## 1. Mục tiêu Giai đoạn 1
1. Thiết kế bộ **7 SQL Migrations** chuẩn PostgreSQL 15+ cô lập 100% trong schema **`cic_netzero`** (chạy ngay trên **Supabase Cloud**, sẵn sàng chuyển sang **Supabase Self-Host Viettel** mà không đổi schema).
2. Bảo toàn **100% dữ liệu nghiệp vụ thật** từ 26 bảng đang hoạt động (bao gồm `services` cho Hướng dẫn/Điều khoản và `customer_contents` cho trạng thái đã đọc), loại bỏ sạch 5 bảng legacy không dùng (`orders`, `contacts`, `analytics`, `excels`, `file_items`).
3. Giữ cột `legacy_id INTEGER UNIQUE` trên mọi bảng chính để:
   - Ánh xạ chính xác quan hệ cha–con và khóa ngoại khi migrate từ MySQL sang UUID PostgreSQL.
   - Phục vụ **Golden Regression Tests** ở Giai đoạn 2 đối chiếu từng bản ghi `sources` (160 dòng thật) theo đúng `legacy_id`.
4. Sinh tự động cả **`supabase/seed.sql`** lẫn bộ **`src/mocks/data/*.json`** từ cùng một nguồn dump thật để chế độ `DATA_SOURCE=mock` và `DATA_SOURCE=db` khớp hình dạng 100%.

---

## 2. Chi tiết 7 Tệp SQL Migration (`supabase/migrations/`)

### `0001_core_schema_and_audit.sql`
- Tạo schema `cic_netzero` và cấp quyền `USAGE` cho `anon`, `authenticated`, `service_role`.
- Bật extension `pgcrypto` (nếu chưa có).
- Tạo bảng hệ thống:
  - `cic_netzero.audit_logs` (`id uuid`, `table_name`, `record_id`, `action`, `actor_id`, `old_data jsonb`, `new_data jsonb`, `created_at`).
  - `cic_netzero.system_error_logs` (`id uuid`, `level`, `module`, `action`, `message`, `request_id`, `actor_id`, `company_id`, `meta jsonb`, `error_detail jsonb`, `created_at`) — kết nối với `registerLogSink` của `src/lib/logger.ts`.
- Hàm trigger dùng chung (đều gắn `SET search_path = cic_netzero, public`):
  - `set_updated_at()`
  - `log_audit_event()` (đọc header `x-cic-actor-id` từ PostgREST `current_setting('request.headers', true)`).

### `0002_auth_and_tenants.sql`
- `cic_netzero.admin_profiles`: ánh xạ từ `users` (`id uuid`, `auth_user_id uuid`, `legacy_id`, `username`, `full_name`, `email`, `phone_number`, `role CHECK (role IN ('admin','staff','user'))`, `avatar_url`, `intro`, `status`, `session_revoked_at`, `deleted_at`, `created_at`, `updated_at`).
- `cic_netzero.customer_profiles`: ánh xạ từ `customers` (lọc bỏ ~30 cột thừa ngân hàng/rút tiền/CCCD từ template cũ; giữ đầy đủ trường thật: `id uuid`, `auth_user_id uuid`, `legacy_id`, `parent_customer_id uuid REFERENCES customer_profiles(id)`, `username`, `full_name`, `last_name`, `email`, `phone_number`, `address`, `gender`, `birth_date`, `avatar_url`, `company_name`, `company_field`, `company_quota integer DEFAULT 1` [từ `company_number`], `role smallint DEFAULT 1`, `oauth_provider`, `oauth_provider_id`, `google_id`, `facebook_id`, `email_verified boolean`, `status smallint`, `last_login_at`, `session_revoked_at`, `deleted_at`, `created_at`, `updated_at`).
- `cic_netzero.customer_otps`: tách sạch `verify_code` / `verify_time` khỏi bảng profile (`id uuid`, `customer_id uuid`, `email`, `code_hash`, `purpose CHECK (purpose IN ('activate','reset_password'))`, `expires_at`, `consumed_at`, `attempts smallint DEFAULT 0`, `created_at`).
- `cic_netzero.companies`: ánh xạ từ `companies` (`id uuid`, `legacy_id`, `name`, `logo_url`, `detail`, `business_field`, `address`, `email`, `phone_number`, `fax`, `status`, `created_at`, `updated_at`).
- `cic_netzero.company_memberships`: ánh xạ từ `customer_companies` với **đủ 5 cờ phân quyền thật**:
  - `id uuid`, `legacy_id`, `customer_id uuid NOT NULL`, `company_id uuid NOT NULL`, `can_view boolean`, `can_add boolean`, `can_edit boolean`, `can_delete boolean`, `can_export boolean`, `UNIQUE (customer_id, company_id)`.

### `0003_ghg_master_data.sql` (10 bảng hệ số phát thải – dùng `NUMERIC(18,6)` chống sai số float)
1. `scopes`: `id`, `legacy_id`, `parent_id`, `name`, `slug`, `description`, `note`, `image_url`, `scope_type`, `emission_legacy_id`, `sort`, `status`.
2. `emissions`: `id`, `legacy_id`, `parent_id`, `name`, `slug`, `value numeric(18,6)`, `is_default boolean`, `sort`, `status`.
3. `gases`: `id`, `legacy_id`, `parent_id`, `name`, `value numeric(18,6)`, `is_default boolean`, `sort`, `status`.
4. `fuels` *(từ `fueles`)*: `id`, `legacy_id`, `name`, `unit`, `value numeric(18,6)`, `value_million numeric(18,6)`, `sort`, `status`.
5. `factors`: `id`, `legacy_id`, `emission_id`, `fuel_id`, `process_id`, `name`, `value numeric(18,6)`, `sort`, `status`.
6. `leakages`: `id`, `legacy_id`, `emission_id`, `gas_id`, `new_rate numeric(18,6)`, `available_rate numeric(18,6)`, `disposal_rate numeric(18,6)`, `bo numeric(18,6)`, `mcf numeric(18,6)`, `sort`, `status`.
7. `processes`: `id`, `legacy_id`, `name`, `slug`, `value numeric(18,6)`, `process_type smallint`, `is_default boolean`, `sort`.
8. `steels`: `id`, `legacy_id`, `parent_id`, `name`, `slug`, `unit`, `step`, `value numeric(18,6)`, `co2_factor numeric(18,6)`, `ch4_factor numeric(18,6)`, `is_default boolean`, `sort`, `status`.
9. `green_trees`: `id`, `legacy_id`, `age_label`, `hw_s numeric(18,6)`, `hw_m numeric(18,6)`, `hw_f numeric(18,6)`, `c_s numeric(18,6)`, `c_m numeric(18,6)`, `c_f numeric(18,6)`, `sort`, `status`.
10. `annuals`: `id`, `legacy_id`, `year integer`, `value numeric(18,6)`, `sort`.

### `0004_ghg_emission_records.sql`
- `cic_netzero.emission_records` *(từ `sources`)*:
  - Liên kết chuẩn UUID FK tới `customer_profiles`, `companies`, `scopes`, `emissions`, `fuels`, `gases` (`gas_id` & `gwp_id`), `processes`, `annuals`.
  - Dữ liệu nhập & kết quả: `name`, `source_label`, `amount numeric(18,6)`, `unit`, `heat numeric(18,6)`, `use_default boolean`, `start_date date`, `end_date date`, `note`, `document_path` (object path trong Private Bucket), `co2 numeric(18,6)`, `ch4 numeric(18,6)`, `n2o numeric(18,6)`, `result numeric(18,6)`, `status smallint`, `tree_name`, `tree_age integer`, `tree_type`, `tree_growth`, `deleted_at`.
  - Composite Indexes: `(company_id, status, end_date)`, `(company_id, scope_id, end_date)`, `(customer_id, created_at DESC)`.
- `cic_netzero.emission_detail_items` *(chuẩn hóa từ `source_values` 45 cột `varchar`)*:
  - `id uuid`, `legacy_id`, `record_id uuid NOT NULL REFERENCES emission_records(id) ON DELETE CASCADE`, `detail_kind text CHECK (detail_kind IN ('leak_mcl','leak_pccc','leak_xlnt','process_cement','process_coal','steam','other'))`, `payload jsonb NOT NULL` (validated bằng Zod discriminated union theo `detail_kind`), `total numeric(18,6)`, `created_at`, `updated_at`.
- `cic_netzero.emission_steel_items` *(từ `source_steels`)*:
  - `id uuid`, `legacy_id`, `record_id uuid NOT NULL REFERENCES emission_records(id) ON DELETE CASCADE`, `steel_id uuid REFERENCES steels(id)`, `amount numeric(18,6)`, `total numeric(18,6)`.

### `0005_cms_and_seo.sql`
- `categories`, `articles` (gom `contents` → `article_type='news'` và `services` → `article_type='guide'|'term'`, giữ `parent_id`, `slug`, `summary`, `content`, `seo_title`, `seo_description`, `view_count`, `sort`, `status`, `deleted_at`), `customer_article_reads` *(từ `customer_contents`, `UNIQUE (customer_id, article_id)`)*, `banners`, `pages`, `site_settings` *(từ `page_infos`, giữ đủ `logo_cic`, `logo_app`, `description_export`, `footer_export`, `export_status`, `mail_setup`)*, `seo_redirects`, `media_assets`.

### `0006_rls_and_storage.sql`
- Bật `ENABLE ROW LEVEL SECURITY` trên **100% bảng** trong schema `cic_netzero`.
- Chính sách rõ ràng:
  - Master Data & CMS published: cho phép `authenticated` đọc; chỉ `service_role` (server Next.js đã qua Admin Guard) ghi.
  - Dữ liệu kiểm kê (`emission_records`, `companies`, `company_memberships`, `customer_profiles`): khóa chặt, chỉ truy cập qua `service_role` sau khi đi qua Tenant Guard server-side (chống lộ dữ liệu xuyên công ty nếu `anon` key bị lấy ở client).
- Khai báo tạo 2 bucket: `cic-netzero-public` (`public = true`) và `cic-netzero-private-docs` (`public = false`).

### `0007_atomic_rpc_functions.sql`
- `create_emission_batch(p_records jsonb)`: lưu nhiều dòng phát thải + `emission_detail_items` / `emission_steel_items` trong **1 transaction duy nhất** (lỗi 1 dòng → rollback toàn bộ, không để dữ liệu rác như vòng `foreach` ở Laravel cũ).
- `bulk_soft_delete_emissions(p_record_ids uuid[], p_company_ids uuid[])`: xóa mềm hàng loạt có kiểm tra thuộc tập `company_ids` được phép.
- `get_company_monthly_emissions(p_company_ids uuid[], p_year integer)` & `get_company_scope_summary(p_company_ids uuid[], p_year integer)`: thay thế vòng lặp 12 query/tháng trong `HomeController.php` bằng 1 truy vấn SQL tổng hợp nhanh.

---

## 3. Script công cụ Giai đoạn 1 (`scripts/`)
- `scripts/migrate-db.mjs`: chạy tuần tự `0001..0007` trên `DATABASE_URL` (hỗ trợ `--seed`, `--dry-run`, ghi bảng `_migrations` trong `cic_netzero`).
- `scripts/migrate-from-mysql-dump.mjs`: parse trực tiếp `d:\Workspace\netzero\database\netzerlwfeoj_db_2026-12-02.sql` → sinh:
  - `supabase/seed.sql` (idempotent `ON CONFLICT (legacy_id) DO UPDATE`, không chứa mật khẩu/thông tin nhạy cảm nếu dùng cho mock; bản seed DB đầy đủ tách rõ).
  - `src/mocks/data/*.json` (bộ dữ liệu mock chuẩn hóa — ẩn danh email/SĐT thật của 30 khách hàng thành placeholder trong Git repo để tuân thủ bảo mật, giữ nguyên 100% 10 bảng hệ số phát thải và các case kiểm thử ẩn danh!).
- `scripts/backup-restore-db.mjs`: backup/restore chỉ riêng schema `cic_netzero`.

---

## 4. Kiểm thử & Tiêu chí Nghiệm thu (DoD Giai đoạn 1)
- [ ] `tests/unit/db.schema.test.ts`: kiểm tra đủ 7 migration, mọi hàm SQL đều có `SET search_path = cic_netzero, public`, không có lệnh nào ghi vào `public`.
- [ ] `tests/unit/db.rls.test.ts`: kiểm tra 100% bảng trong `cic_netzero` đều bật `ENABLE ROW LEVEL SECURITY`.
- [ ] `tests/unit/db.audit.test.ts`: kiểm tra trigger `audit_logs` và `set_updated_at`.
- [ ] `tests/unit/seed.test.ts`: kiểm tra 100% file `src/mocks/data/*.json` pass Zod schema, không rò rỉ dữ liệu nhạy cảm.
- [ ] Chạy migration & seed thành công lên **Supabase Cloud** (khi user cung cấp `DATABASE_URL` / project Supabase Cloud) + xác minh `GET /api/health` với `DATA_SOURCE=db`.
- [ ] `npm run ci:gate` và `npm run build` PASS 100%.
