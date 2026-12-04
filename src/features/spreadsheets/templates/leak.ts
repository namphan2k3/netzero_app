import ExcelJS from "exceljs";
import {
  buildReferenceSheet,
  buildStandardDataSheet,
  formatVnTemplateDate,
  REF_SHEET_NAME,
} from "../excel-style-kit";
import { STATUS_OPTIONS, type TemplateBuildContext } from "../types";

function refRange(col: string, count: number): string {
  const endRow = Math.max(2, count + 1);
  return `'${REF_SHEET_NAME}'!$${col}$2:$${col}$${endRow}`;
}

function getTemplateDates() {
  const today = new Date();
  const plus1 = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const plus2 = new Date(today.getFullYear(), today.getMonth() + 2, today.getDate());
  return {
    d1: formatVnTemplateDate(today),
    d2: formatVnTemplateDate(plus1),
    d3: formatVnTemplateDate(plus2),
  };
}

export function buildLeakMclTemplateWorkbook(
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";

  const mclEm = ctx.bundle.emissions.find((e) => e.slug === "moi-chat-lanh");
  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);
  const uniqueGases = Array.from(
    new Set(
      ctx.bundle.gases
        .filter(
          (g) =>
            g.parent_id !== null &&
            g.status === 1 &&
            !["CO2", "CH4", "N2O"].includes(g.name.trim().toUpperCase()),
        )
        .sort((a, b) => a.sort - b.sort)
        .map((g) => g.name),
    ),
  );

  const emissionNames = [mclEm?.name ?? "Môi chất lạnh"];
  const gwpNames = gwps.map((g) => g.name);
  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];
  const { d1, d2, d3 } = getTemplateDates();

  // Exact 14 columns A..N matching LeakMCLSourceDataSheet.php
  buildStandardDataSheet(wb, {
    headers: [
      "Nguồn phát thải",
      "Hệ số GWP",
      "Loại khí",
      "Cơ sở",
      "Số lượng sử dụng",
      "Option",
      "Lượng nạp thêm trong năm",
      "Lượng lắp đặt mới",
      "Lượng có trong hệ thống",
      "Lượng thải bỏ",
      "Ngày từ",
      "Ngày đến",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        emissionNames[0]!,
        gwpNames[0] ?? "AR5",
        uniqueGases[0] ?? "R-410A",
        companyNames[0] ?? "",
        1,
        1,
        100,
        "",
        "",
        "",
        d1,
        d2,
        "",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[0]!,
        gwpNames[1] ?? gwpNames[0] ?? "AR6",
        uniqueGases[0] ?? "R-410A",
        companyNames[0] ?? "",
        1,
        2,
        "",
        50,
        200,
        30,
        d1,
        d3,
        "",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [5, 6, 7, 8, 9, 10],
    dateCols: [11, 12],
    leftAlignCols: [1, 3, 4, 13],
    validations: [
      { colIndex: 1, formula: refRange("A", emissionNames.length) },
      { colIndex: 2, formula: refRange("B", gwpNames.length) },
      { colIndex: 3, formula: refRange("C", uniqueGases.length) },
      { colIndex: 4, formula: refRange("D", companyNames.length) },
      { colIndex: 6, formula: '"1,2"' },
      { colIndex: 14, formula: refRange("E", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Tên nguồn", values: emissionNames },
    { header: "GWP", values: gwpNames },
    { header: "Loại khí", values: uniqueGases },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
    {
      header: "Option",
      values: [
        "Option 1: Giá trị G không được trống",
        "Option 2: Giá trị H, I, J không được trống",
      ],
    },
  ]);

  return wb;
}

export function buildLeakPcccTemplateWorkbook(
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";

  const pcccEm = ctx.bundle.emissions.find((e) => e.slug === "binh-chua-chay");
  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);

  const emissionNames = [pcccEm?.name ?? "Bình chữa cháy CO₂"];
  const gwpNames = gwps.map((g) => g.name);
  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];
  const { d1, d2, d3 } = getTemplateDates();

  // Exact 12 columns A..L & legacy Option semantics (1: custom %, 2: default 5%)
  buildStandardDataSheet(wb, {
    headers: [
      "Nguồn phát thải",
      "Hệ số GWP",
      "Cơ sở",
      "Option",
      "Hệ số rò rỉ",
      "Loại bình (Kg)",
      "Tổng số lượng bình",
      "Số bình đã dùng",
      "Ngày từ",
      "Ngày đến",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        emissionNames[0]!,
        gwpNames[0] ?? "AR5",
        companyNames[0] ?? "",
        1,
        5,
        10,
        20,
        15,
        d1,
        d2,
        "",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[0]!,
        gwpNames[1] ?? gwpNames[0] ?? "AR6",
        companyNames[0] ?? "",
        2,
        5,
        10,
        20,
        15,
        d1,
        d3,
        "",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [4, 5, 6, 7, 8],
    dateCols: [9, 10],
    leftAlignCols: [1, 3, 11],
    validations: [
      { colIndex: 1, formula: refRange("A", emissionNames.length) },
      { colIndex: 2, formula: refRange("B", gwpNames.length) },
      { colIndex: 3, formula: refRange("C", companyNames.length) },
      { colIndex: 4, formula: '"1,2"' },
      { colIndex: 12, formula: refRange("D", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Tên nguồn", values: emissionNames },
    { header: "GWP", values: gwpNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
    {
      header: "Option",
      values: [
        "Option 1: Hệ số rò rỉ nhập vào theo %",
        "Option 2: Hệ số rò rỉ là 5%",
      ],
    },
  ]);

  return wb;
}

export function buildLeakXlntTemplateWorkbook(
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";

  const xlntEm = ctx.bundle.emissions.find((e) => e.slug === "xu-ly-nuoc-thai");
  const xlntParents = xlntEm
    ? ctx.bundle.emissions
        .filter((e) => e.parent_id === xlntEm.id)
        .sort((a, b) => a.sort - b.sort)
    : [];
  const xlntChildren = ctx.bundle.emissions
    .filter((e) => xlntParents.some((p) => p.id === e.parent_id))
    .sort((a, b) => a.sort - b.sort);

  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);

  const emissionNames = [xlntEm?.name ?? "Xử lý nước thải"];
  const gwpNames = gwps.map((g) => g.name);
  const parentNames = xlntParents.map((p) => p.name);
  const childNames = Array.from(new Set(xlntChildren.map((c) => c.name)));
  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];
  const { d1, d2 } = getTemplateDates();

  buildStandardDataSheet(wb, {
    headers: [
      "Nguồn phát thải",
      "Hệ số GWP",
      "Cơ sở",
      "Loại nước thải",
      "Hình thức xử lý nước thải",
      "Option",
      "BOD đầu vào (mg/l)",
      "BOD đầu ra (mg/l)",
      "N (amoni) đầu vào (mg/l)",
      "N (amoni) đầu ra (mg/l)",
      "Tổng lượng nước thải xử lý trong kỳ (m³)",
      "Tổng số nhân viên nhà máy",
      "Ngày công làm việc trong năm",
      "Số giờ làm việc trong ngày",
      "Hệ số (BOD bình quân đầu người)",
      "Ngày từ",
      "Ngày đến",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        emissionNames[0]!,
        gwpNames[0] ?? "AR5",
        companyNames[0] ?? "",
        parentNames[0] ?? "",
        childNames[0] ?? "",
        1,
        250,
        30,
        40,
        10,
        1000,
        0,
        0,
        0,
        40,
        d1,
        d2,
        "",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[0]!,
        gwpNames[1] ?? gwpNames[0] ?? "AR6",
        companyNames[0] ?? "",
        parentNames[0] ?? "",
        childNames[0] ?? "",
        2,
        0,
        0,
        0,
        0,
        0,
        100,
        100,
        8,
        40,
        d1,
        d2,
        "",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    dateCols: [16, 17],
    leftAlignCols: [1, 3, 4, 5, 18],
    validations: [
      { colIndex: 1, formula: refRange("A", emissionNames.length) },
      { colIndex: 2, formula: refRange("B", gwpNames.length) },
      { colIndex: 3, formula: refRange("E", companyNames.length) },
      { colIndex: 4, formula: refRange("C", parentNames.length) },
      { colIndex: 5, formula: refRange("D", childNames.length) },
      { colIndex: 6, formula: '"1,2"' },
      { colIndex: 19, formula: refRange("F", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Tên nguồn", values: emissionNames },
    { header: "GWP", values: gwpNames },
    { header: "Loại nước thải", values: parentNames },
    { header: "Hình thức xử lý nước thải", values: childNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
    {
      header: "Option",
      values: [
        "Option 1: Các cột G, H, I, J, K không được trống",
        "Option 2: Các cột L, M, N, O không được trống",
      ],
    },
  ]);

  return wb;
}
