"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { AdminRole } from "@/features/admin-users/schema";

interface AdminUserRow {
  id: string;
  username: string;
  full_name: string;
  email: string;
  phone_number: string | null;
  role: AdminRole;
  status: 0 | 1;
}

const ROLE_BADGE: Record<AdminRole, { label: string; cls: string }> = {
  admin: { label: "Quản trị", cls: "bg-admin-green text-white" },
  staff: { label: "Nhân viên", cls: "bg-admin-primary text-white" },
  user: { label: "Cộng tác viên", cls: "bg-amber-600 text-white" },
};

export function AdminUsersView() {
  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [currentAdminId, setCurrentAdminId] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<AdminUserRow | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const json = (await res.json()) as {
        ok: boolean;
        currentAdminId?: string;
        items?: AdminUserRow[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải danh sách quản trị viên.");
        return;
      }
      setCurrentAdminId(json.currentAdminId ?? "");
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
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q),
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedItems = filtered.slice(startIdx, startIdx + pageSize);

  async function handleConfirmDelete() {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/admin/users/${deleting.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Xóa tài khoản quản trị thất bại.");
        return;
      }
      notify("success", "Đã xóa tài khoản quản trị.");
      await loadData();
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-3">
      <h1 className="text-center text-2xl font-normal text-admin-ink">
        Quản lý người dùng
      </h1>

      <section className="rounded border border-admin-divider bg-white p-4 shadow-none">
        <div className="mb-3">
          <Link
            href="/admin/users/create"
            className="nz-btn-green inline-flex min-w-[185px] items-center justify-center gap-1.5 rounded-[3px] px-5 py-2 text-[13px] font-medium"
          >
            <Plus className="h-4 w-4" />
            Thêm người dùng
          </Link>
        </div>

        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-admin-ink">
          <div className="flex items-center gap-1.5">
            <span>Show</span>
            <select
              aria-label="Số dòng hiển thị"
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
            <label htmlFor="admin-users-search">Search:</label>
            <input
              id="admin-users-search"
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
            <table className="w-full table-auto border-collapse text-center text-[13px]">
              <thead>
                <tr className="bg-admin-green text-white">
                  <th className="w-12 px-2.5 py-2 text-center font-semibold">STT</th>
                  <th className="px-2.5 py-2 text-center font-semibold">Họ tên</th>
                  <th className="px-2.5 py-2 text-center font-semibold">Tên đăng nhập</th>
                  <th className="px-2.5 py-2 text-center font-semibold">Email</th>
                  <th className="px-2.5 py-2 text-center font-semibold">Số điện thoại</th>
                  <th className="w-32 px-2.5 py-2 text-center font-semibold">Phân quyền</th>
                  <th className="w-28 px-2.5 py-2 text-center font-semibold">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pagedItems.map((u, idx) => {
                  const isSelf = u.id === currentAdminId;
                  return (
                    <tr key={u.id} className="hover:bg-admin-bg/80">
                      <td className="px-2.5 py-2 text-admin-ink">{startIdx + idx + 1}</td>
                      <td className="px-2.5 py-2 text-admin-ink">{u.full_name}</td>
                      <td className="px-2.5 py-2 font-medium text-admin-ink">{u.username}</td>
                      <td className="px-2.5 py-2 text-admin-ink">{u.email}</td>
                      <td className="px-2.5 py-2 text-admin-ink">{u.phone_number ?? ""}</td>
                      <td className="px-2.5 py-2 text-center">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${ROLE_BADGE[u.role].cls}`}>
                          {ROLE_BADGE[u.role].label}
                        </span>
                      </td>
                      <td className="px-2.5 py-2">
                        <div className="flex flex-col items-center gap-1.5">
                          <Link
                            href={`/admin/users/${u.id}/edit`}
                            className="inline-flex w-[96px] items-center justify-center gap-1.5 rounded-[3px] bg-admin-primary px-2.5 py-1.5 text-xs font-medium text-white hover:bg-admin-primary-hover"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Cập nhật
                          </Link>
                          <button
                            type="button"
                            disabled={isSelf}
                            title={isSelf ? "Không thể tự xóa tài khoản đang đăng nhập" : "Xóa tài khoản"}
                            onClick={() => setDeleting(u)}
                            className="inline-flex w-[96px] items-center justify-center gap-1.5 rounded-[3px] bg-admin-danger px-2.5 py-1.5 text-xs font-medium text-white hover:bg-admin-danger-hover disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xác nhận xóa người dùng"
        description={`Bạn có muốn xóa người dùng "${deleting?.full_name ?? ""}"?`}
        confirmLabel="Xóa"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
