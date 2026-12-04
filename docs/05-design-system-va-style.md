# Hệ Thống Thiết Kế & Chuẩn Giao Diện (`docs/05-design-system-va-style.md`)

> Tài liệu chuẩn hóa Typography, Bảng màu (Design Tokens), Nền Background, Icon, Bố cục và Bảng dữ liệu bám sát 1:1 hệ thống gốc `https://app.netzero2050.vn` cho cả **Phân hệ Khách hàng Doanh nghiệp (SaaS)** và **Phân hệ Quản trị Hệ thống (Admin CMS)**.
>
> **Nguyên tắc kiến trúc (`AQ-04`):** Tuyệt đối không viết mã hex cứng (`bg-[#...]`, `text-[#...]`) trong file `.tsx`; mọi mã màu phải khai báo thành token ngữ nghĩa trong `tailwind.config.ts` hoặc lớp chuẩn trong `src/app/globals.css`.

---

## 1. Typography (Font chữ & Cỡ chữ chuẩn)

- **Font hệ thống:** **`Inter`** (`next/font/google`, subsets `latin`, `vietnamese`, weights `400, 500, 600, 700, 800`, biến CSS `--font-inter`) tại `src/app/layout.tsx` & `tailwind.config.ts`.
- **Nguyên tắc kích thước dễ đọc (khớp bản gốc):**
  - **Khách hàng SaaS:**
    - Sidebar cấp 1 & mục con: **`14px`** (`text-body-sub`), không thu nhỏ xuống `12px`.
    - Topbar (`Tin nhanh`, tên tài khoản, dropdown), Footer: **`14px`** (`text-body-sub`).
    - KPI Tổng & Scope: Tiêu đề `16px`/`14px`, số liệu lớn `24px–32px` (`text-2xl sm:text-3xl font-black`).
    - Nút Excel (`Tải file mẫu`, `Import Excel`), nút Xuất Word/Excel, nhãn Form, tiêu đề bảng: **`14px–16px`** (`text-sm` / `text-base`).
  - **Quản trị Admin (`/admin/*`):**
    - Menu Sidebar cấp 1 (đồng đều cả 2 nhóm): **`14px`** (`text-sm`); menu con: **`13px`** (`text-caption-pill`).
    - Bảng dữ liệu (`.admin-workspace table`): Header, ô dữ liệu, ô tìm kiếm, `<select>` và nút hành động (`Thêm mới`, `Sửa`, `Xóa`) đều dùng **`14px`** (`text-sm`).
    - Trang `/admin/login`: Tiêu đề `Đăng nhập` cỡ **`24px–28px`**, input & nút **`14px`**.

---

## 2. Bảng Màu (Design Tokens trong `tailwind.config.ts`)

### A. Phân hệ Khách hàng Doanh nghiệp (SaaS)
| Token | Mã màu | Công dụng |
|---|---|---|
| `brand.primary` | `#059669` | Màu thương hiệu chính, liên kết active |
| `brand.lime` | `#5FB13A` | Màu chữ tiêu đề bảng tính phát thải (`#F3F4F6` nền xám nhạt) & cuối dải gradient |
| `.nz-btn-green` / `.nz-card-total` | `linear-gradient(90deg/135deg, #079E7A → #5FB13A)` | Nút CTA chính & thẻ Tổng lượng khí thải |
| `scope.one` / `scope.two` / `scope.three` | `#059669` / `#0284C7` / **`#FF2222`** | Màu nhấn Phạm vi 1, 2 và **Phạm vi 3 (đỏ chuẩn gốc)** |
| `scope.absorption` | **`#198754`** | Dòng cuối `"HẤP THỤ TỪ CÂY XANH"` chữ trắng trên `/ket-qua-phat-thai` |

### B. Phân hệ Quản trị Admin (`/admin/login` & `/admin/*`)
| Token | Mã màu | Công dụng |
|---|---|---|
| `admin.green` / `admin.green-dark` | **`#5CB246` / `#57B447`** | Header bảng Admin, nút Thêm mới, vạch dọc active Sidebar (`border-r-4`), thanh 4 nút chân Sidebar, pill vai trò `Quản trị` |
| `admin.topbar` / `admin.divider` | **`#EDEDED` / `#D9DEE4`** | Nền Topbar & viền phân cách chuẩn Gentelella |
| `admin.bg` / `admin.border` | **`#F7F7F7` / `#E6E9ED`** | Nền vùng nội dung chính & khung hộp trắng `.x_panel` |
| `admin.info` / `admin.primary` | **`#5BC0DE` / `#337AB7`** | Nút `Sửa` / `Cập nhật` (hover xanh dương đậm) |
| `admin.danger` | **`#D9534F`** | Nút `Xóa` & cảnh báo nguy hiểm |
| `admin.login-bg` | **`#121726`** | Nền xanh navy tối toàn màn hình `/admin/login` |
| `admin.login-title` | **`#4DB3A5`** | Tiêu đề `"Đăng nhập"` trong hộp trắng `/admin/login` |
| `admin.login-input` | **`#DDE3EC`** | Nền ô nhập liệu vuông `/admin/login` |
| `admin.login-footer` | **`#1F2937`** | Dải chân hộp `"WELCOME TO LOGIN ADMIN"` |

---

## 3. Ảnh Background, Watermark & Bộ Tài Nguyên (`public/images/`)

| Tệp ảnh | Phạm vi sử dụng |
|---|---|
| `background-dashboard.png` (`.nz-bg-dashboard`) | Nền mờ phủ nhẹ toàn vùng nội dung cho **Dashboard (`/`), cả 7 trang tính phát thải VÀ `/ket-qua-phat-thai`** (tự ẩn khi bật Dark Mode) |
| `union.png` | Watermark đám mây trên thẻ Tổng lượng khí thải (Dashboard & 7 màn hình tính toán) |
| `facebook-img.png`, `zalo-img.png`, `youtube-img.png`, `linkedin-img.png` | Cụm **4 icon nổi mạng xã hội** góc phải SaaS (có nút `+` thu gọn trên Mobile) |
| `user.png` | Avatar tròn xám mặc định ở đầu Sidebar (`Welcome, <username>`) và Topbar Admin |
| `banner_1751862532.png` | Ảnh nền kính mờ mặc định trang `/customer/login` (tự động ghi đè nếu Admin bật Banner) |

---

## 4. Chuẩn Bố Cục, Icon & Bảng Dữ Liệu

1. **Sidebar Admin (`src/components/admin/admin-nav.ts` & `admin-shell.tsx`):**
   - Tách đúng **2 nhóm** như bản gốc: **`THÔNG TIN CHUNG`** (Tổng quan, 6 danh mục GHG, Quản lý phạm vi, Quản lý khách hàng, Quản lý website gồm 7 mục con) và **`THÔNG TIN WEBSITE`** (`Quản lý người dùng`, `Cài đặt`).
   - Icon đồng bộ gốc: `Table2` (7 mục danh mục & phạm vi), `User` (Khách hàng), `Monitor` (Website), `Users` (Người dùng), `Settings` (Cài đặt), `LayoutDashboard` (Tổng quan).
   - Mục đang chọn đánh dấu bằng **vạch dọc xanh lá bên phải** (`border-r-4 border-admin-green bg-admin-bg`).
   - Thanh 4 nút dưới chân Sidebar nền `#57B447` (`Settings`, `Maximize2`, `ExternalLink`, `Power`) và Footer trắng góc phải **`Net Zero - Admin Dashboard`**.
2. **Bảng dữ liệu (`.admin-workspace table` & `.saas-table-bordered`):**
   - Toàn bộ bảng trong Admin và bảng tổng hợp Kết quả phát thải đều kẻ **đủ đường viền ô dọc & ngang** (`border`), sọc dòng xen kẽ nhẹ (`#F7F7F7`), không bị vỡ/tràn ngang trên Mobile (`overflowX: false`).
3. **Dark Mode SaaS (`html.dark-theme` trong `src/app/globals.css`):**
   - Đảm bảo tương phản cao chữ trắng/sáng trên nền tối `slate-900`/`slate-800` cho Header, Sidebar, Footer, Card, Input, nút hover và toàn bộ dropdown Thông báo/Hỗ trợ.
