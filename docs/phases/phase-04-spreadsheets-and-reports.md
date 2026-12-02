# Giai đoạn 4: Hệ thống 11 Bộ Excel Template/Import & 3 Bộ Báo cáo Excel/Word

- **Trạng thái:** ⬜ Chờ Giai đoạn 3
- **Thời gian dự kiến:** 6–8 ngày
- **Đầu vào:** Hoàn thành Giai đoạn 2 (`ghg-engine`) và Giai đoạn 3 (SaaS Frontend + Tenant Guard).

---

## 1. Mục tiêu Giai đoạn 4
Chuyển đổi trọn vẹn **34 lớp Export + 11 lớp Import** từ PHP (`maatwebsite/excel` + `PhpWord`) sang hệ thống **`src/features/spreadsheets/`** sử dụng **`exceljs`** và **`docx`** chạy trên Next.js Route Handlers (Node.js runtime), giữ nguyên trải nghiệm nhập liệu hàng loạt bằng Excel có **Dropdown Data Validation** và xuất báo cáo chuẩn định dạng kiểm kê.

---

## 2. Danh sách 11 Bộ Template Excel & Import (`exceljs`)

Mỗi bộ gồm **2 Sheet**: Sheet 1 (`DuLieu` – có công thức/dropdown chọn công ty, nhiên liệu, khí, trạng thái, ngày bắt đầu/kết thúc) và Sheet 2 (`ThamChieu` – dữ liệu động lấy từ 10 bảng hệ số + danh sách công ty của khách hàng đang đăng nhập):

| # | Nhánh kiểm kê | Endpoint Tải Template (`GET`) | Endpoint Import (`POST`) | Tham chiếu PHP cũ |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Đốt cố định | `/api/spreadsheets/templates/fixed` | `/api/spreadsheets/import/fixed` | `FixedSourceTemplateExport` / `FixedSourceImport` |
| 2 | Đốt di động | `/api/spreadsheets/templates/mobile` | `/api/spreadsheets/import/mobile` | `ScopeOneController::exportTemplateMobile` / `importMobileSource` |
| 3 | Rò rỉ MCL | `/api/spreadsheets/templates/leak-mcl` | `/api/spreadsheets/import/leak-mcl` | `LeakMCLSourceTemplateExport` / `MclImport` |
| 4 | Rò rỉ PCCC | `/api/spreadsheets/templates/leak-pccc` | `/api/spreadsheets/import/leak-pccc` | `LeakPCCCSourceTemplateExport` / `PcccImport` |
| 5 | Rò rỉ XLNT | `/api/spreadsheets/templates/leak-xlnt` | `/api/spreadsheets/import/leak-xlnt` | `LeakXLNTSourceTemplateExport` / `XlntImport` |
| 6 | SX Xi măng | `/api/spreadsheets/templates/process-cement` | `/api/spreadsheets/import/process-cement` | `ProcessCementSourceTemplateExport` / `CementSourceImport` |
| 7 | SX Thép | `/api/spreadsheets/templates/process-steel` | `/api/spreadsheets/import/process-steel` | `SteelSourceTemplateExport` / `SteelSourceImport` |
| 8 | Khai thác than | `/api/spreadsheets/templates/process-coal` | `/api/spreadsheets/import/process-coal` | `CoalSourceTemplateExport` / `CoalSourceImport` |
| 9 | Điện (Scope 2) | `/api/spreadsheets/templates/electricity` | `/api/spreadsheets/import/electricity` | `ElectricitySourceTemplateExport` / `ElectricitySourceImport` |
| 10 | Hơi (Scope 2) | `/api/spreadsheets/templates/steam` | `/api/spreadsheets/import/steam` | `SteamSourceTemplateExport` / `SteamSourceImport` |
| 11 | Cây xanh | `/api/spreadsheets/templates/green-tree` | `/api/spreadsheets/import/green-tree` | `GreenTreeSourceTemplateExport` / `GreenTreeSourceImport` |

### Quy chuẩn an toàn khi Import Excel
1. Kiểm tra MIME + magic bytes `.xlsx`, giới hạn dung lượng `<= 5 MB` và tối đa `2.000` dòng/lần import.
2. Kiểm tra quyền `can_add` cho **từng `company_id`** xuất hiện trong file Excel.
3. Validate từng dòng bằng Zod; nếu có lỗi, **không ghi nửa chừng** — trả JSON danh sách lỗi chi tiết `{ rowNumber, column, message }` để UI hiển thị bảng lỗi rõ ràng.
4. Tính toán toàn bộ qua `ghg-engine`, sau đó ghi 1 lần bằng RPC atomic `create_emission_batch`.

---

## 3. Ba Bộ Export Báo cáo
1. **Export Kết quả Kiểm kê dạng Excel (`/api/reports/results?format=xlsx`)** — thay `ResultsExcelExport.php`:
   - Kiểm tra cờ quyền `can_export` trên `company_memberships`.
   - Tổng hợp theo Phạm vi 1, Phạm vi 2, Hấp thụ cây xanh, Tổng phát thải ròng (Net Emission), kèm metadata công ty & kỳ kiểm kê.
2. **Export Báo cáo Kiểm kê dạng Word (`/api/reports/results?format=docx`)** — thay `ResultsWordExport.php`:
   - Dùng thư viện **`docx`** tạo cấu trúc tài liệu chuẩn (Trang bìa + Logo `logo_cic`/`logo_app` + `description_export`/`footer_export` từ `site_settings`, bảng kết quả từng phạm vi, tổng hợp ròng, chân trang đánh số trang).
   - Loại bỏ hoàn toàn cơ chế regex HTML dễ vỡ của `PhpWord` cũ.
3. **Export Danh sách Khách hàng Admin (`/api/admin/customers/export`)** — thay `CustomersExport.php` (tính năng mới nhất vừa đồng bộ ngày 26/06/2026 từ HostingViet):
   - Bảo vệ bởi `requireAdmin(['admin'])`, chống CSV/Excel Formula Injection (escape tiền tố `=`, `+`, `-`, `@`).

---

## 4. Tiêu chí Nghiệm thu (DoD Giai đoạn 4)
- [ ] Round-trip Unit Test cho cả 11 bộ: sinh Template `.xlsx` → điền dữ liệu mẫu bằng `exceljs` → đẩy qua parser Import → xác minh kết quả tính khớp `ghg-engine` và lưu thành công.
- [ ] Test chống Excel Formula Injection & test kiểm tra báo lỗi dòng sai định dạng.
- [ ] Test sinh file `.docx` & `.xlsx` kết quả kiểm kê hợp lệ (mở sạch bằng Microsoft Word / Excel / LibreOffice).
- [ ] `npm run ci:gate` và `npm run build` PASS 100%.
