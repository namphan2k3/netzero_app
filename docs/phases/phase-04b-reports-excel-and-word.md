# Giai đoạn 4B: 3 Bộ Xuất Báo cáo Kiểm kê (Word `.docx`, Excel Chi tiết `.xlsx`, Admin Khách hàng `.xlsx`)

- **Trạng thái:** ✅ Hoàn thành (`2026-12-03` — PASS 100% `ci:gate` 65/65 tests, `next build` & Chrome DevTools MCP E2E live trên Docker Supabase `cic_netzero`)
- **Thời gian dự kiến:** 2–3 ngày
- **Phụ thuộc cài mới:** **`docx`** (thư viện tạo file `.docx` OOXML chuẩn, loại bỏ hoàn toàn cơ chế regex HTML dễ vỡ của `PhpWord` cũ).

---

## 1. Đặc tả 3 Bộ Xuất Báo cáo Chuẩn

### 1.1. Báo cáo Tổng Kiểm kê dạng Word (`GET /api/reports/results?format=docx`)
Thay thế `ResultsWordExport.php` + `results-word.blade.php` / `results_pdf.blade.php`, giữ nguyên cấu trúc **2 trang A4 dọc chuẩn kiểm kê KNK Việt Nam**:
- **Bảo vệ quyền:** `requireCustomerSession()` + kiểm tra cờ **`can_export`** trên cơ sở được chọn (`403` nếu không có quyền).
- **Trang 1 (Thông tin cơ sở & Xác nhận):**
  - Bảng tiêu đề đầu trang 2 cột (không viền hoặc viền mảnh): Trái là Logo cơ sở (hoặc Logo NetZero/CIC dự phòng từ `public/images/logo-app-green.png`), Phải là tiêu đề in hoa đậm **`BÁO CÁO KẾT QUẢ KIỂM KÊ PHÁT THẢI KHÍ NHÀ KÍNH`** (kèm năm báo cáo nếu có lọc năm).
  - Đoạn căn cứ pháp lý (lấy `description_export` từ `site_settings`, fallback chuẩn: *Nghị định 06/2022/NĐ-CP, Nghị định 119/2025/NĐ-CP, Thông tư hướng dẫn và hướng dẫn IPCC*).
  - **Bảng 1 — Thông tin cơ sở thực hiện kiểm kê** (2 cột có viền mảnh, nền nhạt cột nhãn): Tên công ty, Mã số thuế, Số điện thoại, Email, Địa chỉ, Lĩnh vực hoạt động, Thời điểm bắt đầu báo cáo (`MIN(start_date)`), Thời điểm kết thúc báo cáo (`MAX(end_date)`), Tổng lượng phát thải (`tấn CO₂e`), Lượng hấp thụ từ cây xanh (`tấn CO₂e`) và Phát thải ròng (`tấn CO₂e`).
  - Khung ký xác nhận: **`ĐẠI DIỆN CƠ SỞ XÁC NHẬN`** + khoảng trống ký + Tên công ty in hoa đậm.
  - Chân trang (Footer): *`"Báo cáo này được thực hiện bởi phần mềm NetZero2050 thuộc sở hữu của Công ty Cổ phần Công nghệ và Tư vấn CIC"`* + số trang tự động.
- **Trang 2 (Ngắt trang `PageBreak` — Bảng thống kê phát thải):**
  - Lặp lại header tiêu đề báo cáo.
  - **Bảng 2 — Bảng thống kê kết quả tính toán phát thải khí nhà kính:** 4 cột (`Phạm vi` gộp ô dọc `verticalMerge` cho `Phạm vi 1 / 2 / 3` | `Nguồn phát thải` | `Lượng phát thải (tấn CO₂e)` căn phải | `%` căn phải).
  - Hàng tổng đậm nền xanh nhạt: **`TỔNG LƯỢNG PHÁT THẢI`** (`100%`) và **`HẤP THỤ TỪ CÂY XANH`**.
  - Font chữ đồng nhất hỗ trợ 100% tiếng Việt có dấu (`Calibri` / `Arial`), lề trang A4 chuẩn (`margin: 1440` twips / ~2.5cm), bảng width `100%` không bao giờ tràn lề hay vỡ cột.

### 1.2. Báo cáo Chi tiết Kiểm kê dạng Excel (`GET /api/reports/results?format=xlsx`)
Thay thế `ResultsExcelExport.php`, nâng cấp thành **2 Sheet định dạng chuẩn đẹp (không dính cột)**:
- **Bảo vệ quyền:** `requireCustomerSession()` + kiểm tra **`can_export`**.
- **Sheet 1 (`Tổng hợp`):**
  - Banner tiêu đề `A1:D4` (Tên báo cáo, Tên công ty, Địa chỉ, Kỳ báo cáo & Ngày xuất báo cáo).
  - Bảng tổng hợp Phạm vi 1/2/3 (`Phạm vi` | `Nguồn phát thải` | `Lượng phát thải (tấn CO₂e)` | `%`), dòng `TỔNG LƯỢNG PHÁT THẢI`, `HẤP THỤ TỪ CÂY XANH`, và `PHÁT THẢI RÒNG (NET EMISSION)`.
  - Độ rộng cột tính tự động (`A=20`, `B=38`, `C=26`, `D=14`), số lưu dạng numeric chuẩn (`#,##0.00`).
- **Sheet 2 (`Chi tiết nguồn phát thải`):**
  - Khối tiêu đề đầu bảng (`A1:X4`) + dòng trống + bảng dữ liệu từ `A6` với đầy đủ cột tham chiếu `ResultsExcelExport.php`: `STT`, `Tên hoạt động`, `Phạm vi`, `Nhóm nguồn`, `Cơ sở`, `Nguồn phát thải`, `Nhiên liệu / Khí`, `Năm hệ số`, `Số lượng`, `Nhiệt lượng`, `Đơn vị`, `Hệ số GWP`, `Ngày bắt đầu`, `Ngày kết thúc`, `Ghi chú`, `Minh chứng`, `Nhiệt trị mặc định`, `CO₂`, `CH₄`, `N₂O`, `Kết quả (t CO₂e)`, `Tên cây`, `Tuổi cây`, `Loại & Tăng trưởng`.
  - Freeze pane ở hàng tiêu đề bảng (`ySplit: 6`), auto-width toàn bộ 24 cột (không dính chữ), viền mảnh `#CBD5E1`, nền tiêu đề xanh NetZero `#079E7A`, mọi chuỗi user đi qua bộ chống Formula Injection (`=+-@`).

### 1.3. Xuất Danh sách Khách hàng Admin (`GET /api/admin/customers/export`)
Thay thế `CustomersExport.php` (tính năng đồng bộ mới nhất từ HostingViet):
- **Bảo vệ quyền:** Kiểm tra phiên Admin (chuẩn bị sẵn `requireAdminSession(['admin'])` để Giai đoạn 5 gắn trực tiếp vào trang Quản lý khách hàng Admin; từ chối `401/403` với mọi customer thường).
- **9 cột chuẩn:** `STT`, `Tên khách hàng`, `Số điện thoại`, `Email`, `Số cơ sở được thêm`, `Danh sách cơ sở`, `Danh sách account`, `Quyền tạo account`, `Trạng thái`.
- Tiêu đề nền xanh NetZero chữ trắng `height = 30`, dòng dữ liệu `height = 24`, auto-width có đệm tiếng Việt, chống Formula Injection cho mọi cột text.

---

## 2. Kết nối UI trên `/ket-qua-phat-thai` (`src/components/results/results-view.tsx`)
- Nút **`"Xuất báo cáo tổng"`**: gọi `GET /api/reports/results?format=docx&year=...&companyId=...&scopeId=...` → tự tải file `bao-cao-tong-{companySlug}-{year}.docx` (hiển thị trạng thái đang tải + Toast xác nhận).
- Nút **`"Xuất báo cáo chi tiết"`**: gọi `GET /api/reports/results?format=xlsx&year=...&companyId=...&scopeId=...` → tự tải file `bao-cao-chi-tiet-{companySlug}-{year}.xlsx`.
- Tôn trọng tuyệt đối cờ quyền `canExport`: nếu user không có quyền xuất ở cơ sở đang chọn, hiện Toast cảnh báo rõ ràng và API trả `403`.

---

## 3. Tổ chức Mã nguồn Đợt 4B (Mỗi file `<= 350` dòng theo `AQ-01`)
- `src/features/reports/results-word.ts` — Sinh tài liệu Word `.docx` 2 trang A4 bằng `docx`.
- `src/features/reports/results-excel.ts` — Sinh workbook Excel 2 sheet (`Tổng hợp` + `Chi tiết`) dùng lại `excel-style-kit.ts`.
- `src/features/reports/customers-excel.ts` — Sinh workbook Excel Danh sách khách hàng Admin dùng lại `excel-style-kit.ts`.
- `src/features/reports/service.ts` — Điều phối truy vấn dữ liệu tổng hợp + chi tiết + `site_settings` cho 3 bộ báo cáo.
- `src/app/api/reports/results/route.ts` & `src/app/api/admin/customers/export/route.ts`.

---

## 4. Kế hoạch Kiểm thử Bắt buộc (DoD Đợt 4B)
1. **Unit & Binary Parse-Back Tests (`tests/unit/phase4b-reports.test.ts`):**
   - Test `GET /api/reports/results?format=xlsx`: đọc ngược bằng `exceljs`, kiểm tra đủ 2 sheet (`Tổng hợp` + `Chi tiết nguồn phát thải`), tổng phát thải khớp chính xác với `/api/results`, mọi cột đều có `width >= 10`, giá trị số là `number`, chống Formula Injection (`=SUM(...)` bị escape thành chuỗi an toàn).
   - Test `GET /api/reports/results?format=docx`: kiểm tra magic bytes ZIP `PK`, giải nén/kiểm tra `word/document.xml` chứa đủ tiêu đề báo cáo, căn cứ Nghị định 06/2022 & 119/2025, tên công ty, tổng phát thải và dòng `HẤP THỤ TỪ CÂY XANH`.
   - Test `403` khi user không có quyền `can_export` và `401/403` khi customer gọi `/api/admin/customers/export`.
   - Test hàm sinh `buildAdminCustomersWorkbook()` có đủ 9 cột, đúng chiều cao & độ rộng, chống Formula Injection.
2. **`npm run ci:gate` & `npm run build`:** PASS 100%.
3. **Chrome DevTools MCP E2E trên `/ket-qua-phat-thai` (Docker Supabase `DATA_SOURCE=db`):**
   - Bấm thực tế cả 2 nút `"Xuất báo cáo tổng"` (`.docx`) và `"Xuất báo cáo chi tiết"` (`.xlsx`), xác minh phản hồi HTTP `200`, đúng `Content-Type` và `Content-Disposition`, **0 lỗi Console, 0 lỗi Network, `overflowX: false`** Desktop/Mobile.
