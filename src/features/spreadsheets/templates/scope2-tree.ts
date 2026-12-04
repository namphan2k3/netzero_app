import ExcelJS from "exceljs";
import {
  buildReferenceSheet,
  buildStandardDataSheet,
  formatVnTemplateDate,
  REF_SHEET_NAME,
} from "../excel-style-kit";
import {
  STATUS_OPTIONS,
  TREE_GROWTH_VN,
  TREE_TYPES_VN,
  type TemplateBuildContext,
} from "../types";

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

export function buildElectricityTemplateWorkbook(
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";

  const elecEm = ctx.bundle.emissions.find((e) => e.slug === "tieu-thu-dien");
  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);
  const annualYears = [...ctx.bundle.annuals]
    .sort((a, b) => a.sort - b.sort)
    .map((a) => String(a.year));

  const emissionNames = [elecEm?.name ?? "Tiêu thụ điện"];
  const gwpNames = gwps.map((g) => g.name);
  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];
  const { d1, d2, d3 } = getTemplateDates();

  buildStandardDataSheet(wb, {
    headers: [
      "Nguồn phát thải",
      "Hệ số GWP",
      "Hệ số phát thải năm",
      "Cơ sở",
      "Lượng sử dụng",
      "Ngày từ",
      "Ngày đến",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        emissionNames[0]!,
        gwpNames[0] ?? "AR5",
        annualYears[0] ?? "2023",
        companyNames[0] ?? "",
        1,
        d1,
        d2,
        "",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[0]!,
        gwpNames[1] ?? gwpNames[0] ?? "AR6",
        annualYears[1] ?? annualYears[0] ?? "2023",
        companyNames[0] ?? "",
        1,
        d1,
        d3,
        "",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [5],
    dateCols: [6, 7],
    leftAlignCols: [1, 4, 8],
    validations: [
      { colIndex: 1, formula: refRange("A", emissionNames.length) },
      { colIndex: 2, formula: refRange("B", gwpNames.length) },
      { colIndex: 3, formula: refRange("C", annualYears.length) },
      { colIndex: 4, formula: refRange("D", companyNames.length) },
      { colIndex: 9, formula: refRange("E", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Tên nguồn", values: emissionNames },
    { header: "GWP", values: gwpNames },
    { header: "Hệ số phát thải năm", values: annualYears },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
  ]);

  return wb;
}

export function buildSteamTemplateWorkbook(
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";

  const steamEm = ctx.bundle.emissions.find((e) => e.slug === "nang-luong-hoi");
  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);
  const fuels = ctx.bundle.fuels
    .filter((f) => f.status === 1)
    .sort((a, b) => a.sort - b.sort);

  const emissionNames = [steamEm?.name ?? "Năng lượng hơi"];
  const gwpNames = gwps.map((g) => g.name);
  const fuelNames = fuels.map((f) => f.name);
  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];
  const { d1, d2, d3 } = getTemplateDates();

  buildStandardDataSheet(wb, {
    headers: [
      "Nguồn phát thải",
      "Hệ số GWP",
      "Loại nhiên liệu",
      "Cơ sở",
      "Áp suất p",
      "Lượng sử dụng",
      "Enthalpy hơi (kJ/kg)",
      "Hiệu suất nồi hơi (%) η/lò",
      "Ngày từ",
      "Ngày đến",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        emissionNames[0]!,
        gwpNames[0] ?? "AR5",
        fuelNames[0] ?? "",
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
        emissionNames[0]!,
        gwpNames[1] ?? gwpNames[0] ?? "AR6",
        fuelNames[1] ?? fuelNames[0] ?? "",
        companyNames[0] ?? "",
        2,
        2,
        2,
        2,
        d1,
        d3,
        "",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [5, 6, 7, 8],
    dateCols: [9, 10],
    leftAlignCols: [1, 3, 4, 11],
    validations: [
      { colIndex: 1, formula: refRange("A", emissionNames.length) },
      { colIndex: 2, formula: refRange("B", gwpNames.length) },
      { colIndex: 3, formula: refRange("C", fuelNames.length) },
      { colIndex: 4, formula: refRange("D", companyNames.length) },
      { colIndex: 12, formula: refRange("E", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Tên nguồn", values: emissionNames },
    { header: "GWP", values: gwpNames },
    { header: "Loại nhiên liệu", values: fuelNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
  ]);

  return wb;
}

export function buildGreenTreeTemplateWorkbook(
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";

  const treeTypes = [...TREE_TYPES_VN];
  const treeGrowths = [...TREE_GROWTH_VN];
  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];
  const { d1, d2 } = getTemplateDates();

  buildStandardDataSheet(wb, {
    headers: [
      "Tên cây",
      "Tuổi cây",
      "Số lượng",
      "Loại cây",
      "Tốc độ tăng trưởng",
      "Ngày từ",
      "Ngày đến",
      "Cơ sở",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        "Tên cây 1",
        1,
        10,
        TREE_TYPES_VN[0],
        TREE_GROWTH_VN[0],
        d1,
        d2,
        companyNames[0] ?? "",
        "",
        STATUS_OPTIONS[0],
      ],
      [
        "Tên cây 2",
        1,
        1,
        TREE_TYPES_VN[1],
        TREE_GROWTH_VN[1],
        d1,
        d2,
        companyNames[0] ?? "",
        "",
        STATUS_OPTIONS[0],
      ],
    ],
    numericCols: [2, 3],
    dateCols: [6, 7],
    leftAlignCols: [1, 8, 9],
    validations: [
      { colIndex: 4, formula: refRange("A", treeTypes.length) },
      { colIndex: 5, formula: refRange("B", treeGrowths.length) },
      { colIndex: 8, formula: refRange("C", companyNames.length) },
      { colIndex: 10, formula: refRange("D", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Loại cây", values: treeTypes },
    { header: "Tốc độ tăng trưởng", values: treeGrowths },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
  ]);

  return wb;
}
