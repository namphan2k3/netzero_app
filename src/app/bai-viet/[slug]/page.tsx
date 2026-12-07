import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { ArticleDetailView } from "@/components/articles/article-detail-view";
import { SaasShell } from "@/components/layout/saas-shell";
import { sanitizeArticleHtml } from "@/features/articles/sanitize";
import { articlesService } from "@/features/articles/service";
import { buildArticleHref, buildArticleSlug } from "@/lib/article-url";
import { requireCustomerSession } from "@/lib/auth/tenant-guard";
import { buildArticleJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { getPublicSiteBranding } from "@/lib/public-site-settings";
import { getSaasShellContext } from "@/lib/saas-shell-data";
import {
  buildPageMetadata,
  clampMetaDescription,
  resolveCanonicalBaseUrl,
  stripHtmlToMetaDescription,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  const found = await articlesService.getBySlugOrLegacy(params.slug);
  const title = found?.seo_title?.trim() || found?.title || "Chi tiết bài viết";
  const rawDescription =
    found?.seo_description?.trim() ||
    found?.summary?.trim() ||
    stripHtmlToMetaDescription(found?.content) ||
    "Chi tiết tin tức, hướng dẫn tính toán khí nhà kính và chính sách sử dụng Net Zero.";
  const description = clampMetaDescription(rawDescription, 170);

  return buildPageMetadata({
    path: found ? buildArticleHref(found) : `/bai-viet/${params.slug}`,
    title,
    description,
    imageUrl: found?.image_url,
    ogType: "article",
    absoluteTitle: Boolean(found),
    searchParams,
  });
}

export default async function ArticleDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const article = await articlesService.getBySlugOrLegacy(params.slug);
  const baseUrl = resolveCanonicalBaseUrl();

  if (article) {
    const canonicalSlug = buildArticleSlug(article);
    const decodedSlug = decodeURIComponent(params.slug).trim();
    if (decodedSlug !== canonicalSlug) {
      permanentRedirect(`/bai-viet/${encodeURIComponent(canonicalSlug)}`);
    }

    if (article.article_type === "term") {
      const session = await requireCustomerSession().catch(() => null);
      if (!session) {
        const branding = await getPublicSiteBranding();
        const safeHtml = sanitizeArticleHtml(article.content);
        const articleDesc = clampMetaDescription(
          article.seo_description?.trim() ||
            article.summary?.trim() ||
            stripHtmlToMetaDescription(article.content) ||
            article.title,
          170,
        );
        const jsonLd = buildArticleJsonLd({
          title: article.title,
          description: articleDesc,
          canonicalUrl: `${baseUrl}${buildArticleHref(article)}`,
          imageUrl: article.image_url,
          datePublished: article.created_at,
          dateModified: article.updated_at,
          categoryLabel: "Chính sách",
          organizationName: branding.organization,
          baseUrl,
        });

        return (
          <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
            />
            <div className="mx-auto max-w-4xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/customer/login"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Quay lại đăng nhập {branding.siteName}
                </Link>
                <Image
                  src={branding.logoCicUrl}
                  alt={branding.organization}
                  width={120}
                  height={36}
                  unoptimized
                  className="h-8 w-auto object-contain"
                />
              </div>

              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <nav
                  aria-label="Điều hướng bài viết"
                  className="mb-5 flex flex-wrap items-center gap-1.5 text-sm"
                >
                  <span className="font-semibold text-brand-primary">
                    Chính sách
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                  <span className="font-medium text-slate-700">
                    {article.title}
                  </span>
                </nav>

                <h1 className="mb-4 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
                  {article.title}
                </h1>

                {safeHtml ? (
                  <div
                    className="prose prose-sm max-w-none text-slate-800 sm:prose-base"
                    dangerouslySetInnerHTML={{ __html: safeHtml }}
                  />
                ) : (
                  <p className="text-sm text-slate-500">
                    Nội dung chính sách đang được cập nhật.
                  </p>
                )}
              </article>
            </div>
          </div>
        );
      }
    }
  }

  const shell = await getSaasShellContext();
  const detail = await articlesService.getDetailAndMarkRead({
    customerId: shell.user.id,
    rawSlug: params.slug,
    markRead: false,
  });

  if (!detail) {
    notFound();
  }

  const updatedShell = {
    ...shell,
    unreadCount: detail.unreadCount,
  };

  const jsonLd = buildArticleJsonLd({
    title: detail.article.title,
    description: clampMetaDescription(
      detail.article.summary?.trim() ||
        stripHtmlToMetaDescription(detail.article.contentHtml) ||
        detail.article.title,
      170,
    ),
    canonicalUrl: `${baseUrl}${buildArticleHref(detail.article)}`,
    imageUrl: detail.article.imageUrl,
    datePublished: detail.article.createdAt,
    dateModified: article?.updated_at ?? detail.article.createdAt,
    categoryLabel: detail.article.categoryLabel,
    organizationName: shell.branding.organization,
    baseUrl,
  });

  return (
    <SaasShell context={updatedShell}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ArticleDetailView
        article={detail.article}
        unreadCount={detail.unreadCount}
      />
    </SaasShell>
  );
}
