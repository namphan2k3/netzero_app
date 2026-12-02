# Giai đoạn 0: Khởi tạo Khung Dự án & Cổng Kiểm soát Chất lượng

- **Trạng thái:** ✅ Hoàn thành (`2026-12-02`, commit `0d8a6c5`)
- **Mục tiêu:** Dựng nền tảng Next.js 14 + TypeScript strict + Supabase Layer + Structured Logging + CI Quality Gates tuân thủ chuẩn kỹ thuật của `D:\Workspace\robot-web`, sẵn sàng chạy Supabase Cloud trước và chuyển sang Supabase Self-Host Viettel sau mà không cần sửa code.

---

## 1. Phạm vi đã hoàn thành

### 1.1. Repo & Cấu hình gốc
- Repo độc lập tại `D:\Workspace\netzero-web` (giữ nguyên `d:\Workspace\netzero` làm nguồn đối chiếu công thức & dữ liệu production mới nhất `netzerlwfeoj_db_2026-12-02.sql`).
- `package.json`, `tsconfig.json` (`strict: true`, `noUncheckedIndexedAccess: true`), `next.config.mjs` (CSP, HSTS, `poweredByHeader: false`, `bodySizeLimit: "10mb"`, whitelist `images.remotePatterns`), `tailwind.config.ts` (NetZero Design Tokens), `vitest.config.ts`, `.eslintrc.json`, `.gitignore`, `.env.example`.

### 1.2. Quản trị & Tài liệu
- `AGENTS.md`, `.agent/rules/01..04`, `.agent/workflows/` (`before-commit`, `new-entity`, `add-field`, `switch-to-db`).
- `docs/00-bat-dau-tu-day.md`, `docs/02-data-model.md`, `docs/03-kien-truc.md`, `docs/04-task-board.md`, `docs/11-nhat-ky-update-production.md`.

### 1.3. Lõi kỹ thuật (`src/config/`, `src/lib/`, `src/features/system/`, `src/app/`)
- `src/config/site.ts`: Nguồn duy nhất cho metadata thương hiệu & thông tin liên hệ CIC NetZero.
- `src/lib/env.ts`: Zod schema + `validateProductionEnv()` cấm tuyệt đối `DATA_SOURCE=mock` hoặc thiếu secret >= 32 ký tự trên Production.
- `src/lib/logger.ts`: Structured JSON Logger (`server-only`) có `requestId`, `withTiming`, tự ẩn key/token nhạy cảm (`password`, `secret`, `token`, `GOCSPX-*`, `sb_secret_*`), và `registerLogSink` để Giai đoạn 1 đẩy lỗi vào `cic_netzero.system_error_logs`.
- `src/lib/types.ts`: `ensureUuid`, `isValidUuid`, bộ dịch mã lỗi PostgreSQL (`23505`, `23503`, `22P02`).
- `src/lib/supabase.ts`: Định tuyến mọi query vào schema `cic_netzero`, hỗ trợ `SUPABASE_AUTH_URL` optional (Cloud → Viettel GoTrue tách biệt), Public Bucket & Private Docs Bucket với Signed URL 60–1800s.
- `src/lib/repo-factory.ts` & `src/lib/revalidate-public-paths.ts`.
- `src/app/api/health/route.ts` + App Router shell (`layout.tsx`, `page.tsx`, `not-found.tsx`, `error.tsx`, `components/ui/*`).

### 1.4. Tự động kiểm soát chất lượng (`scripts/` & `tests/unit/`)
- `scripts/secret-scan.mjs`, `scripts/dependency-audit.mjs`, `scripts/smoke-test.mjs`.
- `tests/unit/architecture-quality.test.ts` (`AQ-01`..`AQ-07`), `env-and-logger.test.ts`, `health-route.test.ts`.

---

## 2. Kết quả nghiệm thu (DoD)
- [x] `npm run ci:gate` PASS (`Secret Scan`: 47 tệp / 0 rò rỉ; `Dependency Audit`: 0 lỗ hổng chưa xử lý; `Typecheck`: 0 lỗi; `ESLint`: 0 cảnh báo; `Vitest`: 14/14 pass; `Smoke Test`: 27/27 tệp).
- [x] `npm run build` PASS (`/`, `/_not-found`, `/api/health`).
- [x] Commit khởi tạo `0d8a6c5` không theo dõi `.env.local`.
