"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import { AdminRichTextEditor } from "./admin-rich-text-editor";

interface PageRow {
  id: string;
  title: string;
  slug: string;
  seo_title: string | null;
  summary: string | null;
  content?: string | null;
  link: string | null;
  status: 0 | 1;
  updated_at: string;
}

export function AdminPagesView() {
  const [items, setItems] = useState<PageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PageRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<PageRow | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [statusVal, setStatusVal] = useState<"0" | "1">("1");

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/pages");
      const json = (await res.json()) as { ok: boolean; items?: PageRow[]; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải danh sách trang tĩnh.");
        return;
      }
      setItems(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setTitle("");
    setSlug("");
    setSeoTitle("");
    setSummary("");
    setContent("");
    setStatusVal("1");
    setModalOpen(true);
  }

  function openEdit(p: PageRow) {
    setEditing(p);
    setTitle(p.title);
    setSlug(p.slug);
    setSeoTitle(p.seo_title ?? "");
    setSummary(p.summary ?? "");
    setContent(p.content ?? "");
    setStatusVal(String(p.status) as "0" | "1");
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        slug: slug.trim() || undefined,
        seo_title: seoTitle.trim() || null,
        summary: summary.trim() || null,
        content: content || null,
        status: Number(statusVal) as 0 | 1,
      };
      const url = editing ? `/api/admin/pages/${editing.id}` : "/api/admin/pages";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu Meta Description thất bại.");
        return;
      }
      setModalOpen(false);
      notify("success", editing ? "Đã cập nhật cấu hình SEO." : "Đã thêm trang tĩnh SEO.");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/admin/pages/${deleting.id}`, { method: "DELETE" });
      if (res.ok) {
        notify("success", "Đã xóa trang tĩnh.");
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
            Quản lý Meta Description & Trang tĩnh
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Quản trị tiêu đề SEO, mô tả Meta Description và đường dẫn chuẩn cho các trang công khai.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm">
          <Plus className="h-4 w-4" />
          Thêm trang SEO
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        {loading ? (
          <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse text-left text-xs">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-11 rounded-tl-xl px-3 py-3 text-center font-bold">STT</th>
                  <th className="px-3 py-3 font-bold">Tên trang & Slug</th>
                  <th className="px-3 py-3 font-bold">SEO Title</th>
                  <th className="px-3 py-3 font-bold">Meta Description</th>
                  <th className="w-24 px-3 py-3 text-center font-bold">Trạng thái</th>
                  <th className="w-36 rounded-tr-xl px-3 py-3 text-center font-bold">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-emerald-50/40">
                    <td className="px-3 py-3 text-center text-slate-500">{idx + 1}</td>
                    <td className="px-3 py-3">
                      <div className="font-bold text-slate-900">{p.title}</div>
                      <div className="text-emerald-700">/{p.slug}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-700">{p.seo_title || "—"}</td>
                    <td className="px-3 py-3 text-slate-600">{p.summary || "—"}</td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${p.status === 1 ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>
                        {p.status === 1 ? "Hiển thị" : "Ẩn"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button type="button" onClick={() => openEdit(p)} className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700">
                          <Pencil className="h-3 w-3" />
                          Sửa
                        </button>
                        <button type="button" onClick={() => setDeleting(p)} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700">
                          <Trash2 className="h-3 w-3" />
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? "Cập nhật Trang tĩnh & SEO" : "Thêm trang tĩnh SEO"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSave(e)} className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Tên trang *</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Slug</label>
                <input value={slug} onChange={(e) => setSlug(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">SEO Title</label>
                <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Meta Description</label>
                <textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Trạng thái</label>
                <select value={statusVal} onChange={(e) => setStatusVal(e.target.value as "0" | "1")} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
                  <option value="1">Hiển thị</option>
                  <option value="0">Ẩn</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Nội dung trang tĩnh</label>
                <AdminRichTextEditor value={content} onChange={setContent} />
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700">Hủy bỏ</button>
                <button type="submit" disabled={saving} className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold">
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Đang lưu..." : "Lưu trang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xác nhận xóa trang tĩnh"
        description="Trang tĩnh sẽ bị xóa mềm khỏi bảng quản trị SEO và Sitemap."
        confirmLabel="Xóa trang"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
