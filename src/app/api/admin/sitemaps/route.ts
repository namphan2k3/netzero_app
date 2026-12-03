import { NextResponse } from "next/server";
import { articlesService } from "@/features/articles/service";
import { cmsService } from "@/features/cms/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { env } from "@/lib/env";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export interface SitemapEntry {
  url: string;
  label: string;
  group: "core" | "news" | "guide" | "term" | "page";
  lastModified: string;
  priority: string;
}

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireAdminSession(["admin"]);
    const baseUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
    const [articles, pages] = await Promise.all([
      articlesService.listPublished(),
      cmsService.listPages(),
    ]);

    const now = new Date().toISOString();
    const entries: SitemapEntry[] = [
      {
        url: `${baseUrl}/`,
        label: "Trang chủ CIC NetZero 2050",
        group: "core",
        lastModified: now,
        priority: "1.0",
      },
      {
        url: `${baseUrl}/tin-tuc`,
        label: "Danh sách Tin tức & Bài viết",
        group: "core",
        lastModified: now,
        priority: "0.9",
      },
      ...pages
        .filter((p) => p.status === 1)
        .map((p) => ({
          url: `${baseUrl}/${p.slug.replace(/^\/+/, "")}`,
          label: p.title,
          group: "page" as const,
          lastModified: p.updated_at,
          priority: "0.8",
        })),
      ...articles.map((a) => ({
        url: `${baseUrl}/bai-viet/${a.slug}`,
        label: a.title,
        group: a.article_type,
        lastModified: a.updated_at,
        priority: a.article_type === "news" ? "0.7" : "0.6",
      })),
    ];

    return NextResponse.json(
      {
        ok: true,
        sitemapUrl: `${baseUrl}/sitemap.xml`,
        total: entries.length,
        entries,
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.sitemaps",
      action: "GET",
      requestId,
    });
  }
}

export async function POST() {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin"]);
    cmsService.revalidateSitemap({ requestId, actorId: adminId });
    return NextResponse.json(
      {
        ok: true,
        refreshedAt: new Date().toISOString(),
        message: "Đã làm mới bộ nhớ đệm Sitemap XML thành công.",
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.sitemaps",
      action: "POST",
      requestId,
    });
  }
}
