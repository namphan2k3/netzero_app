import type ExcelJS from "exceljs";
import type { NewEmissionRecordPayload } from "@/features/emissions/schema";
import { calculateLeakXlnt, resolveGwpTriplet } from "@/features/ghg-engine";
import {
  cellToNumber,
  cellToPlainText,
  normalizeMatchKey,
  parseStatusCell,
} from "../excel-style-kit";
import type { ImportParseContext, ImportRowError } from "../types";
import {
  collectNonEmptyDataRows,
  getDataWorksheet,
  parseNonNegativeNumber,
  resolveDatePair,
  resolveGwpEdition,
  resolveWritableCompany,
  type ParsedImportOutcome,
} from "./helpers";

export function parseLeakXlntWorkbook(
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  const sheet = getDataWorksheet(wb);
  const scope = ctx.bundle.scopes.find((s) => s.slug === "nguon-ro-ri");
  const xlntEm = ctx.bundle.emissions.find((e) => e.slug === "xu-ly-nuoc-thai");
  if (!scope || !xlntEm) throw new Error("Thiếu danh mục Xử lý nước thải.");

  const dataRows = collectNonEmptyDataRows(sheet, 19);
  const errors: ImportRowError[] = [];
  const forbiddenCompanyNames: string[] = [];
  const payloads: NewEmissionRecordPayload[] = [];

  if (dataRows.length === 0) {
    errors.push({
      rowNumber: 2,
      column: "Toàn bảng",
      message: "Không có dữ liệu import.",
    });
    return { payloads, errors, forbiddenCompanyNames };
  }

  const xlntParents = ctx.bundle.emissions.filter(
    (e) => e.parent_id === xlntEm.id,
  );

  for (const { rowNumber, values } of dataRows) {
    const gwp = resolveGwpEdition(values[1], rowNumber, "Hệ số GWP", ctx, errors);
    const company = resolveWritableCompany(
      values[2],
      rowNumber,
      "Cơ sở",
      ctx,
      errors,
      forbiddenCompanyNames,
    );
    const parentName = cellToPlainText(values[3]);
    const childName = cellToPlainText(values[4]);
    const parent = xlntParents.find(
      (p) => normalizeMatchKey(p.name) === normalizeMatchKey(parentName),
    );
    const child = parent
      ? ctx.bundle.emissions.find(
          (c) =>
            c.parent_id === parent.id &&
            normalizeMatchKey(c.name) === normalizeMatchKey(childName),
        )
      : null;
    const leakageFactor = child
      ? ctx.bundle.leakages.find(
          (l) => l.emission_id === child.id && l.status === 1,
        )
      : null;

    if (!parent) {
      errors.push({
        rowNumber,
        column: "Loại nước thải",
        message: `Không tìm thấy "${parentName}".`,
      });
    } else if (!child || !leakageFactor) {
      errors.push({
        rowNumber,
        column: "Hình thức xử lý nước thải",
        message: `Không tìm thấy hình thức "${childName}" cho "${parent.name}".`,
      });
    }

    const optVal = Number(cellToNumber(values[5]) ?? 0);
    if (optVal !== 1 && optVal !== 2) {
      errors.push({
        rowNumber,
        column: "Option",
        message: "Option phải là 1 hoặc 2.",
      });
    }

    const dates = resolveDatePair(values[15], values[16], rowNumber, errors);
    const note = cellToPlainText(values[17]) || null;
    const status = parseStatusCell(values[18]);

    if (
      !gwp ||
      !company ||
      !parent ||
      !child ||
      !leakageFactor ||
      !dates ||
      (optVal !== 1 && optVal !== 2)
    ) {
      continue;
    }

    const gwpTriplet = resolveGwpTriplet(ctx.bundle.gases, gwp.id);
    if (optVal === 1) {
      const bodIn = parseNonNegativeNumber(values[6], rowNumber, "BOD đầu vào", errors, 0);
      const bodOut = parseNonNegativeNumber(values[7], rowNumber, "BOD đầu ra", errors, 0);
      const amoniIn = parseNonNegativeNumber(values[8], rowNumber, "N (amoni) đầu vào", errors, 0);
      const amoniOut = parseNonNegativeNumber(values[9], rowNumber, "N (amoni) đầu ra", errors, 0);
      const totalWater = parseNonNegativeNumber(values[10], rowNumber, "Tổng lượng nước thải", errors);
      if (
        bodIn === null ||
        bodOut === null ||
        amoniIn === null ||
        amoniOut === null ||
        totalWater === null
      ) {
        continue;
      }
      const calc = calculateLeakXlnt({
        option: "option1",
        bodIn,
        bodOut,
        amoniIn,
        amoniOut,
        totalWaterM3: totalWater,
        bo: leakageFactor.bo ?? 0.6,
        mcf: leakageFactor.mcf ?? 0,
        ch4Gwp: gwpTriplet.CH4 || 1,
        n2oGwp: gwpTriplet.N2O || 1,
      });
      payloads.push({
        name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
        customer_id: ctx.customerId,
        company_id: company.id,
        scope_id: scope.id,
        emission_id: xlntEm.id,
        fuel_id: null,
        gas_id: null,
        gwp_id: gwp.id,
        process_id: null,
        annual_id: null,
        source_label: child.name,
        amount: calc.activityValue,
        unit: "m3",
        heat: null,
        use_default: true,
        start_date: dates.startDate,
        end_date: dates.endDate,
        note,
        document_path: null,
        co2: null,
        ch4: calc.ch4Kg,
        n2o: calc.n2oKg,
        result: calc.totalTco2e,
        status,
        tree_age: null,
        tree_name: null,
        tree_type: null,
        tree_growth: null,
        detail_items: [
          {
            detail_kind: "leak_xlnt",
            payload: {
              option: "option1",
              leakage_parent_id: parent.id,
              leakage_child_id: child.id,
              bod_in: bodIn,
              bod_out: bodOut,
              amoni_in: amoniIn,
              amoni_out: amoniOut,
              total_water: totalWater,
            },
            total: calc.totalTco2e,
          },
        ],
      });
    } else {
      const totalStaff = parseNonNegativeNumber(values[11], rowNumber, "Tổng số nhân viên", errors);
      const workDay = parseNonNegativeNumber(values[12], rowNumber, "Ngày công/năm", errors);
      const workHour = parseNonNegativeNumber(values[13], rowNumber, "Giờ làm/ngày", errors);
      const emissionBod = parseNonNegativeNumber(values[14], rowNumber, "Hệ số BOD", errors, 40);
      if (
        totalStaff === null ||
        workDay === null ||
        workHour === null ||
        emissionBod === null
      ) {
        continue;
      }
      const calc = calculateLeakXlnt({
        option: "option2",
        totalStaff,
        workDay,
        workHour,
        emissionBod,
        bo: leakageFactor.bo ?? 0.6,
        mcf: leakageFactor.mcf ?? 0,
        ch4Gwp: gwpTriplet.CH4 || 1,
        n2oGwp: gwpTriplet.N2O || 1,
      });
      payloads.push({
        name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
        customer_id: ctx.customerId,
        company_id: company.id,
        scope_id: scope.id,
        emission_id: xlntEm.id,
        fuel_id: null,
        gas_id: null,
        gwp_id: gwp.id,
        process_id: null,
        annual_id: null,
        source_label: child.name,
        amount: calc.activityValue,
        unit: "Nhân sự",
        heat: null,
        use_default: true,
        start_date: dates.startDate,
        end_date: dates.endDate,
        note,
        document_path: null,
        co2: null,
        ch4: calc.ch4Kg,
        n2o: calc.n2oKg,
        result: calc.totalTco2e,
        status,
        tree_age: null,
        tree_name: null,
        tree_type: null,
        tree_growth: null,
        detail_items: [
          {
            detail_kind: "leak_xlnt",
            payload: {
              option: "option2",
              leakage_parent_id: parent.id,
              leakage_child_id: child.id,
              total_staff: totalStaff,
              work_day: workDay,
              work_hour: workHour,
              emission_bod: emissionBod,
            },
            total: calc.totalTco2e,
          },
        ],
      });
    }
  }

  return { payloads, errors, forbiddenCompanyNames };
}
