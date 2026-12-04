import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import {
  formatReportVnDate,
  formatReportVnNumber,
  type ResultsReportInput,
} from "./types";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_X = 44;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2;
const BORDER_COLOR = rgb(0.27, 0.27, 0.27);
const TEXT_COLOR = rgb(0.1, 0.1, 0.1);
const HEADER_BG = rgb(0.95, 0.96, 0.97);
const GREEN_BG = rgb(0.157, 0.655, 0.271);
const WHITE = rgb(1, 1, 1);

let cachedFonts: {
  regular: Uint8Array;
  bold: Uint8Array;
  italic: Uint8Array;
} | null = null;

async function loadFonts() {
  if (cachedFonts) return cachedFonts;
  const fontsDir = path.join(process.cwd(), "src", "assets", "fonts");
  const [regular, bold, italic] = await Promise.all([
    readFile(path.join(fontsDir, "DejaVuSans.ttf")),
    readFile(path.join(fontsDir, "DejaVuSans-Bold.ttf")),
    readFile(path.join(fontsDir, "DejaVuSans-Oblique.ttf")),
  ]);
  cachedFonts = { regular, bold, italic };
  return cachedFonts;
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): string[] {
  const paragraphs = text.replace(/\r/g, "").split("\n");
  const lines: string[] = [];
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(next, fontSize) <= maxWidth) {
        current = next;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [""];
}

function drawCell(params: {
  page: PDFPage;
  x: number;
  yTop: number;
  width: number;
  height: number;
  text: string;
  font: PDFFont;
  fontSize?: number;
  align?: "left" | "center" | "right";
  bgColor?: ReturnType<typeof rgb>;
  textColor?: ReturnType<typeof rgb>;
  paddingX?: number;
}) {
  const {
    page,
    x,
    yTop,
    width,
    height,
    text,
    font,
    fontSize = 9.5,
    align = "left",
    bgColor,
    textColor = TEXT_COLOR,
    paddingX = 7,
  } = params;

  const yBottom = yTop - height;
  if (bgColor) {
    page.drawRectangle({
      x,
      y: yBottom,
      width,
      height,
      color: bgColor,
    });
  }
  page.drawRectangle({
    x,
    y: yBottom,
    width,
    height,
    borderColor: BORDER_COLOR,
    borderWidth: 0.7,
  });

  const lines = wrapText(text, font, fontSize, Math.max(20, width - paddingX * 2));
  const lineHeight = fontSize * 1.35;
  const totalTextHeight = lines.length * lineHeight;
  let lineY = yTop - (height - totalTextHeight) / 2 - fontSize;

  for (const line of lines) {
    const tw = font.widthOfTextAtSize(line, fontSize);
    let drawX = x + paddingX;
    if (align === "center") drawX = x + (width - tw) / 2;
    else if (align === "right") drawX = x + width - paddingX - tw;
    page.drawText(line, {
      x: drawX,
      y: lineY,
      size: fontSize,
      font,
      color: textColor,
    });
    lineY -= lineHeight;
  }
}

function drawReportHeader(page: PDFPage, boldFont: PDFFont): number {
  const yTop = A4_HEIGHT - 42;
  const headerH = 44;
  drawCell({
    page,
    x: MARGIN_X,
    yTop,
    width: CONTENT_WIDTH,
    height: headerH,
    text: "BÁO CÁO KẾT QUẢ KIỂM KÊ PHÁT THẢI KHÍ NHÀ KÍNH",
    font: boldFont,
    fontSize: 12.5,
    align: "center",
    bgColor: HEADER_BG,
  });
  return yTop - headerH - 16;
}

function drawFooterNote(
  page: PDFPage,
  italicFont: PDFFont,
  footerNote: string,
) {
  const lines = wrapText(footerNote, italicFont, 8.5, CONTENT_WIDTH);
  let y = 38 + (lines.length - 1) * 11;
  for (const line of lines) {
    page.drawText(line, {
      x: MARGIN_X,
      y,
      size: 8.5,
      font: italicFont,
      color: TEXT_COLOR,
    });
    y -= 11;
  }
}

export async function buildResultsPdfBuffer(
  input: ResultsReportInput,
): Promise<Uint8Array> {
  const fontBytes = await loadFonts();
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const regularFont = await pdfDoc.embedFont(fontBytes.regular, { subset: true });
  const boldFont = await pdfDoc.embedFont(fontBytes.bold, { subset: true });
  const italicFont = await pdfDoc.embedFont(fontBytes.italic, { subset: true });

  // ============ TRANG 1: Căn cứ pháp lý, thông tin cơ sở & chữ ký ============
  const page1 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  let y = drawReportHeader(page1, boldFont);

  const legalLines = wrapText(input.legalDescription, regularFont, 9.5, CONTENT_WIDTH);
  for (const line of legalLines) {
    if (line === "") {
      y -= 6;
      continue;
    }
    page1.drawText(line, {
      x: MARGIN_X,
      y,
      size: 9.5,
      font: regularFont,
      color: TEXT_COLOR,
    });
    y -= 14;
  }

  y -= 10;
  page1.drawText("Thông tin về cơ sở thực hiện kiểm kê:", {
    x: MARGIN_X,
    y,
    size: 10,
    font: boldFont,
    color: TEXT_COLOR,
  });
  y -= 14;

  const totalCombined =
    input.summary.totalEmissions + input.summary.greenAbsorption;
  const metaRows: Array<[string, string]> = [
    ["Tên công ty", input.company.name || ""],
    ...(input.company.taxCode
      ? [["Mã số thuế", input.company.taxCode] as [string, string]]
      : []),
    ...(input.company.phoneNumber
      ? [["Số điện thoại", input.company.phoneNumber] as [string, string]]
      : []),
    ...(input.company.email
      ? [["Địa chỉ email", input.company.email] as [string, string]]
      : []),
    ["Địa chỉ Công ty", input.company.address || ""],
    ["Lĩnh vực hoạt động", input.company.businessField || ""],
    [
      "Thời điểm bắt đầu báo cáo",
      input.minStartDate ? formatReportVnDate(input.minStartDate) : "",
    ],
    [
      "Thời điểm kết thúc báo cáo",
      input.maxEndDate ? formatReportVnDate(input.maxEndDate) : "",
    ],
    ["Sản lượng", formatReportVnNumber(totalCombined, 2)],
  ];

  const col1W = CONTENT_WIDTH * 0.45;
  const col2W = CONTENT_WIDTH - col1W;

  for (const [label, value] of metaRows) {
    const valLines = wrapText(value, regularFont, 9.5, col2W - 14);
    const rowH = Math.max(24, valLines.length * 13 + 10);
    drawCell({
      page: page1,
      x: MARGIN_X,
      yTop: y,
      width: col1W,
      height: rowH,
      text: label,
      font: boldFont,
      align: "left",
    });
    drawCell({
      page: page1,
      x: MARGIN_X + col1W,
      yTop: y,
      width: col2W,
      height: rowH,
      text: value,
      font: regularFont,
      align: "left",
    });
    y -= rowH;
  }

  // Khung chữ ký Đại diện cơ sở xác nhận (góc trái như results_pdf.blade.php)
  y -= 32;
  const sigBoxW = CONTENT_WIDTH * 0.5;
  const sigLabel = "ĐẠI DIỆN CƠ SỞ XÁC NHẬN";
  const sigLabelW = boldFont.widthOfTextAtSize(sigLabel, 10);
  page1.drawText(sigLabel, {
    x: MARGIN_X + (sigBoxW - sigLabelW) / 2,
    y,
    size: 10,
    font: boldFont,
    color: TEXT_COLOR,
  });

  const companyUpper = (input.company.name || "").toUpperCase();
  const companyLines = wrapText(companyUpper, boldFont, 9.5, sigBoxW - 12);
  let sigNameY = y - 92;
  for (const line of companyLines) {
    const lw = boldFont.widthOfTextAtSize(line, 9.5);
    page1.drawText(line, {
      x: MARGIN_X + (sigBoxW - lw) / 2,
      y: sigNameY,
      size: 9.5,
      font: boldFont,
      color: TEXT_COLOR,
    });
    sigNameY -= 13;
  }

  drawFooterNote(page1, italicFont, input.footerNote);

  // ============ TRANG 2: Bảng thống kê kết quả phát thải khí nhà kính ============
  const page2 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  let y2 = drawReportHeader(page2, boldFont);

  page2.drawText(
    "Bảng 2: Bảng thống kê kết quả tính toán phát thải khí nhà kính",
    {
      x: MARGIN_X,
      y: y2,
      size: 10,
      font: boldFont,
      color: TEXT_COLOR,
    },
  );
  y2 -= 16;

  const wScope = CONTENT_WIDTH * 0.22;
  const wSource = CONTENT_WIDTH * 0.43;
  const wEmission = CONTENT_WIDTH * 0.21;
  const wShare = CONTENT_WIDTH - wScope - wSource - wEmission;
  const headerH = 26;

  const headerCols: Array<[number, number, string]> = [
    [MARGIN_X, wScope, "Phạm vi"],
    [MARGIN_X + wScope, wSource, "Nguồn phát thải"],
    [MARGIN_X + wScope + wSource, wEmission, "Lượng phát thải"],
    [MARGIN_X + wScope + wSource + wEmission, wShare, "%"],
  ];
  for (const [cx, cw, label] of headerCols) {
    drawCell({
      page: page2, x: cx, yTop: y2, width: cw, height: headerH,
      text: label, font: boldFont, align: "center", bgColor: HEADER_BG,
    });
  }
  y2 -= headerH;

  let currentPage = page2;
  const ensureSpace = (needed: number) => {
    if (y2 - needed < 66) {
      drawFooterNote(currentPage, italicFont, input.footerNote);
      currentPage = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
      y2 = drawReportHeader(currentPage, boldFont);
    }
  };

  for (const group of input.summary.groups) {
    if (group.items.length === 0) continue;
    const rowHeights = group.items.map((act) => {
      const lines = wrapText(act.activityName, regularFont, 9.5, wSource - 14);
      return Math.max(24, lines.length * 13 + 10);
    });
    const groupHeight = rowHeights.reduce((sum, h) => sum + h, 0);
    ensureSpace(groupHeight);

    drawCell({
      page: currentPage,
      x: MARGIN_X,
      yTop: y2,
      width: wScope,
      height: groupHeight,
      text: group.parentScopeName,
      font: boldFont,
      align: "center",
    });

    for (let i = 0; i < group.items.length; i++) {
      const act = group.items[i]!;
      const rh = rowHeights[i]!;
      const shareText =
        input.summary.totalEmissions > 0
          ? `${formatReportVnNumber(act.percentage, 2)}%`
          : "0,00%";

      drawCell({
        page: currentPage,
        x: MARGIN_X + wScope,
        yTop: y2,
        width: wSource,
        height: rh,
        text: act.activityName,
        font: regularFont,
        align: "left",
      });
      drawCell({
        page: currentPage,
        x: MARGIN_X + wScope + wSource,
        yTop: y2,
        width: wEmission,
        height: rh,
        text: formatReportVnNumber(act.totalTco2e, 2),
        font: regularFont,
        align: "left",
      });
      drawCell({
        page: currentPage,
        x: MARGIN_X + wScope + wSource + wEmission,
        yTop: y2,
        width: wShare,
        height: rh,
        text: shareText,
        font: regularFont,
        align: "left",
      });
      y2 -= rh;
    }
  }

  ensureSpace(56);
  const summaryH = 26;
  drawCell({
    page: currentPage,
    x: MARGIN_X,
    yTop: y2,
    width: wScope + wSource,
    height: summaryH,
    text: "TỔNG LƯỢNG PHÁT THẢI",
    font: boldFont,
    align: "left",
  });
  drawCell({
    page: currentPage,
    x: MARGIN_X + wScope + wSource,
    yTop: y2,
    width: wEmission,
    height: summaryH,
    text: formatReportVnNumber(input.summary.totalEmissions, 2),
    font: boldFont,
    align: "left",
  });
  drawCell({
    page: currentPage,
    x: MARGIN_X + wScope + wSource + wEmission,
    yTop: y2,
    width: wShare,
    height: summaryH,
    text: "100%",
    font: boldFont,
    align: "left",
  });
  y2 -= summaryH;

  drawCell({
    page: currentPage,
    x: MARGIN_X,
    yTop: y2,
    width: wScope + wSource,
    height: summaryH,
    text: "HẤP THỤ TỪ CÂY XANH",
    font: boldFont,
    align: "left",
    bgColor: GREEN_BG,
    textColor: WHITE,
  });
  drawCell({
    page: currentPage,
    x: MARGIN_X + wScope + wSource,
    yTop: y2,
    width: wEmission,
    height: summaryH,
    text: formatReportVnNumber(input.summary.greenAbsorption, 2),
    font: boldFont,
    align: "left",
    bgColor: GREEN_BG,
    textColor: WHITE,
  });
  drawCell({
    page: currentPage,
    x: MARGIN_X + wScope + wSource + wEmission,
    yTop: y2,
    width: wShare,
    height: summaryH,
    text: "",
    font: boldFont,
    align: "left",
    bgColor: GREEN_BG,
    textColor: WHITE,
  });

  drawFooterNote(currentPage, italicFont, input.footerNote);

  return pdfDoc.save();
}
