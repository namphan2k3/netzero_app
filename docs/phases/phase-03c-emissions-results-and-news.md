# Giai đoạn 3C: Nhập liệu Phạm vi 1/2, Hấp thụ Cây xanh, Kết quả Phát thải, Minh chứng Private Storage & Tin tức/Hướng dẫn

- **Trạng thái:** ✅ Hoàn thành (`2026-12-03` — PASS 100% `ci:gate` 56/56 tests, `next build` & E2E Chrome DevTools MCP trên Supabase Self-Host Docker `cic_netzero`)
- **Thời gian dự kiến:** 5–6 ngày
- **Nguồn đối chiếu trực tiếp:** Đã đăng nhập tài khoản khách hàng (`noreplymail.info68@gmail.com`) và khảo sát trực tiếp toàn bộ **10 màn hình thật** trên `https://app.netzero2050.vn` bằng Chrome DevTools MCP (`1280×800`), kết hợp đối chiếu mã nguồn Blade/Controller gốc trong `d:\Workspace\netzero`.
- **Nguyên tắc thiết kế bắt buộc:** **Tương đồng giao diện & chức năng 1:1** với bản gốc `https://app.netzero2050.vn` (bố cục, màu xanh NetZero, thẻ đám mây tổng phát thải, form 2 cột, thứ tự trường, bảng kiểm kê, bảng kết quả gộp phạm vi, thẻ tin tức viền xanh), **ĐỒNG THỜI chủ động sửa triệt để 6 lỗi thực tế** phát hiện trên web cũ (mục 4 bên dưới).

---

## 1. Phạm vi Toàn bộ Tuyến URL Đợt 3C (Giữ 100% tương thích URL cũ)

| STT | Tuyến URL chính | Tuyến Cập nhật (Edit) | Chức năng & Nhánh `ghg-engine` |
| :-: | :--- | :--- | :--- |
| 1 | `/pham-vi-1/nguon-co-dinh` | `/pham-vi-1/nguon-co-dinh/cap-nhat/[id]` | Đốt cố định (`fixed-combustion`) — nhiều dòng nhiên liệu |
| 2 | `/pham-vi-1/nguon-di-dong` | `/pham-vi-1/nguon-di-dong/cap-nhat/[id]` | Đốt di động (`mobile-combustion`) — nhiều dòng nhiên liệu |
| 3 | `/pham-vi-1/nguon-ro-ri` | `/pham-vi-1/nguon-ro-ri/cap-nhat/[id]` | Rò rỉ 3 nhánh động: Môi chất lạnh (`leak-mcl`, 2 tùy chọn), Bình chữa cháy CO₂ (`leak-pccc`), Xử lý nước thải (`leak-xlnt`, có/không quan trắc BOD/N) |
| 4 | `/pham-vi-1/qua-trinh-san-xuat` | `/pham-vi-1/qua-trinh-san-xuat/cap-nhat/[id]` | Quá trình sản xuất 3 nhánh động: Xi măng (`process-cement`), Thép 4 giai đoạn + nhiều lò luyện (`process-steel`), Khai thác than (`process-coal`) |
| 5 | `/pham-vi-2/phat-thai-gian-tiep-dien` | `/pham-vi-2/phat-thai-gian-tiep-dien/cap-nhat/[id]` | Điện đã mua theo hệ số lưới điện năm (`electricity`, `annuals`) |
| 6 | `/pham-vi-2/phat-thai-gian-tiep-hoi` | `/pham-vi-2/phat-thai-gian-tiep-hoi/cap-nhat/[id]` | Năng lượng hơi (`steam`, `pressure` / `enthalpy` / `efficiency`) |
| 7 | `/hap-thu-tu-cay-xanh` | `/hap-thu-tu-cay-xanh/cap-nhat/[id]` | Hấp thụ CO₂ từ cây xanh (`green-tree`) |
| 8 | `/ket-qua-phat-thai` | — | Bảng tổng hợp kết quả kiểm kê gộp theo Phạm vi 1/2/3 + Hấp thụ cây xanh, lọc Năm / Cơ sở / Nguồn |
| 9 | `/tin-tuc` | — | Danh sách Tin tức (`article_type = 'news'`) phân trang 5 bài/trang |
| 10 | `/bai-viet/[slug]` | — | Chi tiết Tin tức / Hướng dẫn / Chính sách (tương thích cả slug cũ `slug-{legacyId}`), ghi nhận đã đọc `customer_article_reads` |

> **Ghi chú tích hợp với Giai đoạn 4:** Các nút `"Tải file mẫu"`, `"Import"` trên 7 trang tính toán và `"Xuất báo cáo tổng"`, `"Xuất báo cáo chi tiết"` trên `/ket-qua-phat-thai` được dựng đúng vị trí & kiểu dáng bản gốc ngay ở Đợt 3C; khi nhấn sẽ hiển thị Toast/thông báo rõ ràng *"Chức năng Import/Export Excel & Word sẽ được kích hoạt ở Giai đoạn 4"* (không gây lỗi 404 hay crash) và kiểm tra cờ quyền `can_export` ngay trên nút xuất báo cáo.

---

## 2. Kiến trúc Backend, API & Storage Đợt 3C

### 2.1. Mở rộng Tầng Feature Service (`src/features/`)
- **Tuyệt đối không đặt công thức tính KNK ở UI hay Route Handler:** Mọi thao tác Tạo mới / Cập nhật đều đi qua `emissionsService` gọi trực tiếp 11 hàm thuần TypeScript trong `src/features/ghg-engine/`.
- **Mở rộng `src/features/emissions/`:**
  - Bổ sung `updateRecord(recordId, payload, actorId)` vào `EmissionRepository` (`repository.ts`, `mock.repo.ts`, `db.repo.ts`) để cập nhật bản ghi và thay thế đồng bộ `emission_detail_items` / `emission_steel_items`.
  - Tách bộ xử lý payload theo 7 phạm vi sang các helper module nhỏ gọn (`src/features/emissions/builders/*.ts`, mỗi file `<= 250` dòng) gọi `ghg-engine`:
    1. `fixed` & `mobile` (chung cấu trúc nhiên liệu + nhiệt trị mặc định/tự nhập)
    2. `leak` (nhánh `mcl` option 1 & option 2, nhánh `pccc` rò rỉ mặc định 5% hoặc tự nhập, nhánh `xlnt` có/không quan trắc)
    3. `process` (nhánh `cement`, nhánh `steel` 4 giai đoạn + `steel_items`, nhánh `coal`)
    4. `electricity` (nhiều dòng theo `annual_id` + MWh)
    5. `steam` (nhiều dòng theo `fuel_id`, `pressure`, `amount`, `enthalpy`, `efficiency`)
    6. `green-tree` (nhiều dòng theo `tree_name`, `tree_age`, `amount`, `tree_type`, `tree_growth`)
  - Bổ sung `emissionsService.getScopeWorkspaceData({ customerId, scopeSlug, companyIds, year, companyId, page, pageSize })`: trả về tổng phát thải của phạm vi (đã lọc theo `year`/`companyId`, chỉ tính `status = 1`), danh sách năm sẵn có, bảng kiểm kê phân trang kèm tên hiển thị (nguồn phát thải, nhiên liệu/khí, GWP, cơ sở), và master-data tối giản đúng cho phạm vi đó.
  - Bổ sung `emissionsService.getResultsSummary({ companyIds, year, companyId, scopeId })`: gộp tổng phát thải các bản ghi `status = 1` theo `(Phạm vi cha → Nguồn phát thải)`, tính `%` tỷ trọng, cộng `TỔNG LƯỢNG PHÁT THẢI` và riêng dòng `HẤP THỤ TỪ CÂY XANH` (`scope_slug = 'hap-thu-tu-cay-xanh'`).
- **Mở rộng `src/features/articles/`:**
  - `articlesService.getBySlugOrLegacy(rawSlug)`: tra khớp `slug` chính xác trước; nếu không thấy và kết thúc bằng `-{số}`, tự tách phần slug gốc hoặc đối chiếu `legacy_id` (tương thích 100% link cũ như `/bai-viet/huong-dan-tinh-toan-nguon-co-dinh-504`).
  - Helper `sanitizeArticleHtml(html)`: loại bỏ script/event handler nguy hiểm và xử lý gọn các đường dẫn `<img>` cũ trỏ `localhost`/`http://127.0.0.1` để không gây lỗi console `ERR_CONNECTION_REFUSED` như web gốc.

### 2.2. Route Handlers (`src/app/api/`)

| Endpoint | Method | Quyền & Guard bắt buộc | Mô tả |
| :--- | :---: | :--- | :--- |
| `/api/emissions/workspace` | `GET` | `requireCustomerSession` + lọc danh sách công ty có `can_view` | Lấy dữ liệu tổng phát thải, master data theo `scopeSlug`, danh sách kiểm kê phân trang (`year`, `companyId`, `page`, `search`) |
| `/api/emissions/records` | `POST` | `requireCustomerSession` + `assertCompanyPermission(uid, companyId, "add")` | Tạo mới 1 hoặc nhiều bản ghi tính toán theo `scopeSlug` (validate Zod → tính bằng `ghg-engine` → lưu atomic batch) |
| `/api/emissions/records/[id]` | `GET` | `requireCustomerSession` + `assertCompanyPermission(uid, record.company_id, "view")` | Lấy chi tiết 1 bản ghi (kèm `details`, `steels`) để đổ vào trang Cập nhật |
| `/api/emissions/records/[id]` | `PATCH` | `requireCustomerSession` + `assertCompanyPermission(uid, record.company_id, "edit")` + kiểm tra quyền công ty đích nếu đổi cơ sở | Cập nhật bản ghi, tính lại `co2/ch4/n2o/result` bằng `ghg-engine` |
| `/api/emissions/records/[id]` | `DELETE` | `requireCustomerSession` + `assertCompanyPermission(uid, record.company_id, "delete")` | Soft-delete 1 bản ghi kiểm kê |
| `/api/emissions/bulk-delete` | `POST` | `requireCustomerSession` + chỉ cho phép xóa các bản ghi thuộc công ty có `can_delete` | Xóa mềm hàng loạt qua `emissionsService.bulkSoftDelete` |
| `/api/private-docs/upload` | `POST` | `requireCustomerSession` + `assertCompanyPermission(uid, companyId, "add" \| "edit")` | Nhận `multipart/form-data` (`file`, `companyId`), kiểm tra định dạng (`jpeg, jpg, png, webp, xlsx, xls, pdf`) & kích thước `<= 5MB`. Ở `db` mode tải lên Private Bucket `cic-netzero-private` tại path `evidences/{companyId}/{uuid}.{ext}`; ở `mock` mode lưu metadata an toàn (`mock-private/{companyId}/{filename}`) |
| `/api/private-docs` | `GET` | `requireCustomerSession` + kiểm tra `assertCompanyPermission(uid, record.company_id, "view")` theo `recordId` | Cấp **Signed URL có thời hạn 15 phút (900s)** tải file minh chứng (không bao giờ trả URL public trực tiếp!) |
| `/api/results` | `GET` | `requireCustomerSession` + lọc công ty có `can_view` | Trả dữ liệu tổng hợp cho `/ket-qua-phat-thai` theo `year`, `companyId`, `scopeId` + cờ `canExport` của công ty đang chọn |
| `/api/articles` | `GET` | `requireCustomerSession` | Danh sách bài viết phân trang (`page`, `pageSize=5`, `type=news\|guide\|term`) kèm trạng thái `isRead` |
| `/api/articles/[slug]` | `GET` | `requireCustomerSession` | Chi tiết bài viết + tự động gọi `articlesService.markArticleAsRead` (nếu là `news`) và trả `unreadCount` mới để Topbar đồng bộ ngay |

---

## 3. Đặc tả Chi tiết 10 Màn hình (Tương đồng 1:1 bản gốc `app.netzero2050.vn`)

### 3.1. Khung Chung cho Cả 7 Trang Tính toán (Phạm vi 1 [4], Phạm vi 2 [2], Cây xanh [1])
Mọi trang tính toán đều dùng chung **Kiến trúc 4 vùng giống hệt bản gốc**:
1. **Dải tiêu đề & Tổng kết đầu trang (`ScopeSummaryBanner`):**
   - Tiêu đề trang viết hoa đậm (`NGUỒN CỐ ĐỊNH`, `NGUỒN DI ĐỘNG`, `NGUỒN RÒ RỈ`, `PHÁT THẢI TỪ QUÁ TRÌNH SẢN XUẤT`, `ĐIỆN ĐÃ MUA`, `NĂNG LƯỢNG HƠI`, `HẤP THỤ TỪ CÂY XANH`).
   - **Bên trái:** Thẻ gradient xanh NetZero (`from-brand-primary to-brand-secondary`) có hình đám mây mờ nền, nhãn `"Tổng lượng khí thải"` (riêng Cây xanh: `"Tổng lượng hấp thụ"`), con số lớn in đậm `X tấn CO2e` (định dạng Việt Nam `.` hàng nghìn, `,` thập phân), bên dưới là **2 pill lọc nền trắng bo tròn**: dropdown `Các năm` và dropdown `Các cơ sở` — chọn là tự cập nhật ngay tổng thẻ và bảng kiểm kê.
   - **Bên phải:** Đoạn mô tả đúng theo từng phạm vi + dòng lưu ý có icon dấu `!` tròn màu đỏ (`Lưu ý: ...`).
2. **Form nhập liệu 2 cột (`grid-cols-1 lg:grid-cols-12 gap-5`, trái `lg:col-span-7`, phải `lg:col-span-5`):**
   - **Cột trái — Thẻ `"Nhập dữ liệu hoạt động"`:**
     - Thanh tiêu đề thẻ có chữ xanh đậm bên trái và 2 nút icon bên phải: `"Tải file mẫu"` (icon Excel xanh) + `"Import"` (icon tải lên). *(Ẩn 2 nút này ở trang Cập nhật `/cap-nhat/[id]`, giống bản gốc).*
     - Các trường động theo từng phạm vi (chi tiết ở mục 3.2) + nút tròn xanh viền `+` để thêm nhiều dòng nhập liệu (ở chế độ tạo mới) và nút tròn đỏ `×` xóa từng dòng phụ.
   - **Cột phải — Thẻ `"Thông tin dữ liệu hoạt động"` (`ActivityMetaCard`):**
     - `Cơ sở`: Select các cơ sở mà user có quyền `can_add` (hoặc `can_edit` khi cập nhật).
     - `Ngày từ`: 2 ô chọn ngày `start_date` và `end_date` ngang hàng nhau.
     - `Bằng chứng về tài liệu nếu có (Hóa đơn, đầu ra SAP, ảnh chụp màn hình, v.v.)`: Khung dropzone viền nét đứt hỗ trợ click hoặc kéo-thả (`JPEG, PNG, XLSX, PDF`, `<= 5MB`), hiển thị preview ảnh hoặc tên file + nút tải xuống Signed URL khi đang cập nhật.
3. **Dải Lưu dữ liệu phía dưới (`grid-cols-1 lg:grid-cols-12 gap-5`):**
   - Trái (`lg:col-span-7`): Thẻ `"Ghi chú"` có input text + icon máy bay giấy màu xanh NetZero.
   - Phải (`lg:col-span-5`): Thẻ `"Trạng thái"` có select `Bản Nháp` (`0`) / `Hoàn thiện` (`1`).
   - Nút full-width gradient xanh đậm: `"Lưu vào cơ sở dữ liệu"` (khi tạo mới) hoặc `"Lưu bản cập nhật"` (khi cập nhật). Nếu user không có quyền `can_add`/`can_edit` thì vô hiệu hóa nút kèm chú thích quyền rõ ràng.
4. **Bảng `"Bảng kiểm kê"` (`InventoryTable`):**
   - Thanh tiêu đề có nhãn `"Bảng kiểm kê"`, nút `"Xóa đã chọn (N)"` (hiện khi tích checkbox & có quyền `can_delete`, mở `ConfirmDialog`), nút pill đỏ `"Xóa tất cả bộ lọc"` khi đang lọc.
   - **Cột chuẩn (6 trang phát thải):** Checkbox | `Nguồn phát thải` | `Số lượng` | `Đơn vị` | `Nhiên liệu / EF` | `Nguồn EF` | `Từ ngày` | `Đến ngày` | `Cơ sở` | `Phát thải (t CO₂e)` | `Trạng thái` (chấm tròn xanh = Hoàn thiện, chấm tròn đỏ = Bản nháp) | `Thao tác` (Sửa / Minh chứng / Xóa).
   - **Cột chuẩn (Cây xanh):** Checkbox | `Tên cây` | `Tuổi` | `Số lượng` | `Loại cây` | `Tốc độ tăng trưởng` | `Từ ngày` | `Đến ngày` | `Cơ sở` | `Hấp thụ (t CO₂e)` | `Trạng thái` | `Thao tác`.
   - Chân bảng: `"Hiển thị X đến Y trong tổng số Z kết quả"` + phân trang số `← 1 2 3 →`.
   - Responsive Mobile (`< 1024px`): tự động chuyển sang dạng thẻ xếp tầng rõ ràng, 0 cuộn ngang.

### 3.2. Chi tiết Trường Nhập liệu của 7 Trang Tính toán (Khớp 100% Blade gốc + `ghg-engine`)
1. **Nguồn cố định (`/pham-vi-1/nguon-co-dinh`) & Nguồn di động (`/pham-vi-1/nguon-di-dong`):**
   - `Nguồn phát thải` (select danh mục con của `nguon-co-dinh` / `nguon-di-dong`; thay đổi tự lọc danh sách `Loại nhiên liệu` tương ứng trong `factors`).
   - `Hệ số GWP` (select ấn bản AR4 / AR5 / AR6).
   - Khối lặp (`+`): `Loại nhiên liệu`, `Đơn vị tính` (`Nghìn tấn` → hiển thị `1000 tấn`, `Triệu lít` → `1 triệu lít`, `Nghìn m3` → `1000 m³`, `TJ`), `Số lượng sử dụng`, checkbox `Nhiệt trị mặc định` (mặc định tích → ẩn/khóa ô tự nhập nhiệt trị), ô `Nhiệt trị` + dropdown đơn vị (`TJ / 1000 tấn`, `TJ / 1 triệu lít`, `Kcal / kg`).
2. **Nguồn rò rỉ (`/pham-vi-1/nguon-ro-ri`):**
   - `Nguồn phát thải` chuyển đổi 3 nhánh:
     - **Môi chất lạnh (MCL):** `Hệ số GWP` (lọc danh sách khí MCL có `parent_id = gwp_id`) + 2 radio:
       - *Thống kê theo lượng nạp* (lặp `+`): `Loại môi chất lạnh`, `Khối lượng nạp` (`Kg`).
       - *Thống kê theo lượng MCL của thiết bị* (lặp `+`): `Loại môi chất lạnh`, `Lượng nạp vào` (`Kg`), `Lượng có sẵn` (`Kg`), `Lượng thải bỏ` (`Kg`).
     - **Bình chữa cháy CO₂ (PCCC):** `Hệ số GWP`, 2 radio: `Hệ số rò rỉ mặc định (5%)` vs `Tự nhập hệ số rò rỉ [ ] %`, khối lặp (`+`): `Loại bình (Kg)`, `Tổng số lượng bình`, `Số bình đã dùng`.
     - **Xử lý nước thải (XLNT):** `Hệ số GWP`, `Loại nước thải` (select cha), `Hình thức xử lý nước thải` (select con lọc theo cha), 2 radio:
       - *Có quan trắc BOD | N*: `BOD đầu vào`, `BOD đầu ra`, `N (amoni) đầu vào`, `N (amoni) đầu ra`, `Tổng lượng nước thải xử lý trong kỳ (m³)`.
       - *Không quan trắc BOD | N*: `Tổng số nhân viên nhà máy`, `Ngày công làm việc trong năm`, `Số giờ làm việc trong ngày`, `Hệ số BOD bình quân đầu người` (readonly `40`).
3. **Phát thải từ quá trình sản xuất (`/pham-vi-1/qua-trinh-san-xuat`):**
   - `Nguồn phát thải` chuyển đổi 3 nhánh:
     - **Sản xuất xi măng:** `Chọn tháng` (`Tháng 1`..`Tháng 12`), nhóm `Đá vôi` (`Lượng sử dụng` tấn, `Hàm lượng CaO` %, `Hàm lượng MgO` %), nhóm `Đá sét` (`Lượng sử dụng`, `Hàm lượng CaO` %, `Hàm lượng MgO` %), hàng dưới: `Tổng sản lượng Clinker`, `Sản lượng xi măng`, `Lượng Clinker sử dụng`.
     - **Sản xuất thép:** 4 giai đoạn: `Giai đoạn 1: Luyện cốc` (`Sản lượng` tấn + radio `Thu hồi sản phẩm phụ` / `Không thu hồi sản phẩm phụ`), `Giai đoạn 2: Thiêu kết` (`Sản lượng` tấn), `Giai đoạn 3: Luyện gang` (`Sản lượng sản phẩm gang` + `Sản lượng gang chuyển sang luyện thép`), `Giai đoạn 4: Luyện thép` (khối lặp `+`: `Chọn công nghệ` `Lò EAF` / `Lò BOF` / `Lò OHF` + `Sản lượng` tấn).
     - **Khai thác than:** `Trong quá trình khai thác` (`Khai thác than hầm lò`, `Khai thác lộ thiên` tấn), `Sau quá trình khai thác` (`Khai thác than hầm lò`, `Khai thác lộ thiên` tấn).
4. **Phát thải gián tiếp điện (`/pham-vi-2/phat-thai-gian-tiep-dien`):**
   - `Nguồn phát thải` (`Tiêu thụ điện`), `Hệ số GWP`, khối lặp (`+`): `Hệ số phát thải năm` (dropdown từ `annuals`, hiển thị năm & hệ số), `Lượng sử dụng` (`MWh`).
5. **Phát thải gián tiếp hơi (`/pham-vi-2/phat-thai-gian-tiep-hoi`):**
   - `Hệ số GWP`, `Nguồn phát thải` (`Năng lượng hơi`), khối lặp (`+`): `Loại nhiên liệu`, `Áp suất p`, `Lượng sử dụng (áp suất p)` (`tấn`), `Enthalpy hơi (kJ/kg)`, `Hiệu suất nồi hơi (%) η/lò`.
6. **Hấp thụ từ cây xanh (`/hap-thu-tu-cay-xanh`):**
   - Khối lặp (`+`): `Tên cây`, `Tuổi cây`, `Số lượng`, `Chọn loại cây` (`Gỗ cứng`, `Gỗ mềm`...), `Tốc độ tăng trưởng` (`Thấp`, `Trung bình`, `Cao`).

### 3.3. Kết quả phát thải (`/ket-qua-phat-thai`)
- **Đầu trang 2 cột:**
  - Trái: Tiêu đề `"KẾT QUẢ PHÁT THẢI"` + đoạn mô tả tổng hợp kết quả kiểm kê KNK theo tiêu chuẩn ISO 14064-1 / GHG Protocol.
  - Phải: Thẻ gradient xanh `"Tổng lượng khí thải"` (`X tấn CO2e`) kèm **3 bộ lọc pill nền trắng**: `Các năm`, `Cơ sở`, `Tất cả nguồn`.
- **Thẻ Bảng Tổng hợp:**
  - Thanh công cụ phải: 3 nút pill đúng bản gốc — `"Xuất báo cáo tổng"` (xanh), `"Xuất báo cáo chi tiết"` (xanh), `"Xóa tất cả bộ lọc"` (đỏ).
  - Bảng gộp cột `Phạm vi` (`rowSpan` cho `Phạm vi 1`, `Phạm vi 2`, `Phạm vi 3`) | `Nguồn phát thải` | `Lượng phát thải (tấn CO₂e)` | `%`.
  - 2 dòng chân bảng nổi bật: `TỔNG LƯỢNG PHÁT THẢI` (`100%`) và `HẤP THỤ TỪ CÂY XANH` (màu xanh ngọc).

### 3.4. Danh sách Tin tức (`/tin-tuc`) & Chi tiết Bài viết (`/bai-viet/[slug]`)
- **`/tin-tuc`:** Tiêu đề `"Danh sách tin tức"` + mô tả phụ `"Cùng khám phá các tin tức mới cập nhật từ Net Zero"`, khung trắng chứa danh sách thẻ tin viền xám nhạt với tiêu đề màu xanh NetZero đậm + thời gian đăng `dd/mm/yyyy, HH:mm:ss` + dấu chấm xanh cho bài chưa đọc + phân trang số `← 1 2 3 →` (5 bài/trang).
- **`/bai-viet/[slug]`:** Khung thẻ trắng căn giữa trên nền mềm `background-dashboard.png`, breadcrumb màu xanh (`Tin tức > ...` / `Hướng dẫn > ...` / `Chính sách > ...`), ảnh đại diện bài viết (nếu có), nội dung bài viết định dạng typography sạch sẽ (không ảnh vỡ), nút quay lại danh sách và tự động đánh dấu đã đọc (`customer_article_reads`) để badge chuông trên Topbar giảm ngay lập tức.

---

## 4. Danh sách 6 Lỗi Thực tế trên Web Cũ `app.netzero2050.vn` BẮT BUỘC Sửa

| STT | Lỗi thật phát hiện khi khảo sát live `app.netzero2050.vn` | Cách khắc phục triệt để trong Đợt 3C |
| :-: | :--- | :--- |
| 1 | **Cột bảng kiểm kê bị dính & đè chữ nhau:** `"EF"` đè lên `"Nguồn EF"` (`"ENguồn EF"`, `"Dầu DieAR6"`, `"COAR6"`); ở Cây xanh `"Tốc độ TT"` đè `"Từ ngày"`. | Thiết kế lại độ rộng cột bảng rõ ràng (`min-w`, padding chuẩn, căn lề số sang phải) trên Desktop `>= 1280px` không đè chữ, và chuyển thẻ xếp tầng trên Mobile `< 1024px`. |
| 2 | **Số phát thải lớn bị tràn/che khuất đám mây trong thẻ tổng:** Ví dụ `1.892.201,33 tấn CO2e` ở Quá trình sản xuất tràn khỏi thẻ. | Dùng `tabular-nums`, kích thước chữ linh hoạt (`text-2xl xl:text-3xl break-words`) và bố cục flex an toàn không cắt mép ở mọi độ lớn số. |
| 3 | **Mô tả trang bị copy-paste nhầm của Nguồn cố định** lên tất cả các trang Di động, Rò rỉ, Quá trình sản xuất, Điện, Hơi, Cây xanh. | Hiển thị đúng mô tả và lưu ý đặc thù của từng phạm vi (lấy từ master-data `scopes.description` kết hợp fallback chính xác theo từng phạm vi). |
| 4 | **Trộn lẫn nhãn tiếng Anh (`Facility`, `Actions`)** giữa bảng tiếng Việt. | Chuẩn hóa 100% tiếng Việt đồng nhất (`Cơ sở`, `Thao tác`) giữ nguyên vị trí cột. |
| 5 | **Xóa bản ghi dùng `window.confirm` gốc & không có nút tải minh chứng Signed URL rõ ràng.** | Bắt buộc dùng `ConfirmDialog` + `ToastBanner`; cột `Thao tác` hiển thị rõ nút Sửa, tải Minh chứng qua `/api/private-docs?recordId=...` (Signed URL 15 phút) và Xóa, tôn trọng đủ 5 cờ quyền (`can_view/add/edit/delete/export`). |
| 6 | **Trang `/bai-viet/...` dính ảnh vỡ trỏ `localhost` gây lỗi Console `ERR_CONNECTION_REFUSED`.** | Sanitize HTML bài viết & ẩn/thay thế an toàn ảnh lỗi, đảm bảo 0 lỗi Console và 0 request hỏng. |

---

## 5. Tổ chức Mã nguồn (Đảm bảo `AQ-06 <= 500` dòng/file, mục tiêu `<= 350` dòng)

- `src/features/emissions/builders/`: Tách 6 file builder (`combustion.ts`, `leak.ts`, `process.ts`, `scope2.ts`, `green-tree.ts`, `index.ts`) — mỗi file `<= 250` dòng.
- `src/features/emissions/results.ts`: Hàm tổng hợp kết quả phát thải cho `/ket-qua-phat-thai`.
- `src/lib/storage/private-docs.ts`: Validate file (`<= 5MB`, whitelist MIME/ext), upload & cấp Signed URL 15 phút (hỗ trợ cả `db` và `mock`).
- `src/components/emissions/`:
  - `scope-workspace-shell.tsx`: Khung chung 4 vùng (Summary Cloud Card + 2-col Form + Note/Status/Submit + InventoryTable).
  - `activity-meta-card.tsx`: Cột phải (Cơ sở, Từ ngày/Đến ngày, Dropzone upload minh chứng + preview).
  - `inventory-table.tsx`: Bảng kiểm kê Desktop + Mobile cards + Bulk delete + ConfirmDialog + Pagination.
  - `forms/combustion-fields.tsx`, `forms/leak-fields.tsx`, `forms/process-fields.tsx`, `forms/electricity-fields.tsx`, `forms/steam-fields.tsx`, `forms/green-tree-fields.tsx`.
- `src/components/results/results-view.tsx`: Giao diện `/ket-qua-phat-thai`.
- `src/components/articles/news-list-view.tsx` & `article-detail-view.tsx`: Giao diện `/tin-tuc` và `/bai-viet/[slug]`.
- `src/app/(saas)/...`: Các Server Component `page.tsx` mỏng (export `metadata` đầy đủ theo `AQ-05`), bỏ `prefetch={false}` trên Sidebar/Topbar sau khi đủ route.

---

## 6. Tiêu chí Nghiệm thu Bắt buộc (DoD Đợt 3C)

1. **Unit & API Integration Tests (`tests/unit/phase3c-apis.test.ts`):**
   - Kiểm thử đầy đủ Tạo mới / Cập nhật / Xóa đơn / Xóa hàng loạt cho **tất cả 11 nhánh công thức** qua API `/api/emissions/records` & `/api/emissions/records/[id]`.
   - Kiểm thử Tenant Guard: chặn `403` khi user không có `can_add`, `can_edit`, `can_delete` hoặc tải minh chứng (`/api/private-docs`) của công ty không có `can_view`.
   - Kiểm thử upload minh chứng: chặn file `> 5MB` hoặc sai định dạng, cấp Signed URL hợp lệ khi đúng quyền.
   - Kiểm thử `/api/results` (tổng hợp đúng Scope 1, Scope 2, `%`, Hấp thụ cây xanh) và `/api/articles/[slug]` (hỗ trợ slug cũ `-{id}` + ghi nhận `customer_article_reads` giảm `unreadCount`).
2. **CI Quality Gate & Production Build:**
   - `npm run ci:gate` PASS 100% (0 secret leaks, 0 lỗi TS, 0 cảnh báo ESLint, 100% Vitest pass, 0 file `> 500` dòng, 0 hex cứng, 0 `window.confirm`).
   - `npm run build` PASS 100%.
3. **Kiểm thử Thực tế & So sánh Giao diện 1:1 bằng Chrome DevTools MCP:**
   - Khởi chạy server thực tế, đăng nhập và test E2E từng luồng:
     - Nhập mới + Sửa + Tải minh chứng + Xóa 1 bản ghi ở Nguồn cố định, Nguồn rò rỉ (chuyển 3 tab MCL/PCCC/XLNT), Quá trình sản xuất (chuyển 3 tab Xi măng/Thép/Than), Điện, Hơi, Cây xanh.
     - Kiểm tra `/ket-qua-phat-thai` cập nhật đúng số phát thải mới, test lọc Năm/Cơ sở/Nguồn.
     - Kiểm tra `/tin-tuc` phân trang → mở `/bai-viet/[slug]` → xác minh badge chuông Topbar giảm `unreadCount`.
   - Chụp ảnh đối chiếu **Desktop (`1280×800`)** & **Mobile (`390×844`)** so với bản gốc `https://app.netzero2050.vn`: xác minh **0 lỗi Console**, **0 lỗi Network**, **`overflowX: false`**, không đè chữ cột bảng, không tràn số thẻ tổng.
4. **Cập nhật tài liệu & Git:** Cập nhật `docs/04-task-board.md`, `docs/phases/README.md`, `docs/11-nhat-ky-update-production.md` và commit chuẩn Conventional Commits tiếng Anh.
