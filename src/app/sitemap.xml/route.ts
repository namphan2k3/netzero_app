import { articlesService } from "@/features/articles/service";
import { cmsService } from "@/features/cms/service";
import { getUploadedSitemap } from "@/features/cms/sitemap-store";
import { buildArticleHref } from "@/lib/article-url";
import { resolveCanonicalBaseUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const uploaded = await getUploadedSitemap();
  if (uploaded.exists && uploaded.xml) {
    return new Response(uploaded.xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const baseUrl = resolveCanonicalBaseUrl();

  const [terms, pages] = await Promise.all([
    articlesService.listPublished({ articleType: "term" }),
    cmsService.listPages(),
  ]);

  const now = new Date().toISOString();
  const urls: Array<{ loc: string; lastmod: string; priority: string }> = [
    { loc: `${baseUrl}/customer/login`, lastmod: now, priority: "1.0" },
    { loc: `${baseUrl}/customer/register`, lastmod: now, priority: "0.9" },
    { loc: `${baseUrl}/customer/forget-password`, lastmod: now, priority: "0.5" },
    ...pages
      .filter((p) => p.status === 1)
      .map((p) => ({
        loc: `${baseUrl}/${p.slug.replace(/^\/+/, "")}`,
        lastmod: p.updated_at,
        priority: "0.8",
      })),
    ...terms.map((a) => ({
      loc: `${baseUrl}${buildArticleHref(a)}`,
      lastmod: a.updated_at,
      priority: "0.7",
    })),
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${escapeXml(u.lastmod)}</lastmod><priority>${u.priority}</priority></url>`,
    ),
    "</urlset>",
  ].join("\n");

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
