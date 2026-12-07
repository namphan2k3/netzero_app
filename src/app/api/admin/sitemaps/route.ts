import { NextResponse } from "next/server";
import { articlesService } from "@/features/articles/service";
import { cmsService } from "@/features/cms/service";
import {
  deleteUploadedSitemap,
  getUploadedSitemap,
  saveUploadedSitemap,
} from "@/features/cms/sitemap-store";
import { handleApiError } from "@/lib/api-response";
import { buildArticleHref } from "@/lib/article-url";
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

function resolveBaseUrl(request?: Request): string {
  const configuredBase = env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  if (!request) return configuredBase;
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? "http";
  if (host && configuredBase.includes("localhost:3000")) {
    return `${proto}://${host}`;
  }
  return configuredBase;
}

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireAdminSession(["admin"]);
    const baseUrl = resolveBaseUrl(request);
    const [uploaded, articles, pages] = await Promise.all([
      getUploadedSitemap(),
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
        url: `${baseUrl}/customer/login`,
        label: "Đăng nhập tài khoản",
        group: "core",
        lastModified: now,
        priority: "0.9",
      },
      {
        url: `${baseUrl}/customer/register`,
        label: "Đăng ký tài khoản",
        group: "core",
        lastModified: now,
        priority: "0.8",
      },
      {
        url: `${baseUrl}/customer/forget-password`,
        label: "Quên mật khẩu",
        group: "core",
        lastModified: now,
        priority: "0.5",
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
        url: `${baseUrl}${buildArticleHref(a)}`,
        label: a.title,
        group: a.article_type,
        lastModified: a.updated_at,
        priority: a.article_type === "news" ? "0.7" : "0.6",
      })),
    ];

    return NextResponse.json(
      {
        ok: true,
        hasSitemap: uploaded.exists,
        sitemapUrl: `${baseUrl}/sitemap.xml`,
        updatedAt: uploaded.updatedAt,
        sizeBytes: uploaded.sizeBytes,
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

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin"]);
    const contentType = request?.headers.get("content-type") ?? "";
    const baseUrl = resolveBaseUrl(request);

    if (request && contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json(
          {
            ok: false,
            code: "FILE_REQUIRED",
            error: "Vui lòng chọn tệp sitemap.xml để tải lên.",
          },
          { status: 400, headers: { "X-Request-Id": requestId } },
        );
      }
      if (!file.name.toLowerCase().endsWith(".xml")) {
        return NextResponse.json(
          {
            ok: false,
            code: "INVALID_EXTENSION",
            error: "Chỉ chấp nhận tệp định dạng .xml.",
          },
          { status: 400, headers: { "X-Request-Id": requestId } },
        );
      }
      const xml = await file.text();
      const saved = await saveUploadedSitemap(xml);
      cmsService.revalidateSitemap({ requestId, actorId: adminId });
      return NextResponse.json(
        {
          ok: true,
          hasSitemap: saved.exists,
          sitemapUrl: `${baseUrl}/sitemap.xml`,
          updatedAt: saved.updatedAt,
          sizeBytes: saved.sizeBytes,
          message: "Cập nhật sitemap thành công!",
        },
        { status: 200, headers: { "X-Request-Id": requestId } },
      );
    }

    cmsService.revalidateSitemap({ requestId, actorId: adminId });
    return NextResponse.json(
      {
        ok: true,
        refreshedAt: new Date().toISOString(),
        message: "Đã làm mới Sitemap XML thành công.",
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

export async function DELETE() {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin"]);
    await deleteUploadedSitemap();
    cmsService.revalidateSitemap({ requestId, actorId: adminId });
    return NextResponse.json(
      {
        ok: true,
        hasSitemap: false,
        message: "Xóa sitemap thành công!",
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.sitemaps",
      action: "DELETE",
      requestId,
    });
  }
}
