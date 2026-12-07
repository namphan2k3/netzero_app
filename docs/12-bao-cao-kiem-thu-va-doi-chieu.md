# Báo Cáo Kiểm Thử Toàn Hệ Thống & Đối Chiếu 1:1 Bản Cũ (`docs/12-bao-cao-kiem-thu-va-doi-chieu.md`)

> Tài liệu tổng hợp toàn bộ kết quả kiểm thử tự động (`Vitest` / `ci:gate`), kiểm thử trực tiếp trên trình duyệt (Desktop `1440×900`, `1280×800` & Mobile `390×844`) và đối chiếu 1:1 giữa hệ thống cũ (`https://app.netzero2050.vn` – Laravel 9 + MySQL) với hệ thống mới (`Next.js 14 App Router + Supabase PostgreSQL schema cic_netzero`).
>
> **Cập nhật lần cuối:** `2026-12-04`

---

## 1. Tổng Quan Quality Gate & Kiểm Thử Tự Động (`npm run ci:gate`)

| Hạng mục kiểm tra | Công cụ / Script | Kết quả | Chi tiết |
|---|---|---|---|
| Quét rò rỉ Secret / PII | `npm run security:secrets` | **PASS** | Quét `408` tệp, `0` rò rỉ secret/credential |
| Kiểm tra lỗ hổng thư viện | `npm run security:audit` | **PASS** | `0` lỗ hổng chưa xử lý |
| Kiểm tra kiểu tĩnh TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** | `0` lỗi TypeScript (`strict: true`) |
| Kiểm tra chuẩn mã nguồn ESLint | `npm run lint` (`--max-warnings=0`) | **PASS** | `0` lỗi, `0` cảnh báo |
| Kiểm thử đơn vị & tích hợp | `npm test` (`vitest run`) | **PASS** | **`19/19` bộ test · `84/84` test cases PASS** |
| Khóa kiến trúc `AQ-01..AQ-09` | `tests/unit/architecture-quality.test.ts` | **PASS** | Mọi tệp `src/**` đều `<= 500` dòng, `0` `any`, `0` hex cứng trong Tailwind, `0` font `<12px`, `0` `window.confirm/alert`, đủ chuẩn 5 file cho 7 domain modules |
| Kiểm tra dữ liệu Seed | `npm run db:seed:check` | **PASS** | `3/3` test kiểm tra toàn vẹn dữ liệu seed |
| Smoke Test tệp cốt lõi | `npm run test:smoke` | **PASS** | `161/161` tệp cốt lõi Phase 0–5C tồn tại |
| Biên dịch Production | `npm run build` | **PASS** | `78` routes + Edge Middleware `27.1 kB` |

### Danh sách 19 bộ test tự động (`tests/unit/`)
1. `architecture-quality.test.ts` (9 tests) – Khóa kiến trúc `AQ-01..AQ-09`
2. `auth-and-tenant-guard.test.ts` (4 tests) – Xác thực, thu hồi phiên, cô lập đa tenant
3. `db.audit.test.ts` (3 tests) – Trigger ghi `audit_logs`
4. `db.rls.test.ts` (2 tests) – Kiểm tra phân quyền RLS `cic_netzero`
5. `db.schema.test.ts` (4 tests) – Đối chiếu bảng/cột schema `cic_netzero`
6. `env-and-logger.test.ts` (6 tests) – Biến môi trường & structured logger masking
7. `features-services.test.ts` (4 tests) – Nghiệp vụ Companies, Emissions, Bulk Soft Delete
8. `ghg-engine/engines.unit.test.ts` (5 tests) – Công thức tính GHG lõi
9. `ghg-engine/parity.test.ts` – Đối chiếu 11 nhánh công thức với kết quả PHP/Laravel cũ
10. `health-route.test.ts` (1 test) – Endpoint `/api/health`
11. `phase3b-apis.test.ts` – API Khách hàng, Cơ sở, Tài khoản con, Hồ sơ
12. `phase3c-apis.test.ts` – API 7 màn hình tính phát thải & Kết quả
13. `phase4a-spreadsheets.test.ts` – 11 file mẫu Excel & Import Excel
14. `phase4b-reports.test.ts` – Xuất báo cáo Word `.docx`, Excel chi tiết & chống Formula Injection
15. `phase5a-admin-catalogs.test.ts` – Admin Auth tách biệt, RBAC & CRUD 10 danh mục GHG
16. `phase5b-admin-cms.test.ts` – RBAC 3 vai trò, chống tự hạ quyền `400`, chặn SVG XSS, CMS, `/sitemap.xml`, `export_enabled = false -> 403`
17. `phase5c-deploy-readiness.test.ts` (7 tests) – Cô lập hạ tầng VM Viettel (`3011`, `9997`, `cic_netzero_auth`)
18. `phase5-admin-parity.test.ts` (4 tests) – Quên MK Admin, mật khẩu + tự tạo công ty + xóa lan Khách hàng, `leakages` filter + `B₀`/`MCF`, `factors` `process_id`, `scopes` RichText+MediaPicker, Redirect 301/308 & trang tĩnh CMS
19. `seed.test.ts` (3 tests) – Toàn vẹn dữ liệu seed từ MySQL dump cũ

---

## 2. Kết Quả Kiểm Thử Trực Tiếp — Phân Hệ Khách Hàng Doanh Nghiệp (SaaS)

| # | Phân hệ / Màn hình | Chức năng & Nút đã thử trực tiếp | Đối chiếu Web cũ (`app.netzero2050.vn`) | Trạng thái |
|---|---|---|---|---|
| 1 | **Đăng nhập / Đăng ký / Quên MK** (`/customer/login`, `register`, `forget-password`, `active`) | Đăng nhập email/username, hiện/ẩn MK, nhớ tài khoản, liên kết `cic.com.vn` → `https://www.cic.com.vn`, liên kết Điều khoản & Chính sách trên trang Đăng ký, bỏ hộp điền nhanh mock | Khớp 1:1 giao diện nền kính mờ & thông tin công ty đọc động từ `/admin/info` | **PASS** |
| 2 | **Topbar, Sidebar, Footer & Dark Mode** | Chuyển đổi Dark Mode / Light Mode (kiểm tra tương phản Header, Icon, tiêu đề `BẢNG TÓM TẮT`), thanh Tin nhanh ưu tiên bài bật Slide, chuông thông báo, menu Hỗ trợ, link Footer Chính sách → `/bai-viet/chinh-sach-su-dung-va-bao-mat-thong-tin-tren-website` | Khớp 1:1, khắc phục triệt để lỗi tương phản Dark Mode & link Footer | **PASS** |
| 3 | **Bảng tổng quan Dashboard** (`/`) | Chuyển năm báo cáo `2026 ↔ 2024`, chuyển Cơ sở/Nhà máy, đối chiếu tổng phát thải biểu đồ tháng/năm | Khớp 1:1 | **PASS** |
| 4 | **Hồ sơ tài khoản** (`/tai-khoan`) | Cập nhật thông tin hồ sơ, validation mật khẩu ngắn `< 6` ký tự hiển thị toast lỗi tiếng Việt rõ ràng | Khớp 1:1 + UX validation tốt hơn | **PASS** |
| 5 | **Quản lý Công ty & Tài khoản con** (`/tai-khoan/danh-sach-cong-ty`, `danh-sach-user`) | Tạo → Sửa → Phân quyền 5 quyền → Xóa cơ sở và tài khoản con | Khớp 1:1 | **PASS** |
| 6 | **7 Màn hình Tính Phát Thải & 11 Nhánh Công Thức** | Test trực tiếp CRUD trên `cic_netzero`: Cố định (`10 → 32.013,07`, sửa `12 → 38.415,684`), Di động, Rò rỉ (MCL, PCCC `0,025`, XLNT), Quá trình SX (Xi măng, Thép hỗ trợ số thập phân dấu phẩy `"10,5"`, Than `1,876`), Điện (`0,659`), Hơi, Cây xanh (`1,015`). Reset checkbox khi đổi lọc/năm | **Khớp 100% số lẻ 3 chữ số thập phân** với bản cũ | **PASS** |
| 7 | **11 Template Excel & Import Excel** | Tải đủ 11 file mẫu `.xlsx`, kiểm tra hộp thoại Import giữ nguyên thông báo lỗi khi tải tệp sai định dạng (không bị reset trắng) | Đúng cấu trúc mẫu từng nhánh | **PASS** |
| 8 | **Kết quả phát thải & Xuất Báo Cáo** (`/ket-qua-phat-thai`) | Đối chiếu doanh nghiệp mẫu #368: Tổng phát thải **`1.539.807,53 tấn CO₂e`** (Phạm vi 1: **`340.526,77`**, Phạm vi 2: **`1.199.280,76`**). Xuất báo cáo Word `.docx` (`70.922 bytes`, đọc căn cứ pháp lý & footer từ `/admin/info`), Excel chi tiết `.xlsx` (`13.094 bytes`). Kiểm tra khóa `403` khi Admin tắt `export_enabled` | **Khớp tuyệt đối đến 0,01 tấn CO₂e** | **PASS** |
| 9 | **Tin tức & Bài viết** (`/tin-tuc`, `/bai-viet/[slug]`) | Bài gắn External Link mở đúng trang nguồn (`target="_blank"`), trang chi tiết hiện tóm tắt + nút `"Đọc bài viết đầy đủ tại trang nguồn"` (không trắng trang), `generateMetadata` ưu tiên `seo_title`/`seo_description` | Khớp 1:1 + tốt hơn ở SEO meta | **PASS** |

---

## 3. Kết Quả Kiểm Thử Trực Tiếp — Phân Hệ Quản Trị Hệ Thống (`/admin`)

| # | Mục Quản trị | Chức năng, Nút & Tác dụng đã test thực tế | So sánh với Web cũ | Trạng thái |
|---|---|---|---|---|
| 1 | **Đăng nhập, Quên MK & Đăng xuất** (`/admin/login`) | Gỡ badge thừa; bấm `"Quên mật khẩu?"` gửi yêu cầu `/api/admin/auth/forgot-password` hiện thông báo thành công; đăng nhập tách biệt phiên (`nz_admin_session`); menu góc phải tự đóng khi click ngoài; bấm `"Đăng xuất"` quay về `/admin/login` và truy cập lại `/admin` bị chặn | Đủ 1:1 (gồm Quên MK Admin), bảo mật phiên tốt hơn | **PASS** |
| 2 | **Phân quyền 3 Vai trò (RBAC Server Page + API)** | Kiểm thử live tạo & đăng nhập đủ 3 vai trò: `admin` (toàn quyền), `staff` (vào `dashboards`/`customers` OK, vào trực tiếp `/admin/users` & `/admin/sitemaps` bị chặn ngay `403`), `user` (vào `news` OK, vào trực tiếp `/admin/customers` & `/admin/info` bị chặn ngay `403`) | Chặt chẽ hơn bản cũ ở cả Server Page lẫn API | **PASS** |
| 3 | **Tổng quan** (`/admin/dashboards`) | 4 thẻ KPI, thống kê 10 danh mục GHG, bảng Audit Logs gần nhất | **Tốt hơn bản cũ** (bản cũ lỗi 500 chết hoàn toàn) | **PASS** |
| 4 | **10 Danh mục Hệ số GHG** (`/admin/fueles`, `gases`, `annuals`, `emissions`, `factors`, `leakages`, `processes`, `steels`, `green_trees`, `scopes`) | - `emissions`: Cây **3 cấp** cho `Xử lý nước thải` + nút **`+ Loại NT`** trên cả Desktop & Mobile + `Hệ số RR` → `/admin/leakages?emissionId=...`; ẩn nút ở `Bình chữa cháy` & `Sản xuất xi măng`; `Sản xuất thép`/`Khai thác than` trỏ đúng `/admin/factors?emissionId=...`<br>- `leakages`: Có bộ lọc `Nguồn phát thải rò rỉ` (`?emissionId=`) và 2 cột `B₀ (XLNT)` / `MCF (XLNT)`<br>- `factors`: Có cột `Quá trình SX` (`process_id`)<br>- `scopes?id=1\|2\|3\|12`: Active đúng menu con; modal dùng `AdminRichTextEditor` cho Giới thiệu/Lưu ý, `MediaPickerModal` cho Ảnh nền, có `scope_type` & `emission_legacy_id`<br>- `annuals`, `gases`, `steels`, `green_trees`, `fueles`, `processes`: CRUD & phân trang hoạt động đầy đủ | Khớp 1:1 bản cũ, khắc phục lỗi 500 `/admin/factors` | **PASS** |
| 5 | **Khách hàng, Cơ sở & Tài khoản con** (`/admin/customers`, `companies`, `customer_childs`) | - Modal KH có đủ `Lĩnh vực hoạt động`, `Mật khẩu đăng nhập`, tự tạo Công ty mặc định, duyệt trạng thái `0 → 1` gửi mail kích hoạt, xóa KH cha xóa mềm lan sang Công ty & User con, tải Excel 9 cột (`9.029 bytes`), `<select>` đổi trạng thái trực tiếp trên Mobile<br>- Modal Tài khoản con có `Mật khẩu`, `Địa chỉ`, ma trận 5 quyền trên đa cơ sở | Khớp 1:1 + ma trận đa cơ sở mạnh hơn bản cũ | **PASS** |
| 6 | **Người dùng quản trị** (`/admin/users`) | Tạo/sửa tài khoản kèm `Mật khẩu` (đồng bộ Supabase Auth) & `Giới thiệu`, khóa nút tự xóa/tự hạ quyền chính mình (`400 SELF_DEMOTION_FORBIDDEN`), tự thu hồi phiên khi đổi role/khóa | Khớp 1:1 + chống tự khóa an toàn hơn | **PASS** |
| 7 | **Banner & Thư viện Media** (`/admin/banners`, `MediaPickerModal`) | Upload/chọn/xóa ảnh, có trường `Alt` và `Tiêu đề ảnh (Meta)`, banner hoạt động nối trực tiếp nền `/customer/login` | **Tốt hơn bản cũ** (có Media Library trung tâm) | **PASS** |
| 8 | **Tin tức, Hướng dẫn, Chính sách** (`/admin/news`, `guides`, `terms`) | CRUD đầy đủ, `AdminRichTextEditor` (lưu/khôi phục vùng chọn khi chèn Link & Ảnh), trường `Alt SEO` & `External Link`, nút bật/tắt `Hiển thị slide` nối trực tiếp lên Topbar SaaS | Khớp 1:1 | **PASS** |
| 9 | **Trang tĩnh SEO & Chuyển hướng 301/308** (`/admin/pages`, `/admin/redirects`, `/[...slug]`) | - Test live tạo redirect `/qa-live-redirect-test → /customer/login` và truy cập thực tế → **chuyển hướng thật về `/customer/login`**<br>- Test live tạo trang tĩnh `trang-qa-full` có nội dung RichText + SEO Title + Meta Description → truy cập `/trang-qa-full` trả **HTTP 200**, đúng `<title>` SEO và nội dung HTML | Khớp 1:1 tác dụng thực tế trên site công khai | **PASS** |
| 10 | **Sitemap XML & Cài đặt Website** (`/admin/sitemaps`, `/sitemap.xml`, `/admin/info`) | `/sitemap.xml` sinh động HTTP 200; `/admin/info` có đủ 5 ô Logo (`Logo Trang chủ`, `Favicon`, `Logo CIC`, `Logo NetZero App`, `Logo Footer`), `LinkedIn`, `Zalo`, `Email nhận thông báo đăng ký mới (mail_setup)` nối vào luồng đăng ký, thông tin công ty/logo/social nối ra Footer & Login, 3 trường xuất báo cáo nối vào file Word `.docx` | Khớp 1:1 + sửa lỗi 500 `/sitemap.xml` bản cũ | **PASS** |
| 11 | **Responsive & Kỹ thuật Frontend** | Kiểm tra Desktop (`1440×900`, `1280×800`) và Mobile (`390×844`): **`overflowX: false`**, **`0` lỗi Console**, **`0` lỗi HTTP 4xx/5xx bất thường** | Khắc phục hoàn toàn 6 lỗi Console JS & tràn bảng bản cũ | **PASS** |

---

## 4. Tổng Hợp Các Đợt Khắc Phục Lỗi Đã Thực Hiện

1. **Đợt Hậu kiểm 4 Subagents (Commit `e345192`) — 15 lỗi:** Excel Import dialog reset state, đổi mật khẩu Admin sai ID, Dark Mode tương phản, link Chính sách/Điều khoản, External Link & Slide Topbar, `export_enabled = false`, thập phân dấu phẩy Thép, lưu vùng chọn RichTextEditor, validation mật khẩu `/tai-khoan`, Sidebar active `/admin/scopes?id=`, đồng bộ `useSearchParams`, reset checkbox bảng phát thải, đủ nút Mobile Admin, bổ sung LinkedIn/Zalo/Địa chỉ/`required`.
2. **Đợt Tinh gọn Giao diện Đăng nhập (Commit `ef54d9d`) — 2 hạng mục:** Gỡ badge `"Cổng Quản trị Hệ thống (Admin CMS)"` trên `/admin/login` và gỡ hộp gợi ý điền nhanh tài khoản mock trên `/customer/login`.
3. **Đợt Vá Sâu 10 Khoảng Trống Nghiệp Vụ Admin (Commit `8e02672`) — 10 hạng mục:** Mật khẩu & đồng bộ Supabase Auth cho Admin/KH/User con, Quên mật khẩu Admin, RBAC Server Page cho 3 vai trò, cây 3 cấp XLNT + nút `+ Loại NT` Desktop/Mobile & sửa link hệ số tại `/admin/emissions`, bộ lọc + cột `B₀`/`MCF` tại `leakages` & cột `Quá trình SX` tại `factors`, nâng cấp `AdminRichTextEditor` + `MediaPickerModal` tại `scopes`, tự tạo công ty mặc định/gửi mail kích hoạt/xóa lan ở `customers`, nối tác dụng thật cho `redirects` (`301/308`), `pages` (RichText + `/[...slug]`), `banners`, `info`/`mail_setup`, và ưu tiên `seo_title`/`seo_description` ở `/bai-viet/[slug]`.
4. **Đợt Kiểm Thử Tương Tác E2E Sâu Toàn Hệ Thống (`2026-12-04`) — 10 lỗi thực tế đã vá & xác minh trực tiếp:**
   - **Bảo mật mật khẩu Admin (`admin-users/service.ts`):** Chặn mật khẩu sai (`401`) trong cả chế độ `DATA_SOURCE=mock` (trước đó chỉ kiểm tra ở `db`), kèm unit test xác nhận.
   - **Lọc đệ quy `emissionId` cho XLNT cấp 3 → cấp 4 (`admin-catalogs/service.ts`):** Bấm `Hệ số RR` trên `Nước thải sản xuất` tại `/admin/emissions` giờ trả đủ **4 dòng** hệ số rò rỉ cấp 4 kèm cột `B₀`/`MCF`, đồng thời phân biệt nhãn dropdown trùng tên theo nhóm cha.
   - **Toán học & Validation PCCC (`leak-pccc.ts`):** Chặn nhập `Tổng số lượng bình < Số bình đã dùng` (trả `400` + thông báo tiếng Việt, ngăn phát sinh số rò rỉ âm).
   - **Loại bỏ trùng lặp Môi chất lạnh (`emissions/workspace.ts`):** `HFC-32 (R-32)` và `HFC-41 (R-41)` chỉ xuất hiện đúng 1 lần.
   - **Vị trí ToastBanner (`toast-banner.tsx`):** Đưa lên góc trên phải (`top-20 right-6`) để không bao giờ che nút `Sửa`/`Xóa` dòng đầu của bảng.
   - **Footer & Liên kết LinkedIn (`saas-footer.tsx`, `auth-split-shell.tsx`, `public-site-settings.ts`):** Hết trùng cụm `"Sản phẩm này của"` và chặn dùng nhầm link Twitter cho nút LinkedIn.
   - **Dark Mode Topbar Dropdowns (`globals.css`):** Khắc phục triệt để tương phản nền tối/chữ sáng cho dropdown Thông báo, dropdown Hỗ trợ và nút hover trên Header.
   - **`AdminRichTextEditor` & Mobile Admin (`admin-rich-text-editor.tsx`, `admin-articles-view.tsx`, `admin-customers-table.tsx`):** Gỡ chữ lặp `H2 H2`/`H3 H3`, đổi input Link sang `type="text"` tránh xung đột validation form, thêm nút bật/tắt `Slide` & `Trạng thái` trên Mobile `/admin/news`, cắt gọn email dài có `title` tooltip ở `/admin/customers`.
   - **Tìm kiếm Tin tức (`/tin-tuc`) & Sitemap Host/Port (`/sitemap.xml`):** Thêm ô `"Tìm kiếm tin tức..."` lọc trực tiếp theo tiêu đề/tóm tắt; `/sitemap.xml` tự nhận đúng host/port đang chạy (`localhost:3010`) thay vì cứng `:3000`.
5. **Đợt Căn Chỉnh Giao Diện 1:1 Sát Bản Gốc & Đối Chiếu Trực Tiếp Bằng Chrome DevTools MCP (`2026-12-04`):**
   - **Tài nguyên & Font:** Copy `zalo-img.png`, `union.png`, `user.png`; chuyển sang font **`Inter`** (`14px–16px` rõ nét); định nghĩa đầy đủ token màu gốc trong `tailwind.config.ts` & xuất bản `docs/05-design-system-va-style.md`.
   - **Khách hàng SaaS (đối chiếu MCP trên `/`, `/ket-qua-phat-thai`, `/pham-vi-1/nguon-co-dinh`):** Hiện đủ nền mờ `background-dashboard.png`, watermark `union.png`, cụm 4 icon nổi gồm **Zalo**, Scope 3 đỏ `#FF2222`, bảng Kết quả kẻ đủ ô dọc–ngang + dòng `"HẤP THỤ TỪ CÂY XANH"` nền `#198754` chữ trắng, tiêu đề bảng tính toán chữ xanh lá `#5FB13A`.
   - **Quản trị Admin (đối chiếu MCP trực tiếp với `app.netzero2050.vn/login`, `master.blade.php` & ảnh chụp `/admin/users`):** Khớp 1:1 `/admin/login` nền tối `#121726` + logo xanh `logo-app-green.png`; gỡ `Tổng quan` khỏi Sidebar (mở đầu từ `Quản lý nhiên liệu`, điều hướng mặc định `/admin/banners`); đưa logo xanh lên đỉnh Sidebar phía trên `Welcome, <username>` + `user.png`; giữ Topbar `#EDEDED` sạch chỉ còn dropdown user bên phải (`Truy cập trang web`, `Đổi mật khẩu`, `Đăng xuất`); chuẩn hóa thanh 4 nút chân Sidebar (`Settings`, `Maximize2`, `EyeOff`, `Power` màu `#172D44`, hover `#4A5F78`); chuẩn hóa bố cục `/admin/users` (`Show [15] entries` + `Search:` + 7 cột căn giữa + nút `Cập nhật`/`Xóa` xếp dọc + phân trang `Previous | 1 | Next`) và chân trang `Net Zero - Admin Dashboard`.
6. **Đợt Đại Đối Chiếu & Đồng Bộ 1:1 Toàn Bộ Form, Nút Xóa Có Điều Kiện, Trang `/create` & `/[id]/edit`, Xuất PDF & Sitemap Thủ Công (`2026-12-04`):**
   - **Kiểm tra chéo 100% `.blade.php` + Controller gốc vs Next.js** bằng 4 subagent song song và đồng bộ toàn diện 4 đợt:
     - **Trang `/create` & `/[id]/edit` riêng:** Tách đủ toàn bộ form Admin (`[resource]`, `banners`, `news`, `guides`, `terms`, `pages`, `redirects`, `users`, `customers`, `companies`, `customer_childs`, `info/edit`) và Customer (`/tai-khoan/cap-nhat-cong-ty`, `/tai-khoan/cap-nhat-user`).
     - **Khóa quyền & nút có điều kiện 1:1:** Ẩn `Thêm`/`Xóa` tại `/admin/scopes`; ẩn `Thêm giai đoạn` (>=4) & `Xóa` dòng con tại `/admin/steels` (`Bậc HSPT *`); ẩn `Xóa` dòng `is_default` tại `gases`/`emissions`; ẩn cụm nút tại `Bình chữa cháy CO₂`; bấm `Hệ số RR` ở `Môi chất lạnh` vào thẳng `/admin/leakages/[id]/edit`; thêm modal đổi mật khẩu inline trên Topbar Admin.
     - **Xuất PDF & Sitemap thủ công:** `/ket-qua-phat-thai` xuất file **`.pdf`** (`200 application/pdf`, `cic.pdf`, font `DejaVuSans` đủ dấu tiếng Việt); `/admin/sitemaps` tải lên/xóa file `.xml` thủ công, không còn text kỹ thuật.
     - **Khách hàng SaaS 1:1:** Khôi phục `Hệ số GWP` ở Thép & Than; sửa `Lá kim`, `Tuổi cây` số & gỡ checkbox/Xóa đã chọn ở Cây xanh; gộp 1 `Loại nhiên liệu` dùng chung & gỡ mặc định `"85"` ở Hơi; giải mã toàn bộ HTML entities tiếng Việt trên Scopes/Results (`decodeHtmlToText`); chuẩn hóa `resolvePublicAssetUrl` sạch 100% ảnh preview Admin.
   - **Kiểm thử live sau build (`http://localhost:3010`):** **14/14 Admin PASS + 11/11 Customer PASS**, `0` lỗi Console, `0` lỗi ảnh 404, `npm run ci:gate` **PASS 100%** (19/19 suites / 84/84 tests / 161/161 smoke test).

---

## 5. Ghi Chú Các Điểm Khác Biệt Có Chủ Đích & Code Chết Bản Cũ

- **Khác biệt giao diện Admin có chủ đích:** Bản cũ dùng template Bootstrap 3 (Metronic 4 + Gentelella cũ) hay vỡ bảng trên màn hình nhỏ và phát sinh 6 lỗi Console JS. Bản mới giữ nguyên 1:1 cấu trúc cây menu, danh mục và nghiệp vụ nhưng chuẩn hóa bằng Tailwind responsive (0 lỗi Console, 0 cuộn ngang Mobile).
- **8 Controller thừa (code chết) của bản Laravel cũ không cần migrate:** `ContactsController`, `IntroducesController`, `HomesController`, `FixedSourcesController`, `ExcelsController`, `CategoriesController`, `CtasController`, `ReasonsController` (đã xác minh không có route trong `routes/web.php` và không gắn trong sidebar bản cũ).
- **Email SMTP thật:** Hệ thống đang để `MAIL_MODE=mock` an toàn ở môi trường dev/staging do mật khẩu ứng dụng Gmail cũ đã hết hạn (`535 BadCredentials`). Khi CIC cấp tài khoản SMTP mới trên Production Viettel, chỉ cần cấu hình `MAIL_MODE=smtp` cùng `SMTP_HOST/PORT/USER/PASS` trong `.env.production`.

---

## 7. Đợt kiểm thử đối chiếu toàn bộ menu trên DB thật (`DATA_SOURCE=db`, `2026-12-07`)

Đã khởi chạy Docker Supabase self-host (`cic_netzero` schema), áp dụng migration `0009_parity_columns.sql`, nạp toàn bộ dữ liệu thật từ dump sản xuất (`supabase/backups/prod-seed.sql`, gitignored), và dùng 3 Browser Subagent chạy song song đối chiếu trực tiếp toàn bộ menu trên `http://localhost:3010` (`DATA_SOURCE=db`):

| Phân hệ | Số module kiểm tra | Kết quả | Điểm xác nhận chính |
|---|---|---|---|
| **Admin GHG Catalogs** | 8/8 | **PASS** | `Welcome, admin` + modal `Đổi mật khẩu`; `gases` đúng thứ tự `AR6` #1 / `AR5` #2 và 6 khí mặc định chỉ có `Sửa`; `processes` 8 dòng mặc định 0 nút `Xóa` & đúng 6 cột; `emissions` (`Bình chữa cháy CO₂` 0 nút, `Môi chất lạnh` dẫn thẳng `/admin/leakages/[id]/edit`, XLNT có `Hệ số RR`); `steels` ẩn `Thêm giai đoạn` & ẩn `Xóa` dòng con; `scopes?id=1,2,3,12` giữ readonly `Tên nguồn *`. |
| **Admin CMS, Khách hàng, Người dùng & Cài đặt** | 10/10 | **PASS** | 29 khách hàng thật (`HostingViet`, 3 xanh `Cho phép` / 26 đỏ `Không cho phép`) + xuất Excel HTTP 200; 3 quản trị viên thật (`admin`, `Thu Vu / Marketing`, `Nguyễn Hoàng Hà / Nguyenhoangha`); Banner/Tin tức/Hướng dẫn/Chính sách/Meta SERP/Redirect/Sitemap XML hoạt động đủ; `/admin/info` layout 2 cột, logo xanh lá rõ nét, nút `Sửa thông tin` mở form 30 trường; đã tinh chỉnh `download` attribute cho nút `Tải danh sách`, chống co thumbnail bảng banner/bài viết (`min-w-[112px]/[144px]`), và nền tối `bg-slate-800` cho preview logo trắng. |
| **Customer SaaS (Tài khoản thật `HostingViet`)** | 15/15 | **PASS** | Login/Register/Forgot + Google/Facebook OAuth routes + 2 banner + Zalo icon; Dashboard KPI thật (`1.199.280,76 tấn CO2e`) + 3 biểu đồ; Phạm vi 1 (Cố định, Di động, Rò rỉ MCL/PCCC/XLNT, QTSX xi măng/thép/than), Phạm vi 2 (Điện, Hơi `η/lò` trống mặc định), Cây xanh (`Gỗ cứng`/`Lá kim`, không checkbox), Kết quả phát thải (PDF + Excel HTTP 200), Tin tức/Hướng dẫn (0 ảnh vỡ), Hồ sơ/Công ty/Tài khoản con (mở quyền `can_create_accounts`). |

- **Lỗi HTTP 4xx/5xx / Console Error / Broken Images:** **0** trên toàn bộ 33 luồng kiểm tra live.

---

## 8. Đối chiếu trực tiếp 1:1 với Production gốc `https://app.netzero2050.vn/` & Nâng cấp RichTextBox (`2026-12-07`)

Đã dùng 3 Browser Subagent đăng nhập đồng thời vào **web gốc `https://app.netzero2050.vn/`** (`admin / admin_cic` & `noreplymail.info68@gmail.com / 123456`) và **`http://localhost:3010`** (`DATA_SOURCE=db`), xử lý triệt để toàn bộ chênh lệch về bọc block/card, nền trang, RichTextBox, màu nút, số liệu KPI và hành vi:

1. **Nâng cấp toàn diện `AdminRichTextEditor` (từ 10 nút → đầy đủ ~35 tính năng chuẩn CKEditor Full):** bổ sung `Mã HTML`, `Undo/Redo`, `Tìm & thay thế`, chọn `Định dạng (Normal / H1–H6 / Pre)`, `Font Family`, `Font Size (10px–48px)`, `Gạch chân / Gạch ngang / Chỉ số dưới (CO₂, CH₄) / Chỉ số trên (m², 10³) / Xóa định dạng`, `Màu chữ & Màu nền` (kèm bộ chọn màu tùy chỉnh), `Căn lề 4 hướng`, `Tăng/Giảm thụt lề`, `Blockquote`, `Link/Unlink`, bảng chèn ảnh 3 chức năng (`Tải ảnh lên trực tiếp`, `Thư viện ảnh`, `Alt/Width/Height/Căn lề`), `Tạo bảng tùy chọn Dòng × Cột`, `Đường kẻ ngang`, `Ký tự đặc biệt (CO₂, CH₄, N₂O, η, °C...)`, `Nhúng Iframe/YouTube an toàn`, `Show Blocks`, `Xem trước`, `In`, `Phóng to toàn màn hình` và bộ đếm từ/ký tự.
2. **Bỏ bọc card/block thừa & đồng bộ nền trang Customer SaaS:**
   - Bỏ khung trắng & khung cảnh báo hồng quanh mô tả + `Lưu ý:` trên toàn bộ 7 trang phạm vi/cây xanh (`scope-summary-banner.tsx`); căn giữa card KPI xanh với bộ lọc xếp dọc.
   - Chuyển toàn bộ 5 trang `/tai-khoan*` về nền trắng trơn `bg-white` (không dùng nền rừng); khôi phục trình tải logo công ty & bố cục 1 cột ở `/tai-khoan/cap-nhat-cong-ty`.
   - Khớp chính xác tổng KPI phạm vi tính cả bản ghi nháp (`nguon-co-dinh` = `5.016,11 tấn CO₂e`, `nguon-ro-ri` = `0,36 tấn CO₂e`), mặc định `Trạng thái = Bản nháp`, nút `Import`, tiêu đề `Phát thải (t CO₂e)`, sort đủ 10 cột, 3 icon thao tác (`Sửa`, `Tệp đính kèm`, `Xóa`).
   - `/ket-qua-phat-thai`: 3 bộ lọc xếp dọc bên phải thẻ KPI, 2 dòng tổng kết `TỔNG LƯỢNG PHÁT THẢI` và `HẤP THỤ TỪ CÂY XANH` nền trắng chữ đậm căn giữa.
   - `/customer/login`: khung trái kính mờ, bên phải trống thoáng trên ảnh banner, nút Google/Facebook bo tròn pill, số hotline `0866 059 659`; biểu đồ Dashboard dùng trục Y định dạng dấu chấm hàng nghìn chuẩn Việt Nam.
3. **Đồng bộ 1:1 Admin Shell, Form & CMS:**
   - Sidebar rộng `256px` giữ toàn bộ nhãn 1 dòng, nhóm mở rộng nền xanh + đường cây dọc + chấm tròn submenu; nút `Cập nhật`/`Sửa` chuẩn xanh đậm Bootstrap `#337AB7`; `/admin/login` nằm gọn 1 hàng, bỏ chọn sẵn `Ghi nhớ`.
   - Bỏ bọc panel trắng ngoài ở `/admin/info/edit` (đặt thẳng lên nền `#F7F7F7`); `/admin/info` hiển thị đầy đủ icon & cả 2 số điện thoại (`0866 059 659 - 0332.26.86.26`).
   - Tự sinh slug (`URL bài viết *`) khi nhập `Tên bài viết *` / `Tiêu đề SEO *`, thước SEO 5 vạch kèm `px / 580px`, bổ sung cột `Cập nhật cuối` ở bảng bài viết, sửa đường dẫn ảnh `http://localhost:8000/images/...`, sửa ảnh thumbnail `object-bottom` và hiển thị đầy đủ mô tả trên `/admin/scopes?id=1`, giữ đúng 2 trường ở `/admin/processes/[id]/edit`, định dạng dấu chấm thập phân (`1.6`, `2.7`) + mũi tên sort, mặc định `Show 10 entries` ở `/admin/customers`, bỏ thanh toolbar DataTables ở `/admin/annuals`.
- **Xác minh lại trên live DB thật (`http://localhost:3010`, `DATA_SOURCE=db`):** **17/17 hạng mục PASS**, 0 lỗi console, 0 lỗi HTTP 4xx/5xx.

---

## 9. Kiểm tra & đồng bộ 100% toàn bộ 14 tệp xuất (PDF, Excel báo cáo, Excel khách hàng, 11 mẫu Import Excel) (`2026-12-07`)

Đã đối chiếu từng dòng mã nguồn xuất file của Laravel gốc (`results_pdf.blade.php`, `ResultsExcelExport.php`, `CustomersExport.php`, toàn bộ 11 `*SourceTemplateExport/*DataSheet/*ReferenceSheet.php`) với Next.js và xác minh nhị phân trực tiếp 14/14 tệp tải từ `http://localhost:3010` (`DATA_SOURCE=db`):

1. **Báo cáo tổng PDF (`cic.pdf`, `src/features/reports/results-pdf.ts`):**
   - Khôi phục bảng tiêu đề 2 cột có viền `#444` nền trắng trên cả Trang 1 & Trang 2: cột trái nhúng **Logo công ty** (`images/companies/customer_1762518503.png`, căn giữa, chiều cao 60px), cột phải tiêu đề `BÁO CÁO KẾT QUẢ KIỂM KÊ PHÁT THẢI KHÍ NHÀ KÍNH` font `DejaVu Sans` nét thường căn giữa.
   - Đồng bộ cột bảng thông tin cơ sở `50% / 50%`, tiêu đề đoạn nét thường, header `<thead>` nền trắng, dòng `HẤP THỤ TỪ CÂY XANH` nền trắng chữ đen nét thường (khớp `results_pdf.blade.php:300-304`), và giải mã toàn bộ HTML entities tiếng Việt (`decodeHtmlToText(..., { preserveLineBreaks: true })`).
2. **Báo cáo chi tiết Excel (`cic.xlsx`, `src/features/reports/results-excel.ts`):**
   - Đúng **1 sheet duy nhất `Worksheet`** (bỏ sheet `Tổng hợp` thêm thừa và bỏ freeze pane), banner `A1:Z4` gộp căn giữa chữ đen Calibri (`14pt bold / 12pt bold / 11pt bold / 11pt regular`), nhúng **Logo công ty tại ô `G1`** (chiều cao 80px), hàng 6 chữ đen đậm không tô nền, viền đen `#000000` toàn bảng `A1:Z{lastRow}`, không zebra fill.
   - Đúng 26 cột `A..Z`, ánh xạ đầy đủ tên đăng nhập mọi khách hàng (cột `Khách hàng`), cột `Nhiên liệu` chỉ ánh xạ `fuels`, số định dạng chuẩn Việt Nam (`0,15`, `1.199.224,66`), ngày giữ nguyên `YYYY-MM-DD`, căn giữa đúng 8 cột `K, L, M, R, S, T, U, V`.
3. **Danh sách khách hàng Admin Excel (`danh-sach-khach-hang-dd-mm-yyyy.xlsx`, `src/features/reports/customers-excel.ts`):**
   - Sheet `Worksheet`, header hàng 1 nền xanh `#5CB85C` chữ trắng đậm căn giữa cao `30`, dữ liệu nền trắng trơn (bỏ zebra, bỏ freeze pane) viền `#D0D0D0` Calibri 11pt cao `24`, căn giữa cột `A, C, D, E, H, I`, sắp xếp `created_at DESC` và áp dụng `ucfirst` cho danh sách cơ sở & tài khoản con.
4. **Toàn bộ 11 mẫu Import Excel (`src/features/spreadsheets/excel-style-kit.ts` & `templates/*.ts`):**
   - 10 mẫu chuẩn: Calibri 11pt `#000000`, hàng 1 in đậm không nền, không viền, không zebra, không freeze pane, căn giữa toàn bảng `Mẫu nhập liệu` & `ThamChiếu`, dropdown validation hàng `2..100` kèm ẩn cột `Z`, tự động tính độ rộng chống dính chữ (`width >= 10`).
   - **Cố định & Di động:** nhiên liệu mẫu theo `fuels[0]/[1]`, `Nhiệt trị = 40`, `ThamChiếu` đúng 5 cột (`A..E`).
   - **Rò rỉ MCL / PCCC / XLNT:** MCL lọc khí từ `leakages.status = 1` (`CO2, HCFC-32, HCFC-22`), lặp cột `Tên nguồn` & luân phiên `Option`; XLNT giữ đúng 1 dòng mẫu Option 2 cùng nội dung hướng dẫn Option 1/2 nguyên văn 141 ký tự.
   - **QTSX Xi măng:** nền vàng tươi `#FFFF00` toàn vùng `D1:O16`, viền đen `#000000`, `A1:C1` nền trắng, cao đồng nhất `25`, `D10 = ""`, `C16 = "Bản Nháp"`, hộp thoại lỗi `Lỗi giá trị`, gộp 9 dòng `D8:O16`.
   - **QTSX Thép / Than / Điện / Hơi / Cây xanh:** Thép cột `Giá trị` `('Có', 'Không'...)`; Điện & Hơi lấy toàn bộ nguồn con theo slug cha (`phat-thai-gian-tiep-dien`, `phat-thai-gian-tiep-hoi`).
- **Xác minh nhị phân live (`DATA_SOURCE=db`):** **14/14 tệp xuất PASS**, **11/11 vòng khép kín Template → Import → GHG Engine PASS**.

---

## 10. Kiểm tra toàn diện Chức năng, Modal & Hành vi từng module qua 4 AI Agent (`2026-12-07`)

Đã huy động **4 Browser AI Agent song song** kiểm tra trực tiếp từng menu, sub-page, form và modal giữa **bản gốc `https://app.netzero2050.vn/`** và **bản mới `http://localhost:3010`** (DB thật), sau đó sửa triệt để 11 nhóm lệch và xác minh lại trực tiếp bằng **Chrome DevTools MCP**:

1. **Khối Tính toán Khách hàng (Phạm vi 1, Phạm vi 2, Cây xanh):**
   - Khôi phục đủ **23 loại nhiên liệu** cho `Nguồn cố định`, `Nguồn di động` và `Năng lượng hơi` (khắc phục lỗi lọc thiếu 11/4/2 loại trước đó).
   - Khôi phục đủ danh sách **50 khí (AR5)** (gồm `CO2`, `CH4`, `N2O`, `0` dòng trống) ở `Môi chất lạnh`.
   - Sửa mặc định `Ngày từ / Đến ngày` theo tháng hiện tại (`2026-12-01..2026-12-31`), `Tuổi cây` mở rỗng với placeholder `"Nhập tuổi"`, bảng kiểm kê desktop luôn hiển thị dạng `<table>` 12 cột từ `md` (`>=768px`) và hiển thị đủ 5 chữ số thập phân (`0,60053`), đồng thời sửa nhãn `Lá kim`.
2. **Khối Tài khoản Khách hàng (`/tai-khoan*`):**
   - Bảng `/tai-khoan/danh-sach-user` khi rỗng giữ nguyên 5 tiêu đề cột (`Tên user`, `Địa chỉ`, `Số điện thoại`, `Email`, `Actions`) + dòng `Chưa có bản ghi nào!`.
   - `/tai-khoan/cap-nhat-cong-ty`: khôi phục bắt buộc `Địa chỉ *` và đặt `Email *` trước `Số điện thoại`.
3. **Quản lý Khách hàng Admin (`/admin/customers`):**
   - Sửa lỗi nghiêm trọng: tài khoản bị `Khóa tài khoản` (`status = 2`) nay hiện ngay nút **`Kích hoạt`** để mở khóa trực tiếp trên bảng.
   - Cho phép bấm đổi nhanh ngay trên cột **`Quyền tạo account`** (`Cho phép`/`Không cho phép`) và **`Trạng thái`**; hiển thị **tên tài khoản con** (`Trần Quỳnh`) thay vì email; bổ sung tìm kiếm theo `username`/tài khoản con (khớp `2 entries` cho `tranquynh`); sửa `Show [10, 25, 50, 100]`, phân trang đánh số (`1, 2, 3`), và xác nhận modal `Xác nhận xóa account "Trần Quỳnh"` mở đúng.
4. **Danh mục GHG, Topbar & Trang CMS Admin:**
   - `/admin/annuals`: khôi phục thanh công cụ `Show 15 entries` + `Search:`.
   - `/admin/leakages` (XLNT): sửa thông báo modal xóa hiển thị đúng tên hình thức xử lý (`"Không được xử lý, xả ra sông hồ biển"`) thay vì `""`.
   - Toàn bộ bảng danh mục Admin: bật/tắt nhanh cột `Trạng thái` và phân trang đánh số.
   - Modal Topbar `Đổi mật khẩu`: đặt đúng thứ tự nút `Cập nhật` trước `Đóng`; bổ sung cột `Cập nhật cuối` tại `/admin/pages` (10 cột) và `/admin/redirects` (9 cột).
- **Xác minh cuối cùng:** `npm run ci:gate` **PASS 100%** (515 tệp quét secret sạch, Typecheck, Lint 0 lỗi, 20/20 test suites / 88/88 tests, Smoke test 161/161) và toàn bộ điểm kiểm tra live qua **Chrome DevTools MCP** đạt **PASS 100%** (DB sạch nguyên trạng).




