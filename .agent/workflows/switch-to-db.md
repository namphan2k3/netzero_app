---
description: Quy trình chuyển từng entity từ mock JSON sang Supabase DB
---
# /switch-to-db

1. Kiểm tra migration trong `supabase/migrations/` đã chạy thành công trên schema `cic_netzero`.
2. Kiểm tra `cic_netzero` đã được expose trong Supabase API Settings (`Exposed schemas`) hoặc `PGRST_DB_SCHEMAS` (Viettel Self-Host).
3. Kiểm tra `db.repo.ts` trả về đúng hình dạng dữ liệu như `mock.repo.ts`.
4. Bật `DATA_SOURCE_<ENTITY>=db` (hoặc `DATA_SOURCE=db`) trong `.env.local`.
5. Chạy test kiểm chứng và `npm run ci:gate`.
