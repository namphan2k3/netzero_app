# Nhật Ký Cập Nhật Production & Migration (`docs/11-nhat-ky-update-production.md`)

> Tài liệu bắt buộc cập nhật mỗi khi có thay đổi về Database/Migration, Auth, Biến môi trường, API/Runtime hoặc Deploy. Mục mới nhất luôn đặt ở trên cùng.

---

## [2026-12-07] Hậu Kiểm Sâu Bằng Chrome DevTools MCP: Sửa 4 Logo Lệch MD5, 12 Thứ Tự Sắp Xếp, Logic Ẩn/Hiện Nút, Bố Cục Panel Admin & `can_create_accounts`

- **Sửa 4 Logo Bị Map Nhầm (xác minh theo MD5 file gốc) & Ảnh Avatar:**
  - Sửa `src/lib/format.ts`: `images/uploads/logo/logo` → `/images/logo-app-green.png`, `logo-cic` → `/images/logo-cic-orange.png`, `logo-app` → `/images/logo-app-white.png`; sửa Footer khách hàng (`saas-shell.tsx`) dùng `/images/logo-cic.png` khớp `copy_right.blade.php` (hết lỗi logo trắng tàng hình trên nền trắng ở `/admin/info` và Footer).
  - Sửa avatar Topbar & Hồ sơ (`saas-topbar.tsx`, `profile-form.tsx`) dùng `resolvePublicAssetUrl` + `/images/avatar.png`; đồng bộ thêm 9 ảnh `public/images/accounts/*` + `guild.png`.
- **Sửa 12 Thứ Tự Sắp Xếp (`ORDER BY`) Chuẩn 1:1 Bản Gốc:**
  - `gases`/`emissions`/`steels` (`admin-grouped-catalog-view.tsx`): Cha sắp theo `sort ASC, created_at DESC` (`AR6` #1, `AR5` #2); Con sắp theo `sort ASC, legacy_id ASC` (`CO2, CH4, N2O, CH4, HCFC-32, HCFC-22, HCFC-123...`).
  - `factors` (`fuel_id ASC, sort ASC, created_at DESC`), `green_trees` (`legacy_id ASC`), `banners` (`banner_type ASC, sort ASC, legacy_id ASC`), `pages` (`created_at DESC`), `redirects` (`sort ASC, legacy_id ASC`), `users` (`role ASC`: Quản trị → Nhân viên → Cộng tác viên), dropdown `annuals` (`sort ASC`), Topbar `latestNews` (`sort ASC, created_at DESC`).
- **Logic Ẩn/Hiện Nút, Quyền `can_create_accounts` & Bố Cục Admin Gentelella 1:1:**
  - Ẩn nút `Xóa` & chặn API xóa trên các dòng `is_default === true` (sửa `/admin/processes` không hiện `Xóa` trên 8 dòng mặc định); mở rộng điều kiện `Hệ số RR` cho mọi con của `nguon-ro-ri`; ẩn `+ Thêm` khi `leakages` là `moi-chat-lanh`.
  - Bổ sung `can_create_accounts: r.check == 1`, `full_name`, `phone_footer`, `address2` vào `scripts/migrate-from-mysql-dump.mjs`, tái tạo `supabase/seed.sql`, mocks và `supabase/backups/prod-seed.sql` (gitignored, chứa đầy đủ tài khoản thật `--include-pii` cho Docker Supabase); gắn kiểm tra `canCreateAccounts` vào `/tai-khoan/danh-sach-cong-ty`, `/tai-khoan/danh-sach-user` và `/admin/customers`.
  - Đưa nút `+ Thêm ...` **ra ngoài panel căn trái** ngay dưới `<h1>` trên toàn bộ 16 màn hình danh sách Admin; gỡ `max-h-96 overflow-y-auto` cắt bảng con; đổi toàn bộ badge trạng thái tắt sang **đỏ**; bổ sung badge màu loại banner, icon `Sửa`/`Xóa` dòng con, `whitespace-nowrap`, thumbnail rộng hơn, gỡ 2 cột thừa trên `/admin/processes`, và bố cục 2 cột kèm nút `Sửa thông tin` màu xanh ở `/admin/info`.

---

## [2026-12-04] Đồng Bộ 1:1 Toàn Bộ 13 File Excel Xuất Ra (Logo, 26 Cột A–Z, Độ Rộng Cột, Option) & Toàn Bộ Ảnh Tin Tức / Uploads

- **Ảnh Tin tức, Nội dung CKEditor, Banner & Logo Công ty (35 tệp ảnh thật):**
  - Đồng bộ toàn bộ 28 tệp trong `public/images/uploads/{news,contents,terms,scopes,banners}` + 2 logo cơ sở (`public/images/companies/*`) + `default-image.jpg` từ bản gốc sang `netzero-web`, gắn đủ phần mở rộng `.jpg`/`.png` cho 11 tệp không đuôi (tránh bị header `X-Content-Type-Options: nosniff` chặn MIME).
  - Nâng cấp `resolvePublicAssetUrl` (`src/lib/format.ts`), `resolveSafePublicImageUrl` & `sanitizeArticleHtml` (`src/features/articles/sanitize.ts`) để tự động viết lại ảnh CKEditor `https://app.netzero2050.vn/public/images/...` → `/images/...`, chuẩn hóa đường dẫn không đuôi, bổ sung thumbnail cho `/tin-tuc` (`news-list-view.tsx`), sửa hiển thị đủ cả 2 banner đăng nhập (`public-site-settings.ts`), sửa `<Image>` logo cơ sở (`companies-manager.tsx`), và thêm rewrite `/public/images/:path*` + `remotePatterns` Google/Facebook vào `next.config.mjs`.
- **Đồng bộ 1:1 toàn bộ 13 File Excel Xuất Ra:**
  - **Results Excel (`src/features/reports/results-excel.ts`):** Nhúng **Logo công ty** (fallback `logo-app-green.png`) qua `workbook.addImage(...)` trên cả sheet `Tổng hợp` (`A1`) & `Chi tiết nguồn phát thải` (`G1`, kích thước 130×76 khớp `ResultsExcelExport.php`); mở rộng bảng chi tiết từ 24 → **26 cột `A–Z`** (khôi phục cột `C: Khách hàng`, tách riêng `Y: Loại` & `Z: Tăng trưởng`, đổi `Gỗ mềm` → **`Lá kim`**); đổi tên file chuẩn `{slug}{-year}.xlsx`.
  - **Admin Customers Excel (`customers-excel.ts`):** Đồng bộ nền tiêu đề `#5CB85C`, viền `#D0D0D0`, tự động giãn chiều cao dòng nhiều cơ sở/account, mở rộng maxWidth lên `56`, đổi tên file chuẩn `danh-sach-khach-hang-{dd-mm-YYYY}.xlsx`.
  - **11 Mẫu Import Excel (`src/features/spreadsheets/`):** Nâng `maxWidth` từ `42` → **`62–64`** tránh cắt/gãy tiêu đề dài; khôi phục **Đốt cố định/Di động** 11 cột `A–K` + đủ toàn bộ nhiên liệu hoạt động; khôi phục **MCL** 14 cột `A–N` (thêm `E: Số lượng sử dụng`) + cột giải thích `Option` trên `ThamChiếu`; **sửa lỗi đảo ngược Option 1/2 ở PCCC** trong cả template lẫn importer (`Option 1` = tự nhập %, `Option 2` = mặc định 5%); bổ sung cột giải thích `Option` ở `XLNT`; chuẩn hóa nhãn & 2 dòng mẫu ở **Thép, Than, Điện, Hơi, Cây xanh (`Lá kim`)** và toàn bộ 11 tên file `mau-import-*.xlsx`.
- **Kiểm thử:** Cập nhật `tests/unit/phase4b-reports.test.ts` xác minh logo nhúng (`wb.model.media.length >= 1`), 26 cột chi tiết `A–Z`, và kiểm thử live trình duyệt `/tin-tuc`, `/bai-viet/[slug]`, `/admin/news`, `/admin/guides`, `/customer/login` (0 ảnh 404).

---

## [2026-12-04] Tích Hợp Direct Google & Facebook OAuth 2.0 (Tái Sử Dụng 1:1 Ứng Dụng OAuth Bản Gốc)

- **Kiến trúc Direct OAuth 2.0 (`src/lib/auth/direct-oauth.ts`, `src/features/customers/oauth.service.ts`):**
  - Bổ sung 6 biến môi trường chuẩn (tùy chọn) vào `src/lib/env.ts` & `.env.example`: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `FACEBOOK_REDIRECT_URI` (đã cấu hình cục bộ trong `.env.local` bị `.gitignore` chặn).
  - Bảo vệ chống CSRF bằng cookie HTTP-only ký HMAC-SHA256 (`nz_oauth_state`, thời hạn 10 phút) và nâng Facebook Graph API từ `v3.3` cũ lên `v19.0`.
  - Hỗ trợ đầy đủ route chuẩn bản cũ `/customer/auth/google`, `/customer/auth/google/callback`, `/customer/auth/facebook`, `/customer/auth/facebook/callback` (song song `/api/auth/oauth/[provider]` & `/api/auth/callback`). Khi triển khai lên `https://app.netzero2050.vn`, redirect URI tự động khớp 100% với Google Cloud Console & Meta for Developers hiện hành mà không cần đổi cấu hình bên thứ 3.
- **Nghiệp vụ 1:1 bản Laravel gốc (`GoogleAuthController.php` & `SocialController.php`):**
  - **Google:** Tự liên kết theo `google_id` / `email`; nếu email hoàn toàn mới → tự tạo tài khoản chờ duyệt (`status = 0`), đồng bộ Supabase Auth (chế độ `db`), gửi email thông báo khách & `mail_setup` Admin.
  - **Facebook:** Chỉ liên kết & đăng nhập cho tài khoản đã đăng ký trên hệ thống (`status = 1`), từ chối nếu chưa đăng ký / chờ duyệt / bị khóa.
- **Kiểm thử:** Bổ sung `tests/unit/direct-oauth.test.ts` (4 test cases) và xác minh redirect thực tế trên `http://localhost:3010/customer/auth/google` & `/customer/auth/facebook`.

---

## [2026-12-04] Đại Đối Chiếu & Đồng Bộ 1:1 Toàn Diện Form, Nút Xóa Có Điều Kiện, Trang `/create` & `/[id]/edit` Riêng, Xuất PDF & Sitemap Thủ Công

- **Kiến trúc Điều hướng & Trang Form Riêng (100% 1:1 Laravel Blade):**
  - Tách toàn bộ form Thêm/Sửa của **Admin CMS** sang trang riêng `/admin/<resource>/create` & `/admin/<resource>/[id]/edit` (10 danh mục GHG, `banners`, `news`, `guides`, `terms`, `pages`, `redirects`, `users`, `customers`, `companies`, `customer_childs`, `/admin/info/edit`).
  - Tách form Sửa Cơ sở & Sửa Tài khoản con của **Khách hàng SaaS** sang trang riêng `/tai-khoan/cap-nhat-cong-ty` và `/tai-khoan/cap-nhat-user` (cho phép sửa Email, đổi Mật khẩu mới, đủ 5 quyền `Thêm/Xem/Sửa/Xóa/Export`).
  - Bổ sung modal đổi mật khẩu inline `#modalChangePassword` (1 ô `Mật khẩu mới *`) ngay trên Topbar Admin khi bấm `Đổi mật khẩu`.
- **Nút Xóa/Thêm Có Điều Kiện & Nghiệp vụ Danh mục Admin (1:1 bản gốc):**
  - `scopes`: Ẩn hoàn toàn `Thêm` và `Xóa`, chỉ liệt kê con trực tiếp theo `?id=`, tiêu đề động `Quản lý <scope.name>`, `Tên nguồn` read-only khi sửa, giải mã HTML entities tiếng Việt.
  - `steels`: Ẩn `Thêm giai đoạn` khi đã có 4 giai đoạn cha, ẩn `Xóa` trên toàn bộ dòng con, sửa đúng nhãn **`Bậc HSPT *`**.
  - `gases` & `emissions`: Ẩn `Xóa` trên toàn bộ bản ghi `is_default === true`; ẩn toàn bộ cụm nút hành động trên `Bình chữa cháy CO₂`; bấm `Hệ số RR` ở `Môi chất lạnh` chuyển thẳng vào `/admin/leakages/[id]/edit` (không hiển thị danh sách/Thêm/Xóa).
  - `fueles`: Đổi `Đơn vị tính` thành `<select>` cố định (`Nghìn tấn`, `Triệu lít`).
  - `customers`: Đủ 10 cột kèm `Quyền tạo account` (`can_create_accounts`, thêm migration cộng thêm `supabase/migrations/0009_parity_columns.sql`), thao tác inline `Sửa/Xóa/+ Thêm cơ sở/+ Thêm account`, `Kích hoạt/Khóa tài khoản`.
  - `pages`, `redirects`, `news/guides/terms`, `users`, `info`: Khớp 1:1 nhãn trường, thanh đếm SEO + `Demo` Google SERP (`pages`), `Tiêu đề ảnh` + `Lượt xem` + `Hiển thị trên slide` chỉ ở `news`, 30 trường cài đặt đầy đủ tại `/admin/info/edit` kèm 5 preview logo (gỡ hoàn toàn chữ kỹ thuật/biến nội bộ và chuẩn hóa `resolvePublicAssetUrl` hết ảnh 404).
- **Xuất Báo Cáo Tổng PDF & Sitemap Thủ Công (Theo xác nhận người dùng):**
  - Bổ sung `src/features/reports/results-pdf.ts` (`pdf-lib` + `@pdf-lib/fontkit` + bộ font `DejaVuSans` hỗ trợ đủ dấu tiếng Việt) — bấm `"Xuất báo cáo tổng"` trên `/ket-qua-phat-thai` trả file `.pdf` (`200 application/pdf`) khớp bố cục 2 trang `results_pdf.blade.php`.
  - Chuyển `/admin/sitemaps` về đúng luồng tải lên/xóa file `.xml` thủ công (`src/features/cms/sitemap-store.ts`), đồng thời `/sitemap.xml` vẫn hoạt động `200 OK` (ưu tiên file upload nếu có, fallback tự sinh).
- **Đồng Bộ 1:1 Form & Bảng Trang Khách Hàng SaaS:**
  - Khôi phục dropdown bắt buộc **`Hệ số GWP`** trên `Sản xuất thép` & `Khai thác than` (ẩn ở `Xi măng`); sửa nhãn `coniferous` → **`Lá kim`**, đổi `Tuổi cây` sang `<input type="number">`, gỡ cột checkbox & `Xóa đã chọn` ở bảng Cây xanh; đưa `Loại nhiên liệu` Hơi ra ngoài dùng chung & gỡ mặc định cứng `"85"` ở `Hiệu suất nồi hơi`; chuẩn hóa `Cơ sở` khóa ở công ty đầu trên `/ket-qua-phat-thai`, nhãn dữ liệu trên Chart 2, sắp xếp cột bảng kiểm kê, bỏ chọn mặc định `Nhớ tài khoản` & `Điều khoản`, hiển thị banner slider + slogan + Zalo trên `/customer/login`, giải mã toàn bộ HTML entities mô tả Scope từ DB.
- **Xác minh Cuối cùng:** `npm run ci:gate` **PASS 100%** (460 tệp sạch secret, 0 lỗi TS/ESLint, 19/19 bộ test / 84/84 tests PASS, 161/161 smoke test), `npm run build` **PASS**, kiểm thử live bằng 2 browser subagent trên `http://localhost:3010` đạt **25/25 hạng mục PASS (14/14 Admin + 11/11 Customer)**, **0 lỗi Console**, **0 ảnh 404**.

---

## [2026-12-04] Căn Chỉnh Giao Diện 1:1 Sát Bản Gốc (Cả Trang Khách Hàng & Quản Trị Admin) + Xuất Bản `docs/05-design-system-va-style.md`

- **Đồng bộ Tài nguyên & Typography:** Copy 3 ảnh gốc (`zalo-img.png`, `union.png`, `user.png`) sang `public/images/`; chuyển font hệ thống sang **`Inter`** (`--font-inter`); khai báo đầy đủ design tokens chuẩn gốc trong `tailwind.config.ts` và quy tắc bảng kẻ ô `.admin-workspace` / `.saas-table-bordered` trong `src/app/globals.css`.
- **Trang Khách hàng SaaS:** Nâng cỡ chữ Sidebar/Topbar/Footer/Bảng/Nút lên `14px–16px` rõ nét; bật nền mờ `background-dashboard.png` trên toàn bộ Dashboard, 7 màn hình tính phát thải & `/ket-qua-phat-thai`; gắn watermark `union.png` vào thẻ Tổng phát thải; bổ sung lại icon nổi **Zalo (`zalo-img.png`)** + nút `+` Mobile; đổi Scope 3 sang đỏ `#FF2222`; kẻ ô bảng Kết quả và tô dòng `"HẤP THỤ TỪ CÂY XANH"` xanh đậm `#198754` chữ trắng; tiêu đề bảng tính toán nền `#F3F4F6` chữ xanh lá `#5FB13A`.
- **Trang Quản trị Admin (khớp 1:1 `master.blade.php` & `app.netzero2050.vn/login`):** Đổi `/admin/login` sang nền tối `#121726` + logo xanh `logo-app-green.png`; gỡ mục `Tổng quan` khỏi Sidebar (điều hướng mặc định `/admin` & sau đăng nhập vào `/admin/banners`); đặt logo `logo-app-green.png` căn giữa trên đỉnh Sidebar ngay phía trên `Welcome, <username>` + `user.png`; giữ Topbar `#EDEDED` sạch chỉ còn dropdown user bên phải (3 mục `Truy cập trang web`, `Đổi mật khẩu`, `Đăng xuất`); đồng bộ thanh 4 nút chân Sidebar (`Settings`, `Maximize2`, `EyeOff`, `Power`) icon `#172D44` + nền hover `#4A5F78`; chuẩn hóa `/admin/users` (tiêu đề căn giữa, `+ Thêm người dùng` trong panel, `Show [15] entries` + `Search:`, 7 cột căn giữa, badge xanh đặc, `Cập nhật`/`Xóa` xếp dọc, phân trang `Previous | 1 | Next`) và chân trang `Net Zero - Admin Dashboard`.
- **Xác minh đối chiếu trực tiếp bằng Chrome DevTools MCP (`app.netzero2050.vn` ↔ `localhost:3010`):** Chụp đối chiếu trực tiếp `/admin/login`, `/admin/users`, `/`, `/ket-qua-phat-thai`, `/pham-vi-1/nguon-co-dinh` — khớp sát gốc 1:1, `npm run ci:gate` (**19/19 bộ test / 84/84 tests PASS**) & `npm run build` (**PASS**). Đã xuất bản tài liệu style tại `docs/05-design-system-va-style.md`.

---

## [2026-12-04] Kiểm Thử Tương Tác E2E Sâu Toàn Hệ Thống (Khách hàng SaaS + Quản trị Admin) – Vá 10 Lỗi Thực Tế & Cập Nhật `docs/12`

- **Bảo mật & Nghiệp vụ:** Bật xác thực mật khẩu Admin trong chế độ `DATA_SOURCE=mock` (chặn mật khẩu sai `401`), chặn `Tổng số lượng bình < Số bình đã dùng` ở PCCC (`leak-pccc.ts`), khử trùng lặp `HFC-32`/`HFC-41` trong dropdown Môi chất lạnh (`workspace.ts`), hỗ trợ lọc đệ quy `emissionId` bao gồm cấp 4 XLNT tại `/admin/leakages` & `/admin/factors` (`admin-catalogs/service.ts`).
- **Giao diện, Modal & SEO:** Đưa `ToastBanner` lên góc trên phải (`top-20`), sửa trùng chữ `"Sản phẩm này của"` ở Footer/Login & link LinkedIn, khắc phục tương phản Dark Mode cho dropdown Thông báo/Hỗ trợ và hover nút Header (`globals.css`), sửa nút `H2`/`H3` & input link `type="text"` ở `AdminRichTextEditor`, bổ sung nút bật/tắt Slide/Trạng thái Mobile ở `/admin/news`, bổ sung ô tìm kiếm trên `/tin-tuc`, và sửa `/sitemap.xml` lấy đúng host/port đang chạy.
- **Xác minh:** `npm run ci:gate` **PASS 100%** (`19/19` bộ test / `84/84` test cases), `npm run build` **PASS** (`78` routes), kiểm thử trực tiếp trình duyệt **0 lỗi Console / 0 lỗi HTTP bất thường**. Chi tiết đầy đủ ghi nhận tại `docs/12-bao-cao-kiem-thu-va-doi-chieu.md`.

---

## [2026-12-03] Hoàn Tất Vá Sâu 10 Khoảng Trống Nghiệp Vụ Admin & Xuất Bản Báo Cáo Kiểm Thử (`docs/12-bao-cao-kiem-thu-va-doi-chieu.md`)

### 1. 10 Hạng mục Nghiệp vụ Admin Đã Hoàn Thiện 1:1
1. **Mật khẩu & Đồng bộ Supabase Auth (`supabase-auth.ts`, `admin-users/`, `customers/`):** Thêm `syncSupabaseAuthUser` (tạo mới/đổi mật khẩu kèm fallback dev local) và ô nhập/đổi mật khẩu + `intro` trên `/admin/users`, `/admin/customers`, `/admin/customer_childs`.
2. **Quên mật khẩu Admin (`/api/admin/auth/forgot-password`, `admin-login-form.tsx`):** Bổ sung đầy đủ form `"Quên mật khẩu?"` trên `/admin/login`.
3. **Chặn quyền Server Page 3 Vai trò (`admin-forbidden-view.tsx` + 6 trang `/admin/(panel)/**/page.tsx`):** Kiểm tra `requireAdminSession()` ngay từ SSR cho `users`, `companies`, `customer_childs`, `sitemaps` (`admin`) và `customers`, `info` (`admin`/`staff`).
4. **Cây 3 cấp Xử lý nước thải & Link Hệ số chính xác (`admin-grouped-catalog-view.tsx`):** Hiển thị cấp 3 XLNT + nút `+ Loại NT` trên cả Desktop & Mobile + `Hệ số RR` → `/admin/leakages?emissionId=...`; ẩn nút hệ số ở `binh-chua-chay`/`san-xuat-xi-mang`; trỏ `san-xuat-thep`/`khai-thac-than` về `/admin/factors?emissionId=...`.
5. **Hoàn thiện bảng `leakages` & `factors` (`registry.ts`):** Bổ sung `filterKey` (`emissionId`) + cột `B₀ (XLNT)` / `MCF (XLNT)` cho `leakages`, và cột `Quá trình SX` (`process_id`) cho `factors`.
6. **Nâng cấp `/admin/scopes` (`registry.ts`, `admin-catalog-modal.tsx`):** Gắn `AdminRichTextEditor` cho `description`/`note`, `MediaPickerModal` cho `image_url`, bổ sung `scope_type` & `emission_legacy_id`.
7. **Nghiệp vụ mở rộng Khách hàng (`customers/service.ts`, `admin-customer-modal.tsx`):** Bổ sung ô `Lĩnh vực hoạt động`, tự tạo 1 Công ty mặc định khi Admin tạo khách hàng có tên công ty, gửi email thông báo kích hoạt khi duyệt trạng thái `→ 1`, và xóa mềm lan sang `companies` + `customer_childs` khi xóa khách hàng cha.
8. **Nối tác dụng thật cho CMS (`src/app/[...slug]/page.tsx`, `src/lib/public-site-settings.ts`, `cms/service.ts`):**
   - Thực thi redirect 301/308 thật từ `seo_redirects` và render trang tĩnh RichText từ `pages` (bổ sung `AdminRichTextEditor` trong `admin-pages-view.tsx`).
   - Nối `site_settings` & `banners` ra `AuthSplitShell`, `SaasShell`, `SaasFooter` và ưu tiên `seo_title`/`seo_description` tại `/bai-viet/[slug]`.
   - Bổ sung 5 ô Logo (`logo_url`, `logo_top_url`, `logo_cic_url`, `logo_app_url`, `logo_footer_url`), sửa đúng nhãn/luồng `mail_setup` (email nhận thông báo đăng ký mới), và thêm `Alt SEO` (Bài viết) + `Tiêu đề ảnh Meta` (Banner).
9. **Bổ sung bộ kiểm thử tự động & Tài liệu QA:** Thêm `tests/unit/phase5-admin-parity.test.ts` và lập báo cáo kiểm thử toàn hệ thống tại `docs/12-bao-cao-kiem-thu-va-doi-chieu.md`.

### 2. Xác minh Cuối cùng
- `npm run ci:gate`: **PASS 100%** (`407` tệp quét secret `0` rò rỉ, `0` lỗi TS/ESLint, **`19/19` bộ test / `83/83` test cases PASS**, `AQ-01..AQ-09` PASS).
- `npm run build`: **PASS 100%** (`78` routes).
- **Live Browser QA trên `next start` (`http://localhost:3010`):** Xác minh trực tiếp **100% PASS** toàn bộ 10 hạng mục (gồm Redirect 301/308 thật, trang tĩnh `/trang-qa-full` HTTP 200, `+ Loại NT` Desktop & Mobile, Quên MK Admin, và chặn quyền `403` Server Page với cả `staff` và `user`), **0 lỗi Console**, **0 lỗi Network bất thường**.

---

## [2026-12-03] Hậu kiểm Toàn hệ thống 4 Subagents (Legacy Parity & Full Button Audit) – Khắc phục 15 Điểm lỗi & Xác minh Production

### 1. Phạm vi Kiểm thử Đối chiếu 1:1 với Bản cũ (`https://app.netzero2050.vn`)
- **4 Subagents chuyên biệt** đã rà soát đồng thời mã nguồn Laravel (`d:\Workspace\netzero`) ↔ Next.js (`D:\Workspace\netzero-web`) và chạy thử toàn bộ chức năng/nút bấm thực tế trên cả 2 phân hệ **Khách hàng SaaS** (Auth, Topbar, Sidebar, Dashboard, Tài khoản/Công ty/User con, 7 màn hình tính phát thải + 11 nhánh công thức + 11 template Excel, Kết quả phát thải `1.539.807,53 tấn CO₂e` & xuất Word/Excel, Tin tức/Hướng dẫn) và **Quản trị Admin CMS** (10 danh mục GHG, Khách hàng/Công ty/User con, Tài khoản quản trị 3 vai trò, Banner/Media, Bài viết/RichTextEditor, Chuyển hướng SEO, Sitemap XML, Cài đặt Website, Đăng xuất & Guard).

### 2. 15 Lỗi & Điểm chênh lệch Đã Khắc phục
1. **Excel Import Dialog (`src/components/emissions/excel-import-dialog.tsx`):** Tách `useEffect` reset state (`[open, spreadsheetType]`) khỏi lắng nghe phím `Escape` (dùng ref cho `uploading`/`onClose`), chấm dứt lỗi xóa mất `selectedFile` & thông báo lỗi khi bấm `"Xác nhận Import"`.
2. **Đổi mật khẩu Admin (`src/features/admin-users/service.ts`, `src/lib/auth/supabase-auth.ts`):** Truyền đúng Auth UUID (`check.userId ?? admin.id`) thay vì `admin.email` vào `updateSupabaseAuthPassword`, kiểm tra chặt `{ ok, error }` và hỗ trợ fallback dev local khi GoTrue không chạy.
3. **Dark Mode SaaS (`src/app/globals.css`):** Bổ sung quy tắc tương phản chuẩn cho `html.dark-theme` (`header`, `aside`, `footer`, card, heading, input) giúp toàn bộ icon topbar và tiêu đề `"BẢNG TÓM TẮT"` hiển thị rõ nét.
4. **Liên kết Chính sách & Điều khoản (`saas-footer.tsx`, `auth-split-shell.tsx`, `register-form.tsx`):** Sửa link Footer `"Chính sách sử dụng và bảo mật thông tin"` từ `/tin-tuc` → `/bai-viet/chinh-sach-su-dung-va-bao-mat-thong-tin-tren-website`; sửa link `"cic.com.vn"` → `https://www.cic.com.vn`; bật link bấm được cho `"Điều khoản & điều kiện"` và `"Chính sách Quyền riêng tư"` trên trang đăng ký.
5. **Bài viết gắn External Link & Tin nhanh Topbar (`articles/service.ts`, `saas-shell-data.ts`, `saas-topbar.tsx`, `news-list-view.tsx`, `article-detail-view.tsx`, `admin-article-modal.tsx`):** Ưu tiên bài có `is_featured` (nút `"Hiển thị slide"` từ Admin) lên thanh Tin nhanh; mở đúng `externalLink` (`target="_blank"`) cho bài chỉ có liên kết ngoài, đồng thời trang `/bai-viet/[slug]` hiển thị tóm tắt + nút `"Đọc bài viết đầy đủ tại trang nguồn"` thay vì trang trắng; bổ sung ô `Liên kết ngoài (External Link)` trong modal Admin.
6. **Cài đặt `export_enabled` (`src/features/reports/service.ts`):** Chặn tải báo cáo bằng `403 EXPORT_DISABLED` khi Admin tắt xuất báo cáo tại `/admin/info` (kèm unit test tại `tests/unit/phase5b-admin-cms.test.ts`).
7. **Thập phân dấu phẩy Sản xuất thép (`src/features/emissions/builders/process.ts`):** Thay `Number(...)` bằng `parseDecimalInput(...)` cho đủ 5 giai đoạn thép để nhận đúng định dạng số Việt Nam (`"10,5"`).
8. **Admin Rich Text Editor (`src/components/admin/admin-rich-text-editor.tsx`):** Lưu/khôi phục vùng chọn (`savedRangeRef`) trước khi mở popover Link hoặc `MediaPickerModal` để chèn `<a>` và `<img>` luôn chuẩn vị trí con trỏ.
9. **Validation Mật khẩu `/tai-khoan` (`src/components/account/profile-form.tsx`):** Hiển thị toast lỗi tiếng Việt rõ ràng khi nhập mật khẩu `< 6` ký tự hoặc bỏ trống họ tên.
10. **Sidebar & Dropdown Admin (`src/components/admin/admin-shell.tsx`):** Đánh dấu active chính xác theo query `?id=1|2|3|12` trên `/admin/scopes`, tự động mở nhóm `"Quản lý website"` khi vào các trang CMS, và tự đóng menu người dùng khi click ra ngoài.
11. **Đồng bộ `useSearchParams` (`admin-catalog-view.tsx`, `admin-companies-view.tsx`, `admin-customer-childs-view.tsx`):** Đồng bộ bộ lọc khi chuyển query giữa các tuyến Admin.
12. **Bảng dữ liệu phát thải (`src/components/emissions/inventory-table.tsx`):** Reset `selectedIds` khi đổi bộ lọc/năm và tính `allChecked` theo đúng danh sách dòng có quyền xóa.
13. **Đủ nút Mobile Admin (`admin-grouped-catalog-view.tsx`, `admin-customers-table.tsx`):** Bổ sung link drill-down (`Hệ số PT`/`Hệ số rò rỉ`/`Quá trình SX`), `Xóa`, `+ Thêm ...` trên thẻ Mobile danh mục nhóm, và `<select>` đổi trạng thái trực tiếp trên thẻ Mobile khách hàng.
14. **Đủ trường nhập liệu Admin (`admin-settings-view.tsx`, `admin-customer-childs-view.tsx`, `admin-catalog-modal.tsx`):** Bổ sung ô `LinkedIn`, `Zalo` tại `/admin/info`, ô `Địa chỉ` tại `/admin/customer_childs`, và truyền `required` vào `<select>`/`<textarea>`.

### 3. Kết quả Xác minh Sau Sửa lỗi
- `npm run ci:gate`: **PASS 100%** (`402` tệp quét secret 0 rò rỉ, `0` lỗi TS, `0` cảnh báo ESLint, **`18/18` bộ test / `79/79` test cases PASS**, `AQ-01..AQ-09` mọi tệp `<= 500` dòng).
- `npm run build`: **PASS 100%** (`76` routes).
- **Xác minh trực tiếp trên Production Build (`next start` cổng `3010`) bằng Browser Subagent:** **12/12 hạng mục PASS** (gồm Dark Mode, Footer Policy, External Link News, Profile validation, Excel Import error persistence, Sidebar active/auto-expand, Rich Text Editor link insert, LinkedIn/Zalo/Địa chỉ, Mobile `390×844` `overflowX: false`, và Đăng xuất Admin + Auth Guard), **0 lỗi Console**, **0 lỗi Network bất thường**.

---

## [2026-12-03] Giai đoạn 5 – Đợt 5C (Hoàn tất 100% Dự án): Bộ Triển khai Viettel Self-Host (`deploy/viettel/`), Runbook Cutover & Full Regression E2E

### 1. Bộ 7 Tệp Vận hành Cô lập cho VM Viettel (`171.244.61.130`)
- `deploy/viettel/cic-web-netzero.service`: Unit `systemd` hardening đầy đủ, chạy user riêng `netzeroweb`, gắn loopback **`127.0.0.1:3011`**, `NODE_ENV=production`, giới hạn RAM `1536M` & CPU `200%`.
- `deploy/viettel/docker-compose.netzero-auth.yml`: Container GoTrue độc lập **`supabase-auth-netzero`** gắn **`127.0.0.1:9997`**, database riêng **`cic_netzero_auth`** (hoàn toàn tách biệt với các hệ thống khác trên cùng VM).
- `deploy/viettel/apache-app.netzero2050.vn.conf`: VirtualHost HTTPS Let's Encrypt cho `app.netzero2050.vn`, reverse proxy `/` → `127.0.0.1:3011/`, `/storage/v1/` → `127.0.0.1:8000/storage/v1/`, không mở `/rest/v1/` hay `/auth/v1/` ra Internet, `LimitRequestBody 10485760` (`10MB`), HSTS/CSP.
- `deploy/viettel/backup-netzero.sh`: Cron sao lưu hằng ngày (`03:00`) riêng schema `cic_netzero` + DB `cic_netzero_auth` + config, nén `gzip -9`, xác minh toàn vẹn **`sha256sum -c`** và xoay vòng giữ 14 ngày.
- `deploy/viettel/deploy-release.sh`: Script triển khai zero-guesswork kiểm tra đủ biến môi trường production (`DATA_SOURCE=db`, session secrets, Supabase/DB), chạy `npm ci` + `npm run db:migrate` + `npm run build`, chuyển symlink atomic, healthcheck `http://127.0.0.1:3011/api/health` và tự động **`--rollback`** khi lỗi.
- `deploy/viettel/env.production.example` & `deploy/viettel/README.md`: Mẫu biến môi trường 100% placeholder an toàn và **Runbook 2 chặng** (Staging Supabase Cloud UAT → Cutover DNS & dữ liệu mới nhất từ HostingViet sang Viettel Self-Host + quy trình Rollback khẩn cấp).

### 2. Kiểm thử Toàn hệ thống (Full Regression) & Nghiệm thu 100% DoD
- **Cập nhật bộ khóa chất lượng:** Mở rộng `scripts/smoke-test.mjs` kiểm tra đủ **`161/161` tệp cốt lõi Phase 0–5C**, mở rộng `AQ-09` khóa cấu trúc 5 file cho đủ 7 domain modules (`master-data`, `companies`, `customers`, `emissions`, `articles`, `admin-users`, `cms`) và bổ sung `tests/unit/phase5c-deploy-readiness.test.ts` (`7` test cô lập hạ tầng Viettel).
- `npm run ci:gate`: **PASS 100%** (`402` tệp quét secret 0 rò rỉ, `0` lỗ hổng npm, `0` lỗi TS, `0` cảnh báo ESLint, **`18/18` bộ test / `79/79` test cases PASS**, `161/161` smoke files).
- `npm run build`: **PASS 100%** (`76` routes + Edge Middleware `27.1 kB`).
- **Dual-Session Full Regression bằng Chrome DevTools MCP trên `next start` Production Server + Docker Supabase (`DATA_SOURCE=db`, `cic_netzero`):**
  - Xác minh đồng thời 2 phiên tách biệt (`nz_customer_session` & `nz_admin_session`): toàn bộ **`31/31` tuyến** (`11` tuyến Khách hàng SaaS + `20` tuyến Quản trị Admin) trả HTTP **`200`** không xung đột.
  - Xác nhận `/api/health` (`200`, `db`, `cic_netzero`), Kết quả phát thải **`1.539.807,53 tấn CO₂e`** khớp tuyệt đối bản gốc `app.netzero2050.vn`, 3 bộ xuất báo cáo (Word `.docx` `70.922 bytes`, Excel chi tiết `.xlsx` `13.094 bytes`, Admin Khách hàng `.xlsx` `9.029 bytes`) + `/sitemap.xml` đều HTTP **`200`**.
  - **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`** cả Desktop (`1280×800`) và Mobile (`390×844`).

---

## [2026-12-03] Giai đoạn 5 – Đợt 5B: Quản lý Khách hàng/Cơ sở/Tài khoản con, Tài khoản Quản trị 3 Vai trò, CMS Nội dung, Thư viện Media, Sitemap XML & Cài đặt Mẫu Báo cáo

### 1. Tầng Dữ liệu 5-File CMS & Mở rộng Nghiệp vụ Quản trị
- **Feature Module chuẩn 5 file `src/features/cms/`** (đăng ký qua `getCmsRepo()` trong `src/lib/repo-factory.ts`): quản lý đầy đủ `banners`, `pages`, `seo_redirects`, `site_settings` (tự động che ẩn mật khẩu SMTP bằng `••••••••`), và `media_assets` (upload ảnh chuẩn magic bytes JPEG/PNG/WEBP/SVG không chứa script, tối đa 5MB vào bucket `cic-netzero-public`).
- **Kết nối trực tiếp Cài đặt → Báo cáo Word `.docx`:** Nối `src/features/reports/service.ts` đọc trực tiếp từ `cmsService.getSiteSettingsRaw()` để mọi chỉnh sửa `export_description` / `export_footer` trên `/admin/info` phản ánh tức thì vào file Word `.docx` của Đợt 4B.
- **Mở rộng `articles`, `customers`, `companies`, `admin-users`:** Bổ sung CRUD quản trị, tự động `revalidateNetZeroPaths(["/", "/tin-tuc", "/sitemap.xml"])`, chốt chặn `400 SELF_DEMOTION_FORBIDDEN` chống Admin tự hạ quyền/tự khóa/tự xóa chính mình và tự động thu hồi phiên (`session_revoked_at`) khi đổi vai trò hoặc khóa tài khoản.
- **Cập nhật CSP (`next.config.mjs`):** Bổ sung origin của `NEXT_PUBLIC_SUPABASE_URL` cho `img-src`/`connect-src` để hiển thị mượt ảnh upload từ Storage Self-Host lẫn Cloud.

### 2. 21 API Route Handlers + Sitemap XML Công khai + 12 Màn hình Quản trị 5B
- **Quản trị Khách hàng & Tài khoản (`admin`, duyệt trạng thái `admin`/`staff`):** `/admin/customers` (có nút **`+ Thêm khách hàng`**, **`Tải danh sách`** nối thẳng `/api/admin/customers/export` tải `.xlsx` 9 cột, lọc trạng thái, sửa lỗi cuộn ngang & 6 lỗi Console bản cũ), `/admin/companies`, `/admin/customer_childs` (ma trận 5 quyền `Xem/Thêm/Sửa/Xóa/Export`), `/admin/users` (phân quyền 3 vai trò `Quản trị / Nhân viên / Cộng tác viên`).
- **CMS Nội dung, Media & SEO (`admin`, `staff`, `user`):** `MediaPickerModal`, `AdminRichTextEditor` (H2/H3, đậm/nghiêng, danh sách, bảng, link, chèn ảnh từ thư viện, chống XSS), `/admin/banners`, `/admin/news` (có nút bật/tắt **`Hiển thị slide`** lên thanh Tin nhanh Topbar), `/admin/guides`, `/admin/terms`, `/admin/pages`, `/admin/redirects`.
- **Sitemap & Cài đặt Website:** `/admin/sitemaps` + tuyến công khai `/sitemap.xml` (khắc phục triệt để lỗi HTTP `500` bản cũ), `/admin/info` (`admin`/`staff`).

### 3. Kết quả kiểm thử & Đối chiếu trực tiếp với `https://app.netzero2050.vn/admin`
- `npm run ci:gate`: **PASS 100%** (`394` tệp quét secret 0 rò rỉ, `0` lỗ hổng npm, `0` lỗi TS, `0` cảnh báo ESLint, **`17/17` bộ test / `72/72` test cases PASS** gồm `tests/unit/phase5b-admin-cms.test.ts` test RBAC 3 vai trò, chống tự hạ quyền `400`, chặn SVG XSS, CRUD toàn bộ phân hệ, `/sitemap.xml`, che ẩn SMTP & phản ánh tức thì `export_description` vào `word/document.xml`, `AQ-01..AQ-09` mọi file `<= 500` dòng).
- `npm run build`: **PASS 100%** (`76` routes + Edge Middleware `27.1 kB`).
- **Chrome DevTools MCP E2E trên Docker Supabase (`DATA_SOURCE=db`, `cic_netzero`):**
  - Kiểm chứng `13/13` tuyến Đợt 5B + `/sitemap.xml` trả HTTP `200`; chụp đối chiếu `/admin/customers` (29 khách hàng, bấm tải Excel HTTP `200`, `9.029 bytes`, `PK` hợp lệ, không cuộn ngang), `/admin/news` (16 bài viết, mở `AdminRichTextEditor`, test Tạo → kiểm tra xuất hiện trong `/sitemap.xml` → Sửa → Xóa sạch), `/admin/banners`, `/admin/users` (khóa nút tự xóa tài khoản đang đăng nhập), `/admin/info`, `/admin/sitemaps` (`21` URL lập chỉ mục).
  - **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`** cả Desktop (`1280×800`) và Mobile (`390×844`).

---

## [2026-12-03] Giai đoạn 5 – Đợt 5A: Admin Auth 3 Vai trò Tách biệt, Khung Quản trị, Dashboard & Generic CRUD 10 Danh mục Hệ số Phát thải

### 1. Admin Auth & RBAC 3 Vai trò (`admin` / `staff` / `user`)
- **Feature Module chuẩn 5 file (`src/features/admin-users/`):** Kết nối `cic_netzero.admin_profiles` qua `getAdminUserRepo()`, hỗ trợ đăng nhập bằng `username` hoặc `email`, kiểm tra `status = 1`, `deleted_at IS NULL` và `session_revoked_at`.
- **Cách ly hoàn toàn phiên Admin & Khách hàng SaaS:** Nâng cấp `src/lib/auth/edge-session.ts`, `session-cookie.ts`, `tenant-guard.ts` và `src/middleware.ts` để bảo vệ mọi tuyến `/admin/*` bằng cookie riêng `nz_admin_session` (`ADMIN_SESSION_SECRET`); đổi mật khẩu qua `/api/admin/profile` tự động thu hồi mọi phiên cũ.
- **Khắc phục lỗi production cũ:** Sửa triệt để lỗi HTTP `500` trên `/admin/dashboards` và `/admin/factors` (không truyền `emission_id`), loại bỏ hoàn toàn 6 lỗi Console JS và lỗi cuộn ngang Desktop trên bảng dữ liệu.

### 2. Generic CRUD cho Đủ 10 Danh mục Hệ số & Phạm vi (`src/features/admin-catalogs/`)
- Mở rộng `MasterDataRepository` (`mock.repo.ts` + `db.repo.ts`) hỗ trợ Create/Update/Delete kèm bắt lỗi khóa ngoại PostgreSQL `23503` thân thiện bằng tiếng Việt.
- Xây dựng cấu hình khai báo thống nhất (`registry.ts`, `validation.ts`, `service.ts`) + API `/api/admin/dashboard`, `/api/admin/catalogs/[resource]`, `/api/admin/catalogs/[resource]/[id]` (khóa cứng `admin`/`staff`, role `user` nhận `403`).
- Xây dựng `AdminWorkspaceShell` (Sidebar thu gọn `w-64 ↔ w-16` + Mobile Drawer giữ đúng cây menu 1:1 bản gốc, tự ẩn mục theo role), `/admin/login`, `/admin/dashboards`, `/admin/profile` và 10 trang danh mục qua `/admin/[resource]` (`fueles`, `gases`, `annuals`, `emissions`, `factors`, `leakages`, `processes`, `steels`, `green_trees`, `scopes` hỗ trợ cả `?id=1|2|3|12`).

### 3. Kết quả kiểm thử & Đối chiếu trực tiếp với `https://app.netzero2050.vn/admin`
- `npm run ci:gate`: PASS 100% (`338` tệp quét secret 0 rò rỉ, `0` lỗ hổng npm, `0` lỗi TS, `0` cảnh báo ESLint, **`16/16` bộ test / `68/68` test cases PASS** gồm `tests/unit/phase5a-admin-catalogs.test.ts` test cách ly cookie, RBAC 3 vai trò, thu hồi phiên khi đổi mật khẩu, CRUD 10 danh mục & `AQ-01..AQ-09`).
- `npm run build`: PASS 100% (`44` routes + Edge Middleware `27.1 kB`).
- **Chrome DevTools MCP E2E trên Docker Supabase (`DATA_SOURCE=db`, `cic_netzero`):**
  - Kiểm tra truy cập `/admin` khi chưa đăng nhập Admin (dù đang có cookie khách hàng) → chuyển hướng sạch về `/admin/login`.
  - Đăng nhập `admin` / `admin_cic` → `/admin/dashboards` khớp chính xác số liệu production (`29` khách hàng, `22` cơ sở, `3` admin, `23` nhiên liệu, `2` hệ số năm, `8` quá trình, `60` mốc cây xanh, `120` hệ số EF, `137` GWP, `14` rò rỉ, `13` thép, `12` phạm vi, `8` audit logs).
  - Kiểm thử trực tiếp 13/13 tuyến `/admin/*` trả HTTP `200`; bấm trực tiếp nút Thêm (`2031: 0,5432`) → Sửa (`0,5111`) → Xóa qua `ConfirmDialog` trên `/admin/annuals` (PostgreSQL `cic_netzero`), kiểm thử phân trang `/admin/green_trees` (`Trang 1/4 → 2/4`) & Mobile drawer — **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`**.

### 4. Đối chiếu 1:1 từng màn hình với `app.netzero2050.vn/admin` & Tinh chỉnh Đợt 5A
- **Bảng nhóm cha-con 1:1 (`src/components/admin/admin-grouped-catalog-view.tsx`):** Thay bảng phẳng bằng bố cục cha-con giống hệt web cũ cho 3 màn hình:
  - `/admin/gases`: 2 nhóm cha (`AR5`, `AR6`) → danh sách cuộn khí bên trong (`CO2 = 1 [Sửa] [Xóa]`) + nút `+ Thêm khí` tự điền sẵn nhóm cha.
  - `/admin/emissions`: 7 nhóm nguồn phát thải cha → danh sách loại hình con kèm nút xanh **`Hệ số PT`** / **`Hệ số rò rỉ`** / **`Quá trình SX`** dẫn thẳng sang `/admin/factors?emissionId=...`, `/admin/leakages`, `/admin/processes` + nút `+ Thêm loại hình phát thải`.
  - `/admin/steels`: 4 giai đoạn luyện thép → danh sách hệ số `CO₂ / CH₄` + nút `+ Thêm hệ số`.
- **Sidebar 1:1 & Thanh tiện ích xanh đáy (`admin-nav.ts`, `admin-shell.tsx`):** Gỡ 3 mục dư trên menu trái (truy cập qua nút `Hệ số PT` trong `Loại hình phát thải` đúng bản cũ, vẫn giữ đường dẫn trực tiếp & thẻ nhanh trên Dashboard), sửa triệt để chữ `"Quản lý hệ số phát thải n..."` bị cắt (`truncated: false` cho toàn bộ menu) và bổ sung thanh 4 nút tiện ích xanh đáy Sidebar (`Cài đặt`, `Toàn màn hình`, `Trang SaaS`, `Đăng xuất`).
- **Nút hành động & Cột Phạm vi (`admin-catalog-view.tsx`, `registry.ts`):** Đổi nút biểu tượng sang nút có nhãn rõ ràng **`Sửa`** (xanh dương) & **`Xóa`** (đỏ); bổ sung 2 cột **`Giới thiệu`** & **`Lưu ý`** trên `/admin/scopes?id=1|2|3|12` kèm giải mã HTML entity (`DOMParser`) để hiển thị tiếng Việt có dấu sạch hoàn toàn (`v&agrave;` → `và`, `Lưu &yacute;` → `Lưu ý`).
- **Kiểm chứng lại sau tinh chỉnh:** `npm run ci:gate` + `npm run build` PASS 100%, xác minh trực tiếp qua Chrome DevTools MCP các màn `/admin/gases`, `/admin/emissions` → click `Hệ số PT` sang `/admin/factors?emissionId=...` (tự lọc đúng 33 hệ số `Công nghiệp năng lượng`), `/admin/steels`, `/admin/scopes?id=1`, `/admin/fueles` trên Desktop (`1280×800`) và Mobile (`390×844`) — **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`**.

---

## [2026-12-03] Giai đoạn 4 – Đợt 4B: 3 Bộ Xuất Báo cáo Kiểm kê (Word `.docx` A4 2 Trang, Excel Chi tiết `.xlsx` 2 Sheet, Admin Khách hàng `.xlsx`)

### 1. Thư viện & Kiến trúc Xuất Báo cáo
- **Thư viện mới:** Cài đặt `docx` (`npm run security:audit`: `0` lỗ hổng chưa xử lý), thay thế hoàn toàn cơ chế render HTML regex dễ vỡ của `PhpWord` cũ.
- **Bảo mật & Phân quyền:**
  - Nâng cấp `src/lib/auth/tenant-guard.ts` bổ sung `requireAdminSession(allowedRoles)` xác thực tách biệt cookie `nz_admin_session` (trả `401` cho khách hàng/chưa đăng nhập, `403` nếu sai vai trò).
  - Mọi yêu cầu xuất báo cáo kết quả (`/api/reports/results`) kiểm tra nghiêm ngặt cờ **`can_export`** trên cơ sở tương ứng (`403` nếu không được cấp quyền).
- **3 Bộ Xuất Báo cáo (`src/features/reports/`):**
  1. **Báo cáo Tổng Word `.docx` (`results-word.ts` + `results-word-tables.ts`):** 2 trang A4 dọc chuẩn Việt Nam (font `Arial` không vỡ dấu), nhúng logo `public/images/logo-app-green.png`, trích dẫn pháp lý (`site_settings.export_description`, fallback Nghị định 06/2022/NĐ-CP & 119/2025/NĐ-CP & IPCC), **Bảng 1** thông tin cơ sở & kỳ báo cáo (`MIN(start_date)` – `MAX(end_date)`), khung ký **`ĐẠI DIỆN CƠ SỞ XÁC NHẬN`**, ngắt trang `PageBreak` sang **Bảng 2** thống kê Phạm vi 1/2/3 có gộp ô dọc `vMerge`, tổng phát thải, hấp thụ cây xanh, phát thải ròng và chân trang CIC tự đánh số trang.
  2. **Báo cáo Chi tiết Excel `.xlsx` (`results-excel.ts`):** 2 sheet chuẩn chống dính cột (`Tổng hợp` 4 cột + `Chi tiết nguồn phát thải` 24 cột), đóng băng tiêu đề `ySplit: 6`, định dạng số thực `#,##0.00` / `#,##0.##`, auto-width tiếng Việt và trung hòa Formula Injection toàn bộ ô chữ.
  3. **Admin Xuất Danh sách Khách hàng `.xlsx` (`customers-excel.ts` + `GET /api/admin/customers/export`):** 9 cột chuẩn khớp `CustomersExport.php`, tiêu đề xanh NetZero `height = 30`, dòng `height = 24`, auto-width & chống Formula Injection, sẵn sàng gắn vào Admin CMS Giai đoạn 5.
- **UI `/ket-qua-phat-thai` (`src/components/results/results-view.tsx`):** Nối thực tế 2 nút `"Xuất báo cáo tổng"` (`format=docx`) và `"Xuất báo cáo chi tiết"` (`format=xlsx`) kèm bộ lọc `year`, `companyId`, `scopeId`, trạng thái đang xuất & `ToastBanner` xác nhận.

### 2. Kết quả kiểm thử & Đối chiếu trực tiếp với `https://app.netzero2050.vn`
- `npm run ci:gate`: PASS 100% (`307` tệp quét secret 0 rò rỉ, `0` lỗi TS, `0` cảnh báo ESLint, **`15/15` bộ test / `65/65` test cases PASS** gồm `tests/unit/phase4b-reports.test.ts` giải nén kiểm định `word/document.xml` & `word/footer*.xml`, parse ngược 2 sheet `.xlsx`, chống Formula Injection, khóa quyền `can_export` 403 & Admin 401/403, `AQ-01..AQ-09`).
- `npm run build`: PASS 100% (`35` routes + Edge Middleware `27 kB`).
- **Chrome DevTools MCP E2E trên Docker Supabase (`DATA_SOURCE=db`, `http://localhost:3010/ket-qua-phat-thai`) & Đối chiếu 1:1 `https://app.netzero2050.vn/ket-qua-phat-thai`:**
  - Bấm thực tế cả 2 nút xuất báo cáo + kiểm thử bộ lọc năm (`Tất cả = 1.539.807,53`, `Năm 2024 = 340.526,77`, `Năm 2026 = 1.199.280,76`, `Cây xanh = 0` — **khớp 100% mọi mốc số liệu với bản production**).
  - Xác nhận phản hồi HTTP `200`, đúng `Content-Type`, `Content-Disposition` (`bao-cao-tong-cic.docx` `70.9 KB`, `bao-cao-chi-tiet-cic.xlsx` `13.0 KB`), magic bytes `PK`, **0 lỗi Console**, **31/31 Network OK**, **`overflowX: false`**.

---

## [2026-12-03] Giai đoạn 4 – Đợt 4A: 11 Bộ Excel Template Chuẩn Bố Cục, 11 Luồng Import Hàng Loạt & Modal Import UI (`exceljs`)

### 1. Thư viện & Bộ chuẩn bố cục chống "Dính 1 Cục"
- **Thư viện mới:** Cài đặt `exceljs` (`npm run security:audit`: `0` lỗ hổng chưa xử lý).
- **Style Kit (`src/features/spreadsheets/excel-style-kit.ts`):**
  - Tự động tính độ rộng cột có đệm cho tiếng Việt có dấu & mũi tên dropdown (`applySmartColumnWidths`, đảm bảo `width >= 10`, không bao giờ rơi về mặc định `8.43`), tiêu đề xanh NetZero `#079E7A` in đậm chữ trắng (`height: 34`, `wrapText: true`, đóng băng dòng 1 `ySplit = 1`), viền mảnh đồng bộ, định dạng số thực `#,##0.##` và text ngày `@`.
  - Tạo sheet `ThamChiếu` động từ dữ liệu thật `cic_netzero` và gắn OOXML Data Validation trích dẫn chuẩn `'ThamChiếu'!$A$2:$A$N` (loại bỏ hoàn toàn công thức VLOOKUP `#REF!` ở cột ẩn Z của bản PHP cũ).
  - Chống **Excel Formula Injection** (`sanitizeFormulaCell` trung hòa tiền tố `=`, `+`, `-`, `@`, `\t`, `\r`) và kiểm tra magic bytes ZIP `PK` (`50 4B 03 04`), giới hạn `<= 5MB` và `<= 2.000` dòng/lần import.

### 2. 11 Bộ Template & 11 Luồng Import + Sửa lỗi bản PHP cũ
- **11 nhánh đầy đủ:** `fixed`, `mobile`, `leak-mcl`, `leak-pccc`, `leak-xlnt`, `process-cement` (ma trận ngang 15 cột × 16 dòng có merge `D8:O8..D16:O16` & dropdown `C12`/`C16`), `process-steel` (4 giai đoạn kèm `emission_steel_items`), `process-coal`, `electricity`, `steam`, `green-tree`.
- **API & Bảo mật:** `GET /api/spreadsheets/templates/[type]` & `POST /api/spreadsheets/import/[type]` (kiểm tra phiên khách hàng, kiểm tra quyền `can_add` cho từng cơ sở trong file → trả `403` nếu không có quyền, xác thực nguyên tử atomic → trả `422` kèm `rowErrors` và **0 bản ghi lưu nửa chừng** khi có dòng lỗi).
- **UI trên 7 trang tính toán:** Xây dựng `ExcelImportDialog` (`src/components/emissions/excel-import-dialog.tsx`) hiển thị rõ nhánh đang import, link tải mẫu, kéo-thả `.xlsx` và bảng lỗi chi tiết (`Dòng | Cột | Chi tiết lỗi`); tự động chuyển đổi mẫu động trên `Nguồn rò rỉ` (MCL/PCCC/XLNT) và `Quá trình sản xuất` (Xi măng/Thép/Than). Tách `scope-form-fields-router.tsx` & `imports/leak-xlnt.ts` để giữ mọi file dưới ngưỡng `500` dòng (`AQ-01`).
- **Khắc phục lỗi của bản PHP gốc:** Sửa bug `strtoupper('Có') === 'Có'` ở `FixedSourceImport.php`, bug mất trạng thái `"Hoàn thiện"` ở `CementSourceImport.php`, và ghi nhận bug `HomeController.php` cũ lọc `$firstYear = 2024` nhưng nhãn dropdown ghi `"Năm 2026"` (bản mới hiển thị đúng từng năm: `2024 = 340.526,77` và `2026 = 1.199.280,76` tấn CO₂e).

### 3. Kết quả kiểm thử & Đối chiếu trực tiếp với `https://app.netzero2050.vn`
- `npm run ci:gate`: PASS 100% (`298` tệp quét secret 0 rò rỉ, `0` lỗi TS, `0` cảnh báo ESLint, `14/14` bộ test / `61/61` test cases PASS gồm Layout Anti-Squish Audit 11/11 file `.xlsx`, Round-Trip 11/11 nhánh tính `ghg-engine`, Atomic 422, Tenant 403, Fake-file 400, Unauth 401 & `AQ-01..AQ-09`).
- `npm run build`: PASS 100% (`33` routes + Edge Middleware `27 kB`).
- **Chrome DevTools MCP E2E trên Docker Supabase (`DATA_SOURCE=db`, `http://localhost:3010`) & Đối chiếu `https://app.netzero2050.vn`:**
  - Tải đủ `11/11` file `.xlsx` live HTTP `200` + Import thành công `11/11` nhánh (`17` bản ghi) vào PostgreSQL `cic_netzero` và dọn sạch `17/17`.
  - Kiểm thử chọn file trực tiếp trong `ExcelImportDialog` trên `/hap-thu-tu-cay-xanh`, kiểm tra chuyển nhánh động `Nguồn rò rỉ` & `Quá trình sản xuất`, xác nhận **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`** cả Desktop (`1280×800`) và Mobile (`390×844`).
  - Đối chiếu `/ket-qua-phat-thai` với `https://app.netzero2050.vn/ket-qua-phat-thai`: khớp tuyệt đối **`1.539.807,53 tấn CO₂e`** (`Phạm vi 1`: Xi măng `1.199.224,66` + CN năng lượng `1.269,66` + CN SX&XD `407,11` + Than `55,80` + PCCC `0,31`; `Phạm vi 2`: Điện `338.850,00`; `Cây xanh`: `0`).

---

## [2026-12-03] Giai đoạn 3C – Toàn bộ Màn hình Phạm vi 1/2, Cây xanh, Kết quả, Minh chứng Private Storage, Tin tức & Kết nối Docker Supabase Self-Host (`cic_netzero`)

### 1. Hạ tầng Docker Supabase Self-Host & Migration `0008`
- **Migration `0008_widen_numeric_and_detail_kinds.sql`:** Mở rộng các cột số `NUMERIC(18, 6)` → `NUMERIC(28, 6)` trong `cic_netzero.emission_records`, `emission_detail_items`, `emission_steel_items` để tiếp nhận an toàn mọi bản ghi sản lượng/phát thải lịch sử lớn (`>= 10^12`), đồng thời bổ sung `process_steel` vào ràng buộc `detail_kind`.
- **Triển khai & Nạp dữ liệu thật trên Docker (`cic-supabase-selfhost`):** Chạy `npm run db:migrate -- --seed` thành công toàn bộ 8 migrations + `supabase/seed.sql` vào schema cô lập `cic_netzero` (**12 scopes, 22 cơ sở, 30 khách hàng, 160 bản ghi phát thải thật, 29 bài viết**), mở `PGRST_DB_SCHEMAS=public,storage,cic_netzero` trên `supabase-rest` và kết nối `.env.local` sang `DATA_SOURCE=db`.
- **Cập nhật CSP (`next.config.mjs`):** Bổ sung `https://netzero2050.vn` vào `images.remotePatterns` và `Content-Security-Policy` (`img-src`) để ảnh bài viết chính thức của CIC NetZero hiển thị mượt, 0 lỗi CSP.

### 2. Chức năng & Giao diện Đợt 3C (1:1 bản gốc + sửa 6 lỗi cũ)
- **Tầng Service & API (`9` Route Handlers mới):**
  - Mở rộng `EmissionRepository` (`updateRecord`) + 6 builder gọi thuần `ghg-engine` cho đủ **11 nhánh tính toán** + `getScopeWorkspace` + `getResultsSummary`.
  - API `/api/emissions/workspace`, `/api/emissions/records`, `/api/emissions/records/[id]` (`GET/PATCH/DELETE`), `/api/emissions/bulk-delete`, `/api/private-docs/upload` (`<= 5MB`, whitelist JPEG/PNG/WEBP/XLSX/XLS/PDF), `/api/private-docs` (cấp Signed URL 15 phút / stream bảo mật kiểm tra `can_view`), `/api/results`, `/api/articles`, `/api/articles/[slug]`.
- **17 tuyến giao diện mới (10 màn hình chính + 7 trang `/cap-nhat/[id]`):**
  - 7 trang tính toán + 7 trang sửa cho Phạm vi 1 (Nguồn cố định, Nguồn di động, Nguồn rò rỉ 3 nhánh MCL/PCCC/XLNT, Quá trình sản xuất 3 nhánh Xi măng/Thép 4 giai đoạn/Khai thác than), Phạm vi 2 (Điện, Hơi) và Hấp thụ từ cây xanh.
  - Trang `/ket-qua-phat-thai` gộp Phạm vi 1/2/3 + Hấp thụ cây xanh, lọc Năm/Cơ sở/Nguồn, khớp chính xác `1.539.807,53 tấn CO₂e` với bản production.
  - Trang `/tin-tuc` phân trang 5 bài/trang & `/bai-viet/[slug]` (hỗ trợ cả slug cũ `-{legacyId}`, sanitize HTML & ẩn ảnh local 404, chỉ đánh dấu `customer_article_reads` khi người dùng thực sự mở trang và đồng bộ giảm badge chưa đọc Topbar theo thời gian thực).
- **Sửa triệt để 6 lỗi thực tế của web cũ:** Hết đè chữ cột bảng kiểm kê (`EF` / `Nguồn EF`, `Tốc độ TT` / `Từ ngày`), hết tràn số lớn trên thẻ tổng xanh, hiển thị đúng mô tả riêng từng phạm vi, Việt hóa 100% nhãn bảng (`Cơ sở`, `Thao tác`), dùng `ConfirmDialog` + `ToastBanner` + tải minh chứng bảo mật và loại bỏ ảnh vỡ `localhost`.

### 3. Kết quả kiểm thử
- `npm run ci:gate`: PASS 100% (`276` tệp quét secret 0 rò rỉ, `0` lỗi TS, `0` cảnh báo ESLint, `13/13` bộ test / `56/56` test cases PASS bao gồm `phase3c-apis.test.ts` test đủ 11 nhánh công thức & `AQ-01..AQ-09`).
- `npm run build`: PASS 100% (`31` routes + Edge Middleware `27 kB`).
- **Chrome DevTools MCP E2E trên Docker Supabase (`DATA_SOURCE=db`, `http://localhost:3010`):** Xác minh đăng nhập DB thật, đối chiếu 1:1 Nguồn cố định / Nguồn rò rỉ / Quá trình sản xuất / Cây xanh / Kết quả phát thải (`1.539.807,53 tấn CO₂e`) / Tin tức / Chi tiết bài viết; test Tạo → Sửa → Xóa bản ghi thật trong PostgreSQL `cic_netzero`; xác minh giảm badge thông báo Topbar (`15 → 13`), **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`** cả Desktop (`1280×800`) và Mobile (`390×844`).

---

## [2026-12-02] Đồng bộ Giao diện 1:1 với `app.netzero2050.vn` (Phase 3B Alignment) & Cập nhật Quy chuẩn Docs

### 1. Phạm vi thay đổi
- **Quy chuẩn bắt buộc mới trong Docs (`AGENTS.md`, `.agent/rules/04-do-and-dont.md`, `docs/phases/README.md`):** Quy định nguyên tắc **"Giao diện & chức năng giống hệt 1:1 bản gốc `app.netzero2050.vn`, đồng thời chủ động sửa triệt để các lỗi thực tế của web cũ (responsive, dính/đè phần tử, cắt mép, tương phản kém)"**.
- **Tài nguyên gốc (`public/images/`):** Đồng bộ đủ 21 tệp logo/ảnh nền/icon gốc từ `d:\Workspace\netzero\public/` (`logo-cic-orange.png`, `logo-app-white.png`, `logo-app-green.png`, `logo-cic.png`, `banner_1751862532.png`, `background-dashboard.png`, `avatar.png`, `devicon_google.png`, `Facebook.png`, `facebook-img.png`, `youtube-img.png`, `linkedin-img.png`, `notification.png`, `head-icon.png`, `mode-icon.png`, `moon-icon.png`).
- **Đồng bộ 1:1 cả 5 màn hình Phase 3B (giữ nguyên diện mạo gốc + sửa sạch các lỗi cũ):**
  - `/customer/*`: Nền toàn màn hình ảnh rừng–đô thị `banner_1751862532.png` + cột trái kính mờ + logo đôi CIC & NetZero 2050 + input pill + nút gradient xanh + Google/Facebook/Đăng ký xếp dọc + floating MXH phải; sửa độ tương phản nhãn & lỗi đè chữ copyright đáy; bổ sung trường `"Đơn vị công tác *"` và checkbox điều khoản đúng `register.blade.php`.
  - **SaaS Shell:** Chuyển Sidebar sang nền trắng dùng `logo-app-green.png` khớp 100% `left_menu.blade.php`; Top Bar có nút `"Tin nhanh"` gradient + marquee chạy chữ + chuông thông báo lọc `Tất cả / Chưa đọc` + tai nghe liệt kê bài **Hướng dẫn** + nút chuyển **Sáng/Tối** + menu phải (`Thông tin`, `Quản lý cơ sở`, `Quản lý account`, `Đăng xuất`); Footer dùng `logo-cic.png` xanh + floating MXH phải.
  - **Dashboard (`/`):** Nền `background-dashboard.png` phủ lớp sáng dịu, 4 thẻ KPI (thẻ tổng gradient 3 cột Phạm vi + 3 thẻ trắng có sparkline 5 cột đứng, sửa lỗi cắt mép phải ở `1280px`), 3 biểu đồ Recharts xếp dọc full-width 1 hàng/biểu đồ (không đè chữ trục Y), Hoạt động mới nhất dạng thẻ bo tròn chữ xanh + phân trang đánh số `← 1 2 3 ... →`.
  - **Hồ sơ (`/tai-khoan`), Cơ sở (`/tai-khoan/danh-sach-cong-ty`), Khách hàng (`/tai-khoan/danh-sach-user`):** Khớp 1:1 bố cục `profile.blade.php`, `company.blade.php` (có vòng tròn upload logo cơ sở + 6 ô dọc + bảng tiêu đề xanh lá) và `users.blade.php` (bổ sung trường **`Địa chỉ`** trong form, API và bảng + 4 checkbox phân quyền mặc định tick), vẫn giữ nguyên Modal xác nhận `ConfirmDialog` & `ToastBanner`, không đè Footer và responsive Mobile thẻ xếp tầng.

---

## [2026-12-02] Giai đoạn 3B – Auth UI/API, SaaS Workspace Shell, Dashboard (Recharts) & Quản lý Tài khoản/Cơ sở

### 1. Phạm vi thay đổi
- **Thư viện & UI Primitives:** Cài đặt `recharts@^3.11.3`, bổ sung `src/components/ui/confirm-dialog.tsx` (thay thế tuyệt đối `window.confirm`), `src/components/ui/toast-banner.tsx` (auto-dismiss + pause on hover) và `src/lib/format.ts` (định dạng số/ngày chuẩn Việt Nam).
- **Auth & Middleware:** Tạo `src/lib/auth/edge-session.ts` (Web Crypto Edge-safe, fail-closed trên production), `src/middleware.ts`, `src/lib/auth/session-cookie.ts` (xử lý chính xác `iat >= session_revoked_at` khi đổi mật khẩu), `src/lib/auth/supabase-auth.ts`, cùng 9 API `/api/auth/*` (login, register, verify-otp, resend-otp, forgot-password, reset-password, logout, oauth Google/Facebook, callback) và 4 trang `/customer/login`, `/customer/register`, `/customer/active`, `/customer/forget-password`.
- **SaaS Workspace Shell & Dashboard (`/`):** Xây dựng `SaasShell`, `SaasSidebar` (desktop thu gọn `w-64 ↔ w-16` + mobile drawer), `SaasTopbar` (pill Tin nhanh tự động xoay bài, chuông thông báo đếm bài chưa đọc, popover Hỗ trợ CIC, dropdown tài khoản + Đăng xuất), `SaasFooter` CIC, `GET /api/dashboard` và `DashboardView` + `EmissionCharts` (4 thẻ KPI, 3 biểu đồ Recharts 12 tháng/nhóm năm/cột chồng, Hoạt động mới nhất phân trang 5 dòng/trang).
- **Quản lý Tài khoản & Đa cơ sở (`/tai-khoan/*`):** Hoàn thiện 5 API `/api/account/*` và 3 trang `/tai-khoan` (Hồ sơ + Đổi mật khẩu), `/tai-khoan/danh-sach-cong-ty` (CRUD cơ sở có kiểm tra `company_quota`), `/tai-khoan/danh-sach-user` (CRUD tài khoản con + ma trận 5 quyền `Xem/Thêm/Sửa/Xoá/Export`, khóa bởi `assertParentCustomer`).

### 2. Khắc phục lỗi UI phát hiện khi so sánh trực tiếp bản gốc `app.netzero2050.vn` & MCP Audit
- **Đăng nhập:** Khắc phục độ tương phản kém (nhãn xanh trên nền kính mờ) và placeholder bị cắt chữ.
- **Dashboard:** Sửa lỗi thẻ KPI "Phạm vi 3" bị cắt mép phải ở `1280px` và chữ đè trục Y trên biểu đồ cột; tối ưu `prefetch={false}` cho các route đợt 3C/4 giúp sạch tuyệt đối 0 lỗi 404 console và tắt animation trễ để 3 biểu đồ hiển thị tức thì.
- **Hồ sơ (`/tai-khoan`):** Việt hóa 100% nhãn (loại bỏ `EDIT PROFILE`, `Upload New Photo`, `Password`) và tách nút `"Lưu thay đổi"` gọn trong thẻ không đè Footer.

### 3. Kết quả kiểm thử
- `npm run ci:gate`: PASS (`12/12` file test, `50/50` test cases bao gồm `tests/unit/phase3b-apis.test.ts`, `93/93` smoke files, `0` secret leaks, `0` lint warnings).
- `npm run build`: PASS sạch 100% (`24` routes + Edge Middleware `27 kB`).
- **Chrome DevTools MCP E2E (`http://localhost:3010`):**
  - Xác minh redirect Middleware `/` → `/customer/login`, đăng nhập tài khoản mẫu `customer-368@mock.netzero.local` → Dashboard (đổi năm `2026 ↔ 2024`, phân trang Hoạt động) → cập nhật `/tai-khoan` → Thêm/Xóa cơ sở kèm `ConfirmDialog` & `ToastBanner` (quota `1/5 → 2/5 → 1/5`) → Tạo tài khoản con đủ ma trận 5 quyền → Đăng xuất quay về `/customer/login`.
  - **0 lỗi Console**, **24/24 Network 200 OK**, **`overflowX: false`** trên cả Desktop (`1280×800`) và Mobile (`390×844`).

---

## [2026-12-02] Giai đoạn 3A – Tầng Data 5-File, Auth/Tenant Guard, Mail/OTP & Kiểm thử MCP

### 1. Phạm vi thay đổi
- Khóa quy chuẩn kiểm thử thực tế bắt buộc sau mỗi đợt bằng **Chrome DevTools MCP** (0 lỗi Console/Network, test E2E, so sánh giao diện Desktop/Mobile với `app.netzero2050.vn`) vào `AGENTS.md`, `.agent/workflows/before-commit.md`, `.agent/rules/04-do-and-dont.md` và `docs/phases/README.md`.
- Xây đủ 5 Feature Modules chuẩn 5 file (`schema.ts`, `repository.ts`, `mock.repo.ts`, `db.repo.ts`, `service.ts`) nối qua `src/lib/repo-factory.ts`: `master-data`, `companies`, `customers`, `emissions`, `articles` (khóa cứng bằng `AQ-09`).
- Xây lớp bảo mật & tiện ích server-only: `src/lib/auth/session-token.ts` (HMAC-SHA256 tách cookie `nz_customer_session` vs `nz_admin_session` + `session_revoked_at`), `src/lib/auth/tenant-guard.ts` (5 cờ quyền công ty `view/add/edit/delete/export`, chặn sub-user & `company_quota`), `src/lib/mail.ts` (`mock|smtp`), `src/lib/logger-db-sink.ts` (đẩy lỗi vào `cic_netzero.system_error_logs`).
- Bổ sung `GET /api/master-data/summary`, `src/app/icon.svg` & `public/favicon.ico` (khắc phục lỗi 404 `/favicon.ico` được phát hiện trong lúc chạy Chrome DevTools MCP).

### 2. Kết quả kiểm thử
- `npm run ci:gate`: PASS (`11/11` file test, `45/45` test cases, `0` secret leaks, `0` lint warnings).
- `npm run build`: PASS (`/`, `/_not-found`, `/api/health`, `/api/master-data/summary`, `/icon.svg`).
- Chrome DevTools MCP (`http://127.0.0.1:3000`): **0 lỗi Console**, **15/15 Network 200 OK**, `/api/health` và `/api/master-data/summary` trả 200 kèm `X-Request-Id` và structured JSON log, `overflowX: false`.

---

## [2026-12-02] Giai đoạn 2 – GHG Pure Calculation Engine (11 Nhánh) & Golden Regression Audit

### 1. Phạm vi thay đổi
- Triển khai 14 tệp thuần TypeScript trong `src/features/ghg-engine/` (0 import DB/Next/React, giới hạn `<= 350` dòng/tệp được khóa tự động bằng `AQ-08` trong `tests/unit/architecture-quality.test.ts`):
  - `shared/units.ts`, `shared/gwp.ts`
  - Scope 1: `fixed-combustion.ts`, `mobile-combustion.ts`, `leak-mcl.ts`, `leak-pccc.ts`, `leak-xlnt.ts`, `process-cement.ts` (kèm `calculateProcessCementMonthly`), `process-steel.ts`, `process-coal.ts`
  - Scope 2: `electricity.ts`, `steam.ts`
  - Hấp thụ cây xanh: `green-tree.ts`
- Bổ sung 2 bộ kiểm thử `tests/unit/ghg-engine/engines.unit.test.ts` & `golden-regression.test.ts` đối chiếu trực tiếp toàn bộ 160 bản ghi production.

### 2. Phát hiện quan trọng từ Golden Regression Audit trên dữ liệu thật (`netzerlwfeoj_db`)
1. **Lỗi chính tả trong bảng `factors` thật (`legacy_id = 18`):** Dầu Diesel (DO) – Công nghiệp năng lượng đang ghi tên khí là `'N20'` (số 0) thay vì `'N2O'` (chữ O) với giá trị `0.6`, khiến PHP cũ bỏ qua và rơi về mặc định `1.0`. Cần rà soát chuẩn hóa tên thành `'N2O'` khi Cutover Production (sau khi xác nhận với chuyên gia GHG CIC).
2. **Thay đổi công thức lịch sử trước tháng 06/2026:** Bản ghi Đốt cố định/di động trước `2026-06-01` dùng thang chia `/1e9`, còn toàn bộ `24/24` bản ghi từ `2026-06-01` trở đi khớp công thức hiện hành (`/1000`).
3. **Bản ghi Khai thác than trước `2026-06-19` (`253, 259, 260, 281, 282`):** Được lưu trước khi PHP sửa `processCoal` nhân `coef * 0.00067`.
4. **Import Xi măng 12 tháng (`CementSourceImport.php`):** Cộng phát thải từng tháng riêng lẻ rồi lưu tổng `CaO%` 12 tháng; đã tách sẵn hàm `calculateProcessCementMonthly` cho Giai đoạn 4.

---

## [2026-12-02] Giai đoạn 1 – SQL Migrations (`0001`..`0007`), Seed & Script chuyển đổi từ MySQL

### 1. Phạm vi thay đổi
- Tạo đủ 7 file SQL Migration trong `supabase/migrations/` cô lập 100% trong schema `cic_netzero` (29 bảng, 100% bật RLS, mọi hàm gắn `SET search_path = cic_netzero, public`, trigger `set_updated_at` & `log_audit_event`, 2 bucket `cic-netzero-public` / `cic-netzero-private-docs`, 4 RPC atomic & dashboard aggregation).
- Tạo bộ CLI script: `scripts/migrate-db.mjs` (`db:migrate`, `db:migrate:dry`, `db:reset`), `scripts/migrate-from-mysql-dump.mjs` (`db:extract-mysql`), `scripts/backup-restore-db.mjs` (`db:backup`, `db:restore`).
- Trích xuất dữ liệu chuẩn hóa từ `d:\Workspace\netzero\database\netzerlwfeoj_db_2026-12-02.sql` → `supabase/seed.sql` và 24 tệp `src/mocks/data/*.json` (giữ đủ 10 bảng hệ số phát thải, 160 `emission_records`, 45 `emission_detail_items`, 45 `emission_steel_items`, 29 `articles` gồm cả `contents` + `services`, `customer_article_reads`; ẩn danh PII an toàn cho Git).
- Bổ sung `src/lib/db-schemas.ts` + 4 bộ test tự động (`db.schema.test.ts`, `db.rls.test.ts`, `db.audit.test.ts`, `seed.test.ts`) và tích hợp `db:seed:check` vào `npm run ci:gate`.

### 2. Lệnh chạy khi kết nối Supabase Cloud (hoặc sau này là Viettel Self-Host)
```bash
# 1. Điền DATABASE_URL (PostgreSQL URI) vào .env.local
# 2. Trên Supabase Dashboard -> Settings -> API -> Exposed schemas: thêm `cic_netzero`
# 3. Chạy migration + seed an toàn (idempotent, chỉ tác động schema cic_netzero):
npm run db:migrate -- --seed
```
- **Lưu ý Cutover dữ liệu thật (chứa email/SĐT thật):** Chạy cục bộ `node scripts/migrate-from-mysql-dump.mjs --include-pii --no-mocks --sql-out supabase/backups/prod-seed.sql` (thư mục `supabase/backups/` đã nằm trong `.gitignore`, tuyệt đối không commit).

---

## [2026-12-02] Giai đoạn 0 – Khởi tạo Dự án `cic-netzero-web` (Next.js 14 + Supabase)

### 1. Phạm vi thay đổi
- Khởi tạo repository mới tại `D:\Workspace\netzero-web` (tách biệt hoàn toàn với bản Laravel tham chiếu `d:\Workspace\netzero`).
- Đồng bộ chuẩn quản trị & chất lượng từ `D:\Workspace\robot-web`:
  - Kiến trúc 4 lớp (`UI → service → repository → mock|db`) + `src/lib/repo-factory.ts`.
  - Hỗ trợ song song **Supabase Cloud** (hiện tại) và **Supabase Self-Host Viettel** (sau này) qua `SUPABASE_DB_SCHEMA=cic_netzero` và `SUPABASE_AUTH_URL` optional.
  - Structured JSON Logger (`src/lib/logger.ts`) tự động ẩn secret/PII, gắn `requestId`, hỗ trợ error sink.
  - Bộ CI Gate (`npm run ci:gate`): Secret Scan, Dependency Audit, Typecheck, ESLint (`--max-warnings=0`), Vitest (Architecture + Env/Logger + Health), Smoke Test.
  - Endpoint giám sát sức khỏe hệ thống: `GET /api/health`.

### 2. Lưu ý DB & Hạ tầng đã xác minh trước khi sang Giai đoạn 1
- Đã trích xuất bản production DB mới nhất từ HostingViet (`netzerlwfeoj_db`, 31 bảng, 840 dòng, cập nhật tới 18/11/2026) lưu tại `d:\Workspace\netzero\database\netzerlwfeoj_db_2026-12-02.sql`.
- Đã kiểm chứng chéo toàn bộ source code: **giữ lại** bảng `services` (Hướng dẫn & Điều khoản) và `customer_contents` (trạng thái đã đọc bài viết); loại bỏ 5 bảng thực sự chết (`orders`, `contacts`, `analytics`, `excels`, `file_items`).
- Đã kiểm chứng SMTP Gmail cũ (`noreplymail.info68@gmail.com`) bị lỗi `535-5.7.8 BadCredentials` → cấu hình `MAIL_MODE=mock` cho dev cho tới khi được cấp SMTP mới.

### 3. Biến môi trường mới (`.env.example`)
- `DATA_SOURCE`, `NEXT_PUBLIC_SITE_URL`, `LOG_LEVEL`
- `SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_AUTH_URL`, `SUPABASE_PUBLIC_URL`, `SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_SCHEMA=cic_netzero`, `SUPABASE_STORAGE_BUCKET=cic-netzero-public`, `SUPABASE_PRIVATE_DOCS_BUCKET=cic-netzero-private-docs`, `DATABASE_URL`
- `ADMIN_SESSION_SECRET`, `CUSTOMER_SESSION_SECRET`
- `GOOGLE_OAUTH_ENABLED`, `FACEBOOK_OAUTH_ENABLED`
- `MAIL_MODE`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM_NAME`, `MAIL_FROM_ADDRESS`

### 4. Tác động tới Production đang chạy
- **Chưa tác động** tới `app.netzero2050.vn` (HostingViet) hay VM Viettel (`171.244.61.130`).
- **Bước tiếp theo (Giai đoạn 1):** Viết 7 migration SQL (`0001`..`0007`) cho schema `cic_netzero` và script chuyển đổi dữ liệu từ dump production.
