import ExcelJS from "exceljs";
import {
  buildReferenceSheet,
  buildStandardDataSheet,
  formatVnTemplateDate,
  REF_SHEET_NAME,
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

  // Matches FixedSourceReferenceSheet.php: all active fuels ordered by sort
  const fuels = ctx.bundle.fuels
    .filter((f) => f.status === 1)
    .sort((a, b) => a.sort - b.sort);

  const pickFuelForEmission = (emissionId?: string) => {
    if (!emissionId) return fuels[0];
    const matchedIds = new Set(
      ctx.bundle.factors
        .filter((f) => f.status === 1 && f.emission_id === emissionId && f.fuel_id)
        .map((f) => f.fuel_id as string),
    );
    return fuels.find((f) => matchedIds.has(f.id)) ?? fuels[0];
  };
  const sampleFuel0 = pickFuelForEmission(childEmissions[0]?.id);
  const sampleFuel1 =
    pickFuelForEmission(childEmissions[1]?.id ?? childEmissions[0]?.id) ??
    fuels[1] ??
    sampleFuel0;

  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);

  const emissionNames = childEmissions.map((e) => e.name);
  const gwpNames = gwps.map((g) => g.name);
  const fuelNames = fuels.map((f) => f.name);
  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];
  const yesNo = [...YES_NO_OPTIONS];

  const today = new Date();
  const plus1 = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const plus2 = new Date(today.getFullYear(), today.getMonth() + 2, today.getDate());
  const d1 = formatVnTemplateDate(today);
  const d2 = formatVnTemplateDate(plus1);
  const d3 = formatVnTemplateDate(plus2);

  // Exact 11 columns A..K matching FixedSourceDataSheet.php
  buildStandardDataSheet(wb, {
    headers: [
      "Nguồn phát thải",
      "Hệ số GWP",
      "Loại nhiên liệu",
      "Cơ sở",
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
        gwpNames[0] ?? "AR5",
        sampleFuel0?.name ?? fuelNames[0] ?? "",
        companyNames[0] ?? "",
        1,
        sampleFuel0?.value ?? 40,
        "Có",
        d1,
        d2,
        "",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[1] ?? emissionNames[0] ?? "",
        gwpNames[1] ?? gwpNames[0] ?? "AR6",
        sampleFuel1?.name ?? fuelNames[1] ?? fuelNames[0] ?? "",
        companyNames[0] ?? "",
        1,
        sampleFuel1?.value ?? 40,
        "Không",
        d1,
        d3,
        "",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [5, 6],
    dateCols: [8, 9],
    leftAlignCols: [1, 3, 4, 10],
    validations: [
      { colIndex: 1, formula: refRange("A", emissionNames.length) },
      { colIndex: 2, formula: refRange("B", gwpNames.length) },
      { colIndex: 3, formula: refRange("C", fuelNames.length) },
      { colIndex: 4, formula: refRange("D", companyNames.length) },
      { colIndex: 7, formula: refRange("F", yesNo.length) },
      { colIndex: 11, formula: refRange("E", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Tên nguồn", values: emissionNames },
    { header: "GWP", values: gwpNames },
    { header: "Nhiên liệu", values: fuelNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
    { header: "Có / Không", values: yesNo },
  ]);

  return wb;
}
