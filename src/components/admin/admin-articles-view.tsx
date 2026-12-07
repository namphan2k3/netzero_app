"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { ArticleEntity, ArticleType } from "@/features/articles/schema";
import { resolvePublicAssetUrl } from "@/lib/format";

const TYPE_META: Record<ArticleType, { title: string; basePath: string }> = {
  news: { title: "Quản lý tin tức", basePath: "/admin/news" },
  guide: { title: "Quản lý bài viết hướng dẫn", basePath: "/admin/guides" },
  term: { title: "Quản lý bài viết chính sách", basePath: "/admin/terms" },
};

function splitDateTime(raw: string): { time: string; date: string } {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return { time: raw, date: "" };
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return { time: `${hh}:${mm}`, date: `${dd}/${mo}/${d.getFullYear()}` };
}

export function AdminArticlesView({
  articleType,
}: {
  articleType: ArticleType;
}) {
  const meta = TYPE_META[articleType];
  const [items, setItems] = useState<ArticleEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<ArticleEntity | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/articles?type=${articleType}`);
      const json = (await res.json()) as {
        ok: boolean;
        items?: ArticleEntity[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải danh sách bài viết.");
        return;
      }
      setItems(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [articleType, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (a) =>
        a.title.toLowerCase().includes(q) || a.slug.toLowerCase().includes(q),
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedItems = filtered.slice(startIdx, startIdx + pageSize);

  async function handleConfirmDelete() {
    if (!deleting) return;
    const res = await fetch(`/api/admin/articles/${deleting.id}`, {
      method: "DELETE",
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setDeleting(null);
    if (!res.ok || !json.ok) {
      notify("error", json.error ?? "Xóa bài viết thất bại.");
      return;
    }
    notify("success", "Đã xóa bài viết.");
    await loadData();
  }

  return (
    <div className="space-y-3">
      <h1 className="text-center text-xl font-medium text-slate-700">
        {meta.title}
      </h1>

      <div>
        <Link
          href={`${meta.basePath}/create`}
          className="nz-btn-green inline-flex items-center gap-1.5 px-3 py-1.5 text-caption-pill font-semibold"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm bài viết
        </Link>
      </div>

      <section className="rounded border border-admin-divider bg-white p-4 shadow-sm">
        <div className="mb-3 border-b border-admin-divider pb-2">
          <h2 className="text-sm font-semibold text-slate-700">
            Danh sách bài viết
          </h2>
        </div>

        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 text-caption-pill text-slate-600">
          <div className="flex items-center gap-1.5">
            <span>Show</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-7 rounded border border-slate-300 bg-white px-2 text-caption-pill"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>entries</span>
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="articles-search">Search:</label>
            <input
              id="articles-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-7 w-48 rounded border border-slate-300 bg-white px-2 text-caption-pill outline-none focus:border-admin-green"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded bg-slate-100" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-10 px-2 py-2 text-center font-semibold">STT</th>
                  <th className="px-2.5 py-2 text-center font-semibold">Tiêu đề</th>
                  <th className="w-24 px-2 py-2 text-center font-semibold">Hình ảnh</th>
                  {articleType !== "news" && (
                    <th className="w-20 px-2 py-2 text-center font-semibold">Lượt xem</th>
                  )}
                  <th className="w-24 px-2 py-2 text-center font-semibold">Thêm lúc</th>
                  <th className="w-24 px-2 py-2 text-center font-semibold">Cập nhật</th>
                  <th className="w-24 px-2 py-2 text-center font-semibold">Cập nhật cuối</th>
                  <th className="w-16 px-2 py-2 text-center font-semibold">Thứ tự</th>
                  {articleType === "news" && (
                    <th className="w-24 px-2 py-2 text-center font-semibold">
                      Hiển thị slide
                    </th>
                  )}
                  <th className="w-24 px-2 py-2 text-center font-semibold">Trạng thái</th>
                  <th className="w-28 px-2 py-2 text-center font-semibold">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {pagedItems.map((a, idx) => {
                  const created = splitDateTime(a.created_at);
                  const updated = splitDateTime(a.updated_at);
                  return (
                  <tr key={a.id} className="hover:bg-admin-bg/80">
                    <td className="px-2 py-2 text-center text-slate-600">
                      {startIdx + idx + 1}
                    </td>
                    <td className="px-2.5 py-2 font-medium text-slate-800">
                      {a.title}
                    </td>
                    <td className="min-w-[116px] px-2 py-2 text-center">
                      {a.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolvePublicAssetUrl(a.image_url)}
                          alt={a.alt ?? a.title}
                          className="mx-auto h-14 w-24 min-w-[96px] shrink-0 rounded border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="mx-auto flex h-14 w-24 min-w-[96px] shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-50 text-slate-400">
                          <ImageIcon className="h-4 w-4" />
                        </div>
                      )}
                    </td>
                    {articleType !== "news" && (
                      <td className="px-2 py-2 text-center text-slate-700">
                        {a.view_count}
                      </td>
                    )}
                    <td className="whitespace-nowrap px-2 py-2 text-center text-xs leading-tight text-slate-600">
                      <div>{created.time}</div>
                      {created.date && <div>{created.date}</div>}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-center text-xs leading-tight text-slate-600">
                      <div>{updated.time}</div>
                      {updated.date && <div>{updated.date}</div>}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-center text-xs font-medium text-slate-700">
                      admin
                    </td>
                    <td className="px-2 py-2 text-center text-slate-700">{a.sort}</td>
                    {articleType === "news" && (
                      <td className="px-2 py-2 text-center">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            a.is_featured
                              ? "bg-admin-green text-white"
                              : "bg-rose-600 text-white"
                          }`}
                        >
                          {a.is_featured ? "Hiển thị" : "Không hiển thị"}
                        </span>
                      </td>
                    )}
                    <td className="px-2 py-2 text-center">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          a.status === 1
                            ? "bg-admin-green text-white"
                            : "bg-rose-600 text-white"
                        }`}
                      >
                        {a.status === 1 ? "Hiển thị" : "Không hiển thị"}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex flex-col items-center gap-1">
                        <Link
                          href={`${meta.basePath}/${a.id}/edit`}
                          className="inline-flex w-24 items-center justify-center gap-1 rounded bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <Pencil className="h-3 w-3" />
                          Cập nhật
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleting(a)}
                          className="inline-flex w-24 items-center justify-center gap-1 rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <Trash2 className="h-3 w-3" />
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-caption-pill text-slate-600">
          <span>
            Showing {filtered.length === 0 ? 0 : startIdx + 1} to{" "}
            {Math.min(startIdx + pagedItems.length, filtered.length)} of{" "}
            {filtered.length} entries
          </span>
          <div className="inline-flex items-center overflow-hidden rounded border border-slate-300 text-xs">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="bg-slate-100 px-3 py-1.5 text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <span className="border-x border-slate-300 bg-slate-200 px-3 py-1.5 font-semibold text-slate-700">
              {safePage}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="bg-slate-100 px-3 py-1.5 text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xác nhận xóa bài viết"
        description={`Bạn có muốn xóa bài viết "${deleting?.title ?? ""}" này?`}
        confirmLabel="Xóa"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
