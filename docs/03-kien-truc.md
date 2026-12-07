# Kiến trúc Hệ thống – CIC NetZero Web

## 1. Luồng dữ liệu 4 lớp + Pure Calculation Engine
```text
┌───────────────────┐     ┌──────────────┐     ┌──────────────────────┐
│  App Router UI    │ ──► │  service.ts  │ ──► │ repository (I/F)     │
│ (Server / Client) │     │ + TenantGuard│     └──────────┬───────────┘
└───────────────────┘     └──────┬───────┘                │ repo-factory.ts
                                 │            ┌───────────┴───────────┐
                                 ▼            ▼                       ▼
                         ┌──────────────┐  mock.repo.ts          db.repo.ts
                         │  ghg-engine  │  (JSON mock)        (Supabase DB:
                         │  (Pure TS)   │                      cic_netzero)
                         └──────────────┘
```

## 2. Structured Logging (`src/lib/logger.ts`)
- Mọi log server xuất dạng **JSON 1 dòng** (`timestamp`, `level`, `service`, `module`, `action`, `requestId`, `durationMs`, `actorId`, `companyId`, `meta`, `error`).
- Tự động ẩn (redact) mọi key/giá trị nhạy cảm (`password`, `token`, `secret`, `authorization`, `cookie`, `serviceRoleKey`, chuỗi `sb_secret_*`, `GOCSPX-*`).
- Hỗ trợ đăng ký **Error Sink** để từ Giai đoạn 1 tự động ghi lỗi `warn`/`error` vào bảng `cic_netzero.system_error_logs`.

## 3. Tính di động: Supabase Cloud → Supabase Self-Host Viettel (`171.244.61.130`)
| Tham số | Giai đoạn hiện tại (Supabase Cloud) | Giai đoạn chuyển sang Viettel Self-Host |
|---|---|---|
| `SUPABASE_DB_SCHEMA` | `cic_netzero` (Exposed schemas trong Dashboard) | `cic_netzero` (`PGRST_DB_SCHEMAS` trong `/opt/supabase/docker/.env`) |
| `SUPABASE_AUTH_URL` | *Để trống* (dùng `<SUPABASE_URL>/auth/v1`) | `http://127.0.0.1:9997` (container `supabase-auth-netzero`, DB `cic_netzero_auth`) |
| `SUPABASE_PUBLIC_URL` | *Để trống* | `https://app.netzero2050.vn` (rewrite URL Storage cho trình duyệt) |
| Storage Buckets | `cic-netzero-public`, `cic-netzero-private-docs` | Giữ nguyên 2 tên bucket |
| Code ứng dụng cần sửa | — | **0 dòng code** (chỉ đổi `.env.production` + dump/restore DB) |

## 4. Xác thực & Email
- **OAuth:** Giữ nguyên **Google + Facebook** thông qua Supabase Auth (GoTrue).
- **SMTP/Mail:** Tài khoản Gmail cũ trong bản Laravel (`noreplymail.info68@gmail.com`) đã kiểm tra thực tế bị `535-5.7.8 BadCredentials`. Hệ thống mới hỗ trợ `MAIL_MODE=mock` (ghi log OTP ra server logger ở dev) và `MAIL_MODE=smtp` khi có tài khoản SMTP mới của CIC.

## 5. Lưu trữ File & Tính di động sang Supabase Production
- **Ảnh CMS upload mới** lưu DB dạng đường dẫn độc lập domain **`/media/cic-netzero-public/media/...`**, phục vụ qua route `src/app/media/[...path]/route.ts` (tự đọc từ `NEXT_PUBLIC_SUPABASE_URL` hiện tại hoặc fallback local khi dev chưa bật Storage).
- **Minh chứng kiểm kê** đẩy vào private bucket `cic-netzero-private-docs` (Signed URL 15 phút, fallback `.local-private-docs/`).
- Xem hướng dẫn chi tiết & checklist `npm run storage:sync` tại: [docs/13-luu-tru-file-va-chuyen-supabase-production.md](./13-luu-tru-file-va-chuyen-supabase-production.md).
