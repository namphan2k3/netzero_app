"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { SeoRedirectEntity } from "@/features/cms/schema";

function splitDateTime(raw: string): { time: string; date: string } {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return { time: raw, date: "" };
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return { time: `${hh}:${mm}`, date: `${dd}/${mo}/${d.getFullYear()}` };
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
    <div className="space-y-3">
      <h1 className="text-center text-2xl font-normal text-admin-ink">
        Quản lý chuyển hướng
      </h1>

      <div>
        <Link
          href="/admin/redirects/create"
          className="nz-btn-green inline-flex min-w-[185px] items-center justify-center gap-1.5 rounded-[3px] px-5 py-2 text-[13px] font-medium"
        >
          <Plus className="h-4 w-4" />
          Thêm chuyển hướng
        </Link>
      </div>

      <section className="rounded border border-admin-divider bg-white p-4 shadow-none">
        <div className="mb-3 border-b border-admin-divider pb-2.5">
          <h2 className="text-[17px] font-normal text-admin-ink">
            Danh sách chuyển hướng
          </h2>
        </div>

        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-admin-ink">
          <div className="flex items-center gap-1.5">
            <span>Show</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-7 rounded border border-slate-300 bg-white px-2 text-[13px]"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>entries</span>
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="redirects-search">Search:</label>
            <input
              id="redirects-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-7 w-48 rounded border border-slate-300 bg-white px-2 text-[13px] outline-none focus:border-admin-green"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded bg-slate-100" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse text-[13px]">
              <thead>
                <tr className="bg-admin-green text-white">
                  <th className="w-12 px-2.5 py-2 text-center font-semibold">STT</th>
                  <th className="px-2.5 py-2 text-center font-semibold">Link gốc</th>
                  <th className="px-2.5 py-2 text-center font-semibold">Link thay thế</th>
                  <th className="w-24 px-2.5 py-2 text-center font-semibold">Thêm lúc</th>
                  <th className="w-24 px-2.5 py-2 text-center font-semibold">Cập nhật</th>
                  <th className="w-24 px-2.5 py-2 text-center font-semibold">Cập nhật cuối</th>
                  <th className="w-16 px-2.5 py-2 text-center font-semibold">Sắp xếp</th>
                  <th className="w-24 px-2.5 py-2 text-center font-semibold">Trạng thái</th>
                  <th className="w-28 px-2.5 py-2 text-center font-semibold">Hành động</th>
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
                  pagedItems.map((r, idx) => {
                    const created = splitDateTime(r.created_at);
                    const updated = splitDateTime(r.updated_at);
                    return (
                      <tr key={r.id} className="hover:bg-admin-bg/80">
                        <td className="px-2.5 py-2 text-center text-admin-ink">
                          {startIdx + idx + 1}
                        </td>
                        <td className="px-2.5 py-2 text-admin-ink">{r.source_path}</td>
                        <td className="px-2.5 py-2 text-admin-ink">{r.target_path}</td>
                        <td className="whitespace-nowrap px-2.5 py-2 text-center text-[13px] leading-tight text-admin-ink">
                          <div>{created.time}</div>
                          {created.date && <div>{created.date}</div>}
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-2 text-center text-[13px] leading-tight text-admin-ink">
                          <div>{updated.time}</div>
                          {updated.date && <div>{updated.date}</div>}
                        </td>
                        <td className="px-2.5 py-2 text-center text-[13px] text-admin-ink">
                          admin
                        </td>
                        <td className="px-2.5 py-2 text-center text-admin-ink">{r.sort}</td>
                        <td className="px-2.5 py-2 text-center">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
                              r.status === 1
                                ? "bg-admin-green text-white"
                                : "bg-admin-danger text-white"
                            }`}
                          >
                            {r.status === 1 ? "Hiển thị" : "Không hiển thị"}
                          </span>
                        </td>
                        <td className="px-2.5 py-2">
                          <div className="flex flex-col items-center gap-1.5">
                            <Link
                              href={`/admin/redirects/${r.id}/edit`}
                              className="inline-flex w-[96px] items-center justify-center gap-1.5 rounded-[3px] bg-admin-primary px-2.5 py-1.5 text-xs font-medium text-white hover:bg-admin-primary-hover"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Cập nhật
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeleting(r)}
                              className="inline-flex w-[96px] items-center justify-center gap-1.5 rounded-[3px] bg-admin-danger px-2.5 py-1.5 text-xs font-medium text-white hover:bg-admin-danger-hover"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-admin-ink">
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
              className="bg-admin-pager px-3 py-1.5 text-admin-ink hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Previous
            </button>
            <span className="border-x border-slate-300 bg-admin-pager-active px-3 py-1.5 font-semibold text-slate-700">
              {safePage}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="bg-admin-pager px-3 py-1.5 text-admin-ink hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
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
