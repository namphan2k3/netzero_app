/**
 * Định dạng số theo chuẩn Việt Nam (dấu chấm ngăn cách hàng nghìn, dấu phẩy thập phân).
 */
export function formatViNumber(value: number, fractionDigits = 2): string {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatViCompact(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(Math.round(value));
}

export function formatViDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, "0");
  const mi = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy}, ${hh}:${mi}:${ss}`;
}

export function calcPercentDelta(current: number, previous: number): {
  direction: "up" | "down" | "flat";
  percent: number;
  label: string;
} {
  if (previous <= 0) {
    return { direction: "flat", percent: 0, label: "Giảm 0% so với năm trước" };
  }
  const raw = ((current - previous) / previous) * 100;
  const rounded = Math.abs(Math.round(raw * 100) / 100);
  if (raw > 0) {
    return {
      direction: "up",
      percent: rounded,
      label: `Tăng ${rounded}% so với năm trước`,
    };
  }
  return {
    direction: "down",
    percent: rounded,
    label: `Giảm ${rounded}% so với năm trước`,
  };
}

const HTML_ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  ndash: "–",
  mdash: "—",
  ldquo: "“",
  rdquo: "”",
  lsquo: "‘",
  rsquo: "’",
  hellip: "…",
  agrave: "à",
  aacute: "á",
  acirc: "â",
  atilde: "ã",
  egrave: "è",
  eacute: "é",
  ecirc: "ê",
  igrave: "ì",
  iacute: "í",
  ograve: "ò",
  oacute: "ó",
  ocirc: "ô",
  otilde: "õ",
  ugrave: "ù",
  uacute: "ú",
  yacute: "ý",
  Agrave: "À",
  Aacute: "Á",
  Acirc: "Â",
  Atilde: "Ã",
  Egrave: "È",
  Eacute: "É",
  Ecirc: "Ê",
  Igrave: "Ì",
  Iacute: "Í",
  Ograve: "Ò",
  Oacute: "Ó",
  Ocirc: "Ô",
  Otilde: "Õ",
  Ugrave: "Ù",
  Uacute: "Ú",
  Yacute: "Ý",
};

/**
 * Gỡ thẻ HTML và giải mã toàn bộ HTML entities (kể cả ký tự tiếng Việt từ CKEditor legacy).
 */
export function decodeHtmlToText(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&([a-zA-Z]+);/g, (full, name: string) => HTML_ENTITIES[name] ?? full)
    .replace(/\s+/g, " ")
    .trim();
}

const LEGACY_ASSET_MAP: Record<string, string> = {
  "images/uploads/logo/favicon": "/images/favicon.png",
  "images/uploads/logo/logo": "/images/logo-app.png",
  "images/uploads/logo/logo_footer": "/images/logo-app-white.png",
  "images/uploads/logo/logo-cic": "/images/logo-cic.png",
  "images/uploads/logo/logo-app": "/images/logo-app-green.png",
  "images/uploads/banners/banner_1751862532.png": "/images/banner_1751862532.png",
  "images/uploads/banners/banner_1751875327.png": "/images/banner_1751875327.png",
};

/**
 * Chuẩn hóa đường dẫn ảnh từ DB/seed legacy (tránh 404 relative dưới /admin/...).
 */
export function resolvePublicAssetUrl(raw: string | null | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  const normalized = trimmed.replace(/^\/+/, "");
  if (LEGACY_ASSET_MAP[normalized]) return LEGACY_ASSET_MAP[normalized];
  if (normalized.startsWith("images/uploads/scopes/")) {
    return "/images/background.png";
  }
  if (normalized.startsWith("images/uploads/banners/")) {
    const file = normalized.split("/").pop() ?? "";
    if (file.includes("1751875327")) return "/images/banner_1751875327.png";
    return "/images/banner_1751862532.png";
  }
  return `/${normalized}`;
}
