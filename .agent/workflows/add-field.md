---
description: Quy trình thêm hoặc sửa một trường dữ liệu đồng bộ xuyên suốt 5 tầng
---
# /add-field

1. Cập nhật `schema.ts` (Zod schema có `.nullable().default(...)` để tương thích ngược).
2. Cập nhật ánh xạ `snake_case ↔ camelCase` trong `db.repo.ts`.
3. Tạo file migration SQL mới trong `supabase/migrations/` (chỉ tác động trong schema `cic_netzero`).
4. Cập nhật `src/mocks/data/*.json` và `supabase/seed.sql`.
5. Cập nhật unit test trong `tests/unit/` và chạy `npm run ci:gate`.
6. Ghi nhận thay đổi DB vào `docs/11-nhat-ky-update-production.md`.
