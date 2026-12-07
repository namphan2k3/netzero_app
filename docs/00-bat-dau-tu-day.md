# Bắt đầu từ đây – CIC NetZero Web

Dự án viết lại hệ thống kiểm kê khí nhà kính **CIC NetZero (`app.netzero2050.vn`)** sang **Next.js 14 (App Router, TypeScript strict) + Supabase (PostgreSQL, Auth, Storage, RLS)**.

## 1. Tài liệu cốt lõi
| Tài liệu | Nội dung |
|---|---|
| [AGENTS.md](../AGENTS.md) | Luật bắt buộc về kiến trúc, thiết kế, bảo mật và CI |
| [docs/phases/README.md](./phases/README.md) | **Tài liệu thiết kế chi tiết từng Giai đoạn (Phase 0 → Phase 5)** – bắt buộc duyệt trước khi code |
| [docs/02-data-model.md](./02-data-model.md) | Ánh xạ 31 bảng MySQL cũ → Schema PostgreSQL `cic_netzero` |
| [docs/03-kien-truc.md](./03-kien-truc.md) | Sơ đồ 4 lớp + GHG Engine + Lộ trình Cloud → Viettel Self-Host |
| [docs/04-task-board.md](./04-task-board.md) | **Bảng theo dõi tiến độ trực tiếp** từ Giai đoạn 0 → Giai đoạn 5 |
| [docs/05-design-system-va-style.md](./05-design-system-va-style.md) | **Hệ thống Thiết kế, Font `Inter`, Design Tokens & Chuẩn Giao diện 1:1** cho cả SaaS & Admin |
| [docs/11-nhat-ky-update-production.md](./11-nhat-ky-update-production.md) | Nhật ký thay đổi DB, Env, Auth và vận hành Production |
| [docs/12-bao-cao-kiem-thu-va-doi-chieu.md](./12-bao-cao-kiem-thu-va-doi-chieu.md) | **Báo cáo Kiểm thử E2E & Đối chiếu 1:1** toàn hệ thống |
| [docs/13-luu-tru-file-va-chuyen-supabase-production.md](./13-luu-tru-file-va-chuyen-supabase-production.md) | **Lưu trữ File, Hình ảnh & Quy trình chuyển sang Supabase Production mới** |
| [docs/14-huong-dan-devops-setup-db-migrate-va-deploy.md](./14-huong-dan-devops-setup-db-migrate-va-deploy.md) | **Runbook DevOps: Setup DB, Biến môi trường, Migration (`0001`–`0010`) & Bảo toàn Dữ liệu** |

## 2. Chạy nhanh ở máy local
```bash
cp .env.example .env.local
npm install
npm run dev
```

## 3. Kiểm tra chất lượng bắt buộc trước khi commit
```bash
npm run ci:gate
npm run build
```
