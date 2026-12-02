---
description: Quy trình kiểm tra bắt buộc trước khi commit hoặc báo hoàn thành task
---
# /before-commit

1. Chạy `npm run ci:gate` (bao gồm `security:secrets`, `security:audit`, `typecheck`, `lint`, `test`, `test:smoke`).
2. Chạy `npm run build` để kiểm tra production build Next.js.
3. Kiểm tra không có file nào trong `src/**` vượt quá 500 dòng.
4. Cập nhật trạng thái hạng mục trong `docs/04-task-board.md`.
5. Nếu có thay đổi liên quan DB/migration, Auth, Env, API hoặc Deploy: ghi bổ sung vào `docs/11-nhat-ky-update-production.md`.
6. Liệt kê rõ: file đã tạo/sửa, kết quả chạy `ci:gate` & `build`, trạng thái tiến độ hiện tại và bước tiếp theo.
