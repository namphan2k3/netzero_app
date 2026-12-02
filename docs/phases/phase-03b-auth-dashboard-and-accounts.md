# Giai đoạn 3B: Giao diện Auth (Email/OTP/OAuth), SaaS Shell, Dashboard & Quản lý Tài khoản/Cơ sở

- **Trạng thái:** ✅ Hoàn thành (`2026-12-02` — PASS 100% `ci:gate` 50/50 tests, `next build` & E2E Chrome DevTools MCP)
- **Thời gian dự kiến:** 5–6 ngày
- **Nguồn đối chiếu trực tiếp:** Đã đăng nhập và kiểm tra trực tiếp toàn bộ 5 màn hình thật trên `https://app.netzero2050.vn` bằng Chrome DevTools MCP (`2026-12-02`).

---

## 1. Kiến trúc Route & API Endpoints Đợt 3B

### 1.1. Route Handlers (`src/app/api/`)
| Endpoint | Method | Chức năng & Guard |
| :--- | :---: | :--- |
| `/api/auth/login` | `POST` | Xác thực Email/Password (mock mode hỗ trợ tài khoản mẫu; db mode gọi Supabase Auth GoTrue), kiểm tra `status === 1`, ký & set cookie `nz_customer_session` (`HttpOnly`, `SameSite=Lax`, `Secure` ở prod) |
| `/api/auth/register` | `POST` | Validate Zod, tạo `customer_profiles` (`status = 0`), phát OTP 6 số (`customersService.issueOtp`) |
| `/api/auth/verify-otp` | `POST` | Xác thực OTP (`activate` / `reset_password`), giới hạn 5 lần sai & TTL 10 phút |
| `/api/auth/resend-otp` | `POST` | Gửi lại OTP có rate-limit |
| `/api/auth/forgot-password` & `/api/auth/reset-password` | `POST` | Luồng quên mật khẩu + thu hồi phiên cũ (`revokeAllSessions`) |
| `/api/auth/oauth/[provider]` & `/api/auth/callback` | `GET` | Điều hướng & callback **Google + Facebook OAuth** qua Supabase Auth (GoTrue) |
| `/api/auth/logout` | `POST` | Xóa cookie `nz_customer_session` |
| `/api/dashboard` | `GET` | `requireCustomerSession()` → trả KPI năm hiện tại/năm trước, biểu đồ 12 tháng, biểu đồ theo năm/cơ sở, biểu đồ cột chồng theo cơ sở, lịch sử hoạt động phân trang (lọc theo `year`, `companyId`, `page`) |
| `/api/account/profile` | `GET`, `PATCH` | Đọc & cập nhật hồ sơ cá nhân + đổi mật khẩu (gọi `revokeAllSessions` và cấp lại cookie mới) |
| `/api/account/companies` & `/api/account/companies/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | CRUD cơ sở có kiểm tra `assertWithinCompanyQuota` & `assertCompanyPermission` |
| `/api/account/sub-users` & `/api/account/sub-users/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | CRUD tài khoản con & ma trận 5 quyền công ty (`canView`, `canAdd`, `canEdit`, `canDelete`, `canExport`), khóa bởi `assertParentCustomer` |

### 1.2. Next.js Middleware (`src/middleware.ts`)
- Bảo vệ toàn bộ route SaaS (`/`, `/pham-vi-1/*`, `/pham-vi-2/*`, `/hap-thu-tu-cay-xanh`, `/ket-qua-phat-thai`, `/tai-khoan/*`, `/tin-tuc`, `/bai-viet/*`): nếu thiếu/sai cookie `nz_customer_session` → redirect `/customer/login?next=...`.
- Cho phép truy cập tự do `/customer/*`, `/api/health`, `/api/auth/*`, `/api/master-data/summary`.

---

## 2. Đặc tả Chi tiết 5 Màn hình & Cải tiến UX so với bản cũ

### 2.1. Màn hình Đăng nhập / Đăng ký / Kích hoạt OTP / Quên mật khẩu (`/customer/*`)
- **Bố cục chuẩn đối chiếu bản gốc:** Chia 2 cột trên Desktop (Trái: thẻ form trắng sáng, Logo CIC + NetZero 2050, `"Chào mừng trở lại"`; Phải: khối Hero Banner giới thiệu NetZero 2050 + thông tin liên hệ CIC từ `siteConfig`).
- **Đủ tính năng bản gốc:**
  - Form Đăng nhập: Email/Tên đăng nhập, Mật khẩu có nút ẩn/hiện, checkbox `"Nhớ tài khoản"`, link `"Quên mật khẩu?"`, nút `"Đăng nhập"`.
  - Đăng nhập nhanh **Google** & **Facebook**, nút chuyển sang `"Đăng ký"`.
  - Form Đăng ký + màn hình nhập mã OTP 6 số + nút gửi lại mã.
  - Form Quên mật khẩu + đặt lại mật khẩu mới.
- **Lỗi UI bản gốc ĐƯỢC KHẮC PHỤC:**
  - Sửa lỗi độ tương phản kém (nhãn xanh lá trên nền kính mờ khó đọc) → dùng thẻ nền sáng chuẩn `bg-white` chữ tối rõ nét.
  - Sửa lỗi placeholder bị cắt ngang (`"Nhập email, họ tên hoặc số điện th"`).

### 2.2. Khung Workspace SaaS (`src/components/layout/saas-shell.tsx`)
- **Sidebar trái (Desktop thu gọn `w-64 ↔ w-16`, Mobile Off-Canvas Drawer):**
  - Logo NetZero 2050.
  - `DASHBOARD` (`/`)
  - Nhóm **Tính toán**: `Phạm vi 1` (mở rộng 4 mục: Nguồn cố định, Nguồn di động, Nguồn rò rỉ, Quá trình sản xuất), `Phạm vi 2` (2 mục: Phát thải gián tiếp điện, Phát thải gián tiếp hơi), `Phạm vi 3` (trạng thái sắp ra mắt), `Hấp thụ từ cây xanh`.
  - Nhóm **Phân tích khí thải**: `Kết quả phát thải`.
  - Nhóm **Tin tức**: `Danh sách tin tức`.
- **Top Bar:**
  - Nút thu gọn Sidebar, pill xanh **"Tin nhanh"** hiển thị tiêu đề tin mới nhất từ `articlesService`.
  - Chuông thông báo kèm badge số bài viết/hướng dẫn chưa đọc (`articles` trừ `customer_article_reads`).
  - Nút Hỗ trợ (liên kết hotline/email CIC từ `siteConfig`), Dropdown tài khoản (Avatar + Tên → `Hồ sơ tài khoản`, `Danh sách cơ sở`, `Quản lý tài khoản con`, `Đăng xuất`).
- **Footer:** Logo CIC + `"Sản phẩm này của Công ty cổ phần Công nghệ và Tư vấn CIC | Chính sách sử dụng và bảo mật thông tin"`.

### 2.3. Trang Dashboard Tổng quan (`/`)
- **Header:** `"BẢNG TÓM TẮT"` + Bộ chọn năm (`2026`, `2025`, `2024`...).
- **4 Thẻ KPI (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4`):**
  1. Thẻ nổi bật xanh NetZero: **Tổng lượng khí thải** (`tấn CO2e`, định dạng dấu `.` nghìn & `,` thập phân kiểu Việt Nam) + 3 thanh tỷ trọng Phạm vi 1 / 2 / 3.
  2. **Phạm vi 1** (`tấn CO2e` + `% tăng/giảm so với năm trước`).
  3. **Phạm vi 2** (`tấn CO2e` + `% tăng/giảm so với năm trước`).
  4. **Phạm vi 3** (`tấn CO2e` + `% tăng/giảm so với năm trước`).
  - *Khắc phục lỗi bản gốc:* Không còn bị cắt mép phải thẻ Phạm vi 3 trên màn hình `1280px`.
- **3 Biểu đồ (`recharts`, responsive, không đè chữ lên trục Y như bản gốc):**
  1. **Xu hướng phát thải** (biểu đồ cột 12 tháng `Tháng 1`..`Tháng 12`, có dropdown lọc `Các cơ sở`).
  2. **Phát thải theo năm của từng cơ sở** (biểu đồ cột nhóm theo năm/cơ sở).
  3. **Biểu đồ cột chồng phát thải theo năm của từng cơ sở** (stacked bar theo năm/cơ sở).
- **Khối "Hoạt động mới nhất":** Lọc theo cơ sở, phân trang 5 dòng/trang, bấm vào dòng điều hướng tới đúng trang phạm vi tương ứng.

### 2.4. Trang Hồ sơ Tài khoản (`/tai-khoan`)
- Ảnh đại diện + nút đổi ảnh, các trường: **Họ tên**, **Công ty**, **Lĩnh vực**, **Địa chỉ**, **Email**, **Số điện thoại**, và khu vực **Đổi mật khẩu** tách gọn (mật khẩu mới + xác nhận mật khẩu mới).
- *Khắc phục lỗi bản gốc:* 100% tiếng Việt đồng nhất (bỏ `"EDIT PROFILE"`, `"Upload New Photo"`, `"Password"`), nút `"Lưu thay đổi"` nằm gọn trong thẻ, tuyệt đối không đè lên Footer.

### 2.5. Trang Danh sách Cơ sở (`/tai-khoan/danh-sach-cong-ty`)
- Hiển thị pill hạn mức cơ sở (`Đang sử dụng X / Y cơ sở` từ `company_quota`).
- Form thêm/sửa cơ sở: **Tên cơ sở \***, **Lĩnh vực hoạt động**, **Địa chỉ \***, **Email \***, **Số điện thoại**, **Mã số thuế**.
- Bảng thống kê cơ sở (Desktop không cuộn ngang; Mobile `< 1024px` chuyển thẻ xếp tầng): cột Tên cơ sở, Lĩnh vực, Địa chỉ, SĐT, Email, Thao tác (`Sửa` + `Xóa` mở **Modal Xác nhận chuẩn**, cấm `window.confirm`).

### 2.6. Trang Quản lý Tài khoản con (`/tai-khoan/danh-sach-user`)
- Chỉ tài khoản cha truy cập được (tài khoản con thấy thông báo phân quyền rõ ràng + bị chặn 403 ở API).
- Form thêm/sửa tài khoản con: **Họ và tên \***, **Số điện thoại \***, **Email \***, **Mật khẩu \***, **Chọn cơ sở \***, **Phân quyền** (`Xem` mặc định + 4 checkbox **Thêm**, **Sửa**, **Xoá**, **Export**), **Trạng thái** (`Kích hoạt` / `Không kích hoạt`).
- Bảng danh sách tài khoản con (Desktop không cuộn ngang; Mobile thẻ xếp tầng) + Modal Xác nhận xóa + Floating Toast thông báo.

---

## 3. UI Shared Primitives cần bổ sung ở Đợt 3B (`src/components/ui/`)
- `confirm-dialog.tsx`: Modal xác nhận chuẩn (`danger` / `warning` / `info`, phím `Escape`, khóa cuộn body, trạng thái `isLoading`) — thay thế tuyệt đối `window.confirm`.
- `toast-banner.tsx`: Floating Toast góc dưới phải tự mờ dần sau `3.2s` / `5s`, pause on hover.
- Thêm 1 thư viện biểu đồ nhẹ: **`recharts`** (hỏi/xác nhận hoặc ghi rõ trong spec này để phục vụ 3 biểu đồ Dashboard).

---

## 4. Kế hoạch Kiểm thử Bắt buộc (DoD Đợt 3B)
1. **Unit & API Integration Tests (`tests/unit/`):**
   - Test đầy đủ các Route Handler `/api/auth/*`, `/api/dashboard`, `/api/account/profile`, `/api/account/companies`, `/api/account/sub-users` (bao gồm 401 chưa đăng nhập, 403 vượt quota, 403 tài khoản con, 200 luồng chuẩn).
2. **`npm run ci:gate` & `npm run build`:** PASS 100% (0 lỗi TS, 0 cảnh báo ESLint, 0 file `> 500` dòng, 0 hex cứng, 0 `window.confirm`).
3. **Kiểm thử Thực tế & So sánh Giao diện bằng Chrome DevTools MCP:**
   - Mở trực tiếp `http://127.0.0.1:3000`: test đăng nhập → Dashboard (đổi năm, lọc cơ sở, phân trang Hoạt động mới nhất) → Hồ sơ → Tạo/Sửa/Xóa Cơ sở (test cả Modal xác nhận & Toast) → Tạo/Sửa/Xóa Tài khoản con & phân 5 quyền → Đăng xuất.
   - Chụp ảnh Desktop (`1280×800`) & Mobile (`390×844`) cho cả 5 màn hình, đối chiếu trực tiếp với bản gốc `https://app.netzero2050.vn`, xác minh **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`**.
