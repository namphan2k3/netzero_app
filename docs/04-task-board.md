# Bảng Theo Dõi Tiến Độ – CIC NetZero Migration (`docs/04-task-board.md`)

> Cập nhật lần cuối: **2026-12-03** | Trạng thái tổng thể: **✅ HOÀN THÀNH 100% TOÀN BỘ 6 GIAI ĐOẠN (Giai đoạn 0, 1, 2, 3 `3A+3B+3C`, 4 `4A+4B`, 5 `5A+5B+5C`)** — Sẵn sàng Staging Cloud UAT & Cutover lên VM Viettel (`171.244.61.130`).

---

## Tài liệu Đặc tả Giai đoạn (`docs/phases/`) (`100%`)
- [x] [docs/phases/README.md](./phases/README.md) – Quy tắc Phase-Gate & tổng quan 6 giai đoạn.
- [x] [docs/phases/phase-00-foundation.md](./phases/phase-00-foundation.md) – Tổng kết Giai đoạn 0.
- [x] [docs/phases/phase-01-database-and-migration.md](./phases/phase-01-database-and-migration.md) – Đặc tả chi tiết 7 Migrations, RLS, Audit, Atomic RPC & Script migrate từ MySQL.
- [x] [docs/phases/phase-02-ghg-calculation-engine.md](./phases/phase-02-ghg-calculation-engine.md) – Đặc tả 11 module GHG Pure Engine & Golden Tests.
- [x] [docs/phases/phase-03-auth-and-saas-frontend.md](./phases/phase-03-auth-and-saas-frontend.md) – Đặc tả Auth Multi-tenant, 5 quyền công ty & SaaS Frontend.
- [x] [docs/phases/phase-04-spreadsheets-and-reports.md](./phases/phase-04-spreadsheets-and-reports.md) – Đặc tả 11 bộ Excel Template/Import & 3 bộ Export Excel/Word.
- [x] [docs/phases/phase-05-admin-cms-and-deploy.md](./phases/phase-05-admin-cms-and-deploy.md) – Đặc tả Admin CMS 3 vai trò & Cutover Cloud → Viettel Self-Host.

---

## Giai đoạn 0: Khởi tạo Khung Dự án Chuẩn `robot-web` (`100%`) — [Spec](./phases/phase-00-foundation.md)
- [x] Khởi tạo repo Git độc lập tại `D:\Workspace\netzero-web` (giữ nguyên `d:\Workspace\netzero` làm bản đối chiếu).
- [x] Thiết lập `package.json`, `tsconfig.json` (`strict` + `noUncheckedIndexedAccess`), `next.config.mjs` (CSP, HSTS, `poweredByHeader: false`, `bodySizeLimit`), `tailwind.config.ts` (NetZero Design Tokens), `vitest.config.ts`, `.eslintrc.json`.
- [x] Tạo bộ quản trị & tài liệu chuẩn `robot-web`: `AGENTS.md`, `.agent/rules/01..04`, `.agent/workflows/*`, `docs/00`, `docs/02`, `docs/03`, `docs/04`, `docs/11`.
- [x] Xây dựng lõi `src/config/site.ts` & `src/lib/`:
  - [x] `src/lib/env.ts` (Zod env validation + `validateProductionEnv()` cấm `mock` trên prod).
  - [x] `src/lib/logger.ts` (Structured JSON Logger + auto-redaction secret/PII + duration helper + error sink hook).
  - [x] `src/lib/types.ts` (UUID safety + PostgreSQL error translator + result types).
  - [x] `src/lib/supabase.ts` (`cic_netzero` schema routing + optional `SUPABASE_AUTH_URL` cho Cloud→Viettel + Public/Private Storage + Signed URL).
  - [x] `src/lib/repo-factory.ts` (điểm chọn nguồn `DATA_SOURCE=mock|db` + per-entity override).
  - [x] `src/lib/revalidate-public-paths.ts` (tập trung duy nhất lời gọi `revalidatePath`).
- [x] Xây dựng vỏ App Router & UI primitives (`src/app/layout.tsx`, `globals.css`, `page.tsx`, `not-found.tsx`, `error.tsx`, `api/health/route.ts`, `components/ui/*`).
- [x] Thiết lập bộ script CI & kiểm thử tự động:
  - [x] `scripts/secret-scan.mjs` (quét rò rỉ `.env`, private key, Supabase secret, Google OAuth secret, Postgres URI).
  - [x] `scripts/dependency-audit.mjs` (kiểm tra lỗ hổng npm + security flags trong `next.config.mjs`).
  - [x] `scripts/smoke-test.mjs` (kiểm tra cấu trúc & file cốt lõi).
  - [x] `tests/unit/architecture-quality.test.ts` (chặn vi phạm ranh giới kiến trúc, cấm hex cứng, cấm `>500` dòng, cấm `window.confirm`).
  - [x] `tests/unit/env-and-logger.test.ts` & `tests/unit/health-route.test.ts`.
- [x] Chạy pass 100% `npm run ci:gate` và `npm run build`.

---

## Giai đoạn 1: Database Migrations, Seed & Chuyển dữ liệu từ MySQL (`100%` — Đã chạy & nạp seed lên Docker Supabase `cic_netzero`) — [Spec](./phases/phase-01-database-and-migration.md)
- [x] Viết 8 file SQL migration trong `supabase/migrations/` (`0001`..`0008`, mở rộng `NUMERIC(28, 6)` + `process_steel`) cô lập trong schema `cic_netzero` + RLS 29/29 bảng + Audit Trigger + Atomic RPC (`create_emission_batch`, `bulk_soft_delete_emissions`, `get_company_monthly_emissions`, `get_company_scope_summary`).
- [x] Viết script `scripts/migrate-db.mjs`, `scripts/migrate-from-mysql-dump.mjs`, `scripts/backup-restore-db.mjs` và trích xuất dữ liệu thật từ `d:\Workspace\netzero\database\netzerlwfeoj_db_2026-12-02.sql` → `supabase/seed.sql` + 24 file `src/mocks/data/*.json` (ẩn danh PII an toàn cho Git).
- [x] Viết `src/lib/db-schemas.ts` + 4 bộ test `tests/unit/db.schema.test.ts`, `db.rls.test.ts`, `db.audit.test.ts`, `seed.test.ts` (tích hợp `db:seed:check` vào `ci:gate`).
- [x] Đẩy toàn bộ 8 migrations & `seed.sql` lên **Docker Supabase Self-Host (`cic-supabase-selfhost`)** trong schema cô lập `cic_netzero`, cấu hình PostgREST `PGRST_DB_SCHEMAS=public,storage,cic_netzero` và kết nối live `DATA_SOURCE=db`.

## Giai đoạn 2: GHG Pure Calculation Engine & Golden Tests (`100%`) — [Spec](./phases/phase-02-ghg-calculation-engine.md)
- [x] Xây 11 module tính toán thuần TypeScript + 2 module dùng chung (`units.ts`, `gwp.ts`) trong `src/features/ghg-engine/` (mọi file `<= 350` dòng, 0 import DB/Next/React, khóa tự động bằng `AQ-08`).
- [x] Viết `tests/unit/ghg-engine/engines.unit.test.ts` (edge cases, dấu phẩy thập phân `,`, đổi `Kcal/kg`, chặn số âm/`efficiency=0`) và `tests/unit/ghg-engine/golden-regression.test.ts` đối chiếu 160 bản ghi production (khớp 100% mọi bản ghi công thức hiện hành across cả 11 nhánh).
- [x] Bổ sung `calculateProcessCementMonthly` cho luồng Import Excel Xi măng 12 tháng & ghi nhận 4 phát hiện dữ liệu lịch sử trong `docs/11-nhat-ky-update-production.md`.

## Giai đoạn 3: Auth, Multi-tenant & SaaS Frontend (`100%` – Hoàn thành đủ `3A`, `3B` & `3C`) — [Spec](./phases/phase-03-auth-and-saas-frontend.md)
### Đợt 3A: Tầng Data 5-File & Auth/Tenant Guard (`100%`) — [Spec 3A](./phases/phase-03a-data-layer-and-auth-guard.md)
- [x] 5 Feature Modules chuẩn 5 file (`master-data`, `companies`, `customers`, `emissions`, `articles`) + nối `src/lib/repo-factory.ts`.
- [x] Session Token HMAC + Revocation (`nz_customer_session` / `nz_admin_session`), Tenant Guard 5 cờ quyền (`view/add/edit/delete/export`) + `company_quota`, Mail/OTP service (`mock|smtp`), Logger DB Sink.
- [x] Unit Tests bảo mật Tenant Guard & Service CRUD (`45/45` pass) + mở rộng `AQ-09` kiểm tra cấu trúc 5 file + kiểm thử live bằng Chrome DevTools MCP (0 lỗi Console, 15/15 Network 200 OK).
### Đợt 3B: Auth UI, Dashboard & Quản lý Cơ sở / Tài khoản con (`100%`) — [Spec 3B](./phases/phase-03b-auth-dashboard-and-accounts.md)
- [x] Cài đặt `recharts` + UI primitives `ConfirmDialog` & `ToastBanner` + Edge-safe `src/middleware.ts` + `src/lib/auth/edge-session.ts`, `session-cookie.ts`, `supabase-auth.ts`.
- [x] 9 API Auth + 4 Giao diện `/customer/login`, `/customer/register`, `/customer/active`, `/customer/forget-password` (khắc phục lỗi tương phản & placeholder cắt chữ của bản cũ).
- [x] Khung SaaS Shell (Sidebar thu gọn `w-64 ↔ w-16` + Mobile drawer + Top Bar Tin nhanh + Notification chưa đọc + Hỗ trợ CIC + Footer CIC) & Dashboard Tổng quan (`/` – 4 KPI không cắt mép + 3 biểu đồ Recharts không đè trục Y + Hoạt động mới nhất phân trang 5 dòng/trang).
- [x] Trang Hồ sơ (`/tai-khoan`, 100% tiếng Việt, không đè Footer), Danh sách Cơ sở (`/tai-khoan/danh-sach-cong-ty`, quota pill + ConfirmDialog + Toast) & Tài khoản con (`/tai-khoan/danh-sach-user`, ma trận 5 quyền + thẻ xếp tầng Mobile).
- [x] Unit/API Tests (`tests/unit/phase3b-apis.test.ts`, `50/50` tests PASS) + `ci:gate` + `next build` + Kiểm thử E2E & đối chiếu Desktop (`1280×800`) / Mobile (`390×844`) bằng Chrome DevTools MCP (**0 lỗi Console, 24/24 Network 200 OK, `overflowX: false`**).
### Đợt 3C: Nhập liệu Phạm vi 1/2, Cây xanh, Kết quả & Tin tức/Hướng dẫn (`100%`) — [Spec 3C](./phases/phase-03c-emissions-results-and-news.md)
- [x] Khảo sát trực tiếp 10 màn hình trên `https://app.netzero2050.vn` & hoàn thiện đặc tả [phase-03c-emissions-results-and-news.md](./phases/phase-03c-emissions-results-and-news.md).
- [x] Phạm vi 1 (4 trang + 4 trang cập nhật `/cap-nhat/[id]`), Phạm vi 2 (2 trang + 2 cập nhật), Hấp thụ cây xanh (+ cập nhật), upload minh chứng `<= 5MB` + tải về qua `/api/private-docs` (Signed URL 15 phút + kiểm tra `can_view`), Kết quả phát thải (`/ket-qua-phat-thai`), Danh sách tin tức (`/tin-tuc`), Chi tiết bài viết (`/bai-viet/[slug]` hỗ trợ slug cũ `-{id}`, sanitize HTML & đồng bộ badge chưa đọc Topbar).
- [x] Unit/API Tests (`tests/unit/phase3c-apis.test.ts`, `56/56` tests PASS) + `ci:gate` + `next build` + Kiểm thử E2E & đối chiếu 1:1 Desktop (`1280×800`) / Mobile (`390×844`) trên **Docker Supabase Self-Host (`DATA_SOURCE=db`)** bằng Chrome DevTools MCP (**0 lỗi Console, 0 lỗi Network, `overflowX: false`**).

## Giai đoạn 4: Excel Templates / Import & Báo cáo Word/Excel (`100%` — Hoàn thành đủ `4A` & `4B`) — [Spec](./phases/phase-04-spreadsheets-and-reports.md)
### Đợt 4A: 11 Bộ Excel Template chuẩn bố cục & 11 Luồng Import (`100%`) — [Spec 4A](./phases/phase-04a-excel-templates-and-imports.md)
- [x] Rà soát toàn bộ 34 lớp Export & 10 lớp Import PHP gốc và hoàn thiện đặc tả [phase-04a-excel-templates-and-imports.md](./phases/phase-04a-excel-templates-and-imports.md).
- [x] Cài `exceljs`, xây `excel-style-kit.ts` (auto-width tiếng Việt không dính cột, `wrapText`, viền mảnh, đóng băng hàng 1, dropdown `'ThamChiếu'`, chống Formula Injection), **11 bộ Template + 11 bộ Import** (`fixed`, `mobile`, `leak-mcl`, `leak-pccc`, `leak-xlnt`, `process-cement` ma trận 12 tháng, `process-steel`, `process-coal`, `electricity`, `steam`, `green-tree`), `ExcelImportDialog` hiển thị lỗi theo dòng/cột nối vào 7 trang tính toán, Round-Trip Tests (`14/14` bộ test, `61/61` cases) & Chrome DevTools MCP E2E live trên Docker Supabase (`cic_netzero`) đối chiếu `app.netzero2050.vn`.
### Đợt 4B: 3 Bộ Xuất Báo cáo (Word `.docx`, Excel Chi tiết `.xlsx`, Admin Khách hàng `.xlsx`) (`100%`) — [Spec 4B](./phases/phase-04b-reports-excel-and-word.md)
- [x] Rà soát `ResultsExcelExport.php`, `ResultsWordExport.php`, `results_pdf.blade.php`, `CustomersExport.php` và hoàn thiện đặc tả [phase-04b-reports-excel-and-word.md](./phases/phase-04b-reports-excel-and-word.md).
- [x] Cài `docx`, xây **3 bộ xuất báo cáo** (`results-word.ts` + `results-word-tables.ts` A4 2 trang nhúng logo, `results-excel.ts` 2 sheet `Tổng hợp` + `Chi tiết nguồn phát thải` 24 cột, `customers-excel.ts` 9 cột Admin), mở rộng `requireAdminSession`, nối 2 nút `"Xuất báo cáo tổng"` (`.docx`) & `"Xuất báo cáo chi tiết"` (`.xlsx`) trên `/ket-qua-phat-thai` (tôn trọng `can_export`), kiểm thử parse-back nhị phân `.xlsx`/`.docx` (`15/15` bộ test, `65/65` cases) & Chrome DevTools MCP E2E đối chiếu 1:1 `app.netzero2050.vn`.

## Giai đoạn 5: Admin CMS 3 Vai trò & Triển khai Production Viettel (`100%` — Hoàn thành đủ `5A`, `5B` & `5C`) — [Spec](./phases/phase-05-admin-cms-and-deploy.md)
### Đợt 5A: Admin Auth 3 Vai trò, Shell, Dashboard & 10 Danh mục Hệ số (`100%`) — [Spec 5A](./phases/phase-05a-admin-auth-and-catalogs.md)
- [x] Khảo sát trực tiếp `https://app.netzero2050.vn/admin` bằng MCP, đối chiếu `routes/web.php` & schema `cic_netzero`, hoàn thiện đặc tả 5A/5B/5C.
- [x] Admin Auth tách biệt (`nz_admin_session`, `admin_profiles` chuẩn 5 file, 3 role `admin`/`staff`/`user`, thu hồi phiên khi đổi mật khẩu), Middleware `/admin/*`, `AdminWorkspaceShell` + `AdminCatalogView` + `AdminGroupedCatalogView` (đối chiếu 1:1 `gases`/`emissions`/`steels`/`scopes` + thanh tiện ích đáy xanh), `/admin/dashboards` (sửa lỗi 500 cũ), `/admin/profile` & Generic CRUD đủ 10 bảng hệ số phát thải + Phạm vi (`16/16` bộ test, `68/68` cases & MCP E2E live trên Docker Supabase `cic_netzero`).
### Đợt 5B: Khách hàng/Công ty, Users Admin, CMS 7 Mục, Media & `/admin/info` (`100%`) — [Spec 5B](./phases/phase-05b-admin-customers-cms-and-settings.md)
- [x] Quản lý Khách hàng / Công ty / Tài khoản con (nối nút Export Excel Đợt 4B + duyệt trạng thái + quota + ma trận 5 quyền), Quản lý Users Admin (chống tự xóa/hạ quyền `400 SELF_DEMOTION_FORBIDDEN`), CMS Tin tức/Hướng dẫn/Chính sách/Banner/Pages/Redirects/Sitemap (`/sitemap.xml` sửa lỗi 500 cũ), Media Library (`cic-netzero-public`), Cài đặt Website & Báo cáo (`/admin/info` nối trực tiếp Word `.docx` Đợt 4B & che ẩn SMTP) (`17/17` bộ test, `72/72` cases & MCP E2E live).
### Đợt 5C: Bộ Triển khai Viettel Self-Host (`deploy/viettel/`) & Runbook Cutover (`100%`) — [Spec 5C](./phases/phase-05c-viettel-deploy-and-cutover.md)
- [x] Bộ 7 file vận hành cô lập trong `deploy/viettel/` (`cic-web-netzero.service` cổng `3011` user `netzeroweb`, `docker-compose.netzero-auth.yml` GoTrue `9997` DB `cic_netzero_auth`, `apache-app.netzero2050.vn.conf` SSL + 10MB cap, `backup-netzero.sh` SHA-256 + 14 ngày, `deploy-release.sh --rollback`, `env.production.example`, Runbook 2 chặng Cloud → Viettel).
- [x] Cập nhật `scripts/smoke-test.mjs` (`161/161` tệp Phase 0–5C), bổ sung `phase5c-deploy-readiness.test.ts` + khóa `AQ-09` cho đủ 7 domain feature modules (`18/18` bộ test, `79/79` cases PASS), `next build` PASS (`76` routes) và Dual-Session Full Regression trên `next start` + Docker Supabase `cic_netzero` (`31/31` tuyến SaaS + Admin HTTP `200`, `1.539.807,53 tấn CO₂e` khớp 100%, 3 bộ Export Word/Excel HTTP `200`, 0 lỗi Console/Network, `overflowX: false` Desktop & Mobile).
