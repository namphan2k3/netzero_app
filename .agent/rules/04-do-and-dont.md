# Rule 04 – Nên / Không nên

## Không bao giờ
- Không bịa giao diện hoặc tự ý đổi bố cục khác với bản gốc `https://app.netzero2050.vn` (`d:\Workspace\netzero`) — phải khảo sát trực tiếp bản thật + Blade template trước khi viết đặc tả và code.
- Không sao chép mù quáng các lỗi của bản cũ (vỡ responsive, dính/đè phần tử, thẻ bị cắt mép, chữ đè trục biểu đồ, tương phản kém khó đọc) — giao diện giống hệt nhưng mọi lỗi UX/responsive/bảo mật đều phải được sửa sạch.
- Không bịa số liệu hệ số phát thải hay công thức GHG — mọi công thức phải đối chiếu 100% với bản PHP tham chiếu `d:\Workspace\netzero` và khóa bằng Golden Unit Test.
- Không import `mock.repo` / `db.repo` / Supabase trong `src/app/**` hoặc `src/components/**`.
- Không commit `.env`, `.env.local`, mật khẩu, API key, token, hay dữ liệu cá nhân khách hàng lên Git.
- Không gọi `window.confirm()`, `window.alert()`, `window.prompt()`.
- Không dùng `DATA_SOURCE=mock` trên môi trường Production.
- Không ghi dữ liệu vào schema `public` hoặc `cic_robotics` trên Supabase Self-Host.

## Luôn luôn
- Đọc và duyệt tài liệu giai đoạn trong `docs/phases/phase-0X-*.md` trước khi viết code của giai đoạn đó (Phase-Gate).
- Chạy `npm run ci:gate` và `npm run build` trước khi báo xong task.
- Sau mỗi đợt/giai đoạn, khởi chạy app cục bộ và kiểm thử thực tế bằng **Chrome DevTools MCP** (0 lỗi Console/Network, test chức năng đầu-cuối, so sánh giao diện Desktop/Mobile với bản gốc khi làm UI).
- Cập nhật tiến độ tại `docs/04-task-board.md` sau mỗi hạng mục hoàn thành.
- Ghi mục mới vào `docs/11-nhat-ky-update-production.md` khi có thay đổi DB, Auth, Env, API hoặc Deploy.
- Viết commit message tiếng Anh theo chuẩn Conventional Commits.
