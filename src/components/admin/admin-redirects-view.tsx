"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { SeoRedirectEntity } from "@/features/cms/schema";

function formatDateTime(raw: string): string {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return `${hh}:${mm} ${dd}/${mo}/${d.getFullYear()}`;
}

export function AdminRedirectsView() {
  const [items, setItems] = useState<SeoRedirectEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<SeoRedirectEntity | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/redirects");
      const json = (await res.json()) as {
        ok: boolean;
        items?: SeoRedirectEntity[];
        error?: string;
      };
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (r) =>
        r.source_path.toLowerCase().includes(q) ||
        r.target_path.toLowerCase().includes(q),
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedItems = filtered.slice(startIdx, startIdx + pageSize);

  async function handleConfirmDelete() {
    if (!deleting) return;
    const res = await fetch(`/api/admin/redirects/${deleting.id}`, {
      method: "DELETE",
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setDeleting(null);
    if (!res.ok || !json.ok) {
      notify("error", json.error ?? "Xóa chuyển hướng thất bại.");
      return;
    }
    notify("success", "Đã xóa chuyển hướng.");
    await loadData();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        Quản lý chuyển hướng
      </h1>

      <div>
        <Link
          href="/admin/redirects/create"
          className="nz-btn-green inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          Thêm chuyển hướng
        </Link>
      </div>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-4 border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            Danh sách chuyển hướng
          </h2>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <span>Show</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-8 rounded border border-slate-300 bg-white px-2 text-sm"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>entries</span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="redirects-search">Search:</label>
            <input
              id="redirects-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-8 w-52 rounded border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-admin-green"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded bg-slate-100" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse text-sm">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-12 px-3 py-3 text-center font-semibold">STT</th>
                  <th className="px-3 py-3 text-center font-semibold">Link gốc</th>
                  <th className="px-3 py-3 text-center font-semibold">Link thay thế</th>
                  <th className="w-32 px-3 py-3 text-center font-semibold">Thêm lúc</th>
                  <th className="w-32 px-3 py-3 text-center font-semibold">Cập nhật</th>
                  <th className="w-28 px-3 py-3 text-center font-semibold">Cập nhật cuối</th>
                  <th className="w-20 px-3 py-3 text-center font-semibold">Sắp xếp</th>
                  <th className="w-28 px-3 py-3 text-center font-semibold">Trạng thái</th>
                  <th className="w-32 px-3 py-3 text-center font-semibold">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {pagedItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-3 py-10 text-center text-slate-500">
                      Không có dữ liệu nào.
                    </td>
                  </tr>
                ) : (
                  pagedItems.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-admin-bg/80">
                      <td className="px-3 py-2.5 text-center text-slate-600">
                        {startIdx + idx + 1}
                      </td>
                      <td className="px-3 py-2.5 text-slate-800">{r.source_path}</td>
                      <td className="px-3 py-2.5 text-sky-700">{r.target_path}</td>
                      <td className="px-3 py-2.5 text-center text-xs text-slate-600">
                        {formatDateTime(r.created_at)}
                      </td>
                      <td className="px-3 py-2.5 text-center text-xs text-slate-600">
                        {formatDateTime(r.updated_at)}
                      </td>
                      <td className="px-3 py-2.5 text-center text-xs text-slate-600">
                        admin
                      </td>
                      <td className="px-3 py-2.5 text-center text-slate-700">{r.sort}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            r.status === 1
                              ? "bg-admin-green text-white"
                              : "bg-rose-600 text-white"
                          }`}
                        >
                          {r.status === 1 ? "Hiển thị" : "Không hiển thị"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-col items-center gap-1.5">
                          <Link
                            href={`/admin/redirects/${r.id}/edit`}
                            className="inline-flex w-28 items-center justify-center gap-1.5 bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Cập nhật
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleting(r)}
                            className="inline-flex w-28 items-center justify-center gap-1.5 bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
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
        title="Xác nhận xóa chuyển hướng"
        description={`Bạn có muốn xóa chuyển hướng "${deleting?.source_path ?? ""}" này?`}
        confirmLabel="Xóa"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
