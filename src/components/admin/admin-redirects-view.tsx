"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";

interface RedirectRow {
  id: string;
  source_path: string;
  target_path: string;
  sort: number;
  status: 0 | 1;
  updated_at: string;
}

export function AdminRedirectsView() {
  const [items, setItems] = useState<RedirectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RedirectRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<RedirectRow | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [sourcePath, setSourcePath] = useState("");
  const [targetPath, setTargetPath] = useState("");
  const [sort, setSort] = useState("0");
  const [statusVal, setStatusVal] = useState<"0" | "1">("1");

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/redirects");
      const json = (await res.json()) as { ok: boolean; items?: RedirectRow[]; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải danh sách chuyển hướng.");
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
    setSourcePath("/");
    setTargetPath("/");
    setSort(String(items.length + 1));
    setStatusVal("1");
    setModalOpen(true);
  }

  function openEdit(r: RedirectRow) {
    setEditing(r);
    setSourcePath(r.source_path);
    setTargetPath(r.target_path);
    setSort(String(r.sort));
    setStatusVal(String(r.status) as "0" | "1");
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        source_path: sourcePath,
        target_path: targetPath,
        sort: Number(sort) || 0,
        status: Number(statusVal) as 0 | 1,
      };
      const url = editing
        ? `/api/admin/redirects/${editing.id}`
        : "/api/admin/redirects";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu chuyển hướng thất bại.");
        return;
      }
      setModalOpen(false);
      notify("success", editing ? "Đã cập nhật chuyển hướng." : "Đã thêm chuyển hướng URL.");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/admin/redirects/${deleting.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        notify("success", "Đã xóa chuyển hướng URL.");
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
            Quản lý chuyển hướng (SEO Redirects)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Ánh xạ các đường dẫn cũ sang đường dẫn mới nhằm bảo toàn thứ hạng tìm kiếm và liên kết chia sẻ.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm">
          <Plus className="h-4 w-4" />
          Thêm chuyển hướng
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        {loading ? (
          <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
            Chưa có cấu hình chuyển hướng nào. Bấm &ldquo;Thêm chuyển hướng&rdquo; để tạo mới.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse text-left text-xs">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-11 rounded-tl-xl px-3 py-3 text-center font-bold">STT</th>
                  <th className="px-3 py-3 font-bold">Đường dẫn nguồn → Đích</th>
                  <th className="w-16 px-3 py-3 text-center font-bold">Thứ tự</th>
                  <th className="w-24 px-3 py-3 text-center font-bold">Trạng thái</th>
                  <th className="w-36 rounded-tr-xl px-3 py-3 text-center font-bold">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-emerald-50/40">
                    <td className="px-3 py-3 text-center text-slate-500">{idx + 1}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-800">{r.source_path}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">{r.target_path}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">{r.sort}</td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${r.status === 1 ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>
                        {r.status === 1 ? "Hoạt động" : "Tắt"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button type="button" onClick={() => openEdit(r)} className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700">
                          <Pencil className="h-3 w-3" />
                          Sửa
                        </button>
                        <button type="button" onClick={() => setDeleting(r)} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700">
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
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? "Cập nhật chuyển hướng" : "Thêm chuyển hướng URL"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSave(e)} className="space-y-3 p-5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Đường dẫn nguồn (source_path) *</label>
                <input required value={sourcePath} onChange={(e) => setSourcePath(e.target.value)} placeholder="/duong-dan-cu" className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Đường dẫn đích (target_path) *</label>
                <input required value={targetPath} onChange={(e) => setTargetPath(e.target.value)} placeholder="/tin-tuc" className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Thứ tự</label>
                  <input type="number" min={0} value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Trạng thái</label>
                  <select value={statusVal} onChange={(e) => setStatusVal(e.target.value as "0" | "1")} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
                    <option value="1">Hoạt động</option>
                    <option value="0">Tắt</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700">Hủy bỏ</button>
                <button type="submit" disabled={saving} className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold">
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Đang lưu..." : "Lưu chuyển hướng"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xác nhận xóa chuyển hướng"
        description="Quy tắc chuyển hướng URL này sẽ bị xóa vĩnh viễn."
        confirmLabel="Xóa"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
