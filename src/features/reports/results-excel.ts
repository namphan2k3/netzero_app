import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import {
  applySmartColumnWidths,
  EXCEL_COLORS,
  sanitizeFormulaCell,
  smartNumericFormat,
  THIN_BORDER,
} from "@/features/spreadsheets/excel-style-kit";
import { resolvePublicAssetUrl } from "@/lib/format";
import { formatReportVnDate, type ResultsReportInput } from "./types";

const SUMMARY_SHEET_NAME = "Tổng hợp";
const DETAIL_SHEET_NAME = "Chi tiết nguồn phát thải";

function formatTreeType(code: string | null): string {
  if (code === "hard_wood") return "Gỗ cứng";
  if (code === "coniferous") return "Lá kim";
  return "";
}

function formatTreeGrowth(code: string | null): string {
  if (code === "S") return "Thấp";
  if (code === "M") return "Trung bình";
  if (code === "F") return "Cao";
  return "";
}

function loadEmbeddedLogo(
  logoUrl: string | null | undefined,
): { base64: string; extension: "png" | "jpeg" } | null {
  const candidates: string[] = [];
  if (logoUrl) {
    const resolved = resolvePublicAssetUrl(logoUrl);
    if (resolved.startsWith("/")) {
      candidates.push(path.join(process.cwd(), "public", resolved.slice(1)));
    }
  }
  candidates.push(
    path.join(process.cwd(), "public", "images", "logo-app-green.png"),
  );
  candidates.push(path.join(process.cwd(), "public", "images", "logo-cic.png"));

  for (const fullPath of candidates) {
    if (!fs.existsSync(fullPath)) continue;
    const buf = fs.readFileSync(fullPath);
    const isJpeg = buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8;
    const isPng =
      buf.length >= 4 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47;
    if (!isPng && !isJpeg) continue;
    const ext = isJpeg ? "jpeg" : "png";
    const mime = isJpeg ? "image/jpeg" : "image/png";
    return {
      base64: `data:${mime};base64,${buf.toString("base64")}`,
      extension: ext,
    };
  }
  return null;
}

function attachBannerLogo(
  wb: ExcelJS.Workbook,
  sheet: ExcelJS.Worksheet,
  logoId: number | null,
  col: number,
  width: number,
  height: number,
): void {
  if (logoId === null) return;
  sheet.addImage(logoId, {
    tl: { col, row: 0.15 },
    ext: { width, height },
  });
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
    { row: 2, text: companyLine, size: 12, bold: true },
    { row: 3, text: addressLine, size: 11, bold: true },
    { row: 4, text: periodLine, size: 11, bold: false },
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
    sheet.getRow(item.row).height = item.row === 1 ? 30 : 22;
  }
  sheet.getRow(5).height = 12;
}

function buildSummarySheet(
  wb: ExcelJS.Workbook,
  input: ResultsReportInput,
  logoId: number | null,
): void {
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
    `Công ty: ${input.company.name}`,
    `Địa chỉ: ${input.company.address ?? "—"}`,
    periodStr,
  );
  attachBannerLogo(wb, sheet, logoId, 0.12, 110, 56);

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
    fixedWidths: { 1: 26, 2: 46, 3: 30, 4: 18 },
  });
}

function buildDetailSheet(
  wb: ExcelJS.Workbook,
  input: ResultsReportInput,
  logoId: number | null,
): void {
  const sheet = wb.addWorksheet(DETAIL_SHEET_NAME, {
    views: [{ state: "frozen", ySplit: 6 }],
  });

  const scopeById = new Map(input.bundle.scopes.map((s) => [s.id, s]));
  const emissionById = new Map(input.bundle.emissions.map((e) => [e.id, e]));
  const fuelById = new Map(input.bundle.fuels.map((f) => [f.id, f]));
  const gasById = new Map(input.bundle.gases.map((g) => [g.id, g]));
  const annualById = new Map(input.bundle.annuals.map((a) => [a.id, a]));

  const title = input.year
    ? `BÁO CÁO KẾT QUẢ PHÁT THẢI KHÍ NHÀ KÍNH (${input.year})`
    : "BÁO CÁO KẾT QUẢ PHÁT THẢI KHÍ NHÀ KÍNH";
  const exportDateStr = formatReportVnDate(input.exportedAt.toISOString());

  styleBannerBlock(
    sheet,
    "Z",
    title,
    `Công ty: ${input.company.name}`,
    `Địa chỉ: ${input.company.address ?? "—"}`,
    `Ngày xuất báo cáo: ${exportDateStr}`,
  );
  // Matches ResultsExcelExport.php placing company logo at G1 (col index 6) with height 80
  attachBannerLogo(wb, sheet, logoId, 6, 130, 76);

  // Exact 26 columns A..Z matching ResultsExcelExport.php
  const headers = [
    "ID",
    "Tên nguồn",
    "Khách hàng",
    "Phạm vi",
    "Nguồn phát thải",
    "Cơ sở",
    "Hoạt động phát thải",
    "Nhiên liệu",
    "Năm tính hệ số",
    "Số lượng",
    "Nhiệt lượng",
    "Đơn vị",
    "Hệ số GWP",
    "Ngày bắt đầu",
    "Ngày kết thúc",
    "Ghi chú",
    "Tài liệu",
    "Dùng mặc định",
    "CO2",
    "CH4",
    "N2O",
    "Kết quả",
    "Tên cây",
    "Tuổi",
    "Loại",
    "Tăng trưởng",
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

  const numericCols = new Set([1, 10, 11, 19, 20, 21, 22, 24]);
  const centerCols = new Set([1, 9, 12, 13, 14, 15, 18, 24, 25, 26]);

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
    const customerName =
      (rec.customer_id ? input.customerNamesById?.[rec.customer_id] : undefined) ?? "";

    const rowValues: Array<string | number> = [
      rec.legacy_id ?? idx + 1,
      sanitizeFormulaCell(rec.name ?? emission?.name ?? childScope?.name ?? ""),
      sanitizeFormulaCell(customerName),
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
      rec.use_default ? "Có" : "",
      rec.co2 ?? 0,
      rec.ch4 ?? 0,
      rec.n2o ?? 0,
      rec.result ?? 0,
      sanitizeFormulaCell(rec.tree_name ?? ""),
      rec.tree_age ?? "",
      sanitizeFormulaCell(formatTreeType(rec.tree_type)),
      sanitizeFormulaCell(formatTreeGrowth(rec.tree_growth)),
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
        cell.alignment = {
          horizontal: col === 1 || col === 24 ? "center" : "right",
          vertical: "middle",
        };
        if (typeof cell.value === "number" && col !== 1 && col !== 24) {
          cell.numFmt = smartNumericFormat(cell.value);
        }
      } else if (centerCols.has(col)) {
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      } else {
        cell.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
      }
    });
  });

  applySmartColumnWidths(sheet, {
    minWidth: 12,
    maxWidth: 54,
    fixedWidths: {
      1: 10,
      9: 15,
      12: 14,
      13: 14,
      14: 15,
      15: 15,
      18: 16,
      22: 20,
      24: 10,
      25: 14,
      26: 16,
    },
  });
}

export async function buildResultsExcelBuffer(
  input: ResultsReportInput,
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";
  wb.created = input.exportedAt;

  const logo = loadEmbeddedLogo(input.company.logoUrl);
  const logoId = logo
    ? wb.addImage({ base64: logo.base64, extension: logo.extension })
    : null;

  buildSummarySheet(wb, input, logoId);
  buildDetailSheet(wb, input, logoId);

  const out = await wb.xlsx.writeBuffer();
  return new Uint8Array(out);
}
