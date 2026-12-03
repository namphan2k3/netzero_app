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
  const { d1, d2 } = getTemplateDates();

  buildStandardDataSheet(wb, {
    headers: [
      "Nguồn phát thải",
      "Hệ số GWP",
      "Loại môi chất lạnh",
      "Cơ sở",
      "Option (1: Nạp thêm | 2: Thiết bị)",
      "Lượng nạp thêm trong năm (Kg)",
      "Lượng lắp đặt mới (Kg)",
      "Lượng có trong hệ thống (Kg)",
      "Lượng thải bỏ (Kg)",
      "Ngày từ",
      "Ngày đến",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        emissionNames[0]!,
        gwpNames[0] ?? "AR6",
        uniqueGases[0] ?? "R-410A",
        companyNames[0] ?? "",
        1,
        10,
        "",
        "",
        "",
        d1,
        d2,
        "Option 1 – Thống kê theo lượng nạp thêm",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[0]!,
        gwpNames[1] ?? gwpNames[0] ?? "AR5",
        uniqueGases[0] ?? "R-410A",
        companyNames[0] ?? "",
        2,
        "",
        50,
        200,
        30,
        d1,
        d2,
        "Option 2 – Thống kê theo lượng MCL của thiết bị",
        STATUS_OPTIONS[1],
      ],
    ],
    numericCols: [5, 6, 7, 8, 9],
    dateCols: [10, 11],
    leftAlignCols: [1, 3, 4, 12],
    validations: [
      { colIndex: 1, formula: refRange("A", emissionNames.length) },
      { colIndex: 2, formula: refRange("B", gwpNames.length) },
      { colIndex: 3, formula: refRange("C", uniqueGases.length) },
      { colIndex: 4, formula: refRange("D", companyNames.length) },
      { colIndex: 5, formula: '"1,2"' },
      { colIndex: 13, formula: refRange("E", statusNames.length) },
    ],
  });

  buildReferenceSheet(wb, [
    { header: "Nguồn phát thải", values: emissionNames },
    { header: "Hệ số GWP", values: gwpNames },
    { header: "Loại môi chất lạnh", values: uniqueGases },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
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
  const { d1, d2 } = getTemplateDates();

  buildStandardDataSheet(wb, {
    headers: [
      "Nguồn phát thải",
      "Hệ số GWP",
      "Cơ sở",
      "Option (1: Mặc định 5% | 2: Tự nhập)",
      "Hệ số rò rỉ (%)",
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
        gwpNames[0] ?? "AR6",
        companyNames[0] ?? "",
        1,
        5,
        5,
        20,
        2,
        d1,
        d2,
        "Option 1 – Hệ số rò rỉ mặc định 5%",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[0]!,
        gwpNames[1] ?? gwpNames[0] ?? "AR5",
        companyNames[0] ?? "",
        2,
        3.5,
        8,
        15,
        1,
        d1,
        d2,
        "Option 2 – Tự nhập hệ số rò rỉ",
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
    { header: "Nguồn phát thải", values: emissionNames },
    { header: "Hệ số GWP", values: gwpNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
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
      "Option (1: Có quan trắc | 2: Nhân sự)",
      "BOD đầu vào (mg/l)",
      "BOD đầu ra (mg/l)",
      "N (amoni) đầu vào (mg/l)",
      "N (amoni) đầu ra (mg/l)",
      "Tổng lượng nước thải xử lý (m³)",
      "Tổng số nhân viên nhà máy",
      "Ngày công làm việc trong năm",
      "Số giờ làm việc trong ngày",
      "Hệ số BOD bình quân đầu người",
      "Ngày từ",
      "Ngày đến",
      "Ghi chú",
      "Trạng thái",
    ],
    sampleRows: [
      [
        emissionNames[0]!,
        gwpNames[0] ?? "AR6",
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
        "Option 1 – Có quan trắc BOD & Amoni",
        STATUS_OPTIONS[0],
      ],
      [
        emissionNames[0]!,
        gwpNames[1] ?? gwpNames[0] ?? "AR5",
        companyNames[0] ?? "",
        parentNames[0] ?? "",
        childNames[0] ?? "",
        2,
        0,
        0,
        0,
        0,
        0,
        150,
        260,
        8,
        40,
        d1,
        d2,
        "Option 2 – Ước tính theo nhân sự",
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
    { header: "Nguồn phát thải", values: emissionNames },
    { header: "Hệ số GWP", values: gwpNames },
    { header: "Loại nước thải", values: parentNames },
    { header: "Hình thức xử lý nước thải", values: childNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
  ]);

  return wb;
}
