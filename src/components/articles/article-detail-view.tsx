"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, ExternalLink } from "lucide-react";

interface ArticleDetailProps {
  article: {
    id: string;
    title: string;
    slug: string;
    summary?: string | null;
    contentHtml: string;
    externalLink?: string | null;
    imageUrl: string | null;
    categoryLabel: string;
    articleType: "news" | "guide" | "term";
    createdAt: string;
  };
  unreadCount: number;
}

export function ArticleDetailView({ article, unreadCount }: ArticleDetailProps) {
  const [imgHidden, setImgHidden] = useState(false);

  // Mark article read ONLY when actually opened in browser (never on Link prefetch)
  useEffect(() => {
    let active = true;
    async function syncReadState() {
      try {
        const res = await fetch(
          `/api/articles/${encodeURIComponent(article.slug)}`,
        );
        const json = (await res.json()) as {
          ok?: boolean;
          unreadCount?: number;
        };
        if (active && res.ok && typeof json.unreadCount === "number") {
          window.dispatchEvent(
            new CustomEvent("nz:unread-count", { detail: json.unreadCount }),
          );
          window.dispatchEvent(
            new CustomEvent("nz:article-read", {
              detail: { articleId: article.id, unreadCount: json.unreadCount },
            }),
          );
          return;
        }
      } catch {
        // fallback to server unreadCount
      }
      if (active) {
        window.dispatchEvent(
          new CustomEvent("nz:unread-count", { detail: unreadCount }),
        );
        window.dispatchEvent(
          new CustomEvent("nz:article-read", {
            detail: { articleId: article.id, unreadCount },
          }),
        );
      }
    }
    void syncReadState();
    return () => {
      active = false;
    };
  }, [article.id, article.slug, unreadCount]);

  const normalizedImage =
    article.imageUrl &&
    !article.imageUrl.includes("localhost") &&
    !article.imageUrl.includes("127.0.0.1")
      ? article.imageUrl.startsWith("http") || article.imageUrl.startsWith("/")
        ? article.imageUrl
        : `/${article.imageUrl}`
      : null;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <Link
          href={article.articleType === "news" ? "/tin-tuc" : "/"}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {article.articleType === "news"
            ? "Quay lại danh sách tin tức"
            : "Quay lại Bảng tổng quan"}
        </Link>
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {/* Breadcrumb matching legacy app.netzero2050.vn/bai-viet/... */}
        <nav
          aria-label="Điều hướng bài viết"
          className="mb-5 flex flex-wrap items-center gap-1.5 text-sm"
        >
          <span className="font-semibold text-brand-primary">
            {article.categoryLabel}
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
          <span className="font-medium text-slate-700">{article.title}</span>
        </nav>

        {normalizedImage && !imgHidden ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={normalizedImage}
            alt={article.title}
            onError={() => setImgHidden(true)}
            className="mb-6 max-h-[420px] w-full rounded-xl object-cover"
          />
        ) : null}

        <h1 className="mb-5 text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
          {article.title}
        </h1>

        {article.contentHtml ? (
          <div
            className="nz-article-body space-y-4 text-sm leading-7 text-slate-700 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-slate-900 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-slate-900 [&_img]:my-4 [&_img]:max-w-full [&_img]:rounded-xl [&_li]:ml-5 [&_li]:list-disc [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-slate-200 [&_td]:p-2 [&_th]:border [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:p-2"
            dangerouslySetInnerHTML={{ __html: article.contentHtml }}
          />
        ) : (
          <div className="space-y-4 rounded-xl border border-emerald-100 bg-emerald-50/50 p-5 text-sm text-slate-700">
            {article.summary && <p className="leading-7">{article.summary}</p>}
            {article.externalLink && /^https?:\/\//i.test(article.externalLink) ? (
              <div>
                <a
                  href={article.externalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nz-btn-green inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm"
                >
                  Đọc bài viết đầy đủ tại trang nguồn
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <p className="text-slate-500">Nội dung bài viết đang được cập nhật.</p>
            )}
          </div>
        )}
      </article>
    </div>
  );
}
