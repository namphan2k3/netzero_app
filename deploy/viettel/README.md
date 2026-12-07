# Runbook Triển khai & Cutover Production – CIC NetZero 2050

Tài liệu vận hành chính thức cho việc đưa `cic-netzero-web` (Next.js 14 + Supabase) từ giai đoạn kiểm thử sang vận hành ổn định trên **VM Viettel (`171.244.61.130`)**, cô lập hoàn toàn khỏi các hệ thống dùng chung trên cùng VM.

---

> [!TIP]
> Xem thêm tài liệu tổng hợp đầy đủ về setup `.env`, quy tắc bảo toàn dữ liệu UTF-8 / timestamp khi chạy migration tại [docs/14-huong-dan-devops-setup-db-migrate-va-deploy.md](../../docs/14-huong-dan-devops-setup-db-migrate-va-deploy.md).

## 1. Quy hoạch Tài nguyên Cô lập trên VM Viettel (`171.244.61.130`)

| Thành phần | Giá trị dành riêng cho NetZero | Cô lập |
| :--- | :--- | :--- |
| Systemd Service | `cic-web-netzero.service` (user `netzeroweb`) | Không dùng chung user với dịch vụ khác |
| Cổng Next.js nội bộ | `127.0.0.1:3011` | Không đụng cổng `3000`, `3001`, `3010` |
| Container GoTrue Auth | `supabase-auth-netzero` (`127.0.0.1:9997`) | Không dùng chung cổng `9998`, `9999` |
| Auth Database | `cic_netzero_auth` (schema `auth`) | Không đụng `postgres.auth` |
| Domain Schema | `cic_netzero` (29 bảng + RLS 100%) | Không đụng `public` hay schema khác |
| Storage Buckets | `cic-netzero-public`, `cic-netzero-private-docs` | Tách biệt bucket riêng |
| Apache VirtualHost | `app.netzero2050.vn` (`apache-app.netzero2050.vn.conf`) | Giới hạn upload `10MB`, chỉ mở `/` và `/storage/v1/` |
| Sao lưu định kỳ | `/var/backups/cic-web-netzero` (cron `03:00` hằng ngày) | Lưu `cic_netzero` + `cic_netzero_auth`, giữ 14 ngày |

---

## 2. Chặng 1: Staging trên Supabase Cloud Song song HostingViet (UAT)

1. Tạo dự án Supabase Cloud Staging (hoặc dùng nhánh Staging).
2. Vào **Supabase Dashboard → Settings → API → Exposed schemas**, bổ sung `cic_netzero`.
3. Chạy migration & dữ liệu mẫu (không chứa PII thật) vào schema `cic_netzero`:
   ```bash
   npm ci
   npm run db:migrate -- --seed
   ```
4. Cấu hình biến môi trường Staging (`DATA_SOURCE=db`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SESSION_SECRET`, `CUSTOMER_SESSION_SECRET`, `MAIL_MODE=smtp`), deploy song song tại tên miền staging (ví dụ `staging.netzero2050.vn`) trong khi `app.netzero2050.vn` cũ trên HostingViet vẫn hoạt động bình thường.
5. Đội ngũ CIC & chuyên gia GHG UAT nghiệm thu:
   - Đăng nhập Khách hàng, nhập đủ 11 nhánh phát thải, đối chiếu tổng `tấn CO₂e`, tải 11 mẫu Excel + Import hàng loạt, xuất báo cáo tổng Word `.docx` & chi tiết Excel `.xlsx`.
   - Đăng nhập Admin (`admin` / `staff` / `user`), kiểm thử 10 danh mục hệ số, quản lý khách hàng + tải Excel, CMS tin tức/hướng dẫn, cài đặt `/admin/info` & `/sitemap.xml`.

---

## 3. Chặng 2: Cài đặt & Cutover Production lên VM Viettel (`171.244.61.130`)

### Bước 3.1 – Thiết lập Lần đầu (Chạy 1 lần)
1. **Sao lưu toàn bộ `supabase-db` hiện có trước khi thao tác.**
2. **Tạo user hệ thống và thư mục cô lập:**
   ```bash
   sudo useradd --system --no-create-home --shell /usr/sbin/nologin netzeroweb
   sudo mkdir -p /opt/cic-web-netzero-config /opt/cic-web-netzero-releases /opt/cic-web-netzero-auth /var/backups/cic-web-netzero
   sudo chmod 700 /opt/cic-web-netzero-config /opt/cic-web-netzero-auth /var/backups/cic-web-netzero
   ```
3. **Tạo database `cic_netzero_auth` & khởi chạy GoTrue độc lập (`127.0.0.1:9997`):**
   ```sql
   -- Chạy trong container supabase-db bằng quyền supabase_admin:
   CREATE DATABASE cic_netzero_auth OWNER supabase_auth_admin;
   \c cic_netzero_auth
   CREATE SCHEMA IF NOT EXISTS auth AUTHORIZATION supabase_auth_admin;
   ```
   Copy `deploy/viettel/docker-compose.netzero-auth.yml` → `/opt/cic-web-netzero-auth/docker-compose.yml`, tạo `/opt/cic-web-netzero-auth/.env` lấy `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_PASSWORD`, `JWT_SECRET` từ `/opt/supabase/docker/.env`, sau đó khởi động **chỉ container mới**:
   ```bash
   cd /opt/cic-web-netzero-auth && sudo docker compose up -d --pull never
   curl -fsS http://127.0.0.1:9997/health
   ```
4. **Mở expose schema `cic_netzero` trên PostgREST (`supabase-rest`):**
   - Trong `/opt/supabase/docker/.env`, bổ sung `,cic_netzero` vào cuối danh sách `PGRST_DB_SCHEMAS` (giữ nguyên toàn bộ schema đang có).
   - Reload riêng container `rest` (không restart toàn Docker daemon):
     ```bash
     cd /opt/supabase/docker && sudo docker compose up -d --no-deps --pull never rest
     ```
5. **Cấu hình `.env.production`:**
   ```bash
   sudo cp deploy/viettel/env.production.example /opt/cic-web-netzero-config/.env.production
   # Điền đầy đủ khóa thật, sinh secret bằng: openssl rand -hex 32
   sudo chown root:netzeroweb /opt/cic-web-netzero-config /opt/cic-web-netzero-config/.env.production
   sudo chmod 750 /opt/cic-web-netzero-config
   sudo chmod 640 /opt/cic-web-netzero-config/.env.production
   ```

### Bước 3.2 – Đồng bộ Dữ liệu Cuối cùng từ HostingViet & Triển khai Cutover
1. **Bảo trì ngắn (`15–30 phút`) trên HostingViet:** Xuất bản dump MySQL cuối cùng (`netzerlwfeoj_db_cutover.sql`) và nén thư mục tệp minh chứng/media đang hoạt động.
2. **Chuyển đổi dữ liệu thật (chứa PII) cục bộ & nạp vào `cic_netzero` (bảo toàn UTF-8 & `updated_at` gốc):**
   ```bash
   # Tuyệt đối không commit tệp prod-seed.sql lên Git (đã chặn bởi .gitignore)
   node scripts/migrate-from-mysql-dump.mjs \
     --dump /secure/tmp/netzerlwfeoj_db_cutover.sql \
     --include-pii --no-mocks \
     --sql-out supabase/backups/prod-seed.sql

   set -a && source /opt/cic-web-netzero-config/.env.production && set +a
   npm run db:migrate
   node scripts/migrate-db.mjs --seed-file=supabase/backups/prod-seed.sql
   rm -f supabase/backups/prod-seed.sql
   ```
3. **Cài `systemd`, phát hành release đầu tiên & bật Apache SSL:**
   ```bash
   sudo cp deploy/viettel/cic-web-netzero.service /etc/systemd/system/cic-web-netzero.service
   sudo systemctl daemon-reload
   sudo systemctl enable cic-web-netzero.service
   sudo bash deploy/viettel/deploy-release.sh --source /path/to/cic-netzero-web

   sudo cp deploy/viettel/apache-app.netzero2050.vn.conf /etc/apache2/sites-available/app.netzero2050.vn.conf
   sudo a2ensite app.netzero2050.vn.conf
   sudo apache2ctl configtest && sudo systemctl reload apache2
   ```
4. **Chuyển DNS & cấp SSL Let's Encrypt:**
   - Trỏ bản ghi `A` của `app.netzero2050.vn` → `171.244.61.130` (hạ TTL xuống `300s` trước 24h).
   - Cấp chứng chỉ SSL & reload Apache:
     ```bash
     sudo certbot certonly --webroot -w /var/www/html -d app.netzero2050.vn
     sudo apache2ctl configtest && sudo systemctl reload apache2
     ```
5. **Cài cron sao lưu tự động hằng ngày (`03:00` UTC+7):**
   ```bash
   echo '0 3 * * * root /opt/cic-web-netzero-current/deploy/viettel/backup-netzero.sh >> /var/log/backup-netzero.log 2>&1' \
     | sudo tee /etc/cron.d/cic-netzero-backup
   ```

---

## 4. Quy trình Rollback Khẩn cấp

### Rollback ứng dụng Next.js (< 10 giây)
```bash
sudo bash /opt/cic-web-netzero-current/deploy/viettel/deploy-release.sh \
  --rollback /opt/cic-web-netzero-releases/<timestamp-truoc>
```

### Khôi phục dữ liệu `cic_netzero` từ bản backup hằng ngày
```bash
cd /var/backups/cic-web-netzero/<timestamp>
sha256sum -c SHA256SUMS
gunzip -c cic_netzero_schema.sql.gz | docker exec -i supabase-db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1
```

### Rollback Cutover về HostingViet (trong vòng 24–48h đầu)
- Giữ nguyên máy chủ HostingViet ở chế độ chỉ-đọc tối thiểu 7 ngày sau Cutover.
- Nếu cần quay lại tức thì: trỏ bản ghi `A` của `app.netzero2050.vn` về IP HostingViet cũ (TTL `300s`).
