---
description: Quy trình thêm một entity mới chuẩn 5 file trong src/features/
---
# /new-entity

1. Tạo thư mục `src/features/<entity>/` gồm đủ 5 file: `schema.ts`, `repository.ts`, `mock.repo.ts`, `db.repo.ts`, `service.ts`.
2. Khai báo hàm getter trong `src/lib/repo-factory.ts` sử dụng `resolveDataSource`.
3. Thêm file mock JSON tương ứng tại `src/mocks/data/<entity>.json` (validate bằng schema).
4. Thêm migration SQL tương ứng trong `supabase/migrations/` (cô lập trong schema `cic_netzero` + RLS + audit trigger).
5. Viết unit test kiểm tra cả `mock.repo` và `service` trong `tests/unit/<entity>.test.ts`.
6. Chạy `/before-commit`.
