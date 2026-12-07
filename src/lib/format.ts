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
export function decodeHtmlToText(
  raw: string | null | undefined,
  opts?: { preserveLineBreaks?: boolean },
): string {
  if (!raw) return "";
  const nl = opts?.preserveLineBreaks ? "\n" : " ";
  const decoded = raw
    .replace(/<br\s*\/?>/gi, nl)
    .replace(/<\/p>/gi, nl)
    .replace(/<[^>]+>/g, opts?.preserveLineBreaks ? "" : " ")
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&([a-zA-Z]+);/g, (full, name: string) => HTML_ENTITIES[name] ?? full);

  if (opts?.preserveLineBreaks) {
    return decoded
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n[ \t]+/g, "\n")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  return decoded.replace(/\s+/g, " ").trim();
}

const LEGACY_ASSET_MAP: Record<string, string> = {
  "images/uploads/logo/favicon": "/images/favicon.png",
  "images/uploads/logo/logo": "/images/logo-app-green.png",
  "images/uploads/logo/logo_footer": "/images/logo-app-white.png",
  "images/uploads/logo/logo-cic": "/images/logo-cic-orange.png",
  "images/uploads/logo/logo-app": "/images/logo-app-white.png",
  "images/uploads/banners/banner_1751862532.png": "/images/uploads/banners/banner_1751862532.png",
  "images/uploads/banners/banner_1751875327.png": "/images/uploads/banners/banner_1751875327.png",
  "images/uploads/news/news1781855749": "/images/uploads/news/news1781855749.jpg",
  "images/uploads/news/news1781856209": "/images/uploads/news/news1781856209.png",
  "images/uploads/terms/term_1754377020": "/images/uploads/terms/term_1754377020.png",
  "images/uploads/scopes/scope_1751536072": "/images/uploads/scopes/scope_1751536072.png",
  "images/uploads/scopes/scope_1753840890": "/images/uploads/scopes/scope_1753840890.png",
  "images/uploads/scopes/scope_1753848676": "/images/uploads/scopes/scope_1753848676.png",
  "images/uploads/scopes/scope_1761040995": "/images/background.png",
  "images/uploads/users/user_1744192340": "/images/user.png",
};

/**
 * Chuẩn hóa đường dẫn ảnh từ DB/seed legacy (xử lý file không đuôi & tránh 404 relative dưới /admin/...).
 */
export function resolvePublicAssetUrl(raw: string | null | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("/media/")) {
    return trimmed;
  }

  if (/^storage:cic-netzero-public\/(.+)$/i.test(trimmed)) {
    const match = trimmed.match(/^storage:cic-netzero-public\/(.+)$/i);
    if (match?.[1]) {
      return `/media/cic-netzero-public/${match[1].replace(/^\/+/, "")}`;
    }
  }

  const supabaseStorageMatch = trimmed.match(
    /^https?:\/\/[^/]+\/storage\/v1\/object\/public\/(cic-netzero-public\/.+)$/i,
  );
  if (supabaseStorageMatch?.[1]) {
    return `/media/${supabaseStorageMatch[1].replace(/^\/+/, "")}`;
  }

  const legacyHostMatch = trimmed.match(
    /^https?:\/\/(?:app\.netzero2050\.vn|localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?)\/(?:public\/)?(images\/.+)$/i,
  );
  if (legacyHostMatch?.[1]) {
    const rel = legacyHostMatch[1].replace(/^\/+/, "");
    return LEGACY_ASSET_MAP[rel] ?? `/${rel}`;
  }

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }

  const normalized = trimmed.replace(/^\/+/, "");
  if (LEGACY_ASSET_MAP[normalized]) return LEGACY_ASSET_MAP[normalized];
  if (normalized.startsWith("public/images/")) {
    const rel = normalized.slice("public/".length);
    return LEGACY_ASSET_MAP[rel] ?? `/${rel}`;
  }
  return `/${normalized}`;
}
