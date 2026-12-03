import type ExcelJS from "exceljs";
import type { NewEmissionRecordPayload } from "@/features/emissions/schema";
import {
  COAL_PROCESS_SLUGS,
  STEEL_STAGE_SLUGS,
  calculateProcessCementMonthly,
  calculateProcessCoal,
  calculateProcessSteel,
  resolveGwpTriplet,
  resolveSteelStageChildren,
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

function readMonthlyRow(row: ExcelJS.Row): number[] {
  const arr: number[] = [];
  for (let m = 0; m < 12; m++) {
    const val = cellToNumber(row.getCell(4 + m).value);
    arr.push(val !== null && val >= 0 ? val : 0);
  }
  return arr;
}

export function parseProcessCementWorkbook(
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  const sheet = getDataWorksheet(wb);
  const scope = ctx.bundle.scopes.find(
    (s) => s.slug === "phat-thai-tu-qua-trinh-san-xuat",
  );
  const cementEm = ctx.bundle.emissions.find(
    (e) => e.slug === "san-xuat-xi-mang",
  );
  if (!scope || !cementEm) throw new Error("Thiếu danh mục Sản xuất xi măng.");

  const errors: ImportRowError[] = [];
  const forbiddenCompanyNames: string[] = [];
  const payloads: NewEmissionRecordPayload[] = [];

  const series = {
    limestone: new Array<number>(12).fill(0),
    clay: new Array<number>(12).fill(0),
    caoLimestone: new Array<number>(12).fill(0),
    mgoLimestone: new Array<number>(12).fill(0),
    caoClay: new Array<number>(12).fill(0),
    mgoClay: new Array<number>(12).fill(0),
    totalClinker: new Array<number>(12).fill(0),
    clinkerUsed: new Array<number>(12).fill(0),
    cementAmount: new Array<number>(12).fill(0),
  };

  let companyCell: ExcelJS.CellValue = "";
  let companyRowNum = 12;
  let startCell: ExcelJS.CellValue = "";
  let endCell: ExcelJS.CellValue = "";
  let note = "";
  let statusCell: ExcelJS.CellValue = "Hoàn thiện";

  for (let r = 2; r <= Math.min(sheet.rowCount, 30); r++) {
    const row = sheet.getRow(r);
    const label = normalizeMatchKey(cellToPlainText(row.getCell(2).value));
    if (!label) continue;

    if (label.includes("đá vôi sử dụng") || label.includes("da voi su dung")) {
      series.limestone = readMonthlyRow(row);
    } else if (label.includes("sét sử dụng") || label.includes("set su dung")) {
      series.clay = readMonthlyRow(row);
    } else if (label.includes("cao trong đá vôi") || label.includes("cao trong da voi")) {
      series.caoLimestone = readMonthlyRow(row);
    } else if (label.includes("mgo trong đá vôi") || label.includes("mgo trong da voi")) {
      series.mgoLimestone = readMonthlyRow(row);
    } else if (label.includes("cao trong sét") || label.includes("cao trong set")) {
      series.caoClay = readMonthlyRow(row);
    } else if (label.includes("mgo trong sét") || label.includes("mgo trong set")) {
      series.mgoClay = readMonthlyRow(row);
    } else if (label.includes("sản lượng clanhke") || label.includes("san luong clanhke")) {
      series.totalClinker = readMonthlyRow(row);
    } else if (label.includes("clanhke tự sản xuất") || label.includes("clanhke tu san xuat")) {
      series.clinkerUsed = readMonthlyRow(row);
    } else if (label.includes("xi măng") || label.includes("xi mang")) {
      series.cementAmount = readMonthlyRow(row);
    } else if (label === "cơ sở" || label === "co so") {
      companyCell = row.getCell(3).value;
      companyRowNum = r;
    } else if (label.includes("ngày từ") || label.includes("ngay tu")) {
      startCell = row.getCell(3).value;
    } else if (label.includes("ngày đến") || label.includes("ngay den")) {
      endCell = row.getCell(3).value;
    } else if (label.includes("ghi chú") || label.includes("ghi chu")) {
      note = cellToPlainText(row.getCell(3).value);
    } else if (label.includes("trạng thái") || label.includes("trang thai")) {
      statusCell = row.getCell(3).value;
    }
  }

  const company = resolveWritableCompany(
    companyCell,
    companyRowNum,
    "Cơ sở",
    ctx,
    errors,
    forbiddenCompanyNames,
  );
  const dates = resolveDatePair(startCell, endCell, companyRowNum + 1, errors);
  const status = parseStatusCell(statusCell);

  if (!company || !dates) {
    return { payloads, errors, forbiddenCompanyNames };
  }

  const monthsInput = Array.from({ length: 12 }, (_, idx) => ({
    limestone: series.limestone[idx] ?? 0,
    caoLimestone: series.caoLimestone[idx] ?? 0,
    mgoLimestone: series.mgoLimestone[idx] ?? 0,
    clay: series.clay[idx] ?? 0,
    caoClay: series.caoClay[idx] ?? 0,
    mgoClay: series.mgoClay[idx] ?? 0,
    cementAmount: series.cementAmount[idx] ?? 0,
  }));

  const calc = calculateProcessCementMonthly(monthsInput);
  const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);

  payloads.push({
    name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name} - ${cementEm.name}`,
    customer_id: ctx.customerId,
    company_id: company.id,
    scope_id: scope.id,
    emission_id: cementEm.id,
    fuel_id: null,
    gas_id: null,
    gwp_id: null,
    process_id: null,
    annual_id: null,
    source_label: "Sản xuất xi măng",
    amount: calc.totalAmount,
    unit: "Tấn",
    heat: null,
    use_default: true,
    start_date: dates.startDate,
    end_date: dates.endDate,
    note: note || null,
    document_path: null,
    co2: calc.totalTco2e,
    ch4: null,
    n2o: null,
    result: calc.totalTco2e,
    status,
    tree_age: null,
    tree_name: null,
    tree_type: null,
    tree_growth: null,
    detail_items: [
      {
        detail_kind: "process_cement",
        payload: {
          mode: "monthly_12",
          limestone: sum(series.limestone),
          clay: sum(series.clay),
          total_clinker: sum(series.totalClinker),
          clinker_used: sum(series.clinkerUsed),
          cement_amount: calc.totalAmount,
          months: monthsInput,
        },
        total: calc.totalTco2e,
      },
    ],
  });

  return { payloads, errors, forbiddenCompanyNames };
}

export function parseProcessSteelWorkbook(
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  const sheet = getDataWorksheet(wb);
  const scope = ctx.bundle.scopes.find(
    (s) => s.slug === "phat-thai-tu-qua-trinh-san-xuat",
  );
  const steelEm = ctx.bundle.emissions.find((e) => e.slug === "san-xuat-thep");
  if (!scope || !steelEm) throw new Error("Thiếu danh mục Sản xuất thép.");

  const dataRows = collectNonEmptyDataRows(sheet, 17);
  const errors: ImportRowError[] = [];
  const forbiddenCompanyNames: string[] = [];
  const payloads: NewEmissionRecordPayload[] = [];

  if (dataRows.length === 0) {
    errors.push({ rowNumber: 2, column: "Toàn bảng", message: "Không có dữ liệu import." });
    return { payloads, errors, forbiddenCompanyNames };
  }

  const gd1 = resolveSteelStageChildren(ctx.bundle.steels, STEEL_STAGE_SLUGS.GD1);
  const gd2 = resolveSteelStageChildren(ctx.bundle.steels, STEEL_STAGE_SLUGS.GD2);
  const gd3 = resolveSteelStageChildren(ctx.bundle.steels, STEEL_STAGE_SLUGS.GD3);
  const gd4 = resolveSteelStageChildren(ctx.bundle.steels, STEEL_STAGE_SLUGS.GD4);
  const eafRow = gd4.find((s) => s.slug.toLowerCase().includes("eaf")) ?? gd4[0];
  const bofRow = gd4.find((s) => s.slug.toLowerCase().includes("bof")) ?? gd4[1];
  const ohfRow = gd4.find((s) => s.slug.toLowerCase().includes("ohf")) ?? gd4[2];

  for (const { rowNumber, values } of dataRows) {
    const gwp = resolveGwpEdition(values[0], rowNumber, "Hệ số GWP", ctx, errors);
    const company = resolveWritableCompany(values[1], rowNumber, "Cơ sở", ctx, errors, forbiddenCompanyNames);
    const cokeAmount = parseNonNegativeNumber(values[2], rowNumber, "GĐ1: Luyện cốc", errors, 0);
    const cokeRecover = parseYesNoCell(values[3]);
    const sinterAmount = parseNonNegativeNumber(values[4], rowNumber, "GĐ2: Thiêu kết", errors, 0);
    const ironProd = parseNonNegativeNumber(values[5], rowNumber, "GĐ3: Sản phẩm gang", errors, 0);
    const ironTransfer = parseNonNegativeNumber(values[6], rowNumber, "GĐ3: Gang chuyển luyện thép", errors, 0);
    const useEaf = parseYesNoCell(values[7]);
    const eafAmt = parseNonNegativeNumber(values[8], rowNumber, "Lò EAF", errors, 0);
    const useBof = parseYesNoCell(values[9]);
    const bofAmt = parseNonNegativeNumber(values[10], rowNumber, "Lò BOF", errors, 0);
    const useOhf = parseYesNoCell(values[11]);
    const ohfAmt = parseNonNegativeNumber(values[12], rowNumber, "Lò OHF", errors, 0);
    const dates = resolveDatePair(values[13], values[14], rowNumber, errors);
    const note = cellToPlainText(values[15]) || null;
    const status = parseStatusCell(values[16]);

    if (
      !gwp ||
      !company ||
      !dates ||
      cokeAmount === null ||
      sinterAmount === null ||
      ironProd === null ||
      ironTransfer === null ||
      eafAmt === null ||
      bofAmt === null ||
      ohfAmt === null
    ) {
      continue;
    }

    const stages: Array<{ steelId: string | null; amount: number; co2Factor: number; ch4Factor: number }> = [];
    const gd1Choice = cokeRecover ? gd1[0] : (gd1[1] ?? gd1[0]);
    if (gd1Choice && cokeAmount > 0) {
      stages.push({ steelId: gd1Choice.id, amount: cokeAmount, co2Factor: gd1Choice.co2_factor ?? 0, ch4Factor: gd1Choice.ch4_factor ?? 0 });
    }
    if (gd2[0] && sinterAmount > 0) {
      stages.push({ steelId: gd2[0].id, amount: sinterAmount, co2Factor: gd2[0].co2_factor ?? 0, ch4Factor: gd2[0].ch4_factor ?? 0 });
    }
    if (gd3[0] && ironProd > 0) {
      stages.push({ steelId: gd3[0].id, amount: ironProd, co2Factor: gd3[0].co2_factor ?? 0, ch4Factor: gd3[0].ch4_factor ?? 0 });
    }
    const gd3b = gd3[1] ?? gd3[0];
    if (gd3b && ironTransfer > 0) {
      stages.push({ steelId: gd3b.id, amount: ironTransfer, co2Factor: gd3b.co2_factor ?? 0, ch4Factor: gd3b.ch4_factor ?? 0 });
    }
    if (useEaf && eafRow && eafAmt > 0) {
      stages.push({ steelId: eafRow.id, amount: eafAmt, co2Factor: eafRow.co2_factor ?? 0, ch4Factor: eafRow.ch4_factor ?? 0 });
    }
    if (useBof && bofRow && bofAmt > 0) {
      stages.push({ steelId: bofRow.id, amount: bofAmt, co2Factor: bofRow.co2_factor ?? 0, ch4Factor: bofRow.ch4_factor ?? 0 });
    }
    if (useOhf && ohfRow && ohfAmt > 0) {
      stages.push({ steelId: ohfRow.id, amount: ohfAmt, co2Factor: ohfRow.co2_factor ?? 0, ch4Factor: ohfRow.ch4_factor ?? 0 });
    }

    if (stages.length === 0) {
      errors.push({
        rowNumber,
        column: "Sản lượng",
        message: "Cần ít nhất 1 giai đoạn sản xuất thép có sản lượng > 0.",
      });
      continue;
    }

    const gwpTriplet = resolveGwpTriplet(ctx.bundle.gases, gwp.id);
    const calc = calculateProcessSteel({
      option: cokeRecover ? "yes" : "no",
      co2Gwp: gwpTriplet.CO2 || 1,
      ch4Gwp: gwpTriplet.CH4 || 27.9,
      stages,
    });

    payloads.push({
      name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
      customer_id: ctx.customerId,
      company_id: company.id,
      scope_id: scope.id,
      emission_id: steelEm.id,
      fuel_id: null,
      gas_id: null,
      gwp_id: gwp.id,
      process_id: null,
      annual_id: null,
      source_label: "Sản xuất thép",
      amount: calc.totalAmount,
      unit: "Tấn",
      heat: null,
      use_default: true,
      start_date: dates.startDate,
      end_date: dates.endDate,
      note,
      document_path: null,
      co2: calc.totalCo2,
      ch4: calc.totalCh4,
      n2o: null,
      result: calc.totalTco2e,
      status,
      tree_age: null,
      tree_name: null,
      tree_type: null,
      tree_growth: null,
      detail_items: [
        {
          detail_kind: "process_steel",
          payload: {
            coke_amount: cokeAmount,
            coke_option: cokeRecover ? "yes" : "no",
            sinter_amount: sinterAmount,
            iron_product_amount: ironProd,
            iron_to_steel_amount: ironTransfer,
          },
          total: calc.totalTco2e,
        },
      ],
      steel_items: calc.items.map((i) => ({
        steel_id: i.steelId,
        amount: i.amount,
        total: i.totalTco2e,
      })),
    });
  }

  return { payloads, errors, forbiddenCompanyNames };
}

export function parseProcessCoalWorkbook(
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  const sheet = getDataWorksheet(wb);
  const scope = ctx.bundle.scopes.find(
    (s) => s.slug === "phat-thai-tu-qua-trinh-san-xuat",
  );
  const coalEm = ctx.bundle.emissions.find((e) => e.slug === "khai-thac-than");
  if (!scope || !coalEm) throw new Error("Thiếu danh mục Khai thác than.");

  const dataRows = collectNonEmptyDataRows(sheet, 10);
  const errors: ImportRowError[] = [];
  const forbiddenCompanyNames: string[] = [];
  const payloads: NewEmissionRecordPayload[] = [];

  if (dataRows.length === 0) {
    errors.push({ rowNumber: 2, column: "Toàn bảng", message: "Không có dữ liệu import." });
    return { payloads, errors, forbiddenCompanyNames };
  }

  const findCoalCoef = (slug: string, fallback: number): number => {
    const proc = ctx.bundle.processes.find((p) => p.slug === slug);
    if (!proc) return fallback;
    const f = ctx.bundle.factors.find((item) => item.process_id === proc.id);
    return f?.value ?? proc.value ?? fallback;
  };

  for (const { rowNumber, values } of dataRows) {
    const gwp = resolveGwpEdition(values[0], rowNumber, "Hệ số GWP", ctx, errors);
    const company = resolveWritableCompany(values[1], rowNumber, "Cơ sở", ctx, errors, forbiddenCompanyNames);
    const uDuring = parseNonNegativeNumber(values[2], rowNumber, "Hầm lò trong KT", errors, 0);
    const sDuring = parseNonNegativeNumber(values[3], rowNumber, "Lộ thiên trong KT", errors, 0);
    const uPost = parseNonNegativeNumber(values[4], rowNumber, "Hầm lò sau KT", errors, 0);
    const sPost = parseNonNegativeNumber(values[5], rowNumber, "Lộ thiên sau KT", errors, 0);
    const dates = resolveDatePair(values[6], values[7], rowNumber, errors);
    const note = cellToPlainText(values[8]) || null;
    const status = parseStatusCell(values[9]);

    if (!gwp || !company || !dates || uDuring === null || sDuring === null || uPost === null || sPost === null) {
      continue;
    }

    const gwpTriplet = resolveGwpTriplet(ctx.bundle.gases, gwp.id);
    const calc = calculateProcessCoal({
      mode: "multi",
      amountUndergroundDuring: uDuring,
      amountSurfaceDuring: sDuring,
      amountUndergroundPost: uPost,
      amountSurfacePost: sPost,
      coefUndergroundDuring: findCoalCoef(COAL_PROCESS_SLUGS.UNDERGROUND_DURING, 18),
      coefSurfaceDuring: findCoalCoef(COAL_PROCESS_SLUGS.SURFACE_DURING, 1.2),
      coefUndergroundPost: findCoalCoef(COAL_PROCESS_SLUGS.UNDERGROUND_POST, 2.5),
      coefSurfacePost: findCoalCoef(COAL_PROCESS_SLUGS.SURFACE_POST, 0.1),
      ch4Gwp: gwpTriplet.CH4 || 27.9,
    });

    payloads.push({
      name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
      customer_id: ctx.customerId,
      company_id: company.id,
      scope_id: scope.id,
      emission_id: coalEm.id,
      fuel_id: null,
      gas_id: null,
      gwp_id: gwp.id,
      process_id: null,
      annual_id: null,
      source_label: "Khai thác than",
      amount: calc.amount,
      unit: "Tấn",
      heat: null,
      use_default: true,
      start_date: dates.startDate,
      end_date: dates.endDate,
      note,
      document_path: null,
      co2: null,
      ch4: calc.ch4Tons,
      n2o: null,
      result: calc.totalTco2e,
      status,
      tree_age: null,
      tree_name: null,
      tree_type: null,
      tree_growth: null,
      detail_items: [
        {
          detail_kind: "process_coal",
          payload: {
            amount_underground_during: uDuring,
            amount_surface_during: sDuring,
            amount_underground_post: uPost,
            amount_surface_post: sPost,
          },
          total: calc.totalTco2e,
        },
      ],
    });
  }

  return { payloads, errors, forbiddenCompanyNames };
}
