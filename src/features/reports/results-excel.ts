import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import {
  applySmartColumnWidths,
  BLACK_THIN_BORDER,
  sanitizeFormulaCell,
} from "@/features/spreadsheets/excel-style-kit";
import { resolvePublicAssetUrl } from "@/lib/format";
import {
  formatReportVnDate,
  formatReportVnNumber,
  type ResultsReportInput,
} from "./types";

export const RESULTS_EXCEL_SHEET_NAME = "Worksheet";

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

function readPngDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24) return null;
  const isPng =
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (!isPng) return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width > 0 && height > 0) return { width, height };
  return null;
}

function loadEmbeddedLogo(
  logoUrl: string | null | undefined,
): {
  base64: string;
  extension: "png" | "jpeg";
  width: number;
  height: number;
} | null {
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
    // Match ResultsExcelExport.php: $drawing->setHeight(80); at G1
    const targetHeight = 80;
    const dims = isPng ? readPngDimensions(buf) : null;
    const targetWidth = dims
      ? Math.max(40, Math.round((dims.width / dims.height) * targetHeight))
      : 80;

    return {
      base64: `data:${mime};base64,${buf.toString("base64")}`,
      extension: ext,
      width: targetWidth,
      height: targetHeight,
    };
  }
  return null;
}

/**
 * Exact 1:1 parity with legacy `App\Exports\ResultsExcelExport.php`:
 * - Single worksheet named `Worksheet` (no extra sheet, no frozen pane)
 * - Banner A1:Z4 merged centered black Calibri (14pt bold, 12pt bold, 11pt bold, 11pt regular)
 * - Company logo anchored at G1 (height 80px)
 * - Row 6 headers A6:Z6 bold Calibri 11pt, plain white background
 * - Data rows 7..N plain white background, exact 26 columns, Vietnamese formatted numbers & raw YYYY-MM-DD dates
 * - Thin black (#000000) borders across A1:Z{lastRow}
 * - Horizontal center alignment on columns K, L, M, R, S, T, U, V from row 6..lastRow
 */
export async function buildResultsExcelBuffer(
  input: ResultsReportInput,
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";
  wb.created = input.exportedAt;

  const sheet = wb.addWorksheet(RESULTS_EXCEL_SHEET_NAME);

  const scopeById = new Map(input.bundle.scopes.map((s) => [s.id, s]));
  const emissionById = new Map(input.bundle.emissions.map((e) => [e.id, e]));
  const fuelById = new Map(input.bundle.fuels.map((f) => [f.id, f]));
  const gasById = new Map(input.bundle.gases.map((g) => [g.id, g]));
  const annualById = new Map(input.bundle.annuals.map((a) => [a.id, a]));

  const title = input.year
    ? `BÁO CÁO KẾT QUẢ PHÁT THẢI KHÍ NHÀ KÍNH (${input.year})`
    : "BÁO CÁO KẾT QUẢ PHÁT THẢI KHÍ NHÀ KÍNH";
  const exportDateStr = formatReportVnDate(input.exportedAt.toISOString());

  const bannerRows: Array<{
    row: number;
    text: string;
    size: number;
    bold: boolean;
    height: number;
  }> = [
    { row: 1, text: title, size: 14, bold: true, height: 24 },
    { row: 2, text: `Công ty: ${input.company.name ?? ""}`, size: 12, bold: true, height: 22 },
    { row: 3, text: `Địa chỉ: ${input.company.address ?? ""}`, size: 11, bold: true, height: 20 },
    { row: 4, text: `Ngày xuất báo cáo: ${exportDateStr}`, size: 11, bold: false, height: 20 },
  ];

  for (const item of bannerRows) {
    sheet.mergeCells(`A${item.row}:Z${item.row}`);
    const cell = sheet.getCell(`A${item.row}`);
    cell.value = sanitizeFormulaCell(item.text);
    cell.font = {
      name: "Calibri",
      size: item.size,
      bold: item.bold,
      color: { argb: "FF000000" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    sheet.getRow(item.row).height = item.height;
  }
  sheet.getRow(5).height = 16;

  const logo = loadEmbeddedLogo(input.company.logoUrl);
  if (logo) {
    const logoId = wb.addImage({
      base64: logo.base64,
      extension: logo.extension,
    });
    sheet.addImage(logoId, {
      tl: { col: 6, row: 0 }, // G1
      ext: { width: logo.width, height: logo.height },
    });
  }

  // Exact 26 columns A..Z matching ResultsExcelExport.php::headings()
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
  headerRow.height = 22;
  for (let c = 1; c <= 26; c++) {
    const cell = headerRow.getCell(c);
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: "FF000000" },
    };
  }

  // Exact centered columns matching ResultsExcelExport.php: ['K', 'L', 'M', 'R', 'S', 'T', 'U', 'V']
  const centerCols = new Set([11, 12, 13, 18, 19, 20, 21, 22]);

  input.records.forEach((rec, idx) => {
    const childScope = rec.scope_id ? scopeById.get(rec.scope_id) : undefined;
    const parentScope = childScope?.parent_id
      ? scopeById.get(childScope.parent_id)
      : undefined;
    const emission = rec.emission_id ? emissionById.get(rec.emission_id) : undefined;
    const fuel = rec.fuel_id ? fuelById.get(rec.fuel_id) : undefined;
    const gwp = rec.gwp_id ? gasById.get(rec.gwp_id) : undefined;
    const annual = rec.annual_id ? annualById.get(rec.annual_id) : undefined;
    const companyName =
      (rec.company_id ? input.companyNamesById[rec.company_id] : undefined) ??
      input.company.name;
    const customerName =
      (rec.customer_id ? input.customerNamesById?.[rec.customer_id] : undefined) ?? "";

    const rowValues: Array<string | number> = [
      rec.legacy_id ?? idx + 1,
      sanitizeFormulaCell(rec.name ?? ""),
      sanitizeFormulaCell(customerName),
      sanitizeFormulaCell(parentScope?.name ?? childScope?.name ?? ""),
      sanitizeFormulaCell(childScope?.name ?? ""),
      sanitizeFormulaCell(companyName),
      sanitizeFormulaCell(emission?.name ?? ""),
      sanitizeFormulaCell(fuel?.name ?? ""),
      annual?.year ?? "",
      formatReportVnNumber(rec.amount ?? 0, 2),
      formatReportVnNumber(rec.heat ?? 0, 2),
      sanitizeFormulaCell(rec.unit ?? ""),
      sanitizeFormulaCell(gwp?.name ?? ""),
      rec.start_date ?? "",
      rec.end_date ?? "",
      sanitizeFormulaCell(rec.note ?? ""),
      sanitizeFormulaCell(rec.document_path ?? ""),
      rec.use_default ? "Có" : "",
      formatReportVnNumber(rec.co2 ?? 0, 2),
      formatReportVnNumber(rec.ch4 ?? 0, 2),
      formatReportVnNumber(rec.n2o ?? 0, 2),
      formatReportVnNumber(rec.result ?? 0, 2),
      sanitizeFormulaCell(rec.tree_name ?? ""),
      rec.tree_age ?? "",
      sanitizeFormulaCell(formatTreeType(rec.tree_type)),
      sanitizeFormulaCell(formatTreeGrowth(rec.tree_growth)),
    ];

    const row = sheet.getRow(7 + idx);
    row.values = rowValues;
    row.height = 20;
    for (let c = 1; c <= 26; c++) {
      const cell = row.getCell(c);
      cell.font = {
        name: "Calibri",
        size: 11,
        color: { argb: "FF000000" },
      };
    }
  });

  const lastRow = Math.max(6, 6 + input.records.length);

  // Thin black (#000000) borders across A1:Z{lastRow} matching ResultsExcelExport.php::styles()
  for (let r = 1; r <= lastRow; r++) {
    const row = sheet.getRow(r);
    for (let c = 1; c <= 26; c++) {
      const cell = row.getCell(c);
      cell.border = BLACK_THIN_BORDER;
      if (r >= 6 && centerCols.has(c)) {
        cell.alignment = { horizontal: "center", vertical: "middle" };
      }
    }
  }

  applySmartColumnWidths(sheet, {
    colCount: 26,
    minWidth: 10,
    maxWidth: 56,
    startRow: 6,
  });

  const out = await wb.xlsx.writeBuffer();
  return new Uint8Array(out);
}
