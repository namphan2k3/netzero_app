# Giai đoạn 5C: Bộ Triển khai Viettel Self-Host (`deploy/viettel/`) & Runbook Cutover

- **Trạng thái:** ✅ Hoàn thành (`2026-12-03` — Đã nghiệm thu 100% `ci:gate` 79/79 tests, `161/161` smoke files, `next build` & Dual-Session Full Regression trên `next start` + Docker Supabase `cic_netzero`)
- **Thời gian dự kiến:** 1–2 ngày

---

## 1. Bộ File Vận hành Cô lập cho VM Viettel (`171.244.61.130`)

Áp dụng đúng chuẩn cô lập đa dự án của `D:\Workspace\robot-web\deploy\viettel\` — **tuyệt đối không đụng vào schema/auth/port của ERP2 hay `cic_robotics`**:

| Tệp trong `deploy/viettel/` | Chức năng & Cô lập tài nguyên |
| :--- | :--- |
| `cic-web-netzero.service` | Unit `systemd` chạy Next.js production dưới user riêng `netzeroweb`, gắn cổng nội bộ **`127.0.0.1:3011`**, `NODE_ENV=production`, giới hạn tài nguyên & tự khởi động lại |
| `docker-compose.netzero-auth.yml` | Container GoTrue độc lập `supabase-auth-netzero` gắn cổng **`127.0.0.1:9997`**, dùng database riêng **`cic_netzero_auth`** (tách biệt hoàn toàn `postgres.auth` & `cic_robotics_auth`) |
| `apache-app.netzero2050.vn.conf` | VirtualHost HTTPS (Let's Encrypt) cho `app.netzero2050.vn`: reverse proxy `/` → `127.0.0.1:3011/`, `/storage/v1/` → `127.0.0.1:8000/storage/v1/`, cấu hình HSTS/CSP & giới hạn body upload `10MB` |
| `backup-netzero.sh` | Cron sao lưu tự động hằng ngày (`pg_dump --schema=cic_netzero` + `cic_netzero_auth` + nén gzip xoay vòng 14 ngày, hỗ trợ kiểm tra checksum) |
| `deploy-release.sh` | Kịch bản phát hành zero-guesswork: kiểm tra biến môi trường bắt buộc, chạy `npm run db:migrate`, `npm ci`, `npm run build`, lưu bản release để hỗ trợ **`--rollback`**, khởi động lại `cic-web-netzero.service` và smoke-check `/api/health` |
| `env.production.example` | Danh sách đầy đủ biến môi trường production (100% placeholder an toàn — tuyệt đối không chứa secret thật) |
| `README.md` | **Runbook vận hành chuẩn** gồm 2 chặng: (1) Staging trên Supabase Cloud song song HostingViet để UAT; (2) Cutover DNS & dữ liệu mới nhất từ HostingViet → Viettel Self-Host kèm quy trình Rollback khẩn cấp |

---

## 2. Hoàn thiện Smoke Test & Full Regression Cuối Dự Án

1. Cập nhật `scripts/smoke-test.mjs` kiểm tra đủ file cốt lõi Phase 0–5 (gồm `deploy/viettel/*`, `/admin/*`, `/api/admin/*`, `/api/spreadsheets/*`, `/api/reports/*`).
2. Chạy **`npm run ci:gate`**, **`npm run build`** và kiểm tra `npm run security:secrets` + `npm run security:audit` sạch 100%.
3. **Full Regression E2E qua Chrome DevTools MCP trên Docker Supabase (`DATA_SOURCE=db`):**
   - Kiểm tra đồng thời 2 phiên tách biệt: Khách hàng SaaS (`/`, Phạm vi 1/2, Cây xanh, Kết quả + Export Word/Excel, Tin tức) và Quản trị Admin (`/admin/dashboards`, 10 danh mục hệ số, Khách hàng + Export Excel, CMS Tin tức, Cài đặt `/admin/info`).
   - Xác minh **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`** trên cả Desktop (`1280×800`) và Mobile (`390×844`).
4. Cập nhật hoàn tất `docs/04-task-board.md` (`100%`), `docs/phases/README.md` và `docs/11-nhat-ky-update-production.md`.
