import "server-only";
import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { cmsService } from "@/features/cms/service";
import { env } from "@/lib/env";
import { resolvePublicAssetUrl } from "@/lib/format";
import { getPublicSiteBranding } from "@/lib/public-site-settings";

export const LEGACY_INDEX_ROBOTS =
  "follow, index, max-snippet:-1, max-video-preview:-1, max-image-preview:large";
export const NOINDEX_ROBOTS = "noindex, nofollow";

/**
 * Xác định domain canonical chuẩn (ưu tiên NEXT_PUBLIC_SITE_URL, fallback về domain thật).
 */
export function resolveCanonicalBaseUrl(): string {
  const configured = env.NEXT_PUBLIC_SITE_URL.trim().replace(/\/+$/, "");
  if (!configured || /\/\/localhost(?::3000)?$/i.test(configured)) {
    return siteConfig.defaultUrl.replace(/\/+$/, "");
  }
  return configured;
}

/**
 * Trích xuất mô tả meta thuần text từ nội dung HTML bài viết (tương tự getMetaDescription bản gốc).
 */
export function stripHtmlToMetaDescription(
  html: string | null | undefined,
  maxLen = 170,
): string {
  if (!html) return "";
  const plain = html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
  return clampMetaDescription(plain, maxLen);
}

/**
 * Cắt gọn mô tả meta theo ranh giới từ (mặc định 170 ký tự) để tránh quá dài trên SERP.
 */
export function clampMetaDescription(
  raw: string | null | undefined,
  maxLen = 170,
): string {
  if (!raw) return "";
  const clean = raw.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const budget = Math.max(0, maxLen - 3);
  const sliced = clean.slice(0, budget);
  const lastSpace = sliced.lastIndexOf(" ");
  const boundary = lastSpace > Math.floor(budget * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${boundary.trim()}...`;
}

/**
 * Kiểm tra xem URL có chứa tham số query có giá trị (tương đương regex `/.+=.+/` bản gốc).
 */
export function hasNonEmptyQuery(
  searchParams?: Record<string, string | string[] | undefined>,
): boolean {
  if (!searchParams) return false;
  return Object.entries(searchParams).some(([k, v]) => {
    if (!k) return false;
    if (Array.isArray(v)) return v.some((item) => Boolean(item && item.trim()));
    return typeof v === "string" && v.trim().length > 0;
  });
}

/**
 * Tạo chuỗi directive cho thẻ `<meta name="robots">` khớp 1:1 bản gốc Laravel.
 */
export function buildRobotsDirective(opts: {
  setIndex: boolean;
  hasQuery?: boolean;
  forceNoIndex?: boolean;
}): string {
  if (opts.forceNoIndex || !opts.setIndex || opts.hasQuery) {
    return NOINDEX_ROBOTS;
  }
  return LEGACY_INDEX_ROBOTS;
}

export interface BuildPageMetadataOptions {
  path: string;
  title: string | ((siteName: string) => string);
  description: string | ((siteName: string) => string);
  imageUrl?: string | null;
  pageSlugOverride?: string;
  searchParams?: Record<string, string | string[] | undefined>;
  forceNoIndex?: boolean;
  ogType?: "website" | "article";
  absoluteTitle?: boolean;
}

/**
 * Tạo đầy đủ SEO Metadata cho từng trang: title, description, robots, canonical, hreflang, OG, Twitter, favicon.
 */
export async function buildPageMetadata(
  opts: BuildPageMetadataOptions,
): Promise<Metadata> {
  const branding = await getPublicSiteBranding().catch(() => ({
    siteName: "Net Zero",
    logoUrl: "/images/logo-app-green.png",
    faviconUrl: "/images/favicon.png",
    setIndex: true,
  }));

  const siteName = branding.siteName || "Net Zero";
  const rawTitle =
    typeof opts.title === "function" ? opts.title(siteName) : opts.title;
  const rawDesc =
    typeof opts.description === "function"
      ? opts.description(siteName)
      : opts.description;

  const resolvedSeo = opts.pageSlugOverride
    ? await cmsService
        .resolvePageSeoMetadata(opts.pageSlugOverride, {
          title: rawTitle,
          description: rawDesc,
        })
        .catch(() => ({ title: rawTitle, description: rawDesc }))
    : { title: rawTitle, description: rawDesc };

  const finalTitle = resolvedSeo.title.trim() || rawTitle;
  const finalDesc = clampMetaDescription(resolvedSeo.description.trim() || rawDesc, 170);

  const baseUrl = resolveCanonicalBaseUrl();
  const normalizedPath =
    opts.path === "/" ? "/" : `/${opts.path.replace(/^\/+/, "")}`;
  const canonicalUrl = `${baseUrl}${normalizedPath === "/" ? "" : normalizedPath}`;

  const resolvedOgImgPath =
    resolvePublicAssetUrl(opts.imageUrl) || branding.logoUrl || "/images/logo-app-green.png";
  const ogImageUrl = /^https?:\/\//i.test(resolvedOgImgPath)
    ? resolvedOgImgPath
    : `${baseUrl}${resolvedOgImgPath.startsWith("/") ? "" : "/"}${resolvedOgImgPath}`;

  const robots = buildRobotsDirective({
    setIndex: branding.setIndex,
    hasQuery: hasNonEmptyQuery(opts.searchParams),
    forceNoIndex: opts.forceNoIndex,
  });

  const faviconUrl = branding.faviconUrl || "/images/favicon.png";

  return {
    title: opts.absoluteTitle ? { absolute: finalTitle } : finalTitle,
    description: finalDesc,
    authors: [{ name: siteName }],
    robots,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        vi: canonicalUrl,
      },
    },
    openGraph: {
      siteName,
      type: opts.ogType ?? "website",
      locale: "vi_VN",
      title: finalTitle,
      description: finalDesc,
      url: canonicalUrl,
      images: [
        {
          url: ogImageUrl,
          alt: finalTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: finalTitle,
      description: finalDesc,
      images: [ogImageUrl],
    },
    icons: {
      icon: faviconUrl,
      shortcut: faviconUrl,
    },
  };
}

/**
 * Helper tạo SEO Metadata thống nhất cho 7 màn tính toán phạm vi và 7 màn cập nhật bản ghi.
 */
export async function buildScopePageMetadata(opts: {
  path: string;
  scopeName: string;
  isUpdate?: boolean;
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildPageMetadata({
    path: opts.path,
    title: (siteName) =>
      opts.isUpdate
        ? `Cập nhật tính Toán Phát Thải ${opts.scopeName} – ${siteName}`
        : `Tính Toán Phát Thải ${opts.scopeName} – ${siteName}`,
    description: (siteName) =>
      `Sử dụng công cụ ${siteName} để tính toán lượng khí nhà kính phát thải từ ${opts.scopeName} Nhanh chóng, chính xác và tuân thủ tiêu chuẩn quốc tế.`,
    absoluteTitle: true,
    searchParams: opts.searchParams,
  });
}
