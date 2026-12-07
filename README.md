# netzero_app

Hệ thống kiểm kê khí nhà kính **CIC NetZero (`app.netzero2050.vn`)** viết lại bằng **Next.js 14 (App Router, TypeScript strict) + Supabase (PostgreSQL schema `cic_netzero`, Auth, Storage, RLS)**.

## Tài liệu bắt đầu
- [docs/00-bat-dau-tu-day.md](./docs/00-bat-dau-tu-day.md) – Hướng dẫn khởi chạy & cấu trúc dự án
- [docs/13-luu-tru-file-va-chuyen-supabase-production.md](./docs/13-luu-tru-file-va-chuyen-supabase-production.md) – **Lưu trữ file/hình ảnh & Quy trình chuyển sang Supabase Production mới**
- [docs/14-huong-dan-devops-setup-db-migrate-va-deploy.md](./docs/14-huong-dan-devops-setup-db-migrate-va-deploy.md) – **Runbook DevOps: Cấu hình hệ thống, Database, Migration & Bảo toàn Dữ liệu**
- [docs/phases/README.md](./docs/phases/README.md) – Lộ trình & đặc tả từng giai đoạn (Phase 0 → Phase 5)
- [docs/04-task-board.md](./docs/04-task-board.md) – Bảng theo dõi tiến độ trực tiếp
- [AGENTS.md](./AGENTS.md) – Quy chuẩn kiến trúc, Design Tokens & CI Quality Gates

## Lệnh nhanh
```bash
cp .env.example .env.local
npm install
npm run dev
npm run ci:gate
npm run build
npm run storage:sync:dry
```
