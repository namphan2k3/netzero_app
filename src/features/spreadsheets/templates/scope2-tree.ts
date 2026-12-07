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

  // Exact parity with ScopeTwoController: all active child emissions of parent `phat-thai-gian-tiep-dien`
  const parentEm = ctx.bundle.emissions.find(
    (e) => e.slug === "phat-thai-gian-tiep-dien" && e.parent_id === null,
  );
  const childEmissions = parentEm
    ? ctx.bundle.emissions
        .filter((e) => e.parent_id === parentEm.id && e.status === 1)
        .sort((a, b) => a.sort - b.sort)
    : [];
  const fallbackEm = ctx.bundle.emissions.find((e) => e.slug === "tieu-thu-dien");

  const emissionNames =
    childEmissions.length > 0
      ? childEmissions.map((e) => e.name)
      : [fallbackEm?.name ?? "Tiêu thụ điện"];

  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);
  const annualYears = [...ctx.bundle.annuals]
    .sort((a, b) => a.sort - b.sort)
    .map((a) => String(a.year));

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
        gwpNames[0] ?? "",
        annualYears[0] ?? "",
        companyNames[0] ?? "",
        1,
        d1,
        d2,
        "",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[1] ?? emissionNames[0]!,
        gwpNames[1] ?? gwpNames[0] ?? "",
        annualYears[1] ?? annualYears[0] ?? "",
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
    validations: [
      { colIndex: 1, formula: `${REF_SHEET_NAME}!$A$2:$A$100` },
      { colIndex: 2, formula: `${REF_SHEET_NAME}!$B$2:$B$100` },
      { colIndex: 3, formula: `${REF_SHEET_NAME}!$C$2:$C$100` },
      { colIndex: 4, formula: `${REF_SHEET_NAME}!$D$2:$D$100` },
      { colIndex: 9, formula: `${REF_SHEET_NAME}!$E$2:$E$10` },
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

  // Exact parity with ScopeTwoController: all active child emissions of parent `phat-thai-gian-tiep-hoi`
  const parentEm = ctx.bundle.emissions.find(
    (e) => e.slug === "phat-thai-gian-tiep-hoi" && e.parent_id === null,
  );
  const childEmissions = parentEm
    ? ctx.bundle.emissions
        .filter((e) => e.parent_id === parentEm.id && e.status === 1)
        .sort((a, b) => a.sort - b.sort)
    : [];
  const fallbackEm = ctx.bundle.emissions.find((e) => e.slug === "nang-luong-hoi");

  const emissionNames =
    childEmissions.length > 0
      ? childEmissions.map((e) => e.name)
      : [fallbackEm?.name ?? "Năng lượng hơi"];

  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);
  const fuels = ctx.bundle.fuels
    .filter((f) => f.status === 1)
    .sort((a, b) => a.sort - b.sort);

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
        gwpNames[0] ?? "",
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
        emissionNames[1] ?? emissionNames[0]!,
        gwpNames[1] ?? gwpNames[0] ?? "",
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
    validations: [
      { colIndex: 1, formula: `${REF_SHEET_NAME}!$A$2:$A$100` },
      { colIndex: 2, formula: `${REF_SHEET_NAME}!$B$2:$B$100` },
      { colIndex: 3, formula: `${REF_SHEET_NAME}!$C$2:$C$100` },
      { colIndex: 4, formula: `${REF_SHEET_NAME}!$D$2:$D$100` },
      { colIndex: 12, formula: `${REF_SHEET_NAME}!$E$2:$E$10` },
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
    validations: [
      { colIndex: 4, formula: `${REF_SHEET_NAME}!$A$2:$A$100` },
      { colIndex: 5, formula: `${REF_SHEET_NAME}!$B$2:$B$100` },
      { colIndex: 8, formula: `${REF_SHEET_NAME}!$C$2:$C$100` },
      { colIndex: 10, formula: `${REF_SHEET_NAME}!$D$2:$D$10` },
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
