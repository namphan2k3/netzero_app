import "server-only";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument } from "pdf-lib";
import {
  A4_HEIGHT,
  A4_WIDTH,
  CONTENT_WIDTH,
  drawPdfCell,
  drawPdfFooterNote,
  drawPdfReportHeader,
  embedCompanyLogo,
  loadPdfFonts,
  MARGIN_X,
  TEXT_COLOR,
  wrapPdfText,
} from "./results-pdf-helpers";
import {
  formatReportVnDate,
  formatReportVnNumber,
  type ResultsReportInput,
} from "./types";

export async function buildResultsPdfBuffer(
  input: ResultsReportInput,
): Promise<Uint8Array> {
  const fontBytes = await loadPdfFonts();
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const [regularFont, boldFont, italicFont, logoImage] = await Promise.all([
    pdfDoc.embedFont(fontBytes.regular, { subset: true }),
    pdfDoc.embedFont(fontBytes.bold, { subset: true }),
    pdfDoc.embedFont(fontBytes.italic, { subset: true }),
    embedCompanyLogo(pdfDoc, input.company.logoUrl),
  ]);

  // ============ TRANG 1: Căn cứ pháp lý, thông tin cơ sở & chữ ký ============
  const page1 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  let y = drawPdfReportHeader(page1, regularFont, logoImage);

  const legalLines = wrapPdfText(input.legalDescription, regularFont, 9, CONTENT_WIDTH);
  for (const line of legalLines) {
    if (line === "") {
      y -= 6;
      continue;
    }
    page1.drawText(line, {
      x: MARGIN_X,
      y,
      size: 9,
      font: regularFont,
      color: TEXT_COLOR,
    });
    y -= 13.5;
  }

  y -= 10;
  page1.drawText("Thông tin về cơ sở thực hiện kiểm kê:", {
    x: MARGIN_X,
    y,
    size: 9,
    font: regularFont,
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

  // Exact 50% / 50% columns matching results_pdf.blade.php
  const col1W = CONTENT_WIDTH * 0.5;
  const col2W = CONTENT_WIDTH - col1W;

  for (const [label, value] of metaRows) {
    const valLines = wrapPdfText(value, regularFont, 9, col2W - 14);
    const rowH = Math.max(24, valLines.length * 13 + 10);
    drawPdfCell({
      page: page1,
      x: MARGIN_X,
      yTop: y,
      width: col1W,
      height: rowH,
      text: label,
      font: boldFont,
      align: "left",
    });
    drawPdfCell({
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

  // Khung chữ ký Đại diện cơ sở xác nhận (cột trái 50% giống results_pdf.blade.php)
  y -= 36;
  const sigBoxW = CONTENT_WIDTH * 0.5;
  const sigLabel = "ĐẠI DIỆN CƠ SỞ XÁC NHẬN";
  const sigLabelW = boldFont.widthOfTextAtSize(sigLabel, 9.5);
  page1.drawText(sigLabel, {
    x: MARGIN_X + (sigBoxW - sigLabelW) / 2,
    y,
    size: 9.5,
    font: boldFont,
    color: TEXT_COLOR,
  });

  const companyUpper = (input.company.name || "").toUpperCase();
  const companyLines = wrapPdfText(companyUpper, boldFont, 9, sigBoxW - 12);
  let sigNameY = y - 102;
  for (const line of companyLines) {
    const lw = boldFont.widthOfTextAtSize(line, 9);
    page1.drawText(line, {
      x: MARGIN_X + (sigBoxW - lw) / 2,
      y: sigNameY,
      size: 9,
      font: boldFont,
      color: TEXT_COLOR,
    });
    sigNameY -= 13;
  }

  drawPdfFooterNote(page1, italicFont, input.footerNote);

  // ============ TRANG 2: Bảng thống kê kết quả phát thải khí nhà kính ============
  const page2 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  let y2 = drawPdfReportHeader(page2, regularFont, logoImage);

  page2.drawText(
    "Bảng 2: Bảng thống kê kết quả tính toán phát thải khí nhà kính",
    {
      x: MARGIN_X,
      y: y2,
      size: 9,
      font: regularFont,
      color: TEXT_COLOR,
    },
  );
  y2 -= 14;

  const wScope = CONTENT_WIDTH * 0.22;
  const wSource = CONTENT_WIDTH * 0.43;
  const wEmission = CONTENT_WIDTH * 0.21;
  const wShare = CONTENT_WIDTH - wScope - wSource - wEmission;
  const headerH = 26;

  // White background thead (no gray fill) matching results_pdf.blade.php
  const headerCols: Array<[number, number, string]> = [
    [MARGIN_X, wScope, "Phạm vi"],
    [MARGIN_X + wScope, wSource, "Nguồn phát thải"],
    [MARGIN_X + wScope + wSource, wEmission, "Lượng phát thải"],
    [MARGIN_X + wScope + wSource + wEmission, wShare, "%"],
  ];
  for (const [cx, cw, label] of headerCols) {
    drawPdfCell({
      page: page2,
      x: cx,
      yTop: y2,
      width: cw,
      height: headerH,
      text: label,
      font: boldFont,
      align: "center",
    });
  }
  y2 -= headerH;

  let currentPage = page2;
  const ensureSpace = (needed: number) => {
    if (y2 - needed < 66) {
      drawPdfFooterNote(currentPage, italicFont, input.footerNote);
      currentPage = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
      y2 = drawPdfReportHeader(currentPage, regularFont, logoImage);
    }
  };

  for (const group of input.summary.groups) {
    if (group.items.length === 0) continue;
    const rowHeights = group.items.map((act) => {
      const lines = wrapPdfText(act.activityName, regularFont, 9, wSource - 14);
      return Math.max(24, lines.length * 13 + 10);
    });
    const groupHeight = rowHeights.reduce((sum, h) => sum + h, 0);
    ensureSpace(groupHeight);

    drawPdfCell({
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
          : "0.0%";

      drawPdfCell({
        page: currentPage,
        x: MARGIN_X + wScope,
        yTop: y2,
        width: wSource,
        height: rh,
        text: act.activityName,
        font: regularFont,
        align: "left",
      });
      drawPdfCell({
        page: currentPage,
        x: MARGIN_X + wScope + wSource,
        yTop: y2,
        width: wEmission,
        height: rh,
        text: formatReportVnNumber(act.totalTco2e, 2),
        font: regularFont,
        align: "left",
      });
      drawPdfCell({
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
  drawPdfCell({
    page: currentPage,
    x: MARGIN_X,
    yTop: y2,
    width: wScope + wSource,
    height: summaryH,
    text: "TỔNG LƯỢNG PHÁT THẢI",
    font: boldFont,
    align: "left",
  });
  drawPdfCell({
    page: currentPage,
    x: MARGIN_X + wScope + wSource,
    yTop: y2,
    width: wEmission,
    height: summaryH,
    text: formatReportVnNumber(input.summary.totalEmissions, 2),
    font: boldFont,
    align: "left",
  });
  drawPdfCell({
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

  // Row: HẤP THỤ TỪ CÂY XANH (plain white background & regular black text matching results_pdf.blade.php:300-304)
  drawPdfCell({
    page: currentPage,
    x: MARGIN_X,
    yTop: y2,
    width: wScope + wSource,
    height: summaryH,
    text: "HẤP THỤ TỪ CÂY XANH",
    font: regularFont,
    align: "left",
  });
  drawPdfCell({
    page: currentPage,
    x: MARGIN_X + wScope + wSource,
    yTop: y2,
    width: wEmission,
    height: summaryH,
    text: formatReportVnNumber(input.summary.greenAbsorption, 2),
    font: regularFont,
    align: "left",
  });
  drawPdfCell({
    page: currentPage,
    x: MARGIN_X + wScope + wSource + wEmission,
    yTop: y2,
    width: wShare,
    height: summaryH,
    text: "",
    font: regularFont,
    align: "left",
  });

  drawPdfFooterNote(currentPage, italicFont, input.footerNote);

  return pdfDoc.save();
}
