import ExcelJS from "exceljs";
import {
  applySmartColumnWidths,
  sanitizeFormulaCell,
} from "@/features/spreadsheets/excel-style-kit";
import type { AdminCustomerExportRow } from "./types";

export const ADMIN_CUSTOMERS_SHEET_NAME = "Worksheet";

/**
 * Exact 1:1 parity with legacy `App\Exports\CustomersExport.php`:
 * - Single worksheet `Worksheet` (no frozen pane, no zebra fill)
 * - Header A1:I1: solid `#5CB85C`, white bold Calibri 11pt centered, height 30
 * - Data rows 2..N: plain white, Calibri 11pt `#000000`, height 24 (expanded if multiline), vertical middle
 * - Thin `#D0D0D0` borders on all cells A1:I{lastRow}
 * - Horizontal center on columns A, C, D, E, H, I (1, 3, 4, 5, 8, 9)
 */
export function buildAdminCustomersWorkbook(
  rows: readonly AdminCustomerExportRow[],
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";
  wb.created = new Date();

  const sheet = wb.addWorksheet(ADMIN_CUSTOMERS_SHEET_NAME);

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

  const legacyHeaderBg = "FF5CB85C";
  const legacyBorder: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FFD0D0D0" } },
    left: { style: "thin", color: { argb: "FFD0D0D0" } },
    bottom: { style: "thin", color: { argb: "FFD0D0D0" } },
    right: { style: "thin", color: { argb: "FFD0D0D0" } },
  };

  const headerRow = sheet.addRow(headers);
  headerRow.height = 30;
  for (let c = 1; c <= 9; c++) {
    const cell = headerRow.getCell(c);
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: legacyHeaderBg },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = legacyBorder;
  }

  const centerCols = new Set([1, 3, 4, 5, 8, 9]);

  rows.forEach((item) => {
    const companiesText = item.companiesList || "Không có cơ sở nào";
    const accountsText = item.accountsList || "Không có account nào";
    const row = sheet.addRow([
      item.stt,
      sanitizeFormulaCell(item.customerName),
      sanitizeFormulaCell(item.phoneNumber),
      sanitizeFormulaCell(item.email),
      item.companyQuota,
      sanitizeFormulaCell(companiesText),
      sanitizeFormulaCell(accountsText),
      sanitizeFormulaCell(item.canCreateAccount),
      sanitizeFormulaCell(item.statusLabel),
    ]);
    row.height = 24;
    for (let c = 1; c <= 9; c++) {
      const cell = row.getCell(c);
      cell.font = {
        name: "Calibri",
        size: 11,
        color: { argb: "FF000000" },
      };
      cell.border = legacyBorder;
      cell.alignment = {
        horizontal: centerCols.has(c) ? "center" : "left",
        vertical: "middle",
      };
    }
  });

  applySmartColumnWidths(sheet, {
    colCount: 9,
    minWidth: 10,
    maxWidth: 64,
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
