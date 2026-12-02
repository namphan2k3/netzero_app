# Rule 01 – Tổng quan Dự án CIC NetZero Web

- **Sản phẩm:** Nền tảng SaaS kiểm kê khí nhà kính (GHG Accounting) của CIC (`app.netzero2050.vn` / `netzero.vn`).
- **Bản cũ tham chiếu (chỉ đọc để đối chiếu công thức & nghiệp vụ):** `d:\Workspace\netzero` (Laravel 9 + MySQL, đã đồng bộ bản production mới nhất ngày `2026-12-02`).
- **Stack mới:** Next.js 14 (App Router), React 18, TypeScript `strict`, Tailwind CSS, Zod, Supabase (PostgreSQL schema `cic_netzero`, GoTrue Auth, Storage, RLS), Vitest.
- **Lộ trình hạ tầng:**
  1. Giai đoạn phát triển & staging: **Supabase Cloud** (schema `cic_netzero`).
  2. Giai đoạn vận hành dài hạn: **Supabase Self-Host trên VM Viettel (`171.244.61.130`)** với schema `cic_netzero` và container GoTrue tách biệt `supabase-auth-netzero`.
- **Nhiệm vụ cốt lõi:**
  - Dashboard tổng hợp phát thải theo tháng/năm/công ty/phạm vi.
  - Nhập liệu & tính toán Scope 1 (Đốt cố định, Đốt di động, Rò rỉ MCL/PCCC/XLNT, Quá trình sản xuất Xi măng/Thép/Than), Scope 2 (Điện, Hơi), Hấp thụ cây xanh.
  - Import/Export 10 loại file Excel mẫu (2 sheet + dropdown) và Export báo cáo kết quả Excel/Word.
  - Tài khoản khách hàng (OTP email, Google/Facebook OAuth, công ty & phân quyền tài khoản con).
  - Admin CMS quản trị 10 danh mục hệ số phát thải, khách hàng, tin tức, hướng dẫn (`services`), điều khoản (`services`) và trạng thái đã đọc (`customer_contents`).
