# Giai đoạn 4A: 11 Bộ Excel Template Chuẩn Bố Cục & 11 Luồng Import Hàng Loạt

- **Trạng thái:** ✅ Hoàn thành (`2026-12-03` — PASS 100% `ci:gate` 61/61 tests, `next build` & Chrome DevTools MCP E2E live trên Docker Supabase `cic_netzero`)
- **Thời gian dự kiến:** 4–5 ngày
- **Phụ thuộc cài mới:** **`exceljs`** (duy nhất 1 thư viện chuẩn Node.js hỗ trợ full styling, column width, merged cells, borders, freeze panes & OOXML Data Validation).

---

## 1. Cấu trúc 11 Bộ Template Excel (Khớp 100% cột bản gốc + Sửa lỗi định dạng & bug cũ)

Tất cả 11 file `.xlsx` đều gồm **2 Sheet**:
- **Sheet 1 (`Mẫu nhập liệu`):** Tiêu đề xanh NetZero `#079E7A` in đậm chữ trắng (`height: 34`, `wrapText: true`, đóng băng dòng 1), 1–2 dòng mẫu sinh từ dữ liệu thật của cơ sở người dùng, dropdown Data Validation áp cho dòng `2..200`, độ rộng cột tính tự động có đệm tiếng Việt (**tuyệt đối không co dính cột**).
- **Sheet 2 (`ThamChiếu`):** Dữ liệu danh mục động từ `cic_netzero` (nguồn phát thải, ấn bản GWP, nhiên liệu/môi chất lạnh, danh sách cơ sở người dùng có quyền `can_add`, trạng thái `Hoàn thiện` / `Bản Nháp`), định dạng bảng sạch sẽ dễ tra cứu.

### Bảng đặc tả chi tiết 11 Template & ánh xạ `ghg-engine`

| # | Mã `type` | Nhánh kiểm kê | Cấu trúc cột Sheet `Mẫu nhập liệu` | Cột Dropdown → `'ThamChiếu'` | Hàm `ghg-engine` & Sửa lỗi PHP cũ |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `fixed` | Đốt cố định (Scope 1) | `A` Nguồn phát thải · `B` Hệ số GWP · `C` Loại nhiên liệu · `D` Cơ sở · `E` Đơn vị tính *(mặc định `Nghìn tấn`)* · `F` Số lượng sử dụng · `G` Nhiệt trị · `H` Dùng nhiệt trị mặc định (`Có`/`Không`) · `I` Ngày từ · `J` Ngày đến · `K` Ghi chú · `L` Trạng thái | `A, B, C, D, E, H, L` | `calculateFixedCombustion` · Sửa bug PHP cũ `strtoupper('Có')` luôn sai |
| 2 | `mobile` | Đốt di động (Scope 1) | Giống `fixed` nhưng lọc đúng danh mục con `nguon-di-dong` & nhiên liệu di động | `A, B, C, D, E, H, L` | `calculateMobileCombustion` |
| 3 | `leak-mcl` | Rò rỉ Môi chất lạnh | `A` Nguồn phát thải · `B` Hệ số GWP · `C` Loại môi chất lạnh · `D` Cơ sở · `E` Option (`1` nạp thêm / `2` thiết bị) · `F` Lượng nạp thêm (Kg) · `G` Lượng lắp đặt mới (Kg) · `H` Lượng có sẵn (Kg) · `I` Lượng thải bỏ (Kg) · `J` Ngày từ · `K` Ngày đến · `L` Ghi chú · `M` Trạng thái | `A, B, C, D, E("1,2"), M` | `calculateLeakMcl` (Option 1 & 2) · Bỏ cột `Số lượng sử dụng` thừa gây nhầm lẫn ở bản cũ nhưng vẫn tương thích nếu file cũ có |
| 4 | `leak-pccc` | Rò rỉ Bình chữa cháy CO₂ | `A` Nguồn phát thải · `B` Hệ số GWP · `C` Cơ sở · `D` Option (`1` mặc định 5% / `2` tự nhập) · `E` Hệ số rò rỉ (%) · `F` Loại bình (Kg) · `G` Tổng số lượng bình · `H` Số bình đã dùng · `I` Ngày từ · `J` Ngày đến · `K` Ghi chú · `L` Trạng thái | `A, B, C, D("1,2"), L` | `calculateLeakPccc` |
| 5 | `leak-xlnt` | Rò rỉ Xử lý nước thải | `A` Nguồn phát thải · `B` Hệ số GWP · `C` Cơ sở · `D` Loại nước thải · `E` Hình thức xử lý nước thải · `F` Option (`1` quan trắc / `2` nhân sự) · `G` BOD vào · `H` BOD ra · `I` N (amoni) vào · `J` N (amoni) ra · `K` Tổng lưu lượng (m³) · `L` Tổng nhân viên · `M` Ngày công/năm · `N` Giờ làm/ngày · `O` Hệ số BOD (`40`) · `P` Ngày từ · `Q` Ngày đến · `R` Ghi chú · `S` Trạng thái | `A, B, C, D, E, F("1,2"), S` | `calculateLeakXlnt` (Option 1 & 2) · Sửa lỗi chính tả `"nuớc thải"` bản cũ |
| 6 | `process-cement` | SX Xi măng (Ma trận 12 tháng) | **Bố cục ngang 15 cột × 16 dòng** đúng `CementSourceDataSheet.php`: `A` STT · `B` Mục (15 chỉ tiêu: Đá vôi, Sét, CaO/MgO đá vôi, CaO/MgO sét, Clanhke, Clanhke tự SX, Clanhke mua vào, Xi măng, Cơ sở, Ngày từ, Ngày đến, Ghi chú, Trạng thái) · `C` ĐVT / Thông tin · `D..O` `Tháng 1`..`Tháng 12`. Gộp ô `D8:O8`..`D16:O16`, nền vàng nhạt `#FEF9C3` vùng nhập liệu tháng | `C12` (Cơ sở), `C16` (Trạng thái) | `calculateProcessCementMonthly` (tính riêng từng tháng rồi cộng tổng) · Sửa bug PHP cũ không nhận `"Hoàn thiện"` do lệch hoa/thường |
| 7 | `process-steel` | SX Thép (4 giai đoạn) | `A` Hệ số GWP · `B` Cơ sở · `C` GĐ1: Sản lượng cốc (tấn) · `D` Thu hồi sản phẩm phụ (`Có`/`Không`) · `E` GĐ2: Sản lượng thiêu kết · `F` GĐ3: Sản phẩm gang · `G` GĐ3: Gang chuyển luyện thép · `H` Dùng lò EAF (`Có`/`Không`) · `I` Sản lượng EAF · `J` Dùng lò BOF (`Có`/`Không`) · `K` Sản lượng BOF · `L` Dùng lò OHF (`Có`/`Không`) · `M` Sản lượng OHF · `N` Ngày từ · `O` Ngày đến · `P` Ghi chú · `Q` Trạng thái | `A, B, D, H, J, L, Q` | `calculateProcessSteel` + lưu đủ `emission_steel_items` |
| 8 | `process-coal` | Khai thác than | `A` Hệ số GWP · `B` Cơ sở · `C` Trong khai thác: Hầm lò (tấn) · `D` Trong khai thác: Lộ thiên (tấn) · `E` Sau khai thác: Hầm lò (tấn) · `F` Sau khai thác: Lộ thiên (tấn) · `G` Ngày từ · `H` Ngày đến · `I` Ghi chú · `J` Trạng thái | `A, B, J` | `calculateProcessCoal` (`mode: "multi"`) |
| 9 | `electricity` | Điện đã mua (Scope 2) | `A` Nguồn phát thải · `B` Hệ số GWP · `C` Hệ số phát thải năm · `D` Cơ sở · `E` Lượng sử dụng (MWh) · `F` Ngày từ · `G` Ngày đến · `H` Ghi chú · `I` Trạng thái | `A, B, C, D, I` | `calculateElectricity` |
| 10 | `steam` | Năng lượng hơi (Scope 2) | `A` Nguồn phát thải · `B` Hệ số GWP · `C` Loại nhiên liệu · `D` Cơ sở · `E` Áp suất p (bar) · `F` Lượng sử dụng (tấn) · `G` Enthalpy hơi (kJ/kg) · `H` Hiệu suất nồi hơi (%) · `I` Ngày từ · `J` Ngày đến · `K` Ghi chú · `L` Trạng thái | `A, B, C, D, L` | `calculateSteam` |
| 11 | `green-tree` | Hấp thụ cây xanh | `A` Tên cây · `B` Tuổi cây (năm) · `C` Số lượng · `D` Loại cây (`Gỗ cứng`/`Gỗ mềm`) · `E` Tốc độ tăng trưởng (`Thấp`/`Trung bình`/`Cao`) · `F` Ngày từ · `G` Ngày đến · `H` Cơ sở · `I` Ghi chú · `J` Trạng thái | `D, E, H, J` | `calculateGreenTree` |

---

## 2. Kiến trúc API & UI Đợt 4A

### 2.1. Route Handlers (`src/app/api/spreadsheets/`)
- **`GET /api/spreadsheets/templates/[type]`**:
  - Guard: `requireCustomerSession()`.
  - Lấy `masterDataService.getMasterBundle()` + danh sách cơ sở người dùng có `can_add = true`.
  - Trả nhị phân `.xlsx` kèm `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition: attachment; filename="mau-nhap-lieu-{type}.xlsx"`, `Cache-Control: no-store`.
- **`POST /api/spreadsheets/import/[type]`**:
  - Guard: `requireCustomerSession()`.
  - Nhận `multipart/form-data` (`file`), kiểm tra magic bytes ZIP `PK` (`50 4B 03 04`), kích thước `<= 5 MB`, giới hạn `<= 2.000` dòng dữ liệu.
  - Parse sheet `Mẫu nhập liệu` (hoặc sheet đầu tiên), map tên → UUID (normalize NFC + trim + không phân biệt hoa thường), kiểm tra quyền **`assertCompanyPermission(customer.id, companyId, "add")`** cho **mọi cơ sở** xuất hiện trong file.
  - Validate toàn bộ bằng Zod; nếu có lỗi → trả `422` `{ ok: false, error, rowErrors: [{ rowNumber, column, message }] }` (**tuyệt đối không lưu nửa chừng**).
  - Tính toàn bộ bằng `ghg-engine`, ghi 1 lần bằng `emissionsService` (`createBatch`), trả `201` `{ ok: true, importedCount, ids }`.

### 2.2. Kết nối UI trên cả 7 trang tính toán (`src/components/emissions/`)
- Nút **`"Tải file mẫu"`** trên `ScopeWorkspaceShell`:
  - Với 5 trang đơn nhánh (`fixed`, `mobile`, `electricity`, `steam`, `green-tree`): tải trực tiếp `/api/spreadsheets/templates/{type}`.
  - Với 2 trang đa nhánh (`nguon-ro-ri`: MCL / PCCC / XLNT; `qua-trinh-san-xuat`: Xi măng / Thép / Khai thác than): tự động lấy đúng nhánh đang chọn ở dropdown `Nguồn phát thải` (và hiện rõ tên nhánh trong Modal Import để người dùng không nhầm mẫu!).
- Nút **`"Import"`**: mở `ExcelImportDialog` (`src/components/emissions/excel-import-dialog.tsx`):
  - Hiển thị rõ nhánh đang import + link tải lại file mẫu tương ứng.
  - Vùng kéo-thả / chọn tệp `.xlsx` (`<= 5MB`).
  - Nếu có lỗi dòng (`422`): hiển thị bảng lỗi chi tiết (`Dòng | Cột | Chi tiết lỗi`) ngay trong Modal để người dùng sửa lại file Excel dễ dàng.
  - Nếu thành công (`201`): đóng Modal, hiện `ToastBanner` xanh báo số bản ghi đã nhập và tự làm mới tổng phát thải + `"Bảng kiểm kê"`.

---

## 3. Tổ chức Mã nguồn Đợt 4A (Mỗi file `<= 350` dòng theo `AQ-01`)
- `src/features/spreadsheets/types.ts` — Union `SpreadsheetTemplateType` (11 loại) & `ImportRowError`.
- `src/features/spreadsheets/excel-style-kit.ts` — Styling, auto-width tiếng Việt, freeze pane, borders, dropdown validation, date parser, formula injection guard.
- `src/features/spreadsheets/templates/` — Tách 5 file builder gọn: `combustion.ts`, `leak.ts`, `process.ts`, `scope2-tree.ts`, `index.ts`.
- `src/features/spreadsheets/imports/` — Tách 5 file parser/validator gọn: `combustion.ts`, `leak.ts`, `process.ts`, `scope2-tree.ts`, `index.ts`.
- `src/features/spreadsheets/service.ts` — Điều phối `generateTemplateWorkbook()` & `importSpreadsheetFile()`.
- `src/app/api/spreadsheets/templates/[type]/route.ts` & `src/app/api/spreadsheets/import/[type]/route.ts`.
- `src/components/emissions/excel-import-dialog.tsx` + nối vào `scope-workspace-shell.tsx`.

---

## 4. Kế hoạch Kiểm thử Bắt buộc (DoD Đợt 4A)
1. **Structural & Layout Audit Test (`tests/unit/phase4a-spreadsheets.test.ts`):**
   - Sinh đủ **11 file `.xlsx`**, đọc ngược lại bằng `exceljs` kiểm tra từng file:
     - Đủ 2 sheet `Mẫu nhập liệu` & `ThamChiếu`.
     - Mọi cột hiển thị đều có `width >= 10` (chứng minh **0 cột bị dính mặc định**).
     - Dòng tiêu đề có `bold = true`, `wrapText = true`, `height >= 28`, nền `#079E7A`, `ySplit = 1`.
     - Có đủ Data Validation dropdown hợp lệ trỏ `'ThamChiếu'!$...`.
     - File `process-cement` có đủ vùng merge `D8:O8..D16:O16` và đủ 12 cột tháng.
2. **11/11 Round-Trip Accuracy & Security Test:**
   - Điền dữ liệu thật vào từng file mẫu (gồm cả 2 option MCL, 2 option PCCC, 2 option XLNT, 12 tháng Xi măng, 4 giai đoạn Thép, 4 luồng Than, Điện, Hơi, Cây xanh) → gửi qua `POST /api/spreadsheets/import/[type]` → xác minh kết quả lưu khớp `100%` với `ghg-engine`.
   - Test lỗi nguyên tử: 1 dòng hợp lệ + 1 dòng sai nhiên liệu/số âm → trả `422` kèm `rowErrors` và **0 bản ghi được lưu**.
   - Test Tenant Guard: file chứa tên cơ sở không có `can_add` → trả `403`.
   - Test chống tệp giả mạo (không phải `.xlsx` magic bytes) & file `> 5MB`.
3. **`npm run ci:gate` & `npm run build`:** PASS 100%.
4. **Chrome DevTools MCP E2E trên Docker Supabase (`DATA_SOURCE=db`):**
   - Mở thực tế các trang Phạm vi 1 (Cố định, Rò rỉ, Quá trình sản xuất Xi măng) và Cây xanh → test tải file mẫu HTTP `200` + mở Modal Import + tải lên file mẫu → xác minh bản ghi mới xuất hiện ngay trong `"Bảng kiểm kê"` và PostgreSQL `cic_netzero` → xóa sạch bản ghi test → **0 lỗi Console, 0 lỗi Network, `overflowX: false`**.
