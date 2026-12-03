import ExcelJS from "exceljs";
import {
  buildReferenceSheet,
  buildStandardDataSheet,
  formatVnTemplateDate,
  REF_SHEET_NAME,
} from "../excel-style-kit";
import {
  COMBUSTION_UNITS,
  STATUS_OPTIONS,
  YES_NO_OPTIONS,
  type TemplateBuildContext,
} from "../types";

function refRange(col: string, count: number): string {
  const endRow = Math.max(2, count + 1);
  return `'${REF_SHEET_NAME}'!$${col}$2:$${col}$${endRow}`;
}

export function buildCombustionTemplateWorkbook(
  kind: "fixed" | "mobile",
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIC NetZero 2050";
  wb.created = new Date();

  const parentSlug = kind === "fixed" ? "nguon-co-dinh" : "nguon-di-dong";
  const parentEm = ctx.bundle.emissions.find(
    (e) => e.slug === parentSlug && e.parent_id === null,
  );
  const childEmissions = parentEm
    ? ctx.bundle.emissions
        .filter((e) => e.parent_id === parentEm.id && e.status === 1)
        .sort((a, b) => a.sort - b.sort)
    : [];

  const allowedFuelIds = new Set(
    ctx.bundle.factors
      .filter(
        (f) =>
          f.status === 1 &&
          f.fuel_id &&
          childEmissions.some((ce) => ce.id === f.emission_id),
      )
      .map((f) => f.fuel_id as string),
  );
  const fuels = ctx.bundle.fuels
    .filter((f) => f.status === 1 && (allowedFuelIds.size === 0 || allowedFuelIds.has(f.id)))
    .sort((a, b) => a.sort - b.sort);

  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);

  const emissionNames = childEmissions.map((e) => e.name);
  const gwpNames = gwps.map((g) => g.name);
  const fuelNames = fuels.map((f) => f.name);
  const companyNames = ctx.companies.map((c) => c.name);
  const unitNames = [...COMBUSTION_UNITS];
  const yesNo = [...YES_NO_OPTIONS];
  const statusNames = [...STATUS_OPTIONS];

  const today = new Date();
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const d1 = formatVnTemplateDate(today);
  const d2 = formatVnTemplateDate(nextMonth);

  buildStandardDataSheet(wb, {
    headers: [
      "Nguồn phát thải",
      "Hệ số GWP",
      "Loại nhiên liệu",
      "Cơ sở",
      "Đơn vị tính",
      "Số lượng sử dụng",
      "Nhiệt trị",
      "Dùng nhiệt trị mặc định",
      "Ngày từ",
      "Ngày đến",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        emissionNames[0] ?? "",
        gwpNames[0] ?? "AR6",
        fuelNames[0] ?? "",
        companyNames[0] ?? "",
        COMBUSTION_UNITS[0],
        1,
        fuels[0]?.value ?? 40,
        "Có",
        d1,
        d2,
        "Dòng mẫu sử dụng nhiệt trị mặc định",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[1] ?? emissionNames[0] ?? "",
        gwpNames[1] ?? gwpNames[0] ?? "AR5",
        fuelNames[1] ?? fuelNames[0] ?? "",
        companyNames[0] ?? "",
        COMBUSTION_UNITS[1],
        1.5,
        42.5,
        "Không",
        d1,
        d2,
        "Dòng mẫu tự nhập nhiệt trị",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [6, 7],
    dateCols: [9, 10],
    leftAlignCols: [1, 3, 4, 11],
    validations: [
      { colIndex: 1, formula: refRange("A", emissionNames.length) },
      { colIndex: 2, formula: refRange("B", gwpNames.length) },
      { colIndex: 3, formula: refRange("C", fuelNames.length) },
      { colIndex: 4, formula: refRange("D", companyNames.length) },
      { colIndex: 5, formula: refRange("E", unitNames.length) },
      { colIndex: 8, formula: refRange("F", yesNo.length) },
      { colIndex: 12, formula: refRange("G", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Nguồn phát thải", values: emissionNames },
    { header: "Hệ số GWP", values: gwpNames },
    { header: "Loại nhiên liệu", values: fuelNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Đơn vị tính", values: unitNames },
    { header: "Có / Không", values: yesNo },
    { header: "Trạng thái", values: statusNames },
  ]);

  return wb;
}
