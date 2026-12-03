import type ExcelJS from "exceljs";
import type { NewEmissionRecordPayload } from "@/features/emissions/schema";
import {
  cellToNumber,
  cellToPlainText,
  DATA_SHEET_NAME,
  MAX_IMPORT_ROWS,
  normalizeMatchKey,
  parseExcelDateCell,
} from "../excel-style-kit";
import type { ImportParseContext, ImportRowError } from "../types";

export interface ParsedImportOutcome {
  payloads: NewEmissionRecordPayload[];
  errors: ImportRowError[];
  forbiddenCompanyNames: string[];
}

export function getDataWorksheet(wb: ExcelJS.Workbook): ExcelJS.Worksheet {
  const named = wb.getWorksheet(DATA_SHEET_NAME);
  if (named) return named;
  const first = wb.worksheets[0];
  if (!first) {
    throw new Error("Tệp Excel không có sheet dữ liệu nào.");
  }
  return first;
}

export function collectNonEmptyDataRows(
  sheet: ExcelJS.Worksheet,
  checkCols: number,
): Array<{ rowNumber: number; values: ExcelJS.CellValue[] }> {
  const rows: Array<{ rowNumber: number; values: ExcelJS.CellValue[] }> = [];
  const lastRow = Math.min(sheet.rowCount, MAX_IMPORT_ROWS + 5);

  for (let r = 2; r <= lastRow; r++) {
    const row = sheet.getRow(r);
    const values: ExcelJS.CellValue[] = [];
    let hasData = false;
    for (let c = 1; c <= checkCols; c++) {
      const val = row.getCell(c).value;
      values.push(val);
      if (cellToPlainText(val) !== "") hasData = true;
    }
    if (hasData) {
      rows.push({ rowNumber: r, values });
    }
  }

  if (rows.length > MAX_IMPORT_ROWS) {
    throw new Error(
      `Tệp Excel vượt quá giới hạn tối đa ${MAX_IMPORT_ROWS} dòng dữ liệu/lần import.`,
    );
  }
  return rows;
}

export function resolveWritableCompany(
  rawCell: ExcelJS.CellValue,
  rowNumber: number,
  colLabel: string,
  ctx: ImportParseContext,
  errors: ImportRowError[],
  forbiddenCompanyNames: string[],
): { id: string; name: string } | null {
  const rawName = cellToPlainText(rawCell);
  const key = normalizeMatchKey(rawName);
  if (!key) {
    errors.push({ rowNumber, column: colLabel, message: "Thiếu tên cơ sở." });
    return null;
  }

  const found = ctx.writableCompanies.find(
    (c) => normalizeMatchKey(c.name) === key,
  );
  if (!found) {
    forbiddenCompanyNames.push(rawName);
    errors.push({
      rowNumber,
      column: colLabel,
      message: `Cơ sở "${rawName}" không tồn tại hoặc tài khoản không có quyền thêm dữ liệu.`,
    });
    return null;
  }
  return found;
}

export function resolveGwpEdition(
  rawCell: ExcelJS.CellValue,
  rowNumber: number,
  colLabel: string,
  ctx: ImportParseContext,
  errors: ImportRowError[],
) {
  const rawName = cellToPlainText(rawCell);
  const key = normalizeMatchKey(rawName);
  if (!key) {
    errors.push({ rowNumber, column: colLabel, message: "Thiếu hệ số GWP." });
    return null;
  }
  const found = ctx.bundle.gases.find(
    (g) => g.parent_id === null && normalizeMatchKey(g.name) === key,
  );
  if (!found) {
    errors.push({
      rowNumber,
      column: colLabel,
      message: `Không tìm thấy hệ số GWP "${rawName}".`,
    });
    return null;
  }
  return found;
}

export function resolveDatePair(
  rawStart: ExcelJS.CellValue,
  rawEnd: ExcelJS.CellValue,
  rowNumber: number,
  errors: ImportRowError[],
): { startDate: string; endDate: string } | null {
  const startDate = parseExcelDateCell(rawStart);
  const endDate = parseExcelDateCell(rawEnd);
  if (!startDate) {
    errors.push({
      rowNumber,
      column: "Ngày từ",
      message: "Ngày bắt đầu không hợp lệ (dùng định dạng dd-mm-yyyy).",
    });
  }
  if (!endDate) {
    errors.push({
      rowNumber,
      column: "Ngày đến",
      message: "Ngày kết thúc không hợp lệ (dùng định dạng dd-mm-yyyy).",
    });
  }
  if (!startDate || !endDate) return null;
  return { startDate, endDate };
}

export function parseNonNegativeNumber(
  raw: ExcelJS.CellValue,
  rowNumber: number,
  colLabel: string,
  errors: ImportRowError[],
  defaultVal?: number,
): number | null {
  if (cellToPlainText(raw) === "" && defaultVal !== undefined) {
    return defaultVal;
  }
  const num = cellToNumber(raw);
  if (num === null || num < 0) {
    errors.push({
      rowNumber,
      column: colLabel,
      message: `Giá trị phải là số >= 0.`,
    });
    return null;
  }
  return num;
}
