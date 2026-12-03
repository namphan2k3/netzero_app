import {
  AlignmentType,
  BorderStyle,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  VerticalMergeType,
  WidthType,
} from "docx";
import {
  formatReportVnDate,
  formatReportVnNumber,
  type ResultsReportInput,
} from "./types";

export const WORD_FONT = "Arial";
export const WORD_COLOR_EMERALD = "079E7A";
export const WORD_COLOR_EMERALD_SOFT = "E6F7F2";
export const WORD_COLOR_SLATE_SOFT = "F1F5F9";
export const WORD_COLOR_BORDER = "CBD5E1";
export const WORD_COLOR_TEXT = "0F172A";
export const WORD_COLOR_MUTED = "475569";

export const WORD_THIN_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 4, color: WORD_COLOR_BORDER },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: WORD_COLOR_BORDER },
  left: { style: BorderStyle.SINGLE, size: 4, color: WORD_COLOR_BORDER },
  right: { style: BorderStyle.SINGLE, size: 4, color: WORD_COLOR_BORDER },
};

export const WORD_NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

export const WORD_CELL_MARGINS = { top: 100, bottom: 100, left: 140, right: 140 };

export function makeWordText(
  text: string,
  opts?: { bold?: boolean; italics?: boolean; size?: number; color?: string },
): TextRun {
  return new TextRun({
    text,
    font: WORD_FONT,
    bold: opts?.bold ?? false,
    italics: opts?.italics ?? false,
    size: opts?.size ?? 22,
    color: opts?.color ?? WORD_COLOR_TEXT,
  });
}

export function buildCompanyInfoTable(input: ResultsReportInput): Table {
  const netEmissions = Math.max(
    0,
    input.summary.totalEmissions - input.summary.greenAbsorption,
  );
  const rowsData: Array<[string, string]> = [
    ["Tên công ty / cơ sở", input.company.name || "—"],
  ];
  if (input.company.taxCode) rowsData.push(["Mã số thuế", input.company.taxCode]);
  if (input.company.phoneNumber) {
    rowsData.push(["Số điện thoại", input.company.phoneNumber]);
  }
  if (input.company.email) rowsData.push(["Địa chỉ email", input.company.email]);
  rowsData.push(
    ["Địa chỉ công ty", input.company.address || "—"],
    ["Lĩnh vực hoạt động", input.company.businessField || "—"],
    ["Thời điểm bắt đầu báo cáo", formatReportVnDate(input.minStartDate)],
    ["Thời điểm kết thúc báo cáo", formatReportVnDate(input.maxEndDate)],
    [
      "Tổng lượng phát thải",
      `${formatReportVnNumber(input.summary.totalEmissions, 2)} tấn CO₂e`,
    ],
    [
      "Lượng hấp thụ từ cây xanh",
      `${formatReportVnNumber(input.summary.greenAbsorption, 2)} tấn CO₂e`,
    ],
    [
      "Phát thải ròng (Net Emission)",
      `${formatReportVnNumber(netEmissions, 2)} tấn CO₂e`,
    ],
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: rowsData.map(
      ([label, val]) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 44, type: WidthType.PERCENTAGE },
              borders: WORD_THIN_BORDER,
              margins: WORD_CELL_MARGINS,
              shading: { type: ShadingType.CLEAR, fill: WORD_COLOR_SLATE_SOFT },
              verticalAlign: VerticalAlign.CENTER,
              children: [new Paragraph({ children: [makeWordText(label, { bold: true })] })],
            }),
            new TableCell({
              width: { size: 56, type: WidthType.PERCENTAGE },
              borders: WORD_THIN_BORDER,
              margins: WORD_CELL_MARGINS,
              verticalAlign: VerticalAlign.CENTER,
              children: [new Paragraph({ children: [makeWordText(val)] })],
            }),
          ],
        }),
    ),
  });
}

export function buildResultsSummaryTable(input: ResultsReportInput): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      { label: "Phạm vi", width: 22, align: AlignmentType.CENTER },
      { label: "Nguồn phát thải", width: 42, align: AlignmentType.LEFT },
      { label: "Lượng phát thải (tấn CO₂e)", width: 24, align: AlignmentType.RIGHT },
      { label: "%", width: 12, align: AlignmentType.RIGHT },
    ].map(
      (col) =>
        new TableCell({
          width: { size: col.width, type: WidthType.PERCENTAGE },
          borders: WORD_THIN_BORDER,
          margins: WORD_CELL_MARGINS,
          shading: { type: ShadingType.CLEAR, fill: WORD_COLOR_EMERALD },
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: col.align,
              children: [
                makeWordText(col.label, { bold: true, color: "FFFFFF", size: 21 }),
              ],
            }),
          ],
        }),
    ),
  });

  const bodyRows: TableRow[] = [];
  for (const group of input.summary.groups) {
    group.items.forEach((item, idx) => {
      const pctText =
        input.summary.totalEmissions > 0
          ? `${formatReportVnNumber(item.percentage, 2)}%`
          : "0,00%";

      bodyRows.push(
        new TableRow({
          children: [
            new TableCell({
              width: { size: 22, type: WidthType.PERCENTAGE },
              borders: WORD_THIN_BORDER,
              margins: WORD_CELL_MARGINS,
              verticalAlign: VerticalAlign.CENTER,
              verticalMerge:
                idx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    idx === 0
                      ? makeWordText(group.parentScopeName, { bold: true })
                      : makeWordText(""),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 42, type: WidthType.PERCENTAGE },
              borders: WORD_THIN_BORDER,
              margins: WORD_CELL_MARGINS,
              verticalAlign: VerticalAlign.CENTER,
              children: [new Paragraph({ children: [makeWordText(item.activityName)] })],
            }),
            new TableCell({
              width: { size: 24, type: WidthType.PERCENTAGE },
              borders: WORD_THIN_BORDER,
              margins: WORD_CELL_MARGINS,
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [makeWordText(formatReportVnNumber(item.totalTco2e, 2))],
                }),
              ],
            }),
            new TableCell({
              width: { size: 12, type: WidthType.PERCENTAGE },
              borders: WORD_THIN_BORDER,
              margins: WORD_CELL_MARGINS,
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [makeWordText(pctText)],
                }),
              ],
            }),
          ],
        }),
      );
    });
  }

  if (bodyRows.length === 0) {
    bodyRows.push(
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 4,
            borders: WORD_THIN_BORDER,
            margins: WORD_CELL_MARGINS,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  makeWordText(
                    "Chưa có dữ liệu phát thải ở trạng thái Hoàn thiện.",
                    { italics: true, color: WORD_COLOR_MUTED },
                  ),
                ],
              }),
            ],
          }),
        ],
      }),
    );
  }

  const netEmissions = Math.max(
    0,
    input.summary.totalEmissions - input.summary.greenAbsorption,
  );

  const makeSummaryRow = (
    label: string,
    val: string,
    pct: string,
    fillHex: string,
  ) =>
    new TableRow({
      children: [
        new TableCell({
          columnSpan: 2,
          borders: WORD_THIN_BORDER,
          margins: WORD_CELL_MARGINS,
          shading: { type: ShadingType.CLEAR, fill: fillHex },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({ children: [makeWordText(label, { bold: true })] })],
        }),
        new TableCell({
          borders: WORD_THIN_BORDER,
          margins: WORD_CELL_MARGINS,
          shading: { type: ShadingType.CLEAR, fill: fillHex },
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [makeWordText(val, { bold: true })],
            }),
          ],
        }),
        new TableCell({
          borders: WORD_THIN_BORDER,
          margins: WORD_CELL_MARGINS,
          shading: { type: ShadingType.CLEAR, fill: fillHex },
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [makeWordText(pct, { bold: true })],
            }),
          ],
        }),
      ],
    });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      headerRow,
      ...bodyRows,
      makeSummaryRow(
        "TỔNG LƯỢNG PHÁT THẢI",
        formatReportVnNumber(input.summary.totalEmissions, 2),
        input.summary.totalEmissions > 0 ? "100%" : "0%",
        WORD_COLOR_EMERALD_SOFT,
      ),
      makeSummaryRow(
        "HẤP THỤ TỪ CÂY XANH",
        formatReportVnNumber(input.summary.greenAbsorption, 2),
        "tấn CO₂e",
        WORD_COLOR_SLATE_SOFT,
      ),
      makeSummaryRow(
        "PHÁT THẢI RÒNG (NET EMISSION)",
        formatReportVnNumber(netEmissions, 2),
        "tấn CO₂e",
        "FFFFFF",
      ),
    ],
  });
}
