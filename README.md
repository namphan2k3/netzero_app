# netzero_app

Hệ thống kiểm kê khí nhà kính **CIC NetZero (`app.netzero2050.vn`)** viết lại bằng **Next.js 14 (App Router, TypeScript strict) + Supabase (PostgreSQL schema `cic_netzero`, Auth, Storage, RLS)**.

## Tài liệu bắt đầu
- [docs/00-bat-dau-tu-day.md](./docs/00-bat-dau-tu-day.md) – Hướng dẫn khởi chạy & cấu trúc dự án
- [docs/13-luu-tru-file-va-chuyen-supabase-production.md](./docs/13-luu-tru-file-va-chuyen-supabase-production.md) – **Lưu trữ file/hình ảnh & Quy trình chuyển sang Supabase Production mới**
- [docs/14-huong-dan-devops-setup-db-migrate-va-deploy.md](./docs/14-huong-dan-devops-setup-db-migrate-va-deploy.md) – **Runbook DevOps: Cấu hình hệ thống, Database, Migration & Bảo toàn Dữ liệu**
- [docs/phases/README.md](./docs/phases/README.md) – Lộ trình & đặc tả từng giai đoạn (Phase 0 → Phase 5)
- [docs/04-task-board.md](./docs/04-task-board.md) – Bảng theo dõi tiến độ trực tiếp
- [AGENTS.md](./AGENTS.md) – Quy chuẩn kiến trúc, Design Tokens & CI Quality Gates

## Lưu ý cấu hình `.env` cho DevOps
- **File mẫu:** dùng [`.env.example`](./.env.example) (Local / Supabase Cloud) hoặc [`deploy/viettel/env.production.example`](./deploy/viettel/env.production.example) (Production VM Viettel), xem chi tiết từng bước tại [docs/14-huong-dan-devops-setup-db-migrate-va-deploy.md](./docs/14-huong-dan-devops-setup-db-migrate-va-deploy.md#2-c%E1%BA%A5u-h%C3%ACnh-bi%E1%BA%BFn-m%C3%B4i-tr%C6%B0%E1%BB%9Dng-chu%E1%BA%A9n-1-l%E1%BA%A7n-cho-to%C3%A0n-c%E1%BB%A5m).
- **Chế độ dữ liệu:** Production bắt buộc `DATA_SOURCE=db`, `NODE_ENV=production`, `SUPABASE_DB_SCHEMA=cic_netzero` (phải expose schema `cic_netzero` trên PostgREST `PGRST_DB_SCHEMAS`), đủ `SUPABASE_URL` / `ANON_KEY` / `SERVICE_ROLE_KEY` và `DATABASE_URL` cho các script CLI.
- **Bảo mật phiên & xác thực:** `ADMIN_SESSION_SECRET` và `CUSTOMER_SESSION_SECRET` phải sinh ngẫu nhiên tách biệt (`openssl rand -hex 32`); điền OAuth Client ID/Secret thật hoặc đặt `*_OAUTH_ENABLED=false`; thay thông số `SMTP_*` mới khi bật `MAIL_MODE=smtp`.

## Lệnh nhanh
```bash
cp .env.example .env.local
npm install
npm run dev
npm run ci:gate
npm run build
npm run storage:sync:dry
```
