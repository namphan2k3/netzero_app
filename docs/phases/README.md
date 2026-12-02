# Tài liệu Thiết kế Theo Từng Giai Đoạn (`docs/phases/`)

> **Quy tắc bắt buộc (Phase-Gate Discipline):** Không viết code cho bất kỳ giai đoạn nào trước khi tài liệu thiết kế của giai đoạn đó đã được đọc, rà soát phạm vi, dữ liệu, kiến trúc và tiêu chí nghiệm thu (Definition of Done).

## Mục lục 6 Giai đoạn Chuyển đổi NetZero → Next.js + Supabase

| Giai đoạn | Tài liệu chi tiết | Phạm vi cốt lõi | Trạng thái |
| :--- | :--- | :--- | :---: |
| **Giai đoạn 0** | [phase-00-foundation.md](./phase-00-foundation.md) | Khởi tạo repo, Design Tokens, Structured Logger, Supabase Layer (Cloud → Viettel), CI Quality Gates | ✅ Hoàn thành (`0d8a6c5`) |
| **Giai đoạn 1** | [phase-01-database-and-migration.md](./phase-01-database-and-migration.md) | 7 SQL Migrations (`cic_netzero`), RLS, Audit Triggers, Atomic RPCs, Script migrate dữ liệu thật từ `netzerlwfeoj_db_2026-12-02.sql` → `seed.sql` + mock JSON | ✅ Hoàn thành code & tests *(chờ `DATABASE_URL` để push Cloud)* |
| **Giai đoạn 2** | [phase-02-ghg-calculation-engine.md](./phase-02-ghg-calculation-engine.md) | 11 nhánh công thức tính phát thải thuần TypeScript (`ghg-engine`) + Golden Regression Tests đối chiếu 160 bản ghi production | ✅ Hoàn thành |
| **Giai đoạn 3** | [phase-03-auth-and-saas-frontend.md](./phase-03-auth-and-saas-frontend.md) *(3A: ✅ [phase-03a](./phase-03a-data-layer-and-auth-guard.md) · 3B: ✅ [phase-03b](./phase-03b-auth-dashboard-and-accounts.md) · 3C: 📋 [phase-03c](./phase-03c-emissions-results-and-news.md))* | Chia 3 đợt `3A` (5-file Data Layer + Auth/Tenant Guard) → `3B` (Auth UI + Dashboard + Tài khoản/Cơ sở) → `3C` (Scope 1/2 + Cây xanh + Kết quả + Blog) | ⏭️ Xong 3A & 3B · Spec 3C chờ duyệt |
| **Giai đoạn 4** | [phase-04-spreadsheets-and-reports.md](./phase-04-spreadsheets-and-reports.md) | 11 bộ Excel Template (`Data` + `Reference` dropdown), 11 luồng Import (`exceljs` + Zod), 3 bộ Export Excel & Word (`docx`) | ⬜ Chờ Giai đoạn 3 |
| **Giai đoạn 5** | [phase-05-admin-cms-and-deploy.md](./phase-05-admin-cms-and-deploy.md) | Admin CMS 3 vai trò (`admin`/`staff`/`user`), CRUD 10 bảng hệ số, CMS bài viết, chuyển Supabase Cloud → Viettel Self-Host & Cutover | ⬜ Chờ Giai đoạn 4 |

## Tiêu chuẩn mở & đóng mỗi Giai đoạn
1. **Đầu vào (Entry Gate):** Giai đoạn trước đạt `100%` DoD; tài liệu `phase-0X-*.md` được xác nhận phạm vi.
2. **Đầu ra (Exit Gate):**
   - **Tương đồng giao diện 1:1 + Sửa lỗi thực tế:** Với mọi màn hình UI, bố cục/màu sắc/logo/ảnh nền/trường dữ liệu phải giống hệt bản gốc `https://app.netzero2050.vn`, KHÔNG tự bịa thiết kế khác; đồng thời chủ động sửa triệt để các lỗi thật của web cũ (responsive tràn ngang, dính/đè phần tử lên Footer, cắt mép thẻ KPI, đè chữ biểu đồ, tương phản kém).
   - `npm run ci:gate` PASS 100% (Secret Scan, Dependency Audit, Typecheck, ESLint 0 warning, Vitest, Seed Check, Smoke Test).
   - `npm run build` PASS 100%.
   - **Kiểm thử thực tế bằng Chrome DevTools MCP:** mở app chạy thật tại `localhost:3000`, xác minh 0 lỗi Console/Network, test luồng chức năng và chụp ảnh đối chiếu giao diện Desktop/Mobile (với các đợt có UI: đối chiếu trực tiếp với bản gốc `app.netzero2050.vn`).
   - Cập nhật trạng thái trong [docs/04-task-board.md](../04-task-board.md) và ghi nhật ký mới trong [docs/11-nhat-ky-update-production.md](../11-nhat-ky-update-production.md).
   - Commit sạch theo chuẩn Conventional Commits tiếng Anh.
