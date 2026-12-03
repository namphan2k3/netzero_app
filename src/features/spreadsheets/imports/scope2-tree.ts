import type ExcelJS from "exceljs";
import type { NewEmissionRecordPayload } from "@/features/emissions/schema";
import {
  calculateElectricity,
  calculateGreenTree,
  calculateSteam,
  resolveCombustionFactors,
  resolveGwpTriplet,
} from "@/features/ghg-engine";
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

export function parseElectricityWorkbook(
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  const sheet = getDataWorksheet(wb);
  const scope = ctx.bundle.scopes.find(
    (s) => s.slug === "phat-thai-gian-tiep-dien",
  );
  const elecEm = ctx.bundle.emissions.find((e) => e.slug === "tieu-thu-dien");
  if (!scope || !elecEm) throw new Error("Thiếu danh mục Tiêu thụ điện.");

  const dataRows = collectNonEmptyDataRows(sheet, 9);
  const errors: ImportRowError[] = [];
  const forbiddenCompanyNames: string[] = [];
  const payloads: NewEmissionRecordPayload[] = [];

  if (dataRows.length === 0) {
    errors.push({ rowNumber: 2, column: "Toàn bảng", message: "Không có dữ liệu import." });
    return { payloads, errors, forbiddenCompanyNames };
  }

  for (const { rowNumber, values } of dataRows) {
    const gwp = resolveGwpEdition(values[1], rowNumber, "Hệ số GWP", ctx, errors);
    const yearVal = Math.floor(cellToNumber(values[2]) ?? 0);
    const annual = ctx.bundle.annuals.find((a) => a.year === yearVal);
    if (!annual) {
      errors.push({
        rowNumber,
        column: "Hệ số phát thải năm",
        message: `Không tìm thấy hệ số phát thải lưới điện cho năm "${cellToPlainText(values[2])}".`,
      });
    }
    const company = resolveWritableCompany(values[3], rowNumber, "Cơ sở", ctx, errors, forbiddenCompanyNames);
    const amountMwh = parseNonNegativeNumber(values[4], rowNumber, "Lượng sử dụng (MWh)", errors);
    const dates = resolveDatePair(values[5], values[6], rowNumber, errors);
    const note = cellToPlainText(values[7]) || null;
    const status = parseStatusCell(values[8]);

    if (!gwp || !annual || !company || amountMwh === null || !dates) continue;

    const gwpTriplet = resolveGwpTriplet(ctx.bundle.gases, gwp.id);
    const calc = calculateElectricity({
      amountUseMwh: amountMwh,
      annualGridFactor: annual.value,
      co2Gwp: gwpTriplet.CO2 || 1,
    });

    payloads.push({
      name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
      customer_id: ctx.customerId,
      company_id: company.id,
      scope_id: scope.id,
      emission_id: elecEm.id,
      fuel_id: null,
      gas_id: null,
      gwp_id: gwp.id,
      process_id: null,
      annual_id: annual.id,
      source_label: `Lưới điện ${annual.year}`,
      amount: calc.amountUseMwh,
      unit: "MWh",
      heat: null,
      use_default: true,
      start_date: dates.startDate,
      end_date: dates.endDate,
      note,
      document_path: null,
      co2: calc.co2,
      ch4: null,
      n2o: null,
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

export function parseSteamWorkbook(
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  const sheet = getDataWorksheet(wb);
  const scope = ctx.bundle.scopes.find(
    (s) => s.slug === "phat-thai-gian-tiep-hoi",
  );
  const steamEm = ctx.bundle.emissions.find((e) => e.slug === "nang-luong-hoi");
  if (!scope || !steamEm) throw new Error("Thiếu danh mục Năng lượng hơi.");

  const dataRows = collectNonEmptyDataRows(sheet, 12);
  const errors: ImportRowError[] = [];
  const forbiddenCompanyNames: string[] = [];
  const payloads: NewEmissionRecordPayload[] = [];

  if (dataRows.length === 0) {
    errors.push({ rowNumber: 2, column: "Toàn bảng", message: "Không có dữ liệu import." });
    return { payloads, errors, forbiddenCompanyNames };
  }

  for (const { rowNumber, values } of dataRows) {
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
    const company = resolveWritableCompany(values[3], rowNumber, "Cơ sở", ctx, errors, forbiddenCompanyNames);
    const pressure = parseNonNegativeNumber(values[4], rowNumber, "Áp suất p", errors, 0);
    const amount = parseNonNegativeNumber(values[5], rowNumber, "Lượng sử dụng (tấn)", errors);
    const enthalpy = parseNonNegativeNumber(values[6], rowNumber, "Enthalpy hơi", errors);
    const efficiency = cellToNumber(values[7]);
    if (efficiency === null || efficiency <= 0) {
      errors.push({
        rowNumber,
        column: "Hiệu suất nồi hơi (%)",
        message: "Hiệu suất nồi hơi (%) bắt buộc phải > 0.",
      });
    }
    const dates = resolveDatePair(values[8], values[9], rowNumber, errors);
    const note = cellToPlainText(values[10]) || null;
    const status = parseStatusCell(values[11]);

    if (
      !gwp ||
      !fuel ||
      !company ||
      pressure === null ||
      amount === null ||
      enthalpy === null ||
      efficiency === null ||
      efficiency <= 0 ||
      !dates
    ) {
      continue;
    }

    const gwpTriplet = resolveGwpTriplet(ctx.bundle.gases, gwp.id);
    const ef = resolveCombustionFactors(ctx.bundle.factors, steamEm.id, fuel.id);
    const calc = calculateSteam({
      amountUseTons: amount,
      enthalpy,
      efficiency,
      emissionFactors: ef,
      gwp: gwpTriplet,
    });

    payloads.push({
      name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
      customer_id: ctx.customerId,
      company_id: company.id,
      scope_id: scope.id,
      emission_id: steamEm.id,
      fuel_id: fuel.id,
      gas_id: null,
      gwp_id: gwp.id,
      process_id: null,
      annual_id: null,
      source_label: fuel.name,
      amount: calc.amountUseTons,
      unit: "Tấn",
      heat: null,
      use_default: true,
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
      detail_items: [
        {
          detail_kind: "steam",
          payload: { pressure, enthalpy, efficiency },
          total: calc.totalTco2e,
        },
      ],
    });
  }

  return { payloads, errors, forbiddenCompanyNames };
}

export function parseGreenTreeWorkbook(
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  const sheet = getDataWorksheet(wb);
  const scope = ctx.bundle.scopes.find((s) => s.slug === "hap-thu-tu-cay-xanh");
  if (!scope) throw new Error("Thiếu danh mục Hấp thụ từ cây xanh.");

  const dataRows = collectNonEmptyDataRows(sheet, 10);
  const errors: ImportRowError[] = [];
  const forbiddenCompanyNames: string[] = [];
  const payloads: NewEmissionRecordPayload[] = [];

  if (dataRows.length === 0) {
    errors.push({ rowNumber: 2, column: "Toàn bảng", message: "Không có dữ liệu import." });
    return { payloads, errors, forbiddenCompanyNames };
  }

  for (const { rowNumber, values } of dataRows) {
    const treeName = cellToPlainText(values[0]);
    if (!treeName) {
      errors.push({ rowNumber, column: "Tên cây", message: "Thiếu tên cây." });
    }
    const ageNum = parseNonNegativeNumber(values[1], rowNumber, "Tuổi cây", errors);
    const countNum = parseNonNegativeNumber(values[2], rowNumber, "Số lượng", errors);

    const typeKey = normalizeMatchKey(cellToPlainText(values[3]));
    const treeType: "hard_wood" | "coniferous" | null =
      typeKey.includes("cứng") || typeKey.includes("cung") || typeKey === "hard_wood"
        ? "hard_wood"
        : typeKey.includes("mềm") || typeKey.includes("mem") || typeKey.includes("lá kim") || typeKey === "coniferous"
          ? "coniferous"
          : null;
    if (!treeType) {
      errors.push({
        rowNumber,
        column: "Loại cây",
        message: `Loại cây "${cellToPlainText(values[3])}" phải là "Gỗ cứng" hoặc "Gỗ mềm".`,
      });
    }

    const growthKey = normalizeMatchKey(cellToPlainText(values[4]));
    const growthRate: "S" | "M" | "F" | null =
      growthKey.includes("thấp") || growthKey.includes("thap") || growthKey === "s"
        ? "S"
        : growthKey.includes("trung") || growthKey === "m"
          ? "M"
          : growthKey.includes("cao") || growthKey === "f"
            ? "F"
            : null;
    if (!growthRate) {
      errors.push({
        rowNumber,
        column: "Tốc độ tăng trưởng",
        message: `Tốc độ tăng trưởng phải là "Thấp", "Trung bình" hoặc "Cao".`,
      });
    }

    const dates = resolveDatePair(values[5], values[6], rowNumber, errors);
    const company = resolveWritableCompany(values[7], rowNumber, "Cơ sở", ctx, errors, forbiddenCompanyNames);
    const note = cellToPlainText(values[8]) || null;
    const status = parseStatusCell(values[9]);

    if (!treeName || ageNum === null || countNum === null || !treeType || !growthRate || !dates || !company) {
      continue;
    }

    const ageInt = Math.floor(ageNum);
    const factorRow =
      ctx.bundle.greenTrees.find((t) => Number(t.age_label) === ageInt) ??
      ctx.bundle.greenTrees[ctx.bundle.greenTrees.length - 1];
    if (!factorRow) {
      errors.push({ rowNumber, column: "Tuổi cây", message: "Thiếu hệ số cây xanh." });
      continue;
    }

    const calc = calculateGreenTree({
      treeCount: countNum,
      treeType,
      growthRate,
      factorRow,
    });

    payloads.push({
      name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
      customer_id: ctx.customerId,
      company_id: company.id,
      scope_id: scope.id,
      emission_id: null,
      fuel_id: null,
      gas_id: null,
      gwp_id: null,
      process_id: null,
      annual_id: null,
      source_label: treeName,
      amount: calc.treeCount,
      unit: "Cây",
      heat: null,
      use_default: true,
      start_date: dates.startDate,
      end_date: dates.endDate,
      note,
      document_path: null,
      co2: calc.carbonKg,
      ch4: null,
      n2o: null,
      result: calc.co2AbsorbedTons,
      status,
      tree_age: ageInt,
      tree_name: treeName,
      tree_type: treeType,
      tree_growth: growthRate,
    });
  }

  return { payloads, errors, forbiddenCompanyNames };
}
