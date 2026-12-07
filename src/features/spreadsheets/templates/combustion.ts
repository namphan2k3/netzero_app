import ExcelJS from "exceljs";
import {
  buildReferenceSheet,
  buildStandardDataSheet,
  formatVnTemplateDate,
  REF_SHEET_NAME,
} from "../excel-style-kit";
import { STATUS_OPTIONS, type TemplateBuildContext } from "../types";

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

  // Exact 1:1 parity with FixedSourceDataSheet.php & MobileSourceDataSheet.php:
  // all active fuels ordered by sort; sample rows use fuels[0] & fuels[1] with heat = 40
  const fuels = ctx.bundle.fuels
    .filter((f) => f.status === 1)
    .sort((a, b) => a.sort - b.sort);

  const gwps = ctx.bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort);

  const emissionNames = childEmissions.map((e) => e.name);
  const gwpNames = gwps.map((g) => g.name);
  const fuelNames = fuels.map((f) => f.name);
  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];

  const today = new Date();
  const plus1 = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const plus2 = new Date(today.getFullYear(), today.getMonth() + 2, today.getDate());
  const d1 = formatVnTemplateDate(today);
  const d2 = formatVnTemplateDate(plus1);
  const d3 = formatVnTemplateDate(plus2);

  // Exact 11 columns A..K matching FixedSourceDataSheet.php / MobileSourceDataSheet.php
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
        gwpNames[0] ?? "",
        fuelNames[0] ?? "",
        companyNames[0] ?? "",
        1,
        40,
        "Có",
        d1,
        d2,
        "",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[1] ?? emissionNames[0] ?? "",
        gwpNames[1] ?? gwpNames[0] ?? "",
        fuelNames[1] ?? fuelNames[0] ?? "",
        companyNames[0] ?? "",
        1,
        40,
        "Không",
        d1,
        d3,
        "",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [5, 6],
    dateCols: [8, 9],
    validations: [
      { colIndex: 1, formula: `${REF_SHEET_NAME}!$A$2:$A$100` },
      { colIndex: 2, formula: `${REF_SHEET_NAME}!$B$2:$B$100` },
      { colIndex: 3, formula: `${REF_SHEET_NAME}!$C$2:$C$100` },
      { colIndex: 4, formula: `${REF_SHEET_NAME}!$D$2:$D$100` },
      { colIndex: 11, formula: `${REF_SHEET_NAME}!$E$2:$E$10` },
    ],
  });

  // Exact 5 columns A..E matching FixedSourceReferenceSheet.php / MobileSourceReferenceSheet.php
  buildReferenceSheet(wb, [
    { header: "Tên nguồn", values: emissionNames },
    { header: "GWP", values: gwpNames },
    { header: "Nhiên liệu", values: fuelNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
  ]);

  return wb;
}
