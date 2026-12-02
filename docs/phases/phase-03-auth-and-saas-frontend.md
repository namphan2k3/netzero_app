# Giai đoạn 3: Xác thực Multi-tenant, Phân quyền & Toàn bộ SaaS Frontend

- **Trạng thái:** ⏭️ Đang triển khai theo 3 đợt (`3A → 3B → 3C`)
- **Thời gian dự kiến:** 12–15 ngày
- **Đầu vào:** Hoàn thành Giai đoạn 1 (DB + Seed) và Giai đoạn 2 (GHG Engine đã kiểm chứng 100%).

## Lộ trình chia 3 đợt triển khai & kiểm chứng độc lập

| Đợt | Tài liệu chi tiết | Phạm vi bàn giao | Trạng thái |
| :--- | :--- | :--- | :---: |
| **Đợt 3A** | [phase-03a-data-layer-and-auth-guard.md](./phase-03a-data-layer-and-auth-guard.md) | 5 Feature Modules 5-file (`master-data`, `companies`, `customers`, `emissions`, `articles`), Session Token + Revocation, Tenant Guard (5 cờ quyền + quota), Mail/OTP service & Unit Tests | ✅ Hoàn thành |
| **Đợt 3B** | [phase-03b-auth-dashboard-and-accounts.md](./phase-03b-auth-dashboard-and-accounts.md) | API + UI Đăng nhập/Đăng ký OTP/Google & Facebook OAuth, Layout SaaS, Dashboard Tổng quan (3 biểu đồ + 4 KPI), Hồ sơ, Quản lý Cơ sở & Tài khoản con (`/tai-khoan/*`) | ✅ Hoàn thành |
| **Đợt 3C** | [phase-03c-emissions-results-and-news.md](./phase-03c-emissions-results-and-news.md) | Toàn bộ màn hình nhập/sửa/xóa Phạm vi 1 (4 trang), Phạm vi 2 (2 trang), Cây xanh, Kết quả phát thải, Upload minh chứng Private Storage + Signed URL, Tin tức/Hướng dẫn/Chính sách | 📋 Spec chờ duyệt |

---

## 1. Kiến trúc Xác thực & Phân quyền Multi-tenant (`src/lib/auth/`)

### 1.1. Tách biệt tuyệt đối 2 phiên đăng nhập
- **Customer Session (`nz_customer_session`):** HTTP-only, Secure, SameSite=Lax cookie cho khách hàng SaaS; hỗ trợ `session_revoked_at` để thu hồi phiên ngay lập tức khi khóa tài khoản hoặc đổi mật khẩu.
- **Admin Session (`nz_admin_session`):** Cookie tách biệt (triển khai ở Giai đoạn 5), tuyệt đối không dùng chung với khách hàng.

### 1.2. Luồng Auth Khách hàng (`/customer/*`)
- **Đăng nhập Email/Password** (`/customer/login`): xác thực qua Supabase Auth (GoTrue) → kiểm tra `customer_profiles.status = 1` & `email_verified = true`.
- **Đăng nhập Google & Facebook OAuth** (`/customer/auth/google`, `/customer/auth/facebook`, `/customer/auth/callback`): dùng Supabase Auth OAuth native (giữ nguyên Google/Facebook App ID hiện tại, chỉ thêm Callback URL mới).
- **Đăng ký & Kích hoạt OTP** (`/customer/register`, `/customer/active`, resend code): tạo OTP hash lưu `cic_netzero.customer_otps` (hết hạn 10 phút, giới hạn số lần nhập sai, rate-limit resend). Gửi qua Mail Service (`MAIL_MODE=mock` log OTP ở dev; `MAIL_MODE=smtp` khi có SMTP mới của CIC).
- **Quên mật khẩu & Đặt lại mật khẩu** (`/customer/forget-password`, `/customer/reset-password`).

### 1.3. Guard Phân quyền theo Doanh nghiệp (`assertCompanyPermission`)
- Mọi API/Server Action liên quan dữ liệu phát thải bắt buộc kiểm tra:
  1. Khách hàng đã đăng nhập (`requireCustomerSession()`).
  2. Khách hàng có bản ghi trong `company_memberships` cho `company_id` tương ứng với cờ quyền đúng thao tác (`can_view`, `can_add`, `can_edit`, `can_delete`, `can_export`).
  3. Khi tạo mới công ty: kiểm tra tổng số công ty không vượt `customer_profiles.company_quota` (`company_number`).
  4. Tài khoản cha (`parent_customer_id IS NULL`) được quản lý tài khoản con (`/tai-khoan/danh-sach-user`) và phân 5 cờ quyền trên từng công ty.

---

## 2. Sitemap & Các Module SaaS Frontend

| Tuyến URL (giữ tương thích URL cũ) | Chức năng chính | Feature Module (`src/features/`) |
| :--- | :--- | :--- |
| `/` | **Dashboard Tổng quan:** KPI tổng phát thải theo Scope 1/2/3 & Hấp thụ cây xanh, so sánh năm trước, biểu đồ phát thải 12 tháng, biểu đồ theo công ty/năm, lịch sử hoạt động gần nhất | `dashboard/` (dùng RPC `get_company_monthly_emissions`, `get_company_scope_summary`) |
| `/pham-vi-1/nguon-co-dinh` (+ `/cap-nhat/[id]`) | Nhập nhiều dòng Đốt cố định, tính trực tiếp qua `ghg-engine`, upload minh chứng (`<= 5MB`, pdf/xlsx/ảnh → Private Bucket), bảng danh sách lọc/sắp xếp/xóa/xóa hàng loạt | `emissions/` + `master-data/` |
| `/pham-vi-1/nguon-di-dong` (+ `/cap-nhat/[id]`) | Nhập & quản lý Đốt di động | `emissions/` |
| `/pham-vi-1/nguon-ro-ri` (+ `/cap-nhat/[id]`) | Nhập & quản lý Rò rỉ 3 nhánh (MCL, PCCC, XLNT) với form động theo từng nhánh | `emissions/` |
| `/pham-vi-1/qua-trinh-san-xuat` (+ `/cap-nhat/[id]`) | Nhập & quản lý Quá trình sản xuất 3 nhánh (Xi măng, Thép nhiều dòng `steel_items`, Khai thác than) | `emissions/` |
| `/pham-vi-2/phat-thai-gian-tiep-dien` (+ `/cap-nhat/[id]`) | Phát thải gián tiếp từ Điện theo hệ số lưới điện năm (`annuals`) | `emissions/` |
| `/pham-vi-2/phat-thai-gian-tiep-hoi` (+ `/cap-nhat/[id]`) | Phát thải gián tiếp từ Hơi (`pressure`, `enthalpy`, `efficiency`) | `emissions/` |
| `/hap-thu-tu-cay-xanh` (+ `/cap-nhat/[id]`) | Hấp thụ CO2 từ cây xanh theo tuổi & loại cây (`green_trees`) | `emissions/` |
| `/ket-qua-phat-thai` | Bảng tổng hợp kết quả kiểm kê theo công ty & năm, chỉnh sửa/xóa nhanh, nút Export Excel/Word (nối ở Giai đoạn 4) | `results/` |
| `/tai-khoan`, `/tai-khoan/danh-sach-cong-ty`, `/tai-khoan/danh-sach-user` | Hồ sơ cá nhân, đổi mật khẩu, CRUD công ty theo quota, CRUD tài khoản con & ma trận 5 quyền theo công ty | `customers/`, `companies/` |
| `/tin-tuc`, `/bai-viet/[slug]` | Danh sách & chi tiết Tin tức / Hướng dẫn (`services`) / Chính sách (`services`), lọc danh mục, ghi nhận trạng thái đã đọc (`customer_article_reads`) | `articles/` |

---

## 3. Quy chuẩn UI/UX Bắt buộc ở Giai đoạn 3
- Mọi trang công khai/dashboard dùng nền `bg-slate-50`, thẻ `bg-white border-slate-200`, màu chủ đạo `brand-primary` (xanh NetZero), cấm mã hex cứng và cấm `window.confirm/alert`.
- Mọi xóa đơn lẻ & xóa hàng loạt dùng Modal Xác nhận chuẩn + Floating Toast auto-dismiss.
- Mọi file minh chứng kiểm kê tải về thông qua endpoint `/api/private-docs?recordId=...` kiểm tra quyền `can_view` theo `company_id` trước khi cấp **Signed URL 15 phút**.
- Responsive đầy đủ trên Desktop (`>= 1280px` không cuộn ngang bảng) và Mobile (`< 1024px` chuyển thẻ xếp tầng).

---

## 4. Tiêu chí Nghiệm thu (DoD Giai đoạn 3)
- [ ] Đủ 100% feature module 5 file (`schema`, `repository`, `mock.repo`, `db.repo`, `service`) cho `master-data`, `companies`, `customers`, `emissions`, `results`, `articles`.
- [ ] Unit test đầy đủ cho Tenant Guard (chặn đọc/ghi/xóa chéo công ty, chặn vượt `company_quota`), Auth/OTP, và toàn bộ Service CRUD.
- [ ] Kiểm thử end-to-end luồng: Đăng nhập → Tạo công ty → Nhập Scope 1/2/Cây xanh → Xem Dashboard & Kết quả → Đọc bài hướng dẫn.
- [ ] `npm run ci:gate` và `npm run build` PASS 100%.
