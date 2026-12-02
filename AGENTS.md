# AGENTS.md – Quy chuẩn Bắt buộc cho AI (CIC NetZero Web)

File này định nghĩa toàn bộ quy chuẩn kỹ thuật, kiến trúc và vận hành cho dự án **CIC NetZero (`app.netzero2050.vn`)** viết lại bằng **Next.js (App Router, TypeScript strict) + Supabase (PostgreSQL, Auth, Storage, RLS)** theo chuẩn của `D:\Workspace\robot-web`.

---

## 0. Quy chuẩn Phase-Gate & Nhật ký Production (`docs/phases/`, `docs/11-nhat-ky-update-production.md`)
- **Luật Phase-Gate bắt buộc:** Trước khi viết code cho bất kỳ giai đoạn nào, bắt buộc phải có và đọc kỹ tài liệu thiết kế tương ứng tại `docs/phases/phase-0X-*.md` (đã xác nhận phạm vi, schema, và tiêu chí nghiệm thu DoD).
- Dự án phát triển giai đoạn đầu trên **Supabase Cloud** và dự kiến chuyển sang **Supabase Self-Host trên VM Viettel (`171.244.61.130`)** chạy chung PostgreSQL với **ERP2** và **CIC Robotics**.
- Toàn bộ bảng nghiệp vụ bắt buộc cô lập 100% trong schema riêng **`cic_netzero`** (tuyệt đối không chạm `public`, `cic_robotics`, hay `postgres.auth` của ERP2).
- Mọi phiên làm việc có thay đổi liên quan DB/migration, Auth, Env, Deploy, API/runtime **bắt buộc ghi mục ngày mới `[YYYY-MM-DD]`** vào `docs/11-nhat-ky-update-production.md` và cập nhật tiến độ vào `docs/04-task-board.md`.

---

## 1. Kiến trúc 4 Lớp + GHG Pure Calculation Engine
```text
src/app/** & src/components/**  →  src/features/<entity>/service.ts  →  repository.ts  →  mock.repo.ts | db.repo.ts
                                                ↓
                                  src/features/ghg-engine/*.ts (Pure TS)
```
- **Cấm tuyệt đối** import `mock.repo`, `db.repo`, `src/mocks/data/*.json`, `@/lib/supabase`, hoặc `@supabase/supabase-js` trực tiếp trong `src/app/**` hoặc `src/components/**`.
- Chọn nguồn dữ liệu (`DATA_SOURCE=mock|db` hoặc override theo entity) ở **một nơi duy nhất**: `src/lib/repo-factory.ts`.
- Mọi công thức tính phát thải khí nhà kính (Scope 1, Scope 2, Hấp thụ cây xanh) **bắt buộc là hàm thuần (Pure Function)** trong `src/features/ghg-engine/` (không gọi DB, không đọc Request), có Golden Unit Test đối chiếu sai số ≤ `1e-6` với bản PHP cũ ([d:\Workspace\netzero](file:///d:/Workspace/netzero)).
- Mọi lời gọi `revalidatePath` tập trung duy nhất tại `src/lib/revalidate-public-paths.ts`.
- Mọi code đụng DB, secrets, Supabase client, hoặc logging server phải có `import "server-only"`.

---

## 2. Giới hạn Kích thước File & Chất lượng Code
- **Giới hạn cứng `<= 500 dòng`** cho mọi file `.ts` và `.tsx` trong `src/**` (mục tiêu `< 350 dòng`), không có ngoại lệ và **cấm gộp dòng (single-line cramming)** để lách luật.
- **TypeScript `strict: true` + `noUncheckedIndexedAccess: true`**: cấm dùng `any`; dữ liệu không tin cậy phải qua Zod `.safeParse()` / `.parse()`.
- **Cấm Hardcode** thông tin liên hệ, email, hotline, tên thương hiệu trong JSX — đọc từ `src/config/site.ts`.
- **Cấm `window.confirm()`, `window.alert()`, `window.prompt()`** — bắt buộc dùng Modal xác nhận & Floating Toast chuẩn Design System.
- **Structured Logging bắt buộc**: Mọi API Route Handler và Server Action phải ghi log lỗi/hành động quan trọng qua `logger` (`src/lib/logger.ts`) kèm `requestId` và tuyệt đối không log password/token/secret.

---

## 3. Quy chuẩn Tương đồng Giao diện 1:1 & Design Tokens (`tailwind.config.ts`)
- **Nguyên tắc Vàng về Giao diện & Chức năng (BẮT BUỘC):**
  - **Giống hệt 1:1 với bản gốc `https://app.netzero2050.vn` (`d:\Workspace\netzero`):** Tuyệt đối không tự ý bịa ra bố cục/phong cách khác; phải tái hiện đúng bố cục, cấu trúc menu (Sidebar trắng + logo xanh `logo-app-green.png`, Top Bar Tin nhanh marquee + chuông lọc `Tất cả/Chưa đọc` + Hướng dẫn + Sáng/Tối + Menu phải), ảnh nền (`banner_1751862532.png`, `background-dashboard.png`), bộ nhận diện thương hiệu CIC/NetZero, thứ tự trường dữ liệu, bảng thống kê và biểu đồ.
  - **Nhưng KHÔNG sao chép lỗi của web cũ:** Mọi lỗi thực tế trên bản cũ (vỡ responsive, tràn ngang bảng/thẻ KPI ở `1280px` hoặc Mobile, phần tử bị dính/đè lên Footer, chữ đè lên trục biểu đồ, độ tương phản nhãn quá thấp khó đọc, placeholder bị cắt cụt, trộn lẫn tiếng Anh/Việt, `window.confirm` cũ, lỗ hổng bảo mật) **BẮT BUỘC phải sửa gọn gàng** trong khi vẫn giữ nguyên diện mạo gốc.
- **Màu thương hiệu NetZero:** Bắt buộc dùng token (`bg-brand-primary`, `hover:bg-brand-primary-hover`, `bg-brand-primary-light`, `.nz-btn-green`, `.nz-card-total`) trong `tailwind.config.ts` & `src/app/globals.css`. **Cấm gõ mã màu hex cứng (`#...`)** trong `className` ở `src/app/**` và `src/components/**`.
- **Cỡ chữ tối thiểu `12px` (`text-xs` / `text-caption-min`)**: Cấm dùng `text-[8px]` .. `text-[11px]`.
- **3 cỡ nút chuẩn (`src/app/globals.css`)**: `btn-sm`, `btn-md`, `btn-lg`.
- **Bảng dữ liệu quản trị & SaaS**: Không để cuộn ngang trên Desktop `>= 1280px`; trên Mobile `< 1024px` chuyển sang dạng thẻ xếp tầng rõ ràng.

---

## 4. Quy chuẩn Bảo mật & Multi-tenant
- Mọi thao tác đọc/ghi dữ liệu kiểm kê (`emission_records`) **bắt buộc** đi qua Tenant Guard (`requireCustomerSession` + kiểm tra quyền `view/add/edit/delete` theo `company_id` trong `company_memberships`).
- Tách biệt hoàn toàn cookie phiên **Customer SaaS** và phiên **Admin CMS**.
- Minh chứng kiểm kê (`document`: pdf/xlsx/ảnh tối đa 5MB) bắt buộc lưu ở **Private Bucket (`cic-netzero-private-docs`)** và chỉ mở bằng **Signed URL có thời hạn ngắn (60–1800 giây)**.
- Không bao giờ lưu/commit `.env`, `.env.local`, khóa bí mật hoặc dump dữ liệu khách hàng thật lên Git công khai.

---

## 5. Checklist Bắt buộc Trước Khi Báo Xong (`/before-commit` & Kiểm thử Thực tế bằng MCP)
1. Chạy đầy đủ **`npm run ci:gate`** (Secret Scan → Dependency Audit → Typecheck → ESLint `--max-warnings=0` → Vitest → Seed Check → Smoke Test) — **100% PASS**.
2. Chạy `npm run build` để đảm bảo build production Next.js không lỗi.
3. **Kiểm thử trực tiếp trên trình duyệt bằng Chrome DevTools MCP (BẮT BUỘC sau mỗi đợt/giai đoạn):**
   - Khởi chạy server Next.js cục bộ (`localhost:3000`), dùng MCP `chrome-devtools` mở từng màn hình/API mới làm để kiểm tra:
     - **0 lỗi Console** và **0 lỗi Network (4xx/5xx ngoài ý muốn)**.
     - **Test chức năng đầu-cuối (E2E):** tương tác trực tiếp form, bộ lọc, phân quyền, trạng thái loading/rỗng/lỗi.
     - **So sánh giao diện (Visual Parity):** với các đợt có UI (3B, 3C, 5), chụp ảnh màn hình Desktop & Mobile đối chiếu trực tiếp với bản gốc `app.netzero2050.vn` / Design System NetZero, đảm bảo không vỡ layout, không cuộn ngang bảng.
4. Cập nhật tiến độ tại `docs/04-task-board.md` và ghi log tại `docs/11-nhat-ky-update-production.md`.
5. Commit message viết bằng **tiếng Anh** theo chuẩn Conventional Commits (`feat(...)`, `fix(...)`, `chore(...)`, `docs(...)`, `test(...)`).
