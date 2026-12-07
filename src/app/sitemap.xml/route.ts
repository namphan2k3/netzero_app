import { articlesService } from "@/features/articles/service";
import { cmsService } from "@/features/cms/service";
import { getUploadedSitemap } from "@/features/cms/sitemap-store";
import { buildArticleHref } from "@/lib/article-url";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(request: Request) {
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

  const configuredBase = env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  let baseUrl = configuredBase;
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? "http";
  if (host && configuredBase.includes("localhost:3000")) {
    baseUrl = `${proto}://${host}`;
  }

  const [articles, pages] = await Promise.all([
    articlesService.listPublished(),
    cmsService.listPages(),
  ]);

  const now = new Date().toISOString();
  const urls: Array<{ loc: string; lastmod: string; priority: string }> = [
    { loc: `${baseUrl}/`, lastmod: now, priority: "1.0" },
    { loc: `${baseUrl}/customer/login`, lastmod: now, priority: "0.9" },
    { loc: `${baseUrl}/customer/register`, lastmod: now, priority: "0.8" },
    { loc: `${baseUrl}/customer/forget-password`, lastmod: now, priority: "0.5" },
    { loc: `${baseUrl}/tin-tuc`, lastmod: now, priority: "0.9" },
    ...pages
      .filter((p) => p.status === 1)
      .map((p) => ({
        loc: `${baseUrl}/${p.slug.replace(/^\/+/, "")}`,
        lastmod: p.updated_at,
        priority: "0.8",
      })),
    ...articles.map((a) => ({
      loc: `${baseUrl}${buildArticleHref(a)}`,
      lastmod: a.updated_at,
      priority: a.article_type === "news" ? "0.7" : "0.6",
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
