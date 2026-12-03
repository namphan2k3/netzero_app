import ExcelJS from "exceljs";
import {
  applySmartColumnWidths,
  EXCEL_COLORS,
  sanitizeFormulaCell,
  smartNumericFormat,
  THIN_BORDER,
} from "@/features/spreadsheets/excel-style-kit";
import { formatReportVnDate, type ResultsReportInput } from "./types";

const SUMMARY_SHEET_NAME = "Tổng hợp";
const DETAIL_SHEET_NAME = "Chi tiết nguồn phát thải";

function formatTreeType(code: string | null): string {
  if (code === "hard_wood") return "Gỗ cứng";
  if (code === "coniferous") return "Gỗ mềm";
  return "";
}

function formatTreeGrowth(code: string | null): string {
  if (code === "S") return "Thấp";
  if (code === "M") return "Trung bình";
  if (code === "F") return "Cao";
  return "";
}

function styleBannerBlock(
  sheet: ExcelJS.Worksheet,
  lastColLetter: string,
  title: string,
  companyLine: string,
  addressLine: string,
  periodLine: string,
): void {
  const rows: Array<{ row: number; text: string; size: number; bold: boolean }> = [
    { row: 1, text: title, size: 14, bold: true },
    { row: 2, text: companyLine, size: 11, bold: true },
    { row: 3, text: addressLine, size: 10, bold: false },
    { row: 4, text: periodLine, size: 10, bold: false },
  ];

  for (const item of rows) {
    sheet.mergeCells(`A${item.row}:${lastColLetter}${item.row}`);
    const cell = sheet.getCell(`A${item.row}`);
    cell.value = sanitizeFormulaCell(item.text);
    cell.font = {
      name: "Arial",
      size: item.size,
      bold: item.bold,
      color: { argb: item.row === 1 ? EXCEL_COLORS.headerBg : EXCEL_COLORS.textDark },
    };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    sheet.getRow(item.row).height = item.row === 1 ? 28 : 22;
  }
  sheet.getRow(5).height = 10;
}

function buildSummarySheet(wb: ExcelJS.Workbook, input: ResultsReportInput): void {
  const sheet = wb.addWorksheet(SUMMARY_SHEET_NAME, {
    views: [{ state: "frozen", ySplit: 6 }],
  });

  const title = input.year
    ? `BÁO CÁO KẾT QUẢ PHÁT THẢI KHÍ NHÀ KÍNH (${input.year})`
    : "BÁO CÁO KẾT QUẢ PHÁT THẢI KHÍ NHÀ KÍNH";
  const exportDateStr = formatReportVnDate(input.exportedAt.toISOString());
  const periodStr =
    input.minStartDate || input.maxEndDate
      ? `Kỳ báo cáo: ${formatReportVnDate(input.minStartDate)} – ${formatReportVnDate(input.maxEndDate)} | Ngày xuất: ${exportDateStr}`
      : `Ngày xuất báo cáo: ${exportDateStr}`;

  styleBannerBlock(
    sheet,
    "D",
    title,
    `Công ty / Cơ sở: ${input.company.name}`,
    `Địa chỉ: ${input.company.address ?? "—"}`,
    periodStr,
  );

  // Header row 6
  const headers = [
    "Phạm vi",
    "Nguồn phát thải",
    "Lượng phát thải (tấn CO₂e)",
    "Tỷ trọng (%)",
  ];
  const headerRow = sheet.getRow(6);
  headerRow.values = headers;
  headerRow.height = 32;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Arial", size: 11, bold: true, color: { argb: EXCEL_COLORS.headerFg } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EXCEL_COLORS.headerBg } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = THIN_BORDER;
  });

  let currentRow = 7;
  for (const group of input.summary.groups) {
    const startRow = currentRow;
    for (const item of group.items) {
      const r = sheet.getRow(currentRow);
      r.values = [
        sanitizeFormulaCell(group.parentScopeName),
        sanitizeFormulaCell(item.activityName),
        item.totalTco2e,
        input.summary.totalEmissions > 0 ? item.percentage / 100 : 0,
      ];
      r.height = 24;
      r.eachCell((cell, col) => {
        cell.font = { name: "Arial", size: 10, bold: col === 1, color: { argb: EXCEL_COLORS.textDark } };
        cell.border = THIN_BORDER;
        if (col === 1) {
          cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        } else if (col === 2) {
          cell.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
        } else if (col === 3) {
          cell.alignment = { horizontal: "right", vertical: "middle" };
          cell.numFmt = "#,##0.00";
        } else {
          cell.alignment = { horizontal: "right", vertical: "middle" };
          cell.numFmt = "0.00%";
        }
      });
      currentRow++;
    }
    const endRow = currentRow - 1;
    if (endRow > startRow) {
      sheet.mergeCells(`A${startRow}:A${endRow}`);
    }
  }

  const netEmissions = Math.max(
    0,
    input.summary.totalEmissions - input.summary.greenAbsorption,
  );

  const summaryTotals: Array<{
    label: string;
    value: number;
    pct: number | string;
    fill: string;
  }> = [
    {
      label: "TỔNG LƯỢNG PHÁT THẢI",
      value: input.summary.totalEmissions,
      pct: input.summary.totalEmissions > 0 ? 1 : 0,
      fill: "FFE6F7F2",
    },
    {
      label: "HẤP THỤ TỪ CÂY XANH",
      value: input.summary.greenAbsorption,
      pct: "tấn CO₂e",
      fill: EXCEL_COLORS.zebraBg,
    },
    {
      label: "PHÁT THẢI RÒNG (NET EMISSION)",
      value: netEmissions,
      pct: "tấn CO₂e",
      fill: "FFFFFFFF",
    },
  ];

  for (const st of summaryTotals) {
    const r = sheet.getRow(currentRow);
    r.values = [st.label, "", st.value, st.pct];
    sheet.mergeCells(`A${currentRow}:B${currentRow}`);
    r.height = 26;
    r.eachCell((cell, col) => {
      cell.font = { name: "Arial", size: 10, bold: true, color: { argb: EXCEL_COLORS.textDark } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: st.fill } };
      cell.border = THIN_BORDER;
      if (col <= 2) {
        cell.alignment = { horizontal: "left", vertical: "middle" };
      } else if (col === 3) {
        cell.alignment = { horizontal: "right", vertical: "middle" };
        cell.numFmt = "#,##0.00";
      } else {
        cell.alignment = { horizontal: "right", vertical: "middle" };
        if (typeof st.pct === "number") cell.numFmt = "0.00%";
      }
    });
    currentRow++;
  }

  applySmartColumnWidths(sheet, {
    fixedWidths: { 1: 22, 2: 44, 3: 28, 4: 18 },
  });
}

function buildDetailSheet(wb: ExcelJS.Workbook, input: ResultsReportInput): void {
  const sheet = wb.addWorksheet(DETAIL_SHEET_NAME, {
    views: [{ state: "frozen", ySplit: 6 }],
  });

  const scopeById = new Map(input.bundle.scopes.map((s) => [s.id, s]));
  const emissionById = new Map(input.bundle.emissions.map((e) => [e.id, e]));
  const fuelById = new Map(input.bundle.fuels.map((f) => [f.id, f]));
  const gasById = new Map(input.bundle.gases.map((g) => [g.id, g]));
  const annualById = new Map(input.bundle.annuals.map((a) => [a.id, a]));

  const title = input.year
    ? `BẢNG CHI TIẾT CÁC NGUỒN PHÁT THẢI KHÍ NHÀ KÍNH (${input.year})`
    : "BẢNG CHI TIẾT CÁC NGUỒN PHÁT THẢI KHÍ NHÀ KÍNH";
  const exportDateStr = formatReportVnDate(input.exportedAt.toISOString());

  styleBannerBlock(
    sheet,
    "X",
    title,
    `Công ty / Cơ sở: ${input.company.name}`,
    `Địa chỉ: ${input.company.address ?? "—"}`,
    `Ngày xuất báo cáo: ${exportDateStr} | Tổng số bản ghi Hoàn thiện: ${input.records.length}`,
  );

  const headers = [
    "STT",
    "Tên hoạt động",
    "Phạm vi",
    "Nhóm nguồn",
    "Cơ sở",
    "Nguồn phát thải",
    "Nhiên liệu / Khí",
    "Năm hệ số",
    "Số lượng",
    "Nhiệt lượng",
    "Đơn vị",
    "Hệ số GWP",
    "Ngày bắt đầu",
    "Ngày kết thúc",
    "Ghi chú",
    "Minh chứng",
    "Nhiệt trị mặc định",
    "CO₂",
    "CH₄",
    "N₂O",
    "Kết quả (t CO₂e)",
    "Tên cây",
    "Tuổi cây",
    "Loại & Tăng trưởng",
  ];

  const headerRow = sheet.getRow(6);
  headerRow.values = headers;
  headerRow.height = 34;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: EXCEL_COLORS.headerFg } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EXCEL_COLORS.headerBg } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = THIN_BORDER;
  });

  const numericCols = new Set([1, 9, 10, 18, 19, 20, 21, 23]);
  const leftCols = new Set([2, 4, 5, 6, 7, 15, 16, 22, 24]);

  input.records.forEach((rec, idx) => {
    const childScope = rec.scope_id ? scopeById.get(rec.scope_id) : undefined;
    const parentScope = childScope?.parent_id
      ? scopeById.get(childScope.parent_id)
      : undefined;
    const emission = rec.emission_id ? emissionById.get(rec.emission_id) : undefined;
    const fuel = rec.fuel_id ? fuelById.get(rec.fuel_id) : undefined;
    const gas = rec.gas_id ? gasById.get(rec.gas_id) : undefined;
    const gwp = rec.gwp_id ? gasById.get(rec.gwp_id) : undefined;
    const annual = rec.annual_id ? annualById.get(rec.annual_id) : undefined;
    const companyName =
      (rec.company_id ? input.companyNamesById[rec.company_id] : undefined) ??
      input.company.name;

    const treeDetail = [formatTreeType(rec.tree_type), formatTreeGrowth(rec.tree_growth)]
      .filter(Boolean)
      .join(" – ");

    const rowValues: Array<string | number> = [
      idx + 1,
      sanitizeFormulaCell(rec.name ?? emission?.name ?? childScope?.name ?? ""),
      sanitizeFormulaCell(parentScope?.name ?? childScope?.name ?? ""),
      sanitizeFormulaCell(childScope?.name ?? ""),
      sanitizeFormulaCell(companyName),
      sanitizeFormulaCell(emission?.name ?? ""),
      sanitizeFormulaCell(fuel?.name ?? gas?.name ?? ""),
      annual?.year ?? "",
      rec.amount ?? 0,
      rec.heat ?? 0,
      sanitizeFormulaCell(rec.unit ?? ""),
      sanitizeFormulaCell(gwp?.name ?? ""),
      formatReportVnDate(rec.start_date),
      formatReportVnDate(rec.end_date),
      sanitizeFormulaCell(rec.note ?? ""),
      sanitizeFormulaCell(rec.document_path ?? ""),
      rec.use_default ? "Có" : "Không",
      rec.co2 ?? 0,
      rec.ch4 ?? 0,
      rec.n2o ?? 0,
      rec.result ?? 0,
      sanitizeFormulaCell(rec.tree_name ?? ""),
      rec.tree_age ?? "",
      sanitizeFormulaCell(treeDetail),
    ];

    const row = sheet.getRow(7 + idx);
    row.values = rowValues;
    row.height = 24;
    row.eachCell((cell, col) => {
      cell.font = { name: "Arial", size: 10, color: { argb: EXCEL_COLORS.textDark } };
      cell.border = THIN_BORDER;
      if (idx % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: EXCEL_COLORS.zebraBg },
        };
      }
      if (numericCols.has(col)) {
        cell.alignment = { horizontal: col === 1 ? "center" : "right", vertical: "middle" };
        if (typeof cell.value === "number" && col !== 1 && col !== 23) {
          cell.numFmt = smartNumericFormat(cell.value);
        }
      } else if (leftCols.has(col)) {
        cell.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
      } else {
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      }
    });
  });

  applySmartColumnWidths(sheet, {
    minWidth: 12,
    maxWidth: 44,
    fixedWidths: { 1: 10, 8: 12, 13: 15, 14: 15, 21: 20 },
  });
}

export async function buildResultsExcelBuffer(
  input: ResultsReportInput,
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";
  wb.created = input.exportedAt;

  buildSummarySheet(wb, input);
  buildDetailSheet(wb, input);

  const out = await wb.xlsx.writeBuffer();
  return new Uint8Array(out);
}
