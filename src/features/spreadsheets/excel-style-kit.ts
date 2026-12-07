import type ExcelJS from "exceljs";

export const DATA_SHEET_NAME = "Mẫu nhập liệu";
export const REF_SHEET_NAME = "ThamChiếu";
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 2000;
export const TEMPLATE_VALIDATION_LAST_ROW = 100;

export const EXCEL_COLORS = {
  headerBg: "FF079E7A",
  headerFg: "FFFFFFFF",
  subHeaderBg: "FFECFDF5",
  zebraBg: "FFF8FAFC",
  cementInputBg: "FFFFFF00", // Bright yellow #FFFF00 matching CementSourceDataSheet.php
  borderHex: "FFCBD5E1",
  darkBorderHex: "FF000000",
  textDark: "FF000000",
} as const;

export const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: EXCEL_COLORS.borderHex } },
  left: { style: "thin", color: { argb: EXCEL_COLORS.borderHex } },
  bottom: { style: "thin", color: { argb: EXCEL_COLORS.borderHex } },
  right: { style: "thin", color: { argb: EXCEL_COLORS.borderHex } },
};

export const BLACK_THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FF000000" } },
  left: { style: "thin", color: { argb: "FF000000" } },
  bottom: { style: "thin", color: { argb: "FF000000" } },
  right: { style: "thin", color: { argb: "FF000000" } },
};

/**
 * Checks `.xlsx` OOXML ZIP magic bytes (`PK\x03\x04`).
 */
export function isXlsxMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

/**
 * Prevents Excel Formula Injection (`=`, `+`, `-`, `@`, `\t`, `\r`) in exported user strings.
 */
export function sanitizeFormulaCell(value: string): string {
  if (!value) return value;
  const first = value[0];
  if (
    first === "=" ||
    first === "+" ||
    first === "-" ||
    first === "@" ||
    first === "\t" ||
    first === "\r"
  ) {
    return `'${value}`;
  }
  return value;
}

export function normalizeMatchKey(raw: unknown): string {
  if (raw === null || raw === undefined) return "";
  return String(raw)
    .normalize("NFC")
    .replace(/[\u0000-\u001F\u007F]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function cellToPlainText(raw: ExcelJS.CellValue): string {
  if (raw === null || raw === undefined) return "";
  if (typeof raw === "string") return raw.trim();
  if (typeof raw === "number" || typeof raw === "boolean") return String(raw);
  if (raw instanceof Date) return formatIsoDate(raw);
  if (typeof raw === "object") {
    if ("result" in raw && raw.result !== undefined) {
      return cellToPlainText(raw.result as ExcelJS.CellValue);
    }
    if ("richText" in raw && Array.isArray(raw.richText)) {
      return raw.richText.map((part) => part.text).join("").trim();
    }
    if ("text" in raw && typeof raw.text === "string") {
      return raw.text.trim();
    }
  }
  return String(raw).trim();
}

export function cellToNumber(raw: ExcelJS.CellValue): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const text = cellToPlainText(raw);
  if (!text) return null;
  const hasComma = text.includes(",");
  const hasDot = text.includes(".");
  let cleaned = text.replace(/\s+/g, "");
  if (hasComma && hasDot) {
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (hasComma) {
    cleaned = cleaned.replace(",", ".");
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseYesNoCell(raw: ExcelJS.CellValue): boolean {
  const key = normalizeMatchKey(cellToPlainText(raw));
  return (
    key === "có" ||
    key === "co" ||
    key === "1" ||
    key === "true" ||
    key === "yes" ||
    key === "x"
  );
}

export function parseStatusCell(raw: ExcelJS.CellValue): 0 | 1 {
  const key = normalizeMatchKey(cellToPlainText(raw));
  if (
    key === "hoàn thiện" ||
    key === "hoan thien" ||
    key === "xác nhận" ||
    key === "xac nhan" ||
    key === "1"
  ) {
    return 1;
  }
  return 0;
}

export function formatIsoDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatVnTemplateDate(d: Date): string {
  const day = String(d.getDate()).padStart(2, "0");
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const y = d.getFullYear();
  return `${day}-${m}-${y}`;
}

/**
 * Parses Excel serial dates, JS Date objects, `dd-mm-yyyy`, `dd/mm/yyyy`, and `yyyy-mm-dd` -> `YYYY-MM-DD`.
 */
export function parseExcelDateCell(raw: ExcelJS.CellValue): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return formatIsoDate(raw);
  }
  if (
    typeof raw === "number" &&
    Number.isFinite(raw) &&
    raw > 20000 &&
    raw < 80000
  ) {
    const ms = Date.UTC(1899, 11, 30) + Math.round(raw) * 86400 * 1000;
    return formatIsoDate(new Date(ms));
  }

  const text = cellToPlainText(raw);
  if (!text) return null;

  const isoMatch = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }

  const dmyMatch = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = Number(dmyMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }

  return null;
}

export function colIndexToLetter(colIdx: number): string {
  let letter = "";
  let n = colIdx;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

export interface ReferenceColumnSpec {
  header: string;
  values: string[];
  /** Repeat `values[0]` on every row (matching MCL/PCCC/XLNT `Tên nguồn` col). */
  repeatFirst?: boolean;
  /** Cycle `values[r % values.length]` on every row (matching MCL/PCCC/XLNT `Option` col). */
  cycleValues?: boolean;
  /** Keep `values[0]` on row 0 and fill `values[1]` on all remaining rows (matching Steel `Giá trị` col). */
  fillRestWithSecond?: boolean;
}

/**
 * Exact 1:1 parity with legacy `*ReferenceSheet.php`:
 * - Sheet name `ThamChiếu` (visible, no frozen pane, no fill, no borders)
 * - Calibri 11pt `#000000`, Row 1 bold, all cells centered horizontally & vertically
 * - Auto-sized column widths (>= 14) so Vietnamese text never squishes
 */
export function buildReferenceSheet(
  workbook: ExcelJS.Workbook,
  columns: ReferenceColumnSpec[],
): ExcelJS.Worksheet {
  const sheet = workbook.addWorksheet(REF_SHEET_NAME);

  const headerRow = sheet.addRow(columns.map((c) => c.header));
  headerRow.height = 22;
  for (let c = 1; c <= columns.length; c++) {
    const cell = headerRow.getCell(c);
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: "FF000000" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  }

  const maxRows = Math.max(1, ...columns.map((c) => c.values.length));
  for (let r = 0; r < maxRows; r++) {
    const rowValues = columns.map((col) => {
      let raw = "";
      if (col.repeatFirst) {
        raw = col.values[0] ?? "";
      } else if (col.cycleValues && col.values.length > 0) {
        raw = col.values[r % col.values.length] ?? "";
      } else if (col.fillRestWithSecond) {
        raw = r === 0 ? (col.values[0] ?? "") : (col.values[1] ?? col.values[0] ?? "");
      } else {
        raw = col.values[r] ?? "";
      }
      return sanitizeFormulaCell(raw);
    });

    const row = sheet.addRow(rowValues);
    row.height = 20;
    for (let c = 1; c <= columns.length; c++) {
      const cell = row.getCell(c);
      cell.font = {
        name: "Calibri",
        size: 11,
        color: { argb: "FF000000" },
      };
      cell.alignment = { horizontal: "center", vertical: "middle" };
    }
  }

  applySmartColumnWidths(sheet, {
    colCount: columns.length,
    minWidth: 14,
    maxWidth: 110,
  });
  return sheet;
}

/**
 * Chooses clean Excel number format without trailing comma on integers.
 */
export function smartNumericFormat(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Number.isInteger(value) ? "#,##0" : "#,##0.00";
  }
  return "General";
}

/**
 * Computes explicit padded widths for EVERY column so Vietnamese text and dropdowns
 * NEVER open squished ("dính 1 cục") in Excel or LibreOffice, and configures A4
 * Landscape Fit-to-1-Page-Wide print layout.
 */
export function applySmartColumnWidths(
  sheet: ExcelJS.Worksheet,
  opts?: {
    colCount?: number;
    startRow?: number;
    minWidth?: number;
    maxWidth?: number;
    dropdownCols?: Set<number>;
    fixedWidths?: Record<number, number>;
  },
): void {
  const minW = opts?.minWidth ?? 12;
  const maxW = opts?.maxWidth ?? 60;
  const colCount = opts?.colCount ?? sheet.columnCount;
  const startRow = opts?.startRow ?? 1;

  for (let c = 1; c <= colCount; c++) {
    if (opts?.fixedWidths?.[c]) {
      sheet.getColumn(c).width = opts.fixedWidths[c];
      continue;
    }

    let longest = 0;
    const col = sheet.getColumn(c);
    col.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
      if (rowNumber < startRow) return;
      const text = cellToPlainText(cell.value);
      for (const line of text.split(/\r?\n/)) {
        if (line.length > longest) longest = line.length;
      }
    });

    const dropdownBonus = opts?.dropdownCols?.has(c) ? 3 : 0;
    const computed = Math.ceil(longest * 1.18 + 5 + dropdownBonus);
    col.width = Math.min(maxW, Math.max(minW, computed));
  }

  sheet.pageSetup = {
    paperSize: 9, // A4
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    horizontalCentered: true,
    margins: {
      left: 0.35,
      right: 0.35,
      top: 0.45,
      bottom: 0.45,
      header: 0.2,
      footer: 0.2,
    },
  };
}

export interface DataValidationSpec {
  colIndex: number; // 1-based
  formula: string; // e.g. `ThamChiếu!$A$2:$A$100` or `"1,2"`
  allowBlank?: boolean;
}

export interface StandardTemplateSpec {
  headers: string[];
  sampleRows: Array<Array<string | number>>;
  validations: DataValidationSpec[];
  numericCols?: number[];
  dateCols?: number[];
  leftAlignCols?: number[];
  minWidths?: Record<number, number>;
  /** Hide legacy lookup column Z (col 26). Defaults to true matching legacy `*SourceDataSheet.php`. */
  hideColZ?: boolean;
}

/**
 * Exact 1:1 parity with legacy `*SourceDataSheet.php` (all 10 standard templates):
 * - Sheet name `Mẫu nhập liệu` (no frozen pane, no header fill, no zebra fill, no borders)
 * - Calibri 11pt `#000000`, Row 1 bold, all cells centered horizontally & vertically
 * - Data Validations on rows 2..100 with `showInputMessage: true`, `showErrorMessage: true`, `errorStyle: "stop"`
 * - Auto-fitted column widths (>= 14) on all visible header columns
 * - Hidden column Z matching legacy PHP
 */
export function buildStandardDataSheet(
  workbook: ExcelJS.Workbook,
  spec: StandardTemplateSpec,
): ExcelJS.Worksheet {
  const sheet = workbook.addWorksheet(DATA_SHEET_NAME);
  const dateSet = new Set(spec.dateCols ?? []);
  const dropdownColSet = new Set(spec.validations.map((v) => v.colIndex));
  const colCount = spec.headers.length;

  const headerRow = sheet.addRow(spec.headers);
  headerRow.height = 24;
  for (let c = 1; c <= colCount; c++) {
    const cell = headerRow.getCell(c);
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: "FF000000" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  }

  spec.sampleRows.forEach((rowVals) => {
    const safeVals = rowVals.map((v) =>
      typeof v === "string" ? sanitizeFormulaCell(v) : v,
    );
    const row = sheet.addRow(safeVals);
    row.height = 20;
    for (let c = 1; c <= colCount; c++) {
      const cell = row.getCell(c);
      cell.font = {
        name: "Calibri",
        size: 11,
        color: { argb: "FF000000" },
      };
      cell.alignment = { horizontal: "center", vertical: "middle" };
      if (dateSet.has(c)) {
        cell.numFmt = "@";
      }
    }
  });

  // Apply center alignment & OOXML Data Validations to rows 2..100 matching legacy PHP
  for (let r = 2; r <= TEMPLATE_VALIDATION_LAST_ROW; r++) {
    const row = sheet.getRow(r);
    if (r > spec.sampleRows.length + 1) {
      for (let c = 1; c <= colCount; c++) {
        row.getCell(c).alignment = { horizontal: "center", vertical: "middle" };
      }
    }
    for (const v of spec.validations) {
      const colLetter = colIndexToLetter(v.colIndex);
      sheet.getCell(`${colLetter}${r}`).dataValidation = {
        type: "list",
        allowBlank: v.allowBlank ?? true,
        formulae: [v.formula],
        showInputMessage: true,
        showErrorMessage: true,
        errorStyle: "stop",
      };
    }
  }

  applySmartColumnWidths(sheet, {
    colCount,
    minWidth: 14,
    maxWidth: 72,
    dropdownCols: dropdownColSet,
    fixedWidths: spec.minWidths,
  });

  if (spec.hideColZ !== false) {
    sheet.getColumn(26).hidden = true;
  }

  return sheet;
}
