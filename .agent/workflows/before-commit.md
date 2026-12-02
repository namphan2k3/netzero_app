---
description: Quy trình kiểm tra bắt buộc trước khi commit hoặc báo hoàn thành task
---
# /before-commit

1. Chạy `npm run ci:gate` (bao gồm `security:secrets`, `security:audit`, `typecheck`, `lint`, `test`, `db:seed:check`, `test:smoke`).
2. Chạy `npm run build` để kiểm tra production build Next.js.
3. Khởi chạy server cục bộ (`localhost:3000`) và kiểm thử thực tế bằng **Chrome DevTools MCP**:
   - Xác minh **0 lỗi Console** và **0 lỗi Network**.
   - Test chức năng đầu-cuối trên trình duyệt thật.
   - Với các đợt có giao diện (3B, 3C, 5): chụp ảnh Desktop & Mobile đối chiếu trực tiếp với bản gốc `app.netzero2050.vn` / Design System.
4. Kiểm tra không có file nào trong `src/**` vượt quá 500 dòng.
5. Cập nhật trạng thái hạng mục trong `docs/04-task-board.md`.
6. Nếu có thay đổi liên quan DB/migration, Auth, Env, API hoặc Deploy: ghi bổ sung vào `docs/11-nhat-ky-update-production.md`.
7. Liệt kê rõ: file đã tạo/sửa, kết quả chạy `ci:gate` + `build` + kiểm thử MCP, trạng thái tiến độ hiện tại và bước tiếp theo.
