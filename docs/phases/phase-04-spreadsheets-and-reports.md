# Giai đoạn 4: Hệ thống 11 Bộ Excel Template/Import & 3 Bộ Báo cáo Excel/Word

- **Trạng thái:** 📋 Đã lập đặc tả chi tiết chia 2 đợt `4A → 4B` (`2026-12-03` — Chờ phê duyệt trước khi triển khai theo Phase-Gate)
- **Thời gian dự kiến:** 6–8 ngày
- **Đầu vào:** Hoàn thành 100% Giai đoạn 1 (DB `cic_netzero` chạy live trên Docker Supabase), Giai đoạn 2 (`ghg-engine` 11 nhánh) và Giai đoạn 3 (toàn bộ SaaS Frontend + Tenant Guard 5 cờ quyền).
- **Nguồn đối chiếu trực tiếp:** Đã rà soát toàn bộ **34 lớp Export** (`d:\Workspace\netzero\app\Exports\*`), **10 lớp Import** (`d:\Workspace\netzero\app\Imports\*`) và 2 mẫu Blade báo cáo (`results-word.blade.php`, `results_pdf.blade.php`) của hệ thống gốc.

---

## 1. Lộ trình Tách 2 Đợt Triển khai & Kiểm chứng Độc lập

Để đảm bảo **mọi file Excel mở ra chuẩn bố cục (tuyệt đối không bị co dính cột/chữ thành 1 cục)** và **mọi nhánh công thức đều được test Round-Trip 100%**, Giai đoạn 4 được tách làm 2 đợt:

| Đợt | Tài liệu đặc tả chi tiết | Phạm vi bàn giao | Trạng thái |
| :-: | :--- | :--- | :---: |
| **Đợt 4A** | [phase-04a-excel-templates-and-imports.md](./phase-04a-excel-templates-and-imports.md) | Cài `exceljs`, xây bộ chuẩn bố cục `excel-style-kit.ts` (tính độ rộng cột tiếng Việt + chiều cao dòng + wrapText + viền + freeze pane + dropdown `'ThamChiếu'`), **11 bộ Excel Template + 11 luồng Import** (bao gồm ma trận 12 tháng Xi măng), nối nút `"Tải file mẫu"` & Modal `"Import"` trên cả 7 trang tính toán, Round-Trip Test 11/11 nhánh & MCP E2E | 📋 Spec chờ duyệt |
| **Đợt 4B** | [phase-04b-reports-excel-and-word.md](./phase-04b-reports-excel-and-word.md) | Cài `docx`, xây **3 bộ Báo cáo Export** (`Xuất báo cáo tổng` Word `.docx` A4 2 trang, `Xuất báo cáo chi tiết` Excel `.xlsx` 2 sheet `Tổng hợp` + `Chi tiết`, và `Xuất danh sách khách hàng` Admin Excel `.xlsx`), nối vào `/ket-qua-phat-thai` (khóa bởi `can_export`), kiểm thử parse-back `.xlsx`/`.docx` & MCP E2E | 📋 Spec chờ duyệt |

---

## 2. Bộ Quy chuẩn Bắt buộc chống lỗi "Dính 1 Cục" cho File Excel (`excel-style-kit.ts`)

Vì `exceljs` **không có cơ chế `autoSize` tự động** như PhpSpreadsheet (nếu bỏ qua, mọi cột bị mặc định rộng `8.43` gây cắt chữ và dính chặt toàn bộ bảng), mọi file `.xlsx` sinh ra ở Giai đoạn 4 bắt buộc đi qua `src/features/spreadsheets/excel-style-kit.ts`:

1. **Độ rộng cột tính tự động có đệm tiếng Việt (`applySmartColumnWidths`):**
   - Duyệt toàn bộ ô của từng cột (tiêu đề + dữ liệu mẫu + nội dung dài nhất), tính độ rộng theo công thức `Math.min(maxWidth, Math.max(minWidth, maxLineLength * 1.25 + 6))`.
   - Cột dropdown được cộng thêm `+4` ký tự cho mũi tên chọn; cột văn bản dài (`Mục`, `Tên cơ sở`, `Ghi chú`) có trần tối đa `48` kết hợp `wrapText: true`.
2. **Chiều cao dòng & Căn lề rõ ràng:**
   - Hàng tiêu đề (`Row 1` hoặc hàng tiêu đề bảng): `height = 34`, chữ trắng đậm `11pt` (font `Arial`), nền xanh NetZero `#079E7A`, căn giữa ngang/dọc, `wrapText: true`, đóng băng hàng tiêu đề (`views: [{ state: "frozen", ySplit: 1 }]`).
   - Hàng dữ liệu: `height >= 24` (tự tăng nếu chuỗi nhiều dòng), căn phải cho cột số, căn giữa cho mã/ngày/trạng thái/đơn vị, căn trái cho mô tả/tên cơ sở/ghi chú.
   - Viền khung mảnh đồng bộ (`#CBD5E1`) toàn vùng bảng, tô màu nền nhẹ xen kẽ cho dòng mẫu (`#F8FAFC`) để người dùng phân biệt tức thì vùng nhập liệu.
3. **Định dạng dữ liệu chuẩn & Dropdown không gây cảnh báo Excel Repair:**
   - Số lượng/phát thải dùng số thực (`number`) kèm `numFmt: "#,##0.##"` (không lưu số dạng chuỗi khiến Excel không `SUM()` được).
   - Cột ngày (`Ngày từ`, `Ngày đến`) đặt `numFmt: "@"` (text `dd-mm-yyyy`) để tránh lỗi đảo ngày/tháng theo locale Windows, nhưng bộ Import chấp nhận linh hoạt cả `Excel Date serial`, `dd-mm-yyyy`, `dd/mm/yyyy` và `yyyy-mm-dd`.
   - Công thức Data Validation tham chiếu sheet thứ 2 luôn bọc dấu nháy đơn chuẩn OOXML: `'ThamChiếu'!$A$2:$A$100` (tuyệt đối không để công thức VLOOKUP `#REF!` ở cột ẩn Z như bản PHP cũ).
4. **Bảo mật & Toàn vẹn:**
   - Chống **Excel Formula Injection**: mọi giá trị chuỗi do người dùng nhập bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, `\r` đều được trung hòa tiền tố `'` trước khi ghi ra file xuất.
   - Kiểm tra MIME + magic bytes `.xlsx` (`50 4B 03 04`), dung lượng `<= 5 MB`, tối đa `2.000` dòng/lần import.
   - Xác thực **atomic**: nếu có bất kỳ dòng nào lỗi (sai tên nhiên liệu, sai ngày, số âm, thiếu quyền `can_add` cho cơ sở), trả HTTP `422` kèm bảng lỗi chi tiết `{ rowNumber, column, message }` và **không ghi bất kỳ bản ghi nào nửa chừng**.

---

## 3. Tiêu chí Nghiệm thu Tổng thể Giai đoạn 4
- [ ] Hoàn thành 100% Đợt 4A (11 Template + 11 Import + Layout Audit Test + Round-Trip Test 11/11 + MCP E2E).
- [ ] Hoàn thành 100% Đợt 4B (Word `.docx` + Detailed Excel `.xlsx` + Admin Customers `.xlsx` + Parse-Back Tests + MCP E2E).
- [ ] `npm run ci:gate` và `npm run build` PASS 100%.
- [ ] Cập nhật `docs/04-task-board.md`, `docs/phases/README.md`, `docs/11-nhat-ky-update-production.md`.
