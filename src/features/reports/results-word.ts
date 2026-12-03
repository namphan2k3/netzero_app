import fs from "node:fs";
import path from "node:path";
import {
  AlignmentType,
  Document,
  Footer,
  ImageRun,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import {
  buildCompanyInfoTable,
  buildResultsSummaryTable,
  makeWordText,
  WORD_CELL_MARGINS,
  WORD_COLOR_EMERALD,
  WORD_COLOR_MUTED,
  WORD_FONT,
  WORD_NO_BORDER,
  WORD_THIN_BORDER,
} from "./results-word-tables";
import type { ResultsReportInput } from "./types";

function loadDefaultLogoBuffer(): Buffer | null {
  try {
    const logoPath = path.join(
      process.cwd(),
      "public",
      "images",
      "logo-app-green.png",
    );
    if (fs.existsSync(logoPath)) {
      return fs.readFileSync(logoPath);
    }
  } catch {
    return null;
  }
  return null;
}

function buildPageHeaderTable(
  logoBuf: Buffer | null,
  year: number | null,
): Table {
  const titleText = year
    ? `BÁO CÁO KẾT QUẢ KIỂM KÊ PHÁT THẢI KHÍ NHÀ KÍNH (${year})`
    : "BÁO CÁO KẾT QUẢ KIỂM KÊ PHÁT THẢI KHÍ NHÀ KÍNH";

  const logoChildren = logoBuf
    ? [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              type: "png",
              data: logoBuf,
              transformation: { width: 120, height: 38 },
            }),
          ],
        }),
      ]
    : [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            makeWordText("CIC NETZERO 2050", {
              bold: true,
              color: WORD_COLOR_EMERALD,
              size: 22,
            }),
          ],
        }),
      ];

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 28, type: WidthType.PERCENTAGE },
            borders: WORD_THIN_BORDER,
            margins: WORD_CELL_MARGINS,
            verticalAlign: VerticalAlign.CENTER,
            children: logoChildren,
          }),
          new TableCell({
            width: { size: 72, type: WidthType.PERCENTAGE },
            borders: WORD_THIN_BORDER,
            margins: WORD_CELL_MARGINS,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  makeWordText(titleText, {
                    bold: true,
                    size: 26,
                    color: WORD_COLOR_EMERALD,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function buildSignatureBlock(companyName: string): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: WORD_NO_BORDER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 320, after: 80 },
                children: [makeWordText("ĐẠI DIỆN CƠ SỞ XÁC NHẬN", { bold: true })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 900 },
                children: [
                  makeWordText("(Ký, ghi rõ họ tên và đóng dấu)", {
                    italics: true,
                    size: 19,
                    color: WORD_COLOR_MUTED,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  makeWordText((companyName || "").toUpperCase(), { bold: true }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: WORD_NO_BORDER,
            children: [new Paragraph({ children: [] })],
          }),
        ],
      }),
    ],
  });
}

export async function buildResultsWordBuffer(
  input: ResultsReportInput,
): Promise<Uint8Array> {
  const logoBuf = loadDefaultLogoBuffer();
  const legalParagraphs = input.legalDescription
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map(
      (line) =>
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { before: 120, after: 100, line: 300 },
          children: [makeWordText(line, { size: 21 })],
        }),
    );

  const doc = new Document({
    creator: "CIC NetZero 2050",
    title: "Báo cáo kết quả kiểm kê phát thải khí nhà kính",
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4 Portrait (twips)
            margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.LEFT,
                children: [
                  makeWordText(input.footerNote, {
                    italics: true,
                    size: 18,
                    color: WORD_COLOR_MUTED,
                  }),
                  makeWordText("   |   Trang ", {
                    italics: true,
                    size: 18,
                    color: WORD_COLOR_MUTED,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: WORD_FONT,
                    italics: true,
                    size: 18,
                    color: WORD_COLOR_MUTED,
                  }),
                  makeWordText(" / ", {
                    italics: true,
                    size: 18,
                    color: WORD_COLOR_MUTED,
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: WORD_FONT,
                    italics: true,
                    size: 18,
                    color: WORD_COLOR_MUTED,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          buildPageHeaderTable(logoBuf, input.year),
          new Paragraph({ spacing: { before: 120 }, children: [] }),
          ...legalParagraphs,
          new Paragraph({
            spacing: { before: 180, after: 120 },
            children: [
              makeWordText(
                "Bảng 1: Thông tin về cơ sở thực hiện kiểm kê khí nhà kính",
                { bold: true, size: 22 },
              ),
            ],
          }),
          buildCompanyInfoTable(input),
          buildSignatureBlock(input.company.name),
          new Paragraph({ children: [new PageBreak()] }),
          buildPageHeaderTable(logoBuf, input.year),
          new Paragraph({
            spacing: { before: 220, after: 140 },
            children: [
              makeWordText(
                "Bảng 2: Bảng thống kê kết quả tính toán phát thải khí nhà kính",
                { bold: true, size: 22 },
              ),
            ],
          }),
          buildResultsSummaryTable(input),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return new Uint8Array(buffer);
}
