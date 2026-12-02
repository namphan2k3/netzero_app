# Giai đoạn 2: GHG Pure Calculation Engine & Bộ Golden Tests Đối chiếu 100%

- **Trạng thái:** ✅ Hoàn thành (`2026-12-02`)
- **Thời gian dự kiến:** 5–7 ngày
- **Đầu vào:** Hoàn thành Giai đoạn 1 (10 bảng hệ số phát thải + 160 bản ghi `sources` gốc có `legacy_id` để làm Golden Dataset).

---

## 1. Mục tiêu Giai đoạn 2
Giải phóng toàn bộ logic tính phát thải đang bị nhồi nhét trong **6.186 dòng PHP** (`ScopeOneController.php`: 4.969 dòng + `ScopeTwoController.php`: 1.217 dòng) thành các **Pure TypeScript Functions** cô lập hoàn toàn khỏi HTTP/DB tại `src/features/ghg-engine/`, kèm bộ kiểm thử đối chiếu tự động (**Golden Regression Tests**) đảm bảo **sai số = 0 (≤ `1e-6`)** so với hệ thống production hiện tại.

---

## 2. Kiến trúc Module (`src/features/ghg-engine/`)

Mọi file bắt buộc `<= 350` dòng, không import DB/HTTP, đầu vào/đầu ra định nghĩa bằng Zod:

| Module | Nhánh nghiệp vụ | Đối chiếu PHP gốc |
| :--- | :--- | :--- |
| `shared/units.ts` | Chuẩn hóa số thập phân (dấu `,` → `.`), đổi `Kcal/kg → TJ/1000 tấn` (`* 0.004184`), quy đổi `Nghìn tấn`/`Triệu lít`, hàm làm tròn chuẩn | `ScopeOneController.php` L217–230, `getFuelesDefault` |
| `shared/gwp.ts` | Lấy bộ hệ số `GWP_CO2`, `GWP_CH4`, `GWP_N2O` theo `gwp_id` (`gases` table) | `getEmissionNumber` (Scope 1 L4394, Scope 2 L1101) |
| `scope1/fixed-combustion.ts` | **Đốt cố định** (nhiều dòng nhiên liệu, `use_default` hoặc nhập nhiệt trị tùy chỉnh, tính `CO2`, `CH4`, `N2O`, `result tCO2e`) | `ScopeOneController::calculatorFixed` (L114–289) |
| `scope1/mobile-combustion.ts` | **Đốt di động** (nhiên liệu phương tiện, nhiệt trị mặc định/tùy chỉnh) | `ScopeOneController::calculatorMobile` (L636–809) |
| `scope1/leak-mcl.ts` | **Rò rỉ Môi chất lạnh (MCL)** — hỗ trợ cả 2 phương án tính (`leakMcl` & `leakMclOne`: `new`, `available`, `disposal`, `amount`, `number`, hệ số từ `leakages`) | `calculatorLeak`, `leakMcl`, `leakMclOne` (L1159–1750) |
| `scope1/leak-pccc.ts` | **Rò rỉ Bình chữa cháy (PCCC)** — 2 phương án (`leakPccc` & `leakPcccOne`) | `leakPccc`, `leakPcccOne` (L1751–1825) |
| `scope1/leak-xlnt.ts` | **Rò rỉ Xử lý nước thải (XLNT)** — tính theo `BOD`/`Amoni` vào–ra, `total_water`, `total_staff`, `work_day`, `work_hour`, `BO`, `MCF`, theo tháng | `leakXlnt` (L1826–1878) |
| `scope1/process-cement.ts` | **Quá trình sản xuất Xi măng** (`limestone`, `CaO`, `MgO`, `set`, `CaO2`, `MgO2`, `total_clinker`, `cement`, `clinker`) | `processCement` (L3059–3085) |
| `scope1/process-steel.ts` | **Quá trình sản xuất Thép** (nhiều dòng `steel_id` từ bảng `steels` theo `step`, `CO2`, `CH4` → lưu `emission_steel_items`) | `processSteel` (L3086–3302) |
| `scope1/process-coal.ts` | **Quá trình Khai thác than** (2 phương án `processCoal` & `processCoalOne`: khai thác lộ thiên/hầm lò, sau khai thác `amount_use_in/out`, `amount_use_1..4`) | `processCoal`, `processCoalOne` (L3478–3554) |
| `scope2/electricity.ts` | **Phát thải gián tiếp từ Điện** (nhiều dòng theo hệ số lưới điện năm `annuals`) | `ScopeTwoController::calculatorElectricity` (L90–228) |
| `scope2/steam.ts` | **Phát thải gián tiếp từ Hơi** (`pressure`, `enthalpy`, `efficiency`, hệ số phát thải nhiên liệu/hơi) | `ScopeTwoController::calculatorSteam` (L551–760) |
| `absorption/green-tree.ts` | **Hấp thụ CO2 từ Cây xanh** (tra bảng `green_trees` theo `age` × nhóm `HW_S/M/F` hoặc `C_S/M/F`) | `ScopeOneController::calculatorGreenTree` (L4527–4642) |

---

## 3. Chiến lược Đảm bảo Chính xác Tuyệt đối (Golden Regression Testing)
1. Trước khi viết từng engine, đọc trực tiếp hàm PHP tương ứng trong `d:\Workspace\netzero` và ghi chú công thức toán học (kèm đơn vị đo) vào docstring của module TypeScript.
2. Trích xuất test fixtures ẩn danh từ 160 bản ghi thật trong `netzerlwfeoj_db_2026-12-02.sql` (bao gồm input + master factors + kết quả `CO2`, `CH4`, `N2O`, `result` mà hệ thống PHP production đã lưu).
3. Chạy Vitest cho từng nhánh:
   - **Unit Test biên:** số 0, số thập phân dấu phẩy `12,5`, `use_default = true/false`, thiếu hệ số, sai đơn vị → báo lỗi validation rõ ràng, không sinh `NaN`/`Infinity`.
   - **Golden Test 160 bản ghi:** xác minh `Math.abs(tsResult - phpResult) <= 1e-6` (hoặc ghi rõ nếu phát hiện bug làm tròn cũ của PHP để team quyết định giữ tương thích hay sửa).

---

## 4. Tiêu chí Nghiệm thu (DoD Giai đoạn 2)
- [ ] Đủ 11 module tính toán thuần TypeScript (`<= 350` dòng/file), 0 import DB/Next.js.
- [ ] Đủ 100% test suite trong `tests/unit/ghg-engine/*.test.ts` PASS (bao gồm Golden Dataset đối chiếu với bản PHP).
- [ ] Cập nhật `docs/04-task-board.md` & `npm run ci:gate` PASS.
