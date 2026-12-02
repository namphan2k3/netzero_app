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
| [docs/11-nhat-ky-update-production.md](./11-nhat-ky-update-production.md) | Nhật ký thay đổi DB, Env, Auth và vận hành Production |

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
