import "server-only";
import fs from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  rgb,
  type PDFDocument,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from "pdf-lib";
import { resolvePublicAssetUrl } from "@/lib/format";

export const A4_WIDTH = 595.28;
export const A4_HEIGHT = 841.89;
export const MARGIN_X = 40;
export const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2;
export const BORDER_COLOR = rgb(0.267, 0.267, 0.267); // #444 matching results_pdf.blade.php
export const TEXT_COLOR = rgb(0, 0, 0);

let cachedFonts: {
  regular: Uint8Array;
  bold: Uint8Array;
  italic: Uint8Array;
} | null = null;

export async function loadPdfFonts() {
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

export async function embedCompanyLogo(
  pdfDoc: PDFDocument,
  logoUrl: string | null | undefined,
): Promise<PDFImage | null> {
  if (!logoUrl) return null;
  const resolved = resolvePublicAssetUrl(logoUrl);
  if (!resolved.startsWith("/")) return null;
  const fullPath = path.join(process.cwd(), "public", resolved.slice(1));
  if (!fs.existsSync(fullPath)) return null;

  try {
    const bytes = await readFile(fullPath);
    const isPng =
      bytes.length >= 4 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47;
    const isJpeg = bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8;
    if (isPng) return await pdfDoc.embedPng(bytes);
    if (isJpeg) return await pdfDoc.embedJpg(bytes);
  } catch {
    return null;
  }
  return null;
}

export function wrapPdfText(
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

export function drawPdfCell(params: {
  page: PDFPage;
  x: number;
  yTop: number;
  width: number;
  height: number;
  text: string;
  font: PDFFont;
  fontSize?: number;
  align?: "left" | "center" | "right";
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
    fontSize = 9,
    align = "left",
    paddingX = 7,
  } = params;

  const yBottom = yTop - height;
  page.drawRectangle({
    x,
    y: yBottom,
    width,
    height,
    borderColor: BORDER_COLOR,
    borderWidth: 0.75,
  });

  if (!text) return;

  const lines = wrapPdfText(text, font, fontSize, Math.max(20, width - paddingX * 2));
  const lineHeight = fontSize * 1.4;
  const totalTextHeight = lines.length * lineHeight;
  let lineY = yTop - (height - totalTextHeight) / 2 - fontSize * 0.9;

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
      color: TEXT_COLOR,
    });
    lineY -= lineHeight;
  }
}

/**
 * Exact 2-column bordered white header table matching results_pdf.blade.php:
 * - Left cell (~28%): centered company logo (height ~45pt / 60px CSS) if present
 * - Right cell (~72%): regular-weight uppercase title (10.5pt / 14px CSS) centered
 */
export function drawPdfReportHeader(
  page: PDFPage,
  regularFont: PDFFont,
  logoImage: PDFImage | null,
): number {
  const yTop = A4_HEIGHT - 40;
  const headerH = 60;
  const leftW = CONTENT_WIDTH * 0.28;
  const rightW = CONTENT_WIDTH - leftW;

  page.drawRectangle({
    x: MARGIN_X,
    y: yTop - headerH,
    width: leftW,
    height: headerH,
    borderColor: BORDER_COLOR,
    borderWidth: 0.75,
  });

  if (logoImage) {
    const maxH = 45;
    const maxW = leftW - 16;
    const scale = Math.min(maxH / logoImage.height, maxW / logoImage.width);
    const drawW = logoImage.width * scale;
    const drawH = logoImage.height * scale;
    page.drawImage(logoImage, {
      x: MARGIN_X + (leftW - drawW) / 2,
      y: yTop - headerH + (headerH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  drawPdfCell({
    page,
    x: MARGIN_X + leftW,
    yTop,
    width: rightW,
    height: headerH,
    text: "BÁO CÁO KẾT QUẢ KIỂM KÊ PHÁT THẢI KHÍ NHÀ KÍNH",
    font: regularFont,
    fontSize: 10.5,
    align: "center",
    paddingX: 10,
  });

  return yTop - headerH - 18;
}

export function drawPdfFooterNote(
  page: PDFPage,
  italicFont: PDFFont,
  footerNote: string,
) {
  const lines = wrapPdfText(footerNote, italicFont, 8.25, CONTENT_WIDTH);
  let y = 40 + (lines.length - 1) * 11;
  for (const line of lines) {
    page.drawText(line, {
      x: MARGIN_X,
      y,
      size: 8.25,
      font: italicFont,
      color: TEXT_COLOR,
    });
    y -= 11;
  }
}
