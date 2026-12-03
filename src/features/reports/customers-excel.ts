import ExcelJS from "exceljs";
import {
  applySmartColumnWidths,
  EXCEL_COLORS,
  sanitizeFormulaCell,
  THIN_BORDER,
} from "@/features/spreadsheets/excel-style-kit";
import type { AdminCustomerExportRow } from "./types";

export const ADMIN_CUSTOMERS_SHEET_NAME = "Danh sách khách hàng";

export function buildAdminCustomersWorkbook(
  rows: readonly AdminCustomerExportRow[],
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";
  wb.created = new Date();

  const sheet = wb.addWorksheet(ADMIN_CUSTOMERS_SHEET_NAME, {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = [
    "STT",
    "Tên khách hàng",
    "Số điện thoại",
    "Email",
    "Số cơ sở được thêm",
    "Danh sách cơ sở",
    "Danh sách account",
    "Quyền tạo account",
    "Trạng thái",
  ];

  const headerRow = sheet.addRow(headers);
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

  const centerCols = new Set([1, 3, 4, 5, 8, 9]);

  rows.forEach((item, idx) => {
    const row = sheet.addRow([
      item.stt,
      sanitizeFormulaCell(item.customerName),
      sanitizeFormulaCell(item.phoneNumber),
      sanitizeFormulaCell(item.email),
      item.companyQuota,
      sanitizeFormulaCell(item.companiesList || "Không có cơ sở nào"),
      sanitizeFormulaCell(item.accountsList || "Không có account nào"),
      sanitizeFormulaCell(item.canCreateAccount),
      sanitizeFormulaCell(item.statusLabel),
    ]);
    row.height = 24;
    row.eachCell((cell, col) => {
      cell.font = {
        name: "Arial",
        size: 10,
        color: { argb: EXCEL_COLORS.textDark },
      };
      cell.border = THIN_BORDER;
      if (idx % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: EXCEL_COLORS.zebraBg },
        };
      }
      cell.alignment = {
        horizontal: centerCols.has(col) ? "center" : "left",
        vertical: "middle",
        wrapText: true,
      };
      if (col === 5 && typeof cell.value === "number") {
        cell.numFmt = "#,##0";
      }
    });
  });

  applySmartColumnWidths(sheet, {
    minWidth: 12,
    maxWidth: 46,
    fixedWidths: { 1: 10, 5: 20, 8: 20, 9: 18 },
  });

  return wb;
}

export async function buildAdminCustomersExcelBuffer(
  rows: readonly AdminCustomerExportRow[],
): Promise<Uint8Array> {
  const wb = buildAdminCustomersWorkbook(rows);
  const out = await wb.xlsx.writeBuffer();
  return new Uint8Array(out);
}
