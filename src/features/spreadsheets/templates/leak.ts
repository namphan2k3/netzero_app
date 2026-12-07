import ExcelJS from "exceljs";
import {
  buildReferenceSheet,
  buildStandardDataSheet,
  formatVnTemplateDate,
  REF_SHEET_NAME,
} from "../excel-style-kit";
import { STATUS_OPTIONS, type TemplateBuildContext } from "../types";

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

  // Exact parity with ScopeOneController.php:2465-2469 — gases linked from active leakages
  const gasById = new Map(ctx.bundle.gases.map((g) => [g.id, g]));
  const leakageGasIds = new Set(
    ctx.bundle.leakages
      .filter((l) => l.status === 1 && l.gas_id)
      .map((l) => l.gas_id as string),
  );
  const leakageGases = Array.from(leakageGasIds)
    .map((id) => gasById.get(id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g && g.status === 1))
    .sort((a, b) => a.sort - b.sort);

  const uniqueGases = Array.from(
    new Set(
      (leakageGases.length > 0
        ? leakageGases
        : ctx.bundle.gases
            .filter(
              (g) =>
                g.parent_id !== null &&
                g.status === 1 &&
                !["CO2", "CH4", "N2O"].includes(g.name.trim().toUpperCase()),
            )
            .sort((a, b) => a.sort - b.sort)
      ).map((g) => g.name),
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
        gwpNames[0] ?? "",
        uniqueGases[0] ?? "",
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
        gwpNames[1] ?? gwpNames[0] ?? "",
        uniqueGases[0] ?? "",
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
    validations: [
      { colIndex: 1, formula: `${REF_SHEET_NAME}!$A$2:$A$100` },
      { colIndex: 2, formula: `${REF_SHEET_NAME}!$B$2:$B$100` },
      { colIndex: 3, formula: `${REF_SHEET_NAME}!$C$2:$C$100` },
      { colIndex: 4, formula: `${REF_SHEET_NAME}!$D$2:$D$100` },
      { colIndex: 6, formula: '"1,2"' },
      { colIndex: 14, formula: `${REF_SHEET_NAME}!$E$2:$E$10` },
    ],
  });

  // Exact 6 columns A..F matching LeakMCLSourceReferenceSheet.php (repeating Col A & cycling Col F)
  buildReferenceSheet(wb, [
    { header: "Tên nguồn", values: emissionNames, repeatFirst: true },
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
      cycleValues: true,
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

  // Exact 12 columns A..L matching LeakPCCCSourceDataSheet.php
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
        gwpNames[0] ?? "",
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
        gwpNames[1] ?? gwpNames[0] ?? "",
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
    validations: [
      { colIndex: 1, formula: `${REF_SHEET_NAME}!$A$2:$A$100` },
      { colIndex: 2, formula: `${REF_SHEET_NAME}!$B$2:$B$100` },
      { colIndex: 3, formula: `${REF_SHEET_NAME}!$C$2:$C$100` },
      { colIndex: 4, formula: '"1,2"' },
      { colIndex: 12, formula: `${REF_SHEET_NAME}!$D$2:$D$10` },
    ],
  });

  // Exact 5 columns A..E matching LeakPCCCSourceReferenceSheet.php (repeating Col A & cycling Col E)
  buildReferenceSheet(wb, [
    { header: "Tên nguồn", values: emissionNames, repeatFirst: true },
    { header: "GWP", values: gwpNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
    {
      header: "Option",
      values: [
        "Option 1: Hệ số rò rỉ nhập vào theo %",
        "Option 2: Hệ số rò rỉ là 5%",
      ],
      cycleValues: true,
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
  const firstParentChild = xlntChildren.find(
    (c) => xlntParents[0] && c.parent_id === xlntParents[0].id,
  );
  const childNames = Array.from(new Set(xlntChildren.map((c) => c.name)));
  const companyNames = ctx.companies.map((c) => c.name);
  const statusNames = [...STATUS_OPTIONS];
  const { d1, d2 } = getTemplateDates();

  // Exact 19 columns A..S & 1 Option-2 sample row matching LeakXLNTSourceDataSheet.php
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
        gwpNames[1] ?? gwpNames[0] ?? "",
        companyNames[0] ?? "",
        parentNames[0] ?? "",
        firstParentChild?.name ?? childNames[0] ?? "",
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
    validations: [
      { colIndex: 1, formula: `${REF_SHEET_NAME}!$A$2:$A$100` },
      { colIndex: 2, formula: `${REF_SHEET_NAME}!$B$2:$B$100` },
      { colIndex: 3, formula: `${REF_SHEET_NAME}!$E$2:$E$100` },
      { colIndex: 4, formula: `${REF_SHEET_NAME}!$C$2:$C$100` },
      { colIndex: 5, formula: `${REF_SHEET_NAME}!$D$2:$D$100` },
      { colIndex: 6, formula: '"1,2"' },
      { colIndex: 19, formula: `${REF_SHEET_NAME}!$F$2:$F$10` },
    ],
  });

  // Exact 7 columns A..G & exact Option 1/2 guidance text matching LeakXLNTSourceReferenceSheet.php
  buildReferenceSheet(wb, [
    { header: "Tên nguồn", values: emissionNames, repeatFirst: true },
    { header: "GWP", values: gwpNames },
    { header: "Loại nước thải", values: parentNames },
    { header: "Hình thức xử lý nước thải", values: childNames },
    { header: "Cơ sở", values: companyNames },
    { header: "Trạng thái", values: statusNames },
    {
      header: "Option",
      values: [
        "Option 1: Các thông tin BOD đầu vào, BOD đầu ra, N (amoni) đầu vào, N (amoni) đầu ra, Tổng lượng nước thải xử lý trong kỳ không được để trống",
        "Option 2: Các thông tin Tổng số nhân viên nhà máy, Ngày công làm việc trong năm, Số giờ làm việc trong ngày, Hệ số (BOD bình quân đầu người) không được để trống",
      ],
      cycleValues: true,
    },
  ]);

  return wb;
}
