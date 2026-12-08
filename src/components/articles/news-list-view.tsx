"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock, ExternalLink, Search } from "lucide-react";
import { buildArticleHref, buildArticleSlug } from "@/lib/article-url";

interface NewsItem {
  id: string;
  legacyId?: number | null;
  title: string;
  slug: string;
  summary: string | null;
  imageUrl?: string | null;
  externalLink: string | null;
  hasContent: boolean;
  createdAt: string;
  isRead: boolean;
}

function formatDateTimeVn(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(d);
}

export function NewsListView() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === debouncedSearch) return;
    const timer = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(trimmed);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, debouncedSearch]);

  useEffect(() => {
    function handleArticleRead(e: Event) {
      const detail = (
        e as CustomEvent<{ articleId?: string; unreadCount?: number }>
      ).detail;
      if (!detail?.articleId) return;
      setItems((prev) =>
        prev.map((it) =>
          it.id === detail.articleId ? { ...it, isRead: true } : it,
        ),
      );
    }
    window.addEventListener("nz:article-read", handleArticleRead);
    return () =>
      window.removeEventListener("nz:article-read", handleArticleRead);
  }, []);

  const loadNews = useCallback(async (targetPage: number, query: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        type: "news",
        page: String(targetPage),
        pageSize: "5",
      });
      if (query) {
        qs.set("q", query);
      }
      const res = await fetch(`/api/articles?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        items?: NewsItem[];
        page?: number;
        totalPages?: number;
        total?: number;
      };
      if (res.ok && json.ok) {
        setItems(json.items ?? []);
        setTotalPages(json.totalPages ?? 1);
        setTotal(json.total ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNews(page, debouncedSearch);
  }, [page, debouncedSearch, loadNews]);

  async function handleExternalCardClick(item: NewsItem) {
    if (!item.isRead) {
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, isRead: true } : it)),
      );
    }
    try {
      const res = await fetch(
        `/api/articles/${encodeURIComponent(buildArticleSlug(item))}`,
        { keepalive: true },
      );
      const json = (await res.json()) as { ok?: boolean; unreadCount?: number };
      if (res.ok && typeof json.unreadCount === "number") {
        window.dispatchEvent(
          new CustomEvent("nz:unread-count", { detail: json.unreadCount }),
        );
        window.dispatchEvent(
          new CustomEvent("nz:article-read", {
            detail: { articleId: item.id, unreadCount: json.unreadCount },
          }),
        );
      }
    } catch {
      // ignore mark-read network failure
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Danh sách tin tức
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cùng khám phá các tin tức mới cập nhật từ Net Zero
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Tìm kiếm tin tức"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm tin tức..."
            className="h-9 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-brand-primary"
          />
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-20 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            {search.trim()
              ? "Không tìm thấy bài viết phù hợp với từ khóa."
              : "Chưa có tin tức nào được đăng tải."}
          </p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const useExternal = Boolean(
                item.externalLink && /^https?:\/\//i.test(item.externalLink),
              );
              const cardBody = (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-24 w-full shrink-0 rounded-lg border border-slate-200 object-cover sm:w-36"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="inline-flex items-center gap-1.5 text-base font-bold leading-snug text-brand-primary">
                        <span>{item.title}</span>
                        {useExternal && (
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        )}
                      </h2>
                      {!item.isRead ? (
                        <span
                          title="Chưa đọc"
                          className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-primary"
                        />
                      ) : null}
                    </div>
                    {item.summary ? (
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                        {item.summary}
                      </p>
                    ) : null}
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{formatDateTimeVn(item.createdAt)}</span>
                    </div>
                  </div>
                </div>
              );

              if (useExternal) {
                return (
                  <a
                    key={item.id}
                    href={item.externalLink!}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => void handleExternalCardClick(item)}
                    className="block rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand-primary/60 hover:bg-emerald-50/30"
                  >
                    {cardBody}
                  </a>
                );
              }

              return (
                <Link
                  key={item.id}
                  href={buildArticleHref(item)}
                  className="block rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand-primary/60 hover:bg-emerald-50/30"
                >
                  {cardBody}
                </Link>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
          <span className="text-xs sm:text-sm">
            Tổng cộng <strong>{total}</strong> bài viết
          </span>

          {totalPages > 1 ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Trang trước"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg px-2 text-xs font-semibold ${
                    p === page
                      ? "bg-brand-primary text-white"
                      : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Trang sau"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
