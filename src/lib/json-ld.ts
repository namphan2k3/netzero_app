import type { PublicSiteBranding } from "@/lib/public-site-settings";

/**
 * Tuần tự hóa JSON-LD an toàn, tránh ký tự `<` làm đóng thẻ `<script>`.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function toAbsoluteUrl(baseUrl: string, rawPathOrUrl: string): string {
  if (/^https?:\/\//i.test(rawPathOrUrl)) return rawPathOrUrl;
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cleanPath = rawPathOrUrl.startsWith("/") ? rawPathOrUrl : `/${rawPathOrUrl}`;
  return `${cleanBase}${cleanPath}`;
}

/**
 * Schema Organization + WebSite cho toàn hệ thống Net Zero.
 */
export function buildSiteJsonLd(branding: PublicSiteBranding, baseUrl: string) {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const sameAs = [
    branding.facebookUrl,
    branding.youtubeUrl,
    branding.website,
  ].filter((u) => Boolean(u && /^https?:\/\//i.test(u)));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${cleanBase}/#organization`,
        name: branding.siteName || "Net Zero",
        legalName: branding.organization,
        url: cleanBase,
        logo: toAbsoluteUrl(cleanBase, branding.logoUrl || "/images/logo-app-green.png"),
        email: branding.email,
        telephone: branding.phonePrimary || branding.phone,
        address: {
          "@type": "PostalAddress",
          streetAddress: branding.address,
          addressCountry: "VN",
        },
        ...(sameAs.length > 0 ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${cleanBase}/#website`,
        url: cleanBase,
        name: branding.siteName || "Net Zero",
        inLanguage: "vi",
        publisher: {
          "@id": `${cleanBase}/#organization`,
        },
      },
    ],
  };
}

/**
 * Schema Article + BreadcrumbList cho trang chi tiết bài viết / chính sách / hướng dẫn.
 */
export function buildArticleJsonLd(opts: {
  title: string;
  description: string;
  canonicalUrl: string;
  imageUrl?: string | null;
  datePublished: string;
  dateModified: string;
  categoryLabel: string;
  organizationName: string;
  baseUrl: string;
}) {
  const cleanBase = opts.baseUrl.replace(/\/+$/, "");
  const image = toAbsoluteUrl(
    cleanBase,
    opts.imageUrl || "/images/logo-app-green.png",
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: opts.title,
        description: opts.description,
        image: [image],
        datePublished: opts.datePublished,
        dateModified: opts.dateModified,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": opts.canonicalUrl,
        },
        author: {
          "@type": "Organization",
          name: opts.organizationName,
        },
        publisher: {
          "@id": `${cleanBase}/#organization`,
        },
        inLanguage: "vi",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: opts.categoryLabel,
            item: cleanBase,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: opts.title,
            item: opts.canonicalUrl,
          },
        ],
      },
    ],
  };
}
