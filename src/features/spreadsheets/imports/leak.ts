import type ExcelJS from "exceljs";
import type { NewEmissionRecordPayload } from "@/features/emissions/schema";
import {
  calculateLeakMcl,
  calculateLeakPccc,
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

export function parseLeakMclWorkbook(
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  const sheet = getDataWorksheet(wb);
  const scope = ctx.bundle.scopes.find((s) => s.slug === "nguon-ro-ri");
  const mclEm = ctx.bundle.emissions.find((e) => e.slug === "moi-chat-lanh");
  if (!scope || !mclEm) throw new Error("Thiếu danh mục Môi chất lạnh.");

  // Compatibility with both 13-col clean template and legacy 14-col (extra col 5 'Số lượng sử dụng')
  const col5 = normalizeMatchKey(
    cellToPlainText(sheet.getRow(1).getCell(5).value),
  );
  const offset = col5.includes("số lượng") || col5.includes("so luong") ? 1 : 0;
  const dataRows = collectNonEmptyDataRows(sheet, 13 + offset);
  const errors: ImportRowError[] = [];
  const forbiddenCompanyNames: string[] = [];
  const payloads: NewEmissionRecordPayload[] = [];

  if (dataRows.length === 0) {
    errors.push({ rowNumber: 2, column: "Toàn bảng", message: "Không có dữ liệu import." });
    return { payloads, errors, forbiddenCompanyNames };
  }

  for (const { rowNumber, values } of dataRows) {
    const gwp = resolveGwpEdition(values[1], rowNumber, "Hệ số GWP", ctx, errors);
    const gasName = cellToPlainText(values[2]);
    const gas = gwp
      ? ctx.bundle.gases.find(
          (g) =>
            g.parent_id === gwp.id &&
            normalizeMatchKey(g.name) === normalizeMatchKey(gasName),
        )
      : null;
    if (gwp && !gas) {
      errors.push({
        rowNumber,
        column: "Loại môi chất lạnh",
        message: `Không tìm thấy môi chất lạnh "${gasName}" trong ấn bản ${gwp.name}.`,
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

    const optVal = Number(cellToNumber(values[4 + offset]) ?? 0);
    if (optVal !== 1 && optVal !== 2) {
      errors.push({
        rowNumber,
        column: "Option",
        message: "Option phải là 1 (theo lượng nạp) hoặc 2 (theo thiết bị).",
      });
    }

    const dates = resolveDatePair(
      values[9 + offset],
      values[10 + offset],
      rowNumber,
      errors,
    );
    const note = cellToPlainText(values[11 + offset]) || null;
    const status = parseStatusCell(values[12 + offset]);

    if (!gwp || !gas || !company || !dates || (optVal !== 1 && optVal !== 2)) {
      continue;
    }

    const gasGwp = gas.value ?? 0;
    const rateRow = ctx.bundle.leakages.find(
      (l) => l.gas_id === gas.id && l.status === 1,
    );

    if (optVal === 1) {
      const recharge = parseNonNegativeNumber(
        values[5 + offset],
        rowNumber,
        "Lượng nạp thêm (Kg)",
        errors,
      );
      if (recharge === null) continue;
      const calc = calculateLeakMcl({
        option: "option1",
        rechargeKg: recharge,
        gasGwp,
      });
      payloads.push({
        name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
        customer_id: ctx.customerId,
        company_id: company.id,
        scope_id: scope.id,
        emission_id: mclEm.id,
        fuel_id: null,
        gas_id: gas.id,
        gwp_id: gwp.id,
        process_id: null,
        annual_id: null,
        source_label: gas.name,
        amount: calc.totalGasKg,
        unit: "Kg",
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
        detail_items: [
          {
            detail_kind: "leak_mcl",
            payload: { option: "option1", value: recharge },
            total: calc.totalTco2e,
          },
        ],
      });
    } else {
      const newKg = parseNonNegativeNumber(values[6 + offset], rowNumber, "Lượng lắp đặt mới", errors, 0);
      const availKg = parseNonNegativeNumber(values[7 + offset], rowNumber, "Lượng có trong hệ thống", errors, 0);
      const dispKg = parseNonNegativeNumber(values[8 + offset], rowNumber, "Lượng thải bỏ", errors, 0);
      if (newKg === null || availKg === null || dispKg === null) continue;
      const calc = calculateLeakMcl({
        option: "option2",
        newKg,
        availableKg: availKg,
        disposalKg: dispKg,
        newRatePercent: rateRow?.new_rate ?? 5,
        availableRatePercent: rateRow?.available_rate ?? 5,
        disposalRatePercent: rateRow?.disposal_rate ?? 5,
        gasGwp,
      });
      payloads.push({
        name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
        customer_id: ctx.customerId,
        company_id: company.id,
        scope_id: scope.id,
        emission_id: mclEm.id,
        fuel_id: null,
        gas_id: gas.id,
        gwp_id: gwp.id,
        process_id: null,
        annual_id: null,
        source_label: gas.name,
        amount: calc.totalGasKg,
        unit: "Kg",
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
        detail_items: [
          {
            detail_kind: "leak_mcl",
            payload: { option: "option2", new: newKg, available: availKg, disposal: dispKg },
            total: calc.totalTco2e,
          },
        ],
      });
    }
  }

  return { payloads, errors, forbiddenCompanyNames };
}

export function parseLeakPcccWorkbook(
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  const sheet = getDataWorksheet(wb);
  const scope = ctx.bundle.scopes.find((s) => s.slug === "nguon-ro-ri");
  const pcccEm = ctx.bundle.emissions.find((e) => e.slug === "binh-chua-chay");
  if (!scope || !pcccEm) throw new Error("Thiếu danh mục Bình chữa cháy CO₂.");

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
    const company = resolveWritableCompany(values[2], rowNumber, "Cơ sở", ctx, errors, forbiddenCompanyNames);
    const optVal = Number(cellToNumber(values[3]) ?? 2);
    // Matches legacy LeakPCCCSourceReferenceSheet.php: Option 1 = custom %, Option 2 = default 5%
    const rateVal = optVal === 1
      ? parseNonNegativeNumber(values[4], rowNumber, "Hệ số rò rỉ (%)", errors, 5)
      : 5;
    const perCyl = parseNonNegativeNumber(values[5], rowNumber, "Loại bình (Kg)", errors);
    const totalCyl = parseNonNegativeNumber(values[6], rowNumber, "Tổng số lượng bình", errors);
    const usedCyl = parseNonNegativeNumber(values[7], rowNumber, "Số bình đã dùng", errors, 0);
    const dates = resolveDatePair(values[8], values[9], rowNumber, errors);
    const note = cellToPlainText(values[10]) || null;
    const status = parseStatusCell(values[11]);

    if (!gwp || !company || rateVal === null || perCyl === null || totalCyl === null || usedCyl === null || !dates) {
      continue;
    }

    const gwpTriplet = resolveGwpTriplet(ctx.bundle.gases, gwp.id);
    const calc = calculateLeakPccc({
      amountPerCylinderKg: perCyl,
      totalCylinders: totalCyl,
      dischargedCylinders: usedCyl,
      leakRatePercent: rateVal,
      co2Gwp: gwpTriplet.CO2 || 1,
    });

    payloads.push({
      name: `Đã thêm tính toán của ${company.name} vào hoạt động ${scope.name}`,
      customer_id: ctx.customerId,
      company_id: company.id,
      scope_id: scope.id,
      emission_id: pcccEm.id,
      fuel_id: null,
      gas_id: null,
      gwp_id: gwp.id,
      process_id: null,
      annual_id: null,
      source_label: "CO2",
      amount: calc.totalCylinders,
      unit: "Bình",
      heat: null,
      use_default: optVal !== 2,
      start_date: dates.startDate,
      end_date: dates.endDate,
      note,
      document_path: null,
      co2: calc.co2Kg,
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
          detail_kind: "leak_pccc",
          payload: {
            rate_option: optVal === 2 ? "custom" : "default",
            leak_rate: calc.leakRatePercent,
            amount_per_cylinder: calc.amountPerCylinderKg,
            total_cylinders: calc.totalCylinders,
            discharged_cylinders: calc.dischargedCylinders,
          },
          total: calc.totalTco2e,
        },
      ],
    });
  }

  return { payloads, errors, forbiddenCompanyNames };
}

export { parseLeakXlntWorkbook } from "./leak-xlnt";
