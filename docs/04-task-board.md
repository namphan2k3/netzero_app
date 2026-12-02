# Bảng Theo Dõi Tiến Độ – CIC NetZero Migration (`docs/04-task-board.md`)

> Cập nhật lần cuối: **2026-12-02** | Trạng thái tổng thể: **Hoàn thành Giai đoạn 0 & Giai đoạn 1 (SQL Migrations, RLS, Audit, Seed & Mock JSON)** → Chờ duyệt [phase-02-ghg-calculation-engine.md](./phases/phase-02-ghg-calculation-engine.md) để bắt đầu **Giai đoạn 2** (và sẵn sàng chạy `npm run db:migrate -- --seed` khi bạn cung cấp `DATABASE_URL` Supabase Cloud).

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

## Giai đoạn 1: Database Migrations, Seed & Chuyển dữ liệu từ MySQL (`100%` Code/Test — chờ `DATABASE_URL` để push Cloud) — [Spec](./phases/phase-01-database-and-migration.md)
- [x] Viết 7 file SQL migration trong `supabase/migrations/` (`0001`..`0007`) cô lập trong schema `cic_netzero` + RLS 29/29 bảng + Audit Trigger + Atomic RPC (`create_emission_batch`, `bulk_soft_delete_emissions`, `get_company_monthly_emissions`, `get_company_scope_summary`).
- [x] Viết script `scripts/migrate-db.mjs`, `scripts/migrate-from-mysql-dump.mjs`, `scripts/backup-restore-db.mjs` và trích xuất dữ liệu thật từ `d:\Workspace\netzero\database\netzerlwfeoj_db_2026-12-02.sql` → `supabase/seed.sql` + 24 file `src/mocks/data/*.json` (ẩn danh PII an toàn cho Git).
- [x] Viết `src/lib/db-schemas.ts` + 4 bộ test `tests/unit/db.schema.test.ts`, `db.rls.test.ts`, `db.audit.test.ts`, `seed.test.ts` (tích hợp `db:seed:check` vào `ci:gate`).
- [ ] Đẩy migration & seed lên **Supabase Cloud** (`npm run db:migrate -- --seed` khi cung cấp `DATABASE_URL` Supabase Cloud + bật Exposed schema `cic_netzero`).

## Giai đoạn 2: GHG Pure Calculation Engine & Golden Tests (`0%`)
- [ ] Xây 9 module tính toán thuần TypeScript trong `src/features/ghg-engine/` (Fixed, Mobile, Leak MCL/PCCC/XLNT, Process Cement/Steel/Coal, Electricity, Steam, Green Tree).
- [ ] Viết Golden Regression Tests đối chiếu khớp 100% kết quả với 160 bản ghi thật từ DB production (sai số <= `1e-6`).

## Giai đoạn 3: Auth, Multi-tenant & SaaS Frontend (`0%`)
- [ ] Auth Khách hàng (Email/Password, OTP, Google OAuth, Facebook OAuth) + Tài khoản cha–con + `company_memberships` Guard.
- [ ] Dashboard tổng quan (biểu đồ tháng/năm/phạm vi/công ty).
- [ ] Toàn bộ màn hình nhập/sửa/xóa Scope 1, Scope 2, Cây xanh + upload minh chứng vào Private Bucket.
- [ ] Trang Kết quả phát thải (`/ket-qua-phat-thai`) + Blog/Hướng dẫn/Chính sách (`/tin-tuc`, `/bai-viet/[slug]`) kèm `customer_article_reads`.

## Giai đoạn 4: Excel Templates / Import & Báo cáo Word/Excel (`0%`)
- [ ] 10 bộ template Excel 2 sheet (`Data` + `Reference` dropdown) & 10 bộ Import (`exceljs` + Zod row validation).
- [ ] Export kết quả kiểm kê Excel (`exceljs`), Báo cáo Word (`docx`), Danh sách khách hàng Admin (`exceljs`).

## Giai đoạn 5: Admin CMS & Triển khai Production Viettel (`0%`)
- [ ] Admin CMS (`/admin/*`): Auth Admin tách biệt, CRUD 10 bảng hệ số phát thải, Khách hàng/Công ty, Tin tức/Hướng dẫn/Điều khoản (CKEditor 5 + Media Library), Banner/Redirect/Settings.
- [ ] Bộ script deploy `deploy/viettel/` cho VM `171.244.61.130` (schema `cic_netzero`, GoTrue `auth_netzero`, Apache SSL) và Cutover từ HostingViet.
