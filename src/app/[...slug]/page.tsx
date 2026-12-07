import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cmsService } from "@/features/cms/service";
import { sanitizeArticleHtml } from "@/features/articles/sanitize";
import { buildPageMetadata, stripHtmlToMetaDescription } from "@/lib/seo";

export const dynamic = "force-dynamic";

interface CatchAllPageProps {
  params: { slug: string[] };
  searchParams?: Record<string, string | string[] | undefined>;
}

export async function generateMetadata({
  params,
  searchParams,
}: CatchAllPageProps): Promise<Metadata> {
  const joined = (params.slug ?? []).join("/");
  const page = await cmsService.findPublishedPageBySlug(joined);
  if (!page) {
    return buildPageMetadata({
      path: `/${joined}`,
      title: "Không tìm thấy trang",
      description: "Đường dẫn bạn truy cập không tồn tại.",
      forceNoIndex: true,
    });
  }
  const title = page.seo_title?.trim() || page.title;
  const description =
    page.summary?.trim() ||
    stripHtmlToMetaDescription(page.content) ||
    `${page.title} – Hệ thống kiểm kê khí nhà kính Net Zero.`;
  return buildPageMetadata({
    path: `/${page.slug.replace(/^\/+/, "")}`,
    title,
    description,
    absoluteTitle: Boolean(page.seo_title?.trim()),
    searchParams,
  });
}

export default async function CmsCatchAllPage({ params }: CatchAllPageProps) {
  const joined = (params.slug ?? []).join("/");
  const pathname = `/${joined}`;

  const redirectTarget = await cmsService.resolveActiveRedirect(pathname);
  if (redirectTarget) {
    permanentRedirect(redirectTarget);
  }

  const page = await cmsService.findPublishedPageBySlug(joined);
  if (!page) {
    notFound();
  }

  const safeHtml = sanitizeArticleHtml(page.content ?? "");

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại CIC NetZero 2050
          </Link>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          {page.title}
        </h1>
        {page.summary && (
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {page.summary}
          </p>
        )}
        <div className="my-6 border-t border-slate-200" />
        {safeHtml ? (
          <article
            className="prose prose-sm max-w-none text-slate-800"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        ) : (
          <p className="text-sm text-slate-500">
            Nội dung trang đang được cập nhật bởi quản trị viên CIC NetZero 2050.
          </p>
        )}
      </div>
    </div>
  );
}
