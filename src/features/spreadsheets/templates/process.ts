import ExcelJS from "exceljs";
import {
  applySmartColumnWidths,
  buildReferenceSheet,
  buildStandardDataSheet,
  DATA_SHEET_NAME,
  EXCEL_COLORS,
  formatVnTemplateDate,
  REF_SHEET_NAME,
  smartNumericFormat,
  THIN_BORDER,
} from "../excel-style-kit";
import {
  STATUS_OPTIONS,
  YES_NO_OPTIONS,
  type TemplateBuildContext,
} from "../types";

function refRange(col: string, count: number): string {
  const endRow = Math.max(2, count + 1);
  return `'${REF_SHEET_NAME}'!$${col}$2:$${col}$${endRow}`;
}

function getTemplateDates() {
  const today = new Date();
  const nextMonth = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate(),
  );
  return {
    d1: formatVnTemplateDate(today),
    d2: formatVnTemplateDate(nextMonth),
  };
}

/**
 * Scope 1 – Sản xuất xi măng (12-Month Transposed Matrix matching CementSourceDataSheet.php)
 */
export function buildProcessCementTemplateWorkbook(
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";

  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];
  const { d1, d2 } = getTemplateDates();

  const sheet = wb.addWorksheet(DATA_SHEET_NAME, {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = [
    "STT",
    "Mục",
    "ĐVT / Thông tin",
    "Tháng 1",
    "Tháng 2",
    "Tháng 3",
    "Tháng 4",
    "Tháng 5",
    "Tháng 6",
    "Tháng 7",
    "Tháng 8",
    "Tháng 9",
    "Tháng 10",
    "Tháng 11",
    "Tháng 12",
  ];

  const headerRow = sheet.addRow(headers);
  headerRow.height = 34;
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

  const rows: Array<Array<string | number>> = [
    [1, "Lượng đá vôi sử dụng", "Tấn", 148273, 107529, 233943, 214363, 265997, 285907, 282211, 281681, 207076, 238456, 254686, 251112],
    [2, "Lượng sét sử dụng", "Tấn", 23516, 13862, 32483, 29380, 28046, 34903, 29240, 21131, 19438, 22012, 24702, 41157],
    [3, "Hàm lượng bình quân gia quyền của CaO trong đá vôi", "%", 51.64, 52.11, 52.46, 52.69, 53.16, 53.06, 52.78, 52.76, 52.77, 53.07, 52.96, 52.53],
    [4, "Hàm lượng bình quân gia quyền của MgO trong đá vôi", "%", 1.55, 1.01, 1.45, 1.06, 0.99, 1.01, 1.38, 1.34, 1.21, 1.29, 1.28, 1.61],
    [5, "Hàm lượng bình quân gia quyền của CaO trong sét", "%", 3.29, 4.09, 3.06, 3.85, 3.91, 3.62, 2.27, 2.36, 2.30, 1.87, 3.72, 3.84],
    [6, "Hàm lượng bình quân gia quyền của MgO trong sét", "%", 1.72, 1.70, 1.31, 1.92, 1.83, 1.84, 1.42, 1.42, 1.23, 1.22, 1.31, 1.54],
    [7, "Sản lượng clanhke", "Tấn", 1000000, "", "", "", "", "", "", "", "", "", "", ""],
    [8, "Lượng clanhke tự sản xuất", "Tấn", 2394693.5, "", "", "", "", "", "", "", "", "", "", ""],
    [9, "Lượng clanhke mua vào", "Tấn", 0, "", "", "", "", "", "", "", "", "", "", ""],
    [10, "Sản lượng xi măng", "Tấn", 2901909.8, "", "", "", "", "", "", "", "", "", "", ""],
    [11, "Cơ sở", companyNames[0] ?? "", "", "", "", "", "", "", "", "", "", "", "", ""],
    [12, "Ngày từ", d1, "", "", "", "", "", "", "", "", "", "", "", ""],
    [13, "Ngày đến", d2, "", "", "", "", "", "", "", "", "", "", "", ""],
    [14, "Ghi chú", "", "", "", "", "", "", "", "", "", "", "", "", ""],
    [15, "Trạng thái", STATUS_OPTIONS[1], "", "", "", "", "", "", "", "", "", "", "", ""],
  ];

  rows.forEach((vals, idx) => {
    const excelRowNum = idx + 2;
    const row = sheet.addRow(vals);
    row.height = 26;
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.font = {
        name: "Arial",
        size: 10,
        bold: colNumber === 2 && excelRowNum >= 12,
        color: { argb: EXCEL_COLORS.textDark },
      };
      cell.border = THIN_BORDER;
      if (colNumber >= 4 && excelRowNum <= 11) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: EXCEL_COLORS.cementInputBg },
        };
      }
      if (colNumber === 2) {
        cell.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
      } else if (colNumber >= 4 && typeof cell.value === "number") {
        cell.alignment = { horizontal: "right", vertical: "middle" };
        cell.numFmt = smartNumericFormat(cell.value);
      } else {
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      }
      if (colNumber === 3 && (excelRowNum === 13 || excelRowNum === 14)) {
        cell.numFmt = "@";
      }
    });
  });

  // Merge D..O for rows 8..16 matching CementSourceDataSheet.php
  for (let r = 8; r <= 16; r++) {
    sheet.mergeCells(`D${r}:O${r}`);
    sheet.getCell(`D${r}`).alignment = { horizontal: "center", vertical: "middle" };
  }

  // Dropdowns on C12 (Cơ sở) and C16 (Trạng thái)
  sheet.getCell("C12").dataValidation = {
    type: "list",
    allowBlank: false,
    formulae: [refRange("A", companyNames.length)],
    showErrorMessage: true,
    errorStyle: "stop",
    errorTitle: "Giá trị không hợp lệ",
    error: "Vui lòng chọn cơ sở từ danh sách ThamChiếu.",
  };
  sheet.getCell("C16").dataValidation = {
    type: "list",
    allowBlank: false,
    formulae: [refRange("B", statusNames.length)],
    showErrorMessage: true,
    errorStyle: "stop",
    errorTitle: "Giá trị không hợp lệ",
    error: "Vui lòng chọn trạng thái Hoàn thiện hoặc Bản Nháp.",
  };

  const fixedWidths: Record<number, number> = { 1: 10, 2: 52, 3: 24 };
  for (let c = 4; c <= 15; c++) fixedWidths[c] = 15;
  applySmartColumnWidths(sheet, { fixedWidths });

  buildReferenceSheet(wb, [
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
  ]);

  return wb;
}

export function buildProcessSteelTemplateWorkbook(
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";

  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);
  const gwpNames = gwps.map((g) => g.name);
  const companyNames = ctx.companies.map((c) => c.name);
  const yesNo = [...YES_NO_OPTIONS];
  const statusNames = [...STATUS_OPTIONS];
  const { d1, d2 } = getTemplateDates();

  buildStandardDataSheet(wb, {
    headers: [
      "Hệ số GWP",
      "Cơ sở",
      "Sản lượng giai đoạn 1: Luyện cốc",
      "Thu hồi sản phẩm phụ",
      "Sản lượng giai đoạn 2: Thiêu kết",
      "Sản lượng sản phẩm gang giai đoạn 3: Luyện gang",
      "Sản lượng gang chuyển sang luyện thép giai đoạn 3: Luyện gang",
      "Công nghệ lò EAF giai đoạn 4: Luyện thép",
      "Sản lượng của lò EAF",
      "Công nghệ lò BOF giai đoạn 4: Luyện thép",
      "Sản lượng của lò BOF",
      "Công nghệ lò OHF giai đoạn 4: Luyện thép",
      "Sản lượng của lò OHF",
      "Ngày từ",
      "Ngày đến",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        gwpNames[0] ?? "AR5",
        companyNames[0] ?? "",
        1,
        "Có",
        1,
        1,
        1,
        "Có",
        1,
        "Có",
        1,
        "Không",
        0,
        d1,
        d2,
        "",
        STATUS_OPTIONS[0],
      ],
      [
        gwpNames[1] ?? gwpNames[0] ?? "AR6",
        companyNames[0] ?? "",
        1,
        "Không",
        1,
        1,
        1,
        "Có",
        1,
        "Có",
        1,
        "Không",
        0,
        d1,
        d2,
        "",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [3, 5, 6, 7, 9, 11, 13],
    dateCols: [14, 15],
    leftAlignCols: [2, 16],
    validations: [
      { colIndex: 1, formula: refRange("A", gwpNames.length) },
      { colIndex: 2, formula: refRange("B", companyNames.length) },
      { colIndex: 4, formula: refRange("D", yesNo.length) },
      { colIndex: 8, formula: refRange("D", yesNo.length) },
      { colIndex: 10, formula: refRange("D", yesNo.length) },
      { colIndex: 12, formula: refRange("D", yesNo.length) },
      { colIndex: 17, formula: refRange("C", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Hệ số GWP", values: gwpNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
    { header: "Giá trị", values: yesNo },
  ]);

  return wb;
}

export function buildProcessCoalTemplateWorkbook(
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";

  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);
  const gwpNames = gwps.map((g) => g.name);
  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];
  const { d1, d2 } = getTemplateDates();

  const today = new Date();
  const plus2 = formatVnTemplateDate(
    new Date(today.getFullYear(), today.getMonth() + 2, today.getDate()),
  );

  buildStandardDataSheet(wb, {
    headers: [
      "Hệ số GWP",
      "Cơ sở",
      "Khai thác hầm lò trong quá trình khai thác",
      "Khai thác lộ thiên trong quá trình khai thác",
      "Khai thác hầm lò sau quá trình khai thác",
      "Khai thác lộ thiên sau quá trình khai thác",
      "Ngày từ",
      "Ngày đến",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        gwpNames[0] ?? "AR5",
        companyNames[0] ?? "",
        1,
        1,
        1,
        1,
        d1,
        d2,
        "",
        STATUS_OPTIONS[0],
      ],
      [
        gwpNames[1] ?? gwpNames[0] ?? "AR6",
        companyNames[0] ?? "",
        1,
        1,
        1,
        1,
        d1,
        plus2,
        "",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [3, 4, 5, 6],
    dateCols: [7, 8],
    leftAlignCols: [2, 9],
    validations: [
      { colIndex: 1, formula: refRange("A", gwpNames.length) },
      { colIndex: 2, formula: refRange("B", companyNames.length) },
      { colIndex: 10, formula: refRange("C", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Hệ số GWP", values: gwpNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
  ]);

  return wb;
}
