import type ExcelJS from "exceljs";
import type { NewEmissionRecordPayload } from "@/features/emissions/schema";
import {
  calculateFixedCombustion,
  calculateMobileCombustion,
  resolveCombustionFactors,
  resolveGwpTriplet,
} from "@/features/ghg-engine";
import {
  cellToNumber,
  cellToPlainText,
  normalizeMatchKey,
  parseStatusCell,
  parseYesNoCell,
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

export function parseCombustionWorkbook(
  kind: "fixed" | "mobile",
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  const sheet = getDataWorksheet(wb);
  const scopeSlug = kind === "fixed" ? "nguon-co-dinh" : "nguon-di-dong";
  const scope = ctx.bundle.scopes.find((s) => s.slug === scopeSlug);
  const parentEm = ctx.bundle.emissions.find(
    (e) => e.slug === scopeSlug && e.parent_id === null,
  );
  if (!scope || !parentEm) {
    throw new Error(`Không tìm thấy cấu hình phạm vi "${scopeSlug}".`);
  }

  const childEmissions = ctx.bundle.emissions.filter(
    (e) => e.parent_id === parentEm.id,
  );

  // Detect whether header uses 12-col format (with Đơn vị tính at col 5) or legacy 11-col format
  const col5Header = normalizeMatchKey(
    cellToPlainText(sheet.getRow(1).getCell(5).value),
  );
  const hasUnitCol = col5Header.includes("đơn vị") || col5Header.includes("don vi");
  const totalCols = hasUnitCol ? 12 : 11;

  const dataRows = collectNonEmptyDataRows(sheet, totalCols);
  const errors: ImportRowError[] = [];
  const forbiddenCompanyNames: string[] = [];
  const payloads: NewEmissionRecordPayload[] = [];
  const calcFn =
    kind === "fixed" ? calculateFixedCombustion : calculateMobileCombustion;

  if (dataRows.length === 0) {
    errors.push({
      rowNumber: 2,
      column: "Toàn bảng",
      message: "Tệp Excel không có dòng dữ liệu nào để import.",
    });
    return { payloads, errors, forbiddenCompanyNames };
  }

  for (const { rowNumber, values } of dataRows) {
    const emName = cellToPlainText(values[0]);
    const emission = childEmissions.find(
      (e) => normalizeMatchKey(e.name) === normalizeMatchKey(emName),
    );
    if (!emission) {
      errors.push({
        rowNumber,
        column: "Nguồn phát thải",
        message: `Nguồn phát thải "${emName}" không hợp lệ cho ${scope.name}.`,
      });
    }

    const gwp = resolveGwpEdition(values[1], rowNumber, "Hệ số GWP", ctx, errors);

    const fuelName = cellToPlainText(values[2]);
    const fuel = ctx.bundle.fuels.find(
      (f) => normalizeMatchKey(f.name) === normalizeMatchKey(fuelName),
    );
    if (!fuel) {
      errors.push({
        rowNumber,
        column: "Loại nhiên liệu",
        message: `Không tìm thấy nhiên liệu "${fuelName}".`,
      });
    }

    const company = resolveWritableCompany(
      values[3],
      rowNumber,
      "Cơ sở",
      ctx,
      errors,
      forbiddenCompanyNames,
    );

    const offset = hasUnitCol ? 1 : 0;
    const unit = hasUnitCol
      ? cellToPlainText(values[4]) || fuel?.unit || "Nghìn tấn"
      : fuel?.unit || "Nghìn tấn";

    const amount = parseNonNegativeNumber(
      values[4 + offset],
      rowNumber,
      "Số lượng sử dụng",
      errors,
    );
    const customHeat = cellToNumber(values[5 + offset]);
    const useDefault = parseYesNoCell(values[6 + offset]);

    if (!useDefault && (customHeat === null || customHeat <= 0)) {
      errors.push({
        rowNumber,
        column: "Nhiệt trị",
        message: "Khi không dùng nhiệt trị mặc định, bắt buộc nhập nhiệt trị > 0.",
      });
    }

    const dates = resolveDatePair(
      values[7 + offset],
      values[8 + offset],
      rowNumber,
      errors,
    );
    const note = cellToPlainText(values[9 + offset]) || null;
    const status = parseStatusCell(values[10 + offset]);

    if (!emission || !gwp || !fuel || !company || amount === null || !dates) {
      continue;
    }

    const gwpTriplet = resolveGwpTriplet(ctx.bundle.gases, gwp.id);
    const ef = resolveCombustionFactors(ctx.bundle.factors, emission.id, fuel.id);
    const calc = calcFn({
      amountUse: amount,
      unit,
      useDefault,
      customHeatingValue: useDefault ? undefined : (customHeat ?? 0),
      unitValue: unit === "Triệu lít" ? "TJ / 1 triệu lít" : "TJ / 1000 tấn",
      fuel,
      emissionFactors: ef,
      gwp: gwpTriplet,
    });

    payloads.push({
      name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
      customer_id: ctx.customerId,
      company_id: company.id,
      scope_id: scope.id,
      emission_id: emission.id,
      fuel_id: fuel.id,
      gas_id: null,
      gwp_id: gwp.id,
      process_id: null,
      annual_id: null,
      source_label: null,
      amount: calc.amountUse,
      unit,
      heat: calc.heatingValue,
      use_default: useDefault,
      start_date: dates.startDate,
      end_date: dates.endDate,
      note,
      document_path: null,
      co2: calc.co2,
      ch4: calc.ch4,
      n2o: calc.n2o,
      result: calc.totalTco2e,
      status,
      tree_age: null,
      tree_name: null,
      tree_type: null,
      tree_growth: null,
    });
  }

  return { payloads, errors, forbiddenCompanyNames };
}
