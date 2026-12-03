import type ExcelJS from "exceljs";

export const DATA_SHEET_NAME = "Mẫu nhập liệu";
export const REF_SHEET_NAME = "ThamChiếu";
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 2000;
export const TEMPLATE_VALIDATION_LAST_ROW = 200;

export const EXCEL_COLORS = {
  headerBg: "FF079E7A",
  headerFg: "FFFFFFFF",
  subHeaderBg: "FFECFDF5",
  zebraBg: "FFF8FAFC",
  cementInputBg: "FFFEF9C3",
  borderHex: "FFCBD5E1",
  darkBorderHex: "FF64748B",
  textDark: "FF0F172A",
} as const;

export const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: EXCEL_COLORS.borderHex } },
  left: { style: "thin", color: { argb: EXCEL_COLORS.borderHex } },
  bottom: { style: "thin", color: { argb: EXCEL_COLORS.borderHex } },
  right: { style: "thin", color: { argb: EXCEL_COLORS.borderHex } },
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
  // Support Vietnamese decimal comma or thousand separators gracefully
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
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 20000 && raw < 80000) {
    // Excel epoch starts 1899-12-30 UTC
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
}

export function buildReferenceSheet(
  workbook: ExcelJS.Workbook,
  columns: ReferenceColumnSpec[],
): ExcelJS.Worksheet {
  const sheet = workbook.addWorksheet(REF_SHEET_NAME, {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headerRow = sheet.addRow(columns.map((c) => c.header));
  headerRow.height = 30;
  headerRow.eachCell((cell) => {
    cell.font = {
      name: "Arial",
      size: 11,
      bold: true,
      color: { argb: EXCEL_COLORS.headerFg },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: EXCEL_COLORS.headerBg },
    };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = THIN_BORDER;
  });

  const maxRows = Math.max(1, ...columns.map((c) => c.values.length));
  for (let r = 0; r < maxRows; r++) {
    const row = sheet.addRow(
      columns.map((c) => sanitizeFormulaCell(c.values[r] ?? "")),
    );
    row.height = 22;
    row.eachCell((cell) => {
      cell.font = { name: "Arial", size: 10, color: { argb: EXCEL_COLORS.textDark } };
      cell.alignment = { horizontal: "left", vertical: "middle" };
      cell.border = THIN_BORDER;
    });
  }

  applySmartColumnWidths(sheet, { minWidth: 18, maxWidth: 44 });
  return sheet;
}

/**
 * Chooses clean Excel number format without trailing comma on integers
 * (avoids Excel displaying `10,` or `148.273,` when using `#,##0.##`).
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
    minWidth?: number;
    maxWidth?: number;
    dropdownCols?: Set<number>;
    fixedWidths?: Record<number, number>;
  },
): void {
  const minW = opts?.minWidth ?? 14;
  const maxW = opts?.maxWidth ?? 44;
  const colCount = sheet.columnCount;

  for (let c = 1; c <= colCount; c++) {
    if (opts?.fixedWidths?.[c]) {
      sheet.getColumn(c).width = opts.fixedWidths[c];
      continue;
    }

    let longest = 0;
    const col = sheet.getColumn(c);
    col.eachCell({ includeEmpty: false }, (cell) => {
      const text = cellToPlainText(cell.value);
      for (const line of text.split(/\r?\n/)) {
        if (line.length > longest) longest = line.length;
      }
    });

    const dropdownBonus = opts?.dropdownCols?.has(c) ? 4 : 0;
    const computed = Math.ceil(longest * 1.25 + 6 + dropdownBonus);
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
  formula: string; // e.g. `'ThamChiếu'!$A$2:$A$100` or `"1,2"`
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
}

export function buildStandardDataSheet(
  workbook: ExcelJS.Workbook,
  spec: StandardTemplateSpec,
): ExcelJS.Worksheet {
  const sheet = workbook.addWorksheet(DATA_SHEET_NAME, {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const numericSet = new Set(spec.numericCols ?? []);
  const dateSet = new Set(spec.dateCols ?? []);
  const leftSet = new Set(spec.leftAlignCols ?? []);
  const dropdownColSet = new Set(spec.validations.map((v) => v.colIndex));

  const headerRow = sheet.addRow(spec.headers);
  headerRow.height = 36;
  headerRow.eachCell((cell) => {
    cell.font = {
      name: "Arial",
      size: 11,
      bold: true,
      color: { argb: EXCEL_COLORS.headerFg },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: EXCEL_COLORS.headerBg },
    };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = THIN_BORDER;
  });

  spec.sampleRows.forEach((rowVals, idx) => {
    const safeVals = rowVals.map((v) =>
      typeof v === "string" ? sanitizeFormulaCell(v) : v,
    );
    const row = sheet.addRow(safeVals);
    row.height = 26;
    row.eachCell((cell, colNumber) => {
      cell.font = {
        name: "Arial",
        size: 10,
        color: { argb: EXCEL_COLORS.textDark },
      };
      if (idx % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: EXCEL_COLORS.zebraBg },
        };
      }
      cell.alignment = {
        horizontal: numericSet.has(colNumber)
          ? "right"
          : leftSet.has(colNumber)
            ? "left"
            : "center",
        vertical: "middle",
        wrapText: true,
      };
      if (numericSet.has(colNumber)) {
        cell.numFmt = smartNumericFormat(cell.value);
      } else if (dateSet.has(colNumber)) {
        cell.numFmt = "@";
      }
      cell.border = THIN_BORDER;
    });
  });

  // Apply clean OOXML Data Validations to rows 2..200
  for (const v of spec.validations) {
    const colLetter = colIndexToLetter(v.colIndex);
    for (let r = 2; r <= TEMPLATE_VALIDATION_LAST_ROW; r++) {
      sheet.getCell(`${colLetter}${r}`).dataValidation = {
        type: "list",
        allowBlank: v.allowBlank ?? true,
        formulae: [v.formula],
        showErrorMessage: true,
        errorStyle: "stop",
        errorTitle: "Giá trị không hợp lệ",
        error: "Vui lòng chọn giá trị từ danh sách thả xuống (sheet ThamChiếu).",
      };
    }
  }

  applySmartColumnWidths(sheet, {
    minWidth: 15,
    maxWidth: 42,
    dropdownCols: dropdownColSet,
    fixedWidths: spec.minWidths,
  });

  return sheet;
}
