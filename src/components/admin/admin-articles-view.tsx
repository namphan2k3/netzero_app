"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { ArticleType } from "@/features/articles/schema";
import {
  AdminArticleModal,
  type AdminArticleRow,
} from "./admin-article-modal";

const META_BY_TYPE: Record<
  ArticleType,
  { title: string; subtitle: string; singular: string }
> = {
  news: {
    title: "Quản lý tin tức",
    subtitle:
      "Đăng tải bài viết Tin tức và bật 'Hiển thị slide' để đẩy thẳng lên thanh Tin nhanh Topbar SaaS.",
    singular: "bài viết tin tức",
  },
  guide: {
    title: "Quản lý hướng dẫn",
    subtitle:
      "Quản lý tài liệu Hướng dẫn sử dụng (hiển thị ngay trên menu Hỗ trợ tai nghe của khách hàng).",
    singular: "bài hướng dẫn",
  },
  term: {
    title: "Quản lý chính sách & điều khoản",
    subtitle:
      "Quản lý điều khoản sử dụng, chính sách bảo mật và quy định của hệ thống.",
    singular: "chính sách / điều khoản",
  },
};

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("vi-VN");
}

function previewImgSrc(raw: string | null): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (!s) return null;
  return /^(?:https?:\/\/|data:image\/|\/)/i.test(s) ? s : null;
}

export function AdminArticlesView({ articleType }: { articleType: ArticleType }) {
  const meta = META_BY_TYPE[articleType];
  const [items, setItems] = useState<AdminArticleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminArticleRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<AdminArticleRow | null>(null);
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
        items?: AdminArticleRow[];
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
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  async function handleSave(payload: Record<string, unknown>) {
    setSaving(true);
    try {
      const url = editing
        ? `/api/admin/articles/${editing.id}`
        : "/api/admin/articles";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu bài viết thất bại.");
        return;
      }
      setModalOpen(false);
      setEditing(null);
      notify(
        "success",
        editing
          ? `Đã cập nhật ${meta.singular}.`
          : `Đã thêm mới ${meta.singular}.`,
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickToggle(
    a: AdminArticleRow,
    patch: { is_featured?: boolean; status?: 0 | 1 },
  ) {
    const res = await fetch(`/api/admin/articles/${a.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((x) => (x.id === a.id ? { ...x, ...patch } : x)),
      );
      notify("success", "Đã cập nhật trạng thái hiển thị.");
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/admin/articles/${deleting.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        notify("success", `Đã xóa ${meta.singular}.`);
        await loadData();
      }
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {meta.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{meta.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Thêm bài viết
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tiêu đề hoặc đường dẫn..."
              className="h-9 w-64 rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs outline-none focus:border-emerald-500"
            />
          </div>
          <span className="text-xs text-slate-500">
            Tổng <strong>{filtered.length}</strong> bài viết
          </span>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
            Chưa có bài viết nào trong mục này.
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <table className="w-full table-auto border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-emerald-600 text-white">
                    <th className="w-11 rounded-tl-xl px-2.5 py-3 text-center font-bold">STT</th>
                    <th className="px-3 py-3 font-bold">Tiêu đề & Đường dẫn</th>
                    <th className="w-24 px-2.5 py-3 text-center font-bold">Ảnh bìa</th>
                    <th className="w-24 px-2.5 py-3 text-center font-bold">Cập nhật</th>
                    <th className="w-16 px-2 py-3 text-center font-bold">Thứ tự</th>
                    {articleType === "news" && (
                      <th className="w-28 px-2.5 py-3 text-center font-bold">Hiển thị slide</th>
                    )}
                    <th className="w-28 px-2.5 py-3 text-center font-bold">Trạng thái</th>
                    <th className="w-36 rounded-tr-xl px-2.5 py-3 text-center font-bold">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {visible.map((a, idx) => {
                    const thumb = previewImgSrc(a.image_url);
                    return (
                      <tr key={a.id} className="hover:bg-emerald-50/40">
                        <td className="px-2.5 py-3 text-center text-slate-500">
                          {(safePage - 1) * pageSize + idx + 1}
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-bold text-slate-900">{a.title}</div>
                          <a
                            href={`/bai-viet/${a.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-0.5 inline-flex items-center gap-1 text-emerald-700 hover:underline"
                          >
                            /bai-viet/{a.slug}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                        <td className="px-2.5 py-3 text-center">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt={a.title}
                              className="mx-auto h-12 w-20 rounded-lg border border-slate-200 object-cover"
                            />
                          ) : (
                            <span className="inline-flex h-10 w-16 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                              <ImageIcon className="h-4 w-4" />
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-3 text-center text-slate-600">
                          {formatShortDate(a.updated_at)}
                        </td>
                        <td className="px-2 py-3 text-center font-semibold text-slate-700">
                          {a.sort}
                        </td>
                        {articleType === "news" && (
                          <td className="px-2.5 py-3 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                void handleQuickToggle(a, {
                                  is_featured: !a.is_featured,
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                a.is_featured
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              <Sparkles className="h-3 w-3" />
                              {a.is_featured ? "Đang hiện" : "Tắt"}
                            </button>
                          </td>
                        )}
                        <td className="px-2.5 py-3 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuickToggle(a, {
                                status: a.status === 1 ? 0 : 1,
                              })
                            }
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              a.status === 1
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {a.status === 1 ? "Hiển thị" : "Ẩn"}
                          </button>
                        </td>
                        <td className="px-2.5 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(a);
                                setModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                            >
                              <Pencil className="h-3 w-3" />
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleting(a)}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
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

            <div className="space-y-3 md:hidden">
              {visible.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs"
                >
                  <div className="font-bold text-slate-900">{a.title}</div>
                  <div className="mt-1 text-slate-500">
                    Cập nhật: {formatShortDate(a.updated_at)} ·{" "}
                    {a.status === 1 ? "Hiển thị" : "Ẩn"}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {articleType === "news" && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleQuickToggle(a, {
                            is_featured: !a.is_featured,
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                          a.is_featured
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        <Sparkles className="h-3 w-3" />
                        {a.is_featured ? "Slide: Bật" : "Slide: Tắt"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void handleQuickToggle(a, {
                          status: a.status === 1 ? 0 : 1,
                        })
                      }
                      className={`rounded-lg px-2.5 py-1 font-semibold ${
                        a.status === 1
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {a.status === 1 ? "Hiển thị" : "Ẩn"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(a);
                        setModalOpen(true);
                      }}
                      className="rounded-lg bg-sky-600 px-3 py-1 font-semibold text-white"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(a)}
                      className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-500">
                  Trang {safePage} / {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <AdminArticleModal
        open={modalOpen}
        articleType={articleType}
        singularLabel={meta.singular}
        editing={editing}
        saving={saving}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Xác nhận xóa ${meta.singular}`}
        description="Bài viết sẽ bị gỡ khỏi giao diện người dùng (xóa mềm)."
        confirmLabel="Xóa bài viết"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
