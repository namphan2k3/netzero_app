# Rule 02 – Kiến trúc 4 Lớp + Calculation Engine

```text
page / component  →  service  →  repository (interface)  →  mock.repo.ts | db.repo.ts
                        ↓
               ghg-engine (Pure TS)
```

## Cấu trúc chuẩn cho mỗi entity trong `src/features/<entity>/`
| File | Trách nhiệm |
|---|---|
| `schema.ts` | Zod schema + TypeScript types (Single Source of Truth) |
| `repository.ts` | Interface truy cập dữ liệu (mọi hàm trả `Promise`) |
| `mock.repo.ts` | Đọc/ghi dữ liệu từ `src/mocks/data/*.json`, validate bằng Zod |
| `db.repo.ts` | Truy vấn Supabase (`cic_netzero`), ánh xạ `snake_case ↔ camelCase` |
| `service.ts` | Logic nghiệp vụ, kiểm tra quyền, gọi `ghg-engine`, gọi `logger` |

## Luật cứng (được kiểm tra tự động bằng `tests/unit/architecture-quality.test.ts`)
1. UI (`src/app/**`, `src/components/**`) chỉ gọi `service` hoặc import `type` từ `schema.ts`.
2. Cấm import `mock.repo`, `db.repo`, `src/mocks/data/*`, `@/lib/supabase`, `@supabase/supabase-js` trong `src/app/**` hoặc `src/components/**`.
3. Chuyển nguồn dữ liệu ở một chỗ duy nhất: `src/lib/repo-factory.ts` (`DATA_SOURCE=mock|db` + override theo entity `DATA_SOURCE_<ENTITY>`).
4. Không cross-import `repository`/`mock.repo`/`db.repo` giữa các feature khác nhau (chỉ gọi qua `service.ts`).
5. Mọi `page.tsx` và `layout.tsx` mặc định là Server Component và phải khai báo `metadata` hoặc `generateMetadata`.
6. Chỉ `src/lib/revalidate-public-paths.ts` được gọi `revalidatePath`.
