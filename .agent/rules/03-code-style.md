# Rule 03 – Quy ước Code & Design Tokens

- **Đặt tên:** File/thư mục `kebab-case`, Component `PascalCase`, hàm/biến `camelCase`, SQL `snake_case`.
- **TypeScript `strict` + `noUncheckedIndexedAccess`:** Không dùng `any`, không bỏ qua lỗi lint/TS.
- **Kích thước file:** Mọi file `.ts`/`.tsx` trong `src/**` tối đa `500` dòng (mục tiêu `< 350` dòng).
- **Logging:** Dùng `logger` từ `@/lib/logger` cho mọi Route Handler / Service mutation / error catch. Không dùng `console.log` bừa bãi trong `src/**`.
- **Design Tokens:**
  - Nền trang sáng `bg-slate-50`, thẻ `bg-white border border-slate-200`.
  - Màu thương hiệu qua token `brand-primary`, `brand-primary-hover`, `brand-primary-light`, `brand-navy`, `scope-one`, `scope-two`, `scope-tree`. Cấm mã hex cứng trong `className`.
  - Cỡ chữ tối thiểu `12px` (`text-xs` / `text-caption-min`). Cấm `text-[8px..11px]`.
  - 3 cỡ nút chuẩn: `btn-sm`, `btn-md`, `btn-lg`.
- **UI Primitives (`src/components/ui/**`):** Không import bất kỳ thứ gì từ `src/features/**` hay `src/components/admin/**`.
