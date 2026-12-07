/**
 * Hằng số & bộ lọc HTML an toàn cho trình soạn thảo RichTextBox chuẩn CKEditor Full.
 */

export const FONT_FAMILIES = [
  { label: "Font mặc định", value: "" },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Times New Roman", value: "'Times New Roman', Times, serif" },
  { label: "Tahoma", value: "Tahoma, Geneva, sans-serif" },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Roboto / Inter", value: "Inter, Roboto, sans-serif" },
  { label: "Courier New", value: "'Courier New', Courier, monospace" },
] as const;

export const FONT_SIZES = [
  { label: "Cỡ chữ", value: "" },
  { label: "10px", value: "10px" },
  { label: "12px", value: "12px" },
  { label: "14px", value: "14px" },
  { label: "16px", value: "16px" },
  { label: "18px", value: "18px" },
  { label: "20px", value: "20px" },
  { label: "24px", value: "24px" },
  { label: "28px", value: "28px" },
  { label: "36px", value: "36px" },
  { label: "48px", value: "48px" },
] as const;

export const BLOCK_FORMATS = [
  { label: "Đoạn văn (Normal)", value: "P" },
  { label: "Tiêu đề 1 (H1)", value: "H1" },
  { label: "Tiêu đề 2 (H2)", value: "H2" },
  { label: "Tiêu đề 3 (H3)", value: "H3" },
  { label: "Tiêu đề 4 (H4)", value: "H4" },
  { label: "Tiêu đề 5 (H5)", value: "H5" },
  { label: "Tiêu đề 6 (H6)", value: "H6" },
  { label: "Định dạng sẵn (Pre)", value: "PRE" },
] as const;

export const TEXT_COLOR_SWATCHES = [
  { name: "Đen", hex: "#000000", swatchCls: "bg-black" },
  { name: "Xám đậm", hex: "#334155", swatchCls: "bg-slate-700" },
  { name: "Xám", hex: "#64748b", swatchCls: "bg-slate-500" },
  { name: "Trắng", hex: "#ffffff", swatchCls: "bg-white border border-slate-300" },
  { name: "Đỏ", hex: "#dc2626", swatchCls: "bg-red-600" },
  { name: "Cam", hex: "#ea580c", swatchCls: "bg-orange-600" },
  { name: "Vàng đậm", hex: "#ca8a04", swatchCls: "bg-yellow-600" },
  { name: "Xanh lá CIC", hex: "#5cb246", swatchCls: "bg-admin-green" },
  { name: "Xanh ngọc", hex: "#059669", swatchCls: "bg-emerald-600" },
  { name: "Xanh dương", hex: "#0284c7", swatchCls: "bg-sky-600" },
  { name: "Xanh đậm", hex: "#1d4ed8", swatchCls: "bg-blue-700" },
  { name: "Tím", hex: "#7c3aed", swatchCls: "bg-violet-600" },
] as const;

export const BG_COLOR_SWATCHES = [
  { name: "Trong suốt", hex: "transparent", swatchCls: "bg-white border border-dashed border-slate-400" },
  { name: "Vàng nhạt", hex: "#fef08a", swatchCls: "bg-yellow-200" },
  { name: "Xanh lá nhạt", hex: "#bbf7d0", swatchCls: "bg-green-200" },
  { name: "Xanh dương nhạt", hex: "#bae6fd", swatchCls: "bg-sky-200" },
  { name: "Hồng nhạt", hex: "#fecdd3", swatchCls: "bg-rose-200" },
  { name: "Cam nhạt", hex: "#fed7aa", swatchCls: "bg-orange-200" },
  { name: "Tím nhạt", hex: "#ddd6fe", swatchCls: "bg-violet-200" },
  { name: "Xám nhạt", hex: "#e2e8f0", swatchCls: "bg-slate-200" },
] as const;

export const SPECIAL_CHARS = [
  "CO₂",
  "CH₄",
  "N₂O",
  "tCO₂e",
  "η",
  "°C",
  "m²",
  "m³",
  "²",
  "³",
  "₂",
  "₄",
  "±",
  "×",
  "÷",
  "≤",
  "≥",
  "≠",
  "≈",
  "→",
  "←",
  "↔",
  "₫",
  "€",
  "©",
  "®",
  "™",
  "•",
  "…",
  "–",
  "—",
  "§",
] as const;

const SAFE_IFRAME_HOSTS = [
  "youtube.com",
  "www.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "player.vimeo.com",
  "app.netzero2050.vn",
  "netzero2050.vn",
  "www.google.com",
  "maps.google.com",
];

export function normalizeEmbedUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();
    // Convert regular YouTube watch / short links to embed URL automatically
    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\/+/, "").split("/")[0];
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (
      (host === "www.youtube.com" || host === "youtube.com") &&
      u.pathname === "/watch"
    ) {
      const id = u.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (SAFE_IFRAME_HOSTS.includes(host)) {
      return u.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeEditorHtml(raw: string): string {
  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<(object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(
      /<iframe\b([^>]*)>([\s\S]*?)<\/iframe>/gi,
      (full, attrs: string) => {
        const srcMatch = attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
        const safe = srcMatch?.[1] ? normalizeEmbedUrl(srcMatch[1]) : null;
        return safe ? full : "";
      },
    )
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\b(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
    .replace(/javascript:/gi, "");
}

export function buildTableHtml(opts: {
  rows: number;
  cols: number;
  withHeader: boolean;
  withBorder: boolean;
  fullWidth: boolean;
}): string {
  const rows = Math.max(1, Math.min(20, opts.rows));
  const cols = Math.max(1, Math.min(10, opts.cols));
  const cellStyle = opts.withBorder
    ? "border:1px solid #cbd5e1;padding:6px 10px;color:#0f172a"
    : "padding:6px 10px;color:#0f172a";
  const tableStyle = `${opts.fullWidth ? "width:100%;" : ""}border-collapse:collapse;margin:10px 0`;

  let thead = "";
  let bodyRowsCount = rows;
  if (opts.withHeader) {
    const ths = Array.from(
      { length: cols },
      (_, c) =>
        `<th style="${cellStyle};background:#f1f5f9;font-weight:600;text-align:left">Cột ${c + 1}</th>`,
    ).join("");
    thead = `<thead><tr>${ths}</tr></thead>`;
    bodyRowsCount = Math.max(1, rows - 1);
  }

  const bodyRows = Array.from({ length: bodyRowsCount }, () => {
    const tds = Array.from(
      { length: cols },
      () => `<td style="${cellStyle}">&nbsp;</td>`,
    ).join("");
    return `<tr>${tds}</tr>`;
  }).join("");

  return `<table style="${tableStyle}">${thead}<tbody>${bodyRows}</tbody></table><p><br/></p>`;
}

export function buildImageHtml(opts: {
  url: string;
  alt: string;
  width: string;
  height: string;
  align: "none" | "left" | "center" | "right";
}): string {
  const safeSrc = opts.url.trim().replace(/"/g, "&quot;");
  const safeAlt = (opts.alt.trim() || "Hình ảnh minh họa").replace(/"/g, "&quot;");
  const styles: string[] = ["max-width:100%", "height:auto"];
  if (opts.width.trim()) {
    const w = /^\d+$/.test(opts.width.trim())
      ? `${opts.width.trim()}px`
      : opts.width.trim();
    styles.push(`width:${w}`);
  }
  if (opts.height.trim()) {
    const h = /^\d+$/.test(opts.height.trim())
      ? `${opts.height.trim()}px`
      : opts.height.trim();
    styles.push(`height:${h}`);
  }
  if (opts.align === "left") {
    styles.push("float:left", "margin:0 16px 12px 0");
  } else if (opts.align === "right") {
    styles.push("float:right", "margin:0 0 12px 16px");
  } else if (opts.align === "center") {
    styles.push("display:block", "margin:12px auto");
  }
  return `<p${opts.align === "center" ? ' style="text-align:center"' : ""}><img src="${safeSrc}" alt="${safeAlt}" style="${styles.join(";")}" /></p>`;
}
