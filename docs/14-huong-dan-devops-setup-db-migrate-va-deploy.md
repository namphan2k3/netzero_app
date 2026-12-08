# Hướng dẫn DevOps: Cấu hình Hệ thống, Database, Migration & Bảo toàn Dữ liệu Production

> [!NOTE]
> **Phạm vi tài liệu:** Runbook thao tác chuẩn cho DevOps khi cấu hình biến môi trường, khởi tạo PostgreSQL/Supabase (Cloud hoặc Viettel Self-Host), chạy migration `0001` → `0010`, nạp/di chuyển dữ liệu không lỗi font/không mất thời gian gốc, và kiểm chứng sau khi lên hệ thống.
>
> **Tài liệu liên quan:**
> - Chi tiết cơ chế lưu 6 nhóm tệp tin & chuyển Storage bucket: [docs/13-luu-tru-file-va-chuyen-supabase-production.md](./13-luu-tru-file-va-chuyen-supabase-production.md)
> - Bộ unit `systemd` / GoTrue / Apache / Cron cho VM Viettel (`171.244.61.130`): [deploy/viettel/README.md](../deploy/viettel/README.md)
> - Ánh xạ 31 bảng MySQL → `cic_netzero`: [docs/02-data-model.md](./02-data-model.md)
> - Mẫu biến môi trường gốc: [.env.example](../.env.example) và [deploy/viettel/env.production.example](../deploy/viettel/env.production.example)
>
> *Tài liệu này không trình bày lại thiết kế chi tiết kiến trúc 4 lớp (`docs/03-kien-truc.md`) hoặc quy trình phát triển tính năng.*

---

## Quy ước mức độ rủi ro thao tác

- **`[AN TOÀN]`**: Chỉ đọc, dry-run hoặc kiểm tra; chạy bất kỳ lúc nào không làm đổi dữ liệu.
- **`[GHI PRODUCTION]`**: Có ghi/thay đổi schema hoặc dữ liệu trên DB Production; bắt buộc backup trước khi chạy.
- **`[THỦ CÔNG NGOÀI TERMINAL]`**: Thao tác trên Supabase Dashboard / DNS / file cấu hình ngoài SSH.

---

## TL;DR — Đường đi nhanh theo 3 kịch bản chuẩn

### Kịch bản A — Setup Production mới hoàn toàn từ dump MySQL Laravel cũ
```bash
# 1. [AN TOÀN] Kiểm tra danh sách migration trước (0001 -> 0010)
npm run db:migrate:dry

# 2. [GHI PRODUCTION] Chạy migration tạo schema cic_netzero, RLS, RPC & 2 bucket Storage
npm run db:migrate

# 3. [AN TOÀN - CỤC BỘ] Chuyển MySQL dump thật (có PII) -> supabase/backups/prod-seed.sql (đã chặn commit bởi .gitignore)
node scripts/migrate-from-mysql-dump.mjs --dump /secure/path/netzerlwfeoj_db_cutover.sql --include-pii --no-mocks --sql-out supabase/backups/prod-seed.sql

# 4. [GHI PRODUCTION] Nạp seed thật bằng script Node UTF-8 (bảo toàn updated_at gốc qua migration 0010)
node scripts/migrate-db.mjs --seed-file=supabase/backups/prod-seed.sql

# 5. [GHI PRODUCTION] Đẩy ảnh fallback & minh chứng lên Supabase Storage mới + chuẩn hóa URL
node scripts/sync-storage-to-supabase.mjs --rewrite-db-urls
```

### Kịch bản B — Chuyển dữ liệu từ Postgres/Supabase cũ sang Supabase Production mới
```bash
# 1. [AN TOÀN] Trên môi trường CŨ (trỏ DATABASE_URL tới DB cũ): tạo snapshot JSON schema cic_netzero
npm run db:backup

# 2. [GHI PRODUCTION] Đổi DATABASE_URL + SUPABASE_* sang Supabase MỚI -> tạo schema & bucket
npm run db:migrate

# 3. [GHI PRODUCTION] Nạp lại đúng file snapshot JSON ở bước 1 (tự bật preserve_updated_at & xếp cha trước con)
node scripts/backup-restore-db.mjs restore supabase/backups/snapshot-cic_netzero-<TIMESTAMP>.json

# 4. [GHI PRODUCTION] Đồng bộ toàn bộ media & private-docs sang Storage mới
node scripts/sync-storage-to-supabase.mjs --rewrite-db-urls
```

### Kịch bản C — Deploy bản code / migration mới lên Production đang chạy (Zero-data-loss)
```bash
# 1. [AN TOÀN] Sao lưu DB trước mọi thay đổi
npm run db:backup

# 2. [AN TOÀN] Kiểm tra trước những file migration nào mới sẽ chạy
npm run db:migrate:dry

# 3. [GHI PRODUCTION] Chỉ áp dụng các migration chưa chạy trong cic_netzero._migrations
npm run db:migrate

# 4. [AN TOÀN] Cài thư viện, build production và restart dịch vụ (hoặc dùng deploy-release.sh trên Viettel)
npm ci && npm run build
```

---

## 1. Yêu cầu tiên quyết & Lệnh kiểm tra (`[AN TOÀN]`)

| Thành phần | Phiên bản tối thiểu | Lệnh kiểm tra |
|---|---|---|
| **Node.js** | `>= 20.x` (đang kiểm chứng trên `v24.19.0`) | `node -v` |
| **npm** | `>= 10.x` | `npm -v` |
| **PostgreSQL Client (`psql`)** | `>= 15` (tùy chọn nếu kiểm tra SQL trực tiếp) | `psql --version` |
| **OpenSSL** | Bất kỳ (tạo session secret 32-byte) | `openssl rand -hex 32` |

> [!TIP]
> Cả `npm run db:migrate`, `npm run db:backup`, `npm run db:restore` và `npm run storage:sync` đều **tự động nạp biến môi trường** theo thứ tự `.env.local` → `.env.production` → `.env` (nếu shell chưa export biến), nên DevOps không cần tự nối lệnh export thủ công trên Windows/Linux.

---

## 2. Cấu hình Biến Môi Trường Chuẩn (1 lần cho toàn cụm)

Sao chép từ [`.env.example`](../.env.example) (hoặc [`deploy/viettel/env.production.example`](../deploy/viettel/env.production.example)) và điền đầy đủ theo bảng dưới:

| Biến môi trường | Giá trị Production chuẩn | Ghi chú vận hành |
|---|---|---|
| `DATA_SOURCE` | `db` | **Bắt buộc `db`** trên Production (`validateProductionEnv` sẽ chặn `mock`). |
| `NODE_ENV` | `production` | Kích hoạt chế độ bảo mật Cookie Secure, tắt dev-auth fallback, chặn `--reset` và chặn `seed.sql` mẫu. |
| `NEXT_PUBLIC_SITE_URL` | `https://app.netzero2050.vn` | URL canonical, SEO meta, `/robots.txt`, `/sitemap.xml` và fallback origin OAuth. |
| `SUPABASE_URL` | Cloud: `https://<ref>.supabase.co`<br>Viettel VM: `http://127.0.0.1:8000` | URL server Next.js gọi tới Kong/API Supabase. |
| `NEXT_PUBLIC_SUPABASE_URL` | Giống `SUPABASE_URL` (hoặc domain public trên Viettel) | URL public dùng cho client/storage. |
| `SUPABASE_AUTH_URL` | Cloud: *(để trống)*<br>Viettel VM: `http://127.0.0.1:9997` | Chỉ đặt khi chạy GoTrue container cô lập `supabase-auth-netzero` (tránh dùng chung auth DB với dự án khác). |
| `SUPABASE_PUBLIC_URL` | *(tùy chọn)* `https://app.netzero2050.vn` | Đặt nếu `SUPABASE_URL` là địa chỉ nội bộ `127.0.0.1` để URL public/signed hoạt động qua Apache/Nginx. |
| `SUPABASE_ANON_KEY` | Khóa `anon` của dự án Supabase đích | Phải khớp cặp với `NEXT_PUBLIC_SUPABASE_ANON_KEY`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Giống `SUPABASE_ANON_KEY` | Dùng phía trình duyệt khi cần. |
| `SUPABASE_SERVICE_ROLE_KEY` | Khóa `service_role` của dự án Supabase đích | **Bí mật tuyệt đối** — chỉ chạy phía server / CLI scripts. |
| `SUPABASE_DB_SCHEMA` | `cic_netzero` | **Bắt buộc phải expose** trong Supabase PostgREST (`PGRST_DB_SCHEMAS` / Dashboard API). |
| `SUPABASE_STORAGE_BUCKET` | `cic-netzero-public` | Public bucket chứa ảnh CMS & media mới (tạo tự động bởi migration `0006`). |
| `SUPABASE_PRIVATE_DOCS_BUCKET` | `cic-netzero-private-docs` | Private bucket chứa minh chứng GHG, tải bằng Signed URL 15 phút. |
| `DATABASE_URL` | `postgresql://postgres:<PASS>@<HOST>:<PORT>/<DB>` | Dùng cho `db:migrate`, `db:backup`, `db:restore`, `storage:sync --rewrite-db-urls`. |
| `ADMIN_SESSION_SECRET` | Chuỗi ngẫu nhiên `>= 64` ký tự (`openssl rand -hex 32`) | Đổi khác `CUSTOMER_SESSION_SECRET` và không dùng chuỗi mẫu. |
| `CUSTOMER_SESSION_SECRET` | Chuỗi ngẫu nhiên `>= 64` ký tự (`openssl rand -hex 32`) | Ký cookie phiên khách hàng HMAC-SHA256. |
| `MAIL_MODE` | `smtp` | Trên local để `mock`, trên Production **đặt `smtp`**. |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Thông số App Password / SMTP relay mới | *(Gmail cũ `noreplymail.info68@gmail.com` đã hết hạn 535 BadCredentials — cần cấp SMTP mới).* |
| `GOOGLE_OAUTH_*` / `FACEBOOK_OAUTH_*` | ID & Secret OAuth hợp lệ | Để trống `*_REDIRECT_URI` để hệ thống tự suy ra `${origin}/customer/auth/{provider}/callback`. |

> [!IMPORTANT]
> **Checklist DevOps kiểm tra `.env` trước khi khởi động dịch vụ:**
> 1. `DATA_SOURCE=db` và `NEXT_PUBLIC_SITE_URL` trỏ đúng domain HTTPS (`https://app.netzero2050.vn`), **không để `http://localhost:3000`**.
> 2. `SUPABASE_DB_SCHEMA=cic_netzero` đã được thêm vào `PGRST_DB_SCHEMAS` (Self-Host) hoặc *Exposed schemas* (Cloud) trước khi gọi API.
> 3. `DATABASE_URL` có quyền DDL trên Postgres để chạy `npm run db:migrate`, `npm run db:backup`, `npm run db:restore`.
> 4. `ADMIN_SESSION_SECRET` và `CUSTOMER_SESSION_SECRET` khác nhau, mỗi khóa >= 32 bytes (`openssl rand -hex 32`).
> 5. Nếu chưa có OAuth Client ID/Secret thật, đặt `GOOGLE_OAUTH_ENABLED=false` và `FACEBOOK_OAUTH_ENABLED=false` (tránh lỗi khi user bấm đăng nhập MXH).
> 6. Kiểm tra `MAIL_MODE` + thông số `SMTP_*` (Gmail cũ đã báo `535 BadCredentials`, cần tài khoản SMTP mới).

---

## 3. Thiết lập Hạ tầng Supabase Một Lần (`[THỦ CÔNG NGOÀI TERMINAL]` + `[GHI PRODUCTION]`)

Thực hiện **theo đúng thứ tự dưới đây** (sai thứ tự khiến API trả `PGRST106` không tìm thấy schema `cic_netzero` hoặc lỗi tạo bucket):

1. **`[THỦ CÔNG NGOÀI TERMINAL]` Mở expose schema `cic_netzero` trên PostgREST:**
   - **Nếu dùng Supabase Cloud:** Vào **Dashboard → Settings → Data API → Exposed schemas**, thêm `cic_netzero` → bấm Save.
   - **Nếu dùng Supabase Self-Host (Docker / VM Viettel):** Trong file `/opt/supabase/docker/.env`, thêm `,cic_netzero` vào cuối `PGRST_DB_SCHEMAS` (giữ nguyên toàn bộ schema đang có), rồi reload riêng service `rest`:
     ```bash
     cd /opt/supabase/docker && sudo docker compose up -d --no-deps --pull never rest
     ```
2. **`[THỦ CÔNG NGOÀI TERMINAL]` Nếu chạy GoTrue riêng (Viettel Self-Host nhiều dự án dùng chung 1 Postgres):**
   - Tạo database riêng `cic_netzero_auth` (`CREATE DATABASE cic_netzero_auth OWNER supabase_auth_admin;`), không dùng chung `postgres.auth` của app khác. Chi tiết xem [deploy/viettel/README.md](../deploy/viettel/README.md).
3. **`[AN TOÀN]` Chạy dry-run để kiểm tra 10 file migration:**
   ```bash
   npm run db:migrate:dry
   ```
   Xác nhận danh sách đủ từ `0001_core_schema_and_audit.sql` đến `0010_preserve_explicit_updated_at.sql`.
4. **`[GHI PRODUCTION]` Chạy migration khởi tạo schema `cic_netzero`, RLS 100%, RPC & 2 Storage buckets:**
   ```bash
   npm run db:migrate
   ```
   - **Rollback nếu thất bại ở bước khởi tạo trắng:** Nếu bảng dữ liệu mới hoàn toàn chưa có phát sinh thật, chỉ `DROP SCHEMA cic_netzero CASCADE;` khi cần dựng lại từ đầu (hoặc tự động `ROLLBACK` transaction trong `migrate-db.mjs` đã giữ DB nguyên trạng cho từng migration lỗi).

---

## 4. Chi tiết Nạp & Đồng bộ Dữ liệu Chuẩn (Không Mất Dữ liệu, Không Lỗi Font, Không Sai Ngày)

### 4.1. Trường hợp A — Nạp từ Dump MySQL Laravel gốc (`netzerlwfeoj_db_*.sql`)
1. **`[AN TOÀN]` Xuất SQL seed có PII ra thư mục ignored:**
   ```bash
   node scripts/migrate-from-mysql-dump.mjs \
     --dump /secure/path/netzerlwfeoj_db_2026-12-02.sql \
     --include-pii \
     --no-mocks \
     --sql-out supabase/backups/prod-seed.sql
   ```
   *Giải thích:* Script này tự tạo file UTF-8 có sẵn `BEGIN;`, `SET LOCAL search_path = cic_netzero, public;` và `SET LOCAL cic_netzero.preserve_updated_at = 'on';` cùng các câu lệnh `INSERT ... ON CONFLICT DO UPDATE` bất biến theo `legacy_id`.
2. **`[AN TOÀN]` Kiểm tra trước đường dẫn seed (`--dry-run`):**
   ```bash
   node scripts/migrate-db.mjs --dry-run --seed-file=supabase/backups/prod-seed.sql
   ```
3. **`[GHI PRODUCTION]` Nạp seed thật bằng Node `pg` client (tránh PowerShell pipe làm hỏng UTF-8):**
   ```bash
   node scripts/migrate-db.mjs --seed-file=supabase/backups/prod-seed.sql
   ```
   *(Hoặc trên Linux có thể dùng `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/backups/prod-seed.sql`.)*
   - **Hệ quả nếu bỏ qua bước `0010` trước khi seed:** Trigger `set_updated_at()` sẽ ghi đè toàn bộ cột `updated_at` thành thời gian hiện tại thay vì ngày gốc trên Laravel.
   - **Rollback:** Chạy `npm run db:restore <file-backup-truoc-do>` hoặc dọn/xóa bản ghi vừa nạp trước khi sửa lỗi.
4. **`[AN TOÀN]` Xóa tệp tạm chứa PII trên máy trung gian sau khi nạp xong** *(tuy `supabase/backups/` đã được `.gitignore` chặn, vẫn nên dọn sau cutover)*:
   ```bash
   rm -f supabase/backups/prod-seed.sql
   ```

### 4.2. Trường hợp B — Di chuyển giữa Postgres cũ ↔ Supabase Production mới
1. **`[AN TOÀN]` Chụp snapshot JSON từ DB nguồn (trỏ `DATABASE_URL` về DB cũ):**
   ```bash
   npm run db:backup
   ```
   Tệp sinh ra nằm tại `supabase/backups/snapshot-cic_netzero-<TIMESTAMP>.json` (sắp xếp cha trước con ở các bảng tự tham chiếu `customer_profiles`, `scopes`, `emissions`, `gases`, `steels`).
2. **`[GHI PRODUCTION]` Trỏ `.env` sang Supabase Production MỚI → chạy migration trước rồi restore:**
   ```bash
   # Thứ tự BẮT BUỘC: migrate tạo cấu trúc trước -> restore đổ dữ liệu sau
   # (Sai thứ tự = lỗi thiếu schema/bảng/cột cic_netzero)
   npm run db:migrate
   node scripts/backup-restore-db.mjs restore supabase/backups/snapshot-cic_netzero-<TIMESTAMP>.json
   ```
   - `restore` tự chạy trong `BEGIN ... COMMIT` với `SET LOCAL cic_netzero.preserve_updated_at = 'on';` và `ON CONFLICT (id) DO NOTHING`, giữ nguyên 100% `id`, `updated_at` và tiếng Việt UTF-8.
3. **`[GHI PRODUCTION]` Đồng bộ toàn bộ ảnh & file minh chứng sang Storage mới:**
   ```bash
   npm run storage:sync:dry
   node scripts/sync-storage-to-supabase.mjs --rewrite-db-urls
   ```

---

## 5. Năm Quy Tắc Sống Còn Để Không Hỏng Data & Migration (`Data Integrity Guards`)

1. **Tuyệt đối không sửa file migration đã chạy (`0001` → `0010`):**
   - Bảng `cic_netzero._migrations` lưu mã băm `SHA-256` của từng file. Sửa file cũ sẽ làm `npm run db:migrate` báo lỗi `Checksum mismatch` và dừng lại.
   - Mọi thay đổi schema/index/trigger về sau **bắt buộc tạo file mới đánh số tăng dần** (ví dụ `0011_...sql`).
2. **Nghiêm cấm chạy `npm run db:migrate -- --seed` trên DB Production:**
   - File `supabase/seed.sql` trong Git là bản **ẩn danh cho dev/CI** (`admin_1`, `admin-1@mock.netzero.local`, `@mock.netzero.local`). Script `migrate-db.mjs` đã cài khóa an toàn chặn sẵn khi `NODE_ENV=production` nếu thiếu `--seed-file=...`, nhưng DevOps vẫn cần nhớ không chạy lệnh này với `NODE_ENV=development` hướng vào DB Production.
3. **Không pipe `.sql` qua PowerShell trên Windows:**
   - Trên Windows, `Get-Content file.sql | docker exec -i ... psql` làm hỏng ký tự tiếng Việt UTF-8 (`Đồng` → `Ä á»“ng`). **Luôn dùng** `node scripts/migrate-db.mjs --seed-file=...` hoặc `docker cp` + `psql -f` trên Linux/container.
4. **Luôn giữ `SET LOCAL cic_netzero.preserve_updated_at = 'on';` khi nạp dữ liệu lịch sử:**
   - Migration `0010` chỉ bỏ qua `NEW.updated_at := now()` khi biến transaction local này được bật. Ở mọi request sửa/tạo bình thường từ Next.js, biến này tắt nên hệ thống vẫn tự động cập nhật `updated_at`.
5. **Không bao giờ commit dữ liệu thật / `.env*` / snapshot backup:**
   - `.gitignore` đã chặn `.env*` (trừ `.env.example`), `supabase/backups/*` (trừ `.gitkeep`), `.local-private-docs/`. Trước khi push Git luôn chạy `npm run security:secrets`.

---

## 6. Kiểm Chứng Sau Khi Setup / Migrate (`Verify It Worked`)

### 6.1. Kiểm tra Database (`[AN TOÀN]`, chỉ đọc)
Thay `$DATABASE_URL` bằng chuỗi kết nối đích (hoặc dùng `docker exec supabase-db psql -U postgres -d postgres`):
```bash
psql "$DATABASE_URL" -c "SELECT count(*) AS migrations_applied FROM cic_netzero._migrations;"
psql "$DATABASE_URL" -c "SELECT legacy_id, username, role FROM cic_netzero.admin_profiles WHERE deleted_at IS NULL ORDER BY legacy_id;"
psql "$DATABASE_URL" -c "SELECT legacy_id, name, updated_at FROM cic_netzero.banners ORDER BY sort;"
psql "$DATABASE_URL" -c "SELECT f.legacy_id, fu.name AS fuel_name, f.name, f.value, f.sort, f.updated_at FROM cic_netzero.factors f LEFT JOIN cic_netzero.fuels fu ON fu.id = f.fuel_id WHERE f.emission_id = '99b61a84-dd16-4ad5-8646-c1ceefa0674e' ORDER BY fu.legacy_id ASC, f.sort ASC, f.created_at DESC LIMIT 5;"
psql "$DATABASE_URL" -c "SELECT count(*) AS emission_records FROM cic_netzero.emission_records WHERE deleted_at IS NULL;"
```
**Kết quả mong đợi:**
- `migrations_applied = 10` (`0001` → `0010`).
- `admin_profiles` có `username = 'admin'` (không phải `admin_1`).
- `banners` hiển thị tiếng Việt chuẩn UTF-8 (`Đồng hành cùng các doanh nghiệp Việt...`) và `updated_at` năm `2026-02-02`.
- `factors` 5 dòng đầu theo đúng thứ tự `Dầu Diesel (DO)` (`CO2 74100`, `CH4 3`, `N20 0.6`), `Than antraxit` (`CO2 98300`, `CH4 1`) với `updated_at` gốc (`2026-06-10`, `2026-04-09`).

### 6.2. Kiểm tra Chất lượng Code & Build trên Server (`[AN TOÀN]`)
```bash
npm run ci:gate
npm run build
```

### 6.3. Kiểm tra HTTP & UI Production (`[AN TOÀN]`)
1. `GET /api/health` → `200 OK`, `"ok": true`.
2. `GET /robots.txt` và `GET /sitemap.xml` → `200 OK`, trỏ đúng domain `https://app.netzero2050.vn`.
3. Đăng nhập Admin `/admin/login`:
   - Kiểm tra `/admin/banners` và `/admin/emissions` → bấm `Hệ số PT` của `Công nghiệp năng lượng`: thứ tự dòng & ngày `Cập nhật` khớp bản gốc.
   - Thử upload 1 ảnh ở bài viết/banner → kiểm tra URL lưu về `/media/cic-netzero-public/media/...` xem được bình thường.
4. Đăng nhập Customer `/customer/login` → kiểm tra trang chủ tổng `tấn CO₂e` khớp dữ liệu cũ và tải được minh chứng ở bảng kiểm kê.

---

## 7. Xử Lý Sự Cố Thường Gặp (Troubleshooting)

### Lỗi `The schema must be one of the following: public, storage...` (`PGRST106`)
- **Symptom:** App hoặc `curl` API báo lỗi PostgREST chưa mở schema `cic_netzero`.
- **Cause:** Chưa thêm `cic_netzero` vào **Exposed schemas** (Cloud) hoặc `PGRST_DB_SCHEMAS` (Self-Host).
- **Fix:** Thêm `cic_netzero` vào Dashboard Data API hoặc `PGRST_DB_SCHEMAS` trong `/opt/supabase/docker/.env` rồi chạy `docker compose up -d --no-deps --pull never rest`.

### Lỗi font tiếng Việt bị vỡ (`Ä á»“ng hĂ nh...`) sau khi nạp `.sql`
- **Symptom:** Tên banner, tin tức hoặc nhiên liệu hiển thị ký tự `Ä`, `á»`, `Ă`.
- **Cause:** Nạp file `.sql` bằng pipe PowerShell (`Get-Content ... | psql`) trên Windows làm chuyển mã sang Windows-1258/ANSI.
- **Fix:** Nạp lại bằng Node UTF-8:
  ```bash
  node scripts/migrate-db.mjs --seed-file=supabase/backups/prod-seed.sql
  ```

### Lỗi `Checksum mismatch cho migration đã chạy: 000X_...sql`
- **Symptom:** `npm run db:migrate` dừng ngay khi quét các file migration cũ.
- **Cause:** File migration cũ bị chỉnh sửa nội dung sau khi đã từng apply vào DB.
- **Fix:** Khôi phục nội dung gốc của file `000X_...sql` bằng `git checkout -- supabase/migrations/000X_*.sql`, sau đó tạo file migration mới (`0011_...sql`) cho phần thay đổi mới.

### Lỗi `BỊ CHẶN: supabase/seed.sql chỉ chứa dữ liệu mẫu ẩn danh (admin_1)`
- **Symptom:** Chạy `npm run db:migrate -- --seed` trong môi trường `NODE_ENV=production` bị từ chối.
- **Cause:** Cơ chế bảo vệ tránh ghi đè user/khách hàng Production bằng seed ẩn danh.
- **Fix:** Chỉ định file thật hoặc dùng `db:restore`:
  ```bash
  node scripts/migrate-db.mjs --seed-file=supabase/backups/prod-seed.sql
  ```

### Đăng nhập bằng tài khoản admin/customer lỗi Gmail SMTP `535 BadCredentials` khi quên mật khẩu
- **Symptom:** Gửi OTP / email reset báo lỗi xác thực SMTP `535`.
- **Cause:** Thông tin Gmail cũ trong bản Laravel cũ đã thu hồi mật khẩu ứng dụng.
- **Fix:** Cấp lại SMTP host/App Password mới và cập nhật `MAIL_MODE=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` trong `.env.production`, sau đó restart service.
