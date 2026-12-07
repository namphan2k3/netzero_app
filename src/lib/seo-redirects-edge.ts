interface RedirectRule {
  sourcePath: string;
  targetPath: string;
}

const CACHE_TTL_MS = 2000;
let cachedRules: { expiresAt: number; rules: RedirectRule[] } | null = null;

function normalizeRoutePath(raw: string): string {
  let clean = raw.trim();
  if (/^https?:\/\//i.test(clean)) {
    try {
      clean = new URL(clean).pathname;
    } catch {
      // Keep original value if URL parsing fails
    }
  }
  const withoutTrailing = clean.replace(/\/+$/, "");
  return (withoutTrailing || "/").toLowerCase();
}

async function fetchActiveRedirectsFromSupabase(): Promise<RedirectRule[]> {
  if (process.env.DATA_SOURCE !== "db") {
    return [];
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) {
    return [];
  }

  const now = Date.now();
  if (cachedRules && cachedRules.expiresAt > now) {
    return cachedRules.rules;
  }

  try {
    const url = `${supabaseUrl.replace(/\/+$/, "")}/rest/v1/seo_redirects?status=eq.1&select=source_path,target_path&order=sort.asc`;
    const res = await fetch(url, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Accept-Profile": "cic_netzero",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) {
      return cachedRules?.rules ?? [];
    }
    const rows = (await res.json()) as Array<{
      source_path?: string;
      target_path?: string;
    }>;
    const rules: RedirectRule[] = rows
      .filter((r) => Boolean(r.source_path && r.target_path))
      .map((r) => ({
        sourcePath: normalizeRoutePath(r.source_path!),
        targetPath: r.target_path!.trim(),
      }));
    cachedRules = { expiresAt: now + CACHE_TTL_MS, rules };
    return rules;
  } catch {
    return cachedRules?.rules ?? [];
  }
}

/**
 * Tra cứu redirect 301 trong bảng `seo_redirects` tại Edge Middleware (chạy trước auth guard).
 */
export async function lookupActiveRedirectEdge(
  pathname: string,
): Promise<string | null> {
  const norm = normalizeRoutePath(pathname);
  const rules = await fetchActiveRedirectsFromSupabase();
  for (const rule of rules) {
    if (rule.sourcePath === norm) {
      const targetNorm = normalizeRoutePath(rule.targetPath);
      if (targetNorm !== norm) {
        return rule.targetPath;
      }
    }
  }
  return null;
}

const LEGACY_STATIC_PATH_PREFIXES: Array<[RegExp, string]> = [
  [/^\/login\/?$/i, "/admin/login"],
  [
    /^\/pham-vi-1\/cap-nhat-nguon-co-dinh\/([^/]+)\/?$/i,
    "/pham-vi-1/nguon-co-dinh/cap-nhat/$1",
  ],
  [
    /^\/pham-vi-1\/cap-nhat-nguon-di-dong\/([^/]+)\/?$/i,
    "/pham-vi-1/nguon-di-dong/cap-nhat/$1",
  ],
  [
    /^\/pham-vi-1\/cap-nhat-nguon-ro-ri\/([^/]+)\/?$/i,
    "/pham-vi-1/nguon-ro-ri/cap-nhat/$1",
  ],
  [
    /^\/pham-vi-1\/cap-nhat-qua-trinh-san-xuat\/([^/]+)\/?$/i,
    "/pham-vi-1/qua-trinh-san-xuat/cap-nhat/$1",
  ],
  [
    /^\/pham-vi-2\/cap-nhat-phat-thai-gian-tiep-dien\/([^/]+)\/?$/i,
    "/pham-vi-2/phat-thai-gian-tiep-dien/cap-nhat/$1",
  ],
  [
    /^\/pham-vi-2\/cap-nhat-phat-thai-gian-tiep-hoi\/([^/]+)\/?$/i,
    "/pham-vi-2/phat-thai-gian-tiep-hoi/cap-nhat/$1",
  ],
  [
    /^\/cap-nhat-hap-thu-tu-cay-xanh\/([^/]+)\/?$/i,
    "/hap-thu-tu-cay-xanh/cap-nhat/$1",
  ],
];

/**
 * Chuyển đổi URL bản gốc Laravel sang cấu trúc Next.js với HTTP 301.
 */
export function resolveLegacyStaticAlias(pathname: string): string | null {
  for (const [pattern, replacement] of LEGACY_STATIC_PATH_PREFIXES) {
    const match = pathname.match(pattern);
    if (match) {
      return replacement.replace("$1", match[1] ?? "");
    }
  }
  return null;
}
