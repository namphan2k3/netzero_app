"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, Save, ShieldAlert, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { AdminRole } from "@/features/admin-users/schema";

interface AdminUserRow {
  id: string;
  username: string;
  full_name: string;
  email: string;
  phone_number: string | null;
  intro?: string | null;
  role: AdminRole;
  status: 0 | 1;
  updated_at: string;
}

const ROLE_BADGE: Record<AdminRole, { label: string; cls: string }> = {
  admin: { label: "Quản trị", cls: "bg-admin-green text-white" },
  staff: { label: "Nhân viên", cls: "bg-sky-600 text-white" },
  user: { label: "Cộng tác viên", cls: "bg-amber-600 text-white" },
};

export function AdminUsersView() {
  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [currentAdminId, setCurrentAdminId] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<AdminUserRow | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [intro, setIntro] = useState("");
  const [role, setRole] = useState<AdminRole>("staff");
  const [statusVal, setStatusVal] = useState<"0" | "1">("1");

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

  function openCreate() {
    setEditing(null);
    setUsername("");
    setFullName("");
    setEmail("");
    setPhoneNumber("");
    setPassword("");
    setIntro("");
    setRole("staff");
    setStatusVal("1");
    setModalOpen(true);
  }

  function openEdit(u: AdminUserRow) {
    setEditing(u);
    setUsername(u.username);
    setFullName(u.full_name);
    setEmail(u.email);
    setPhoneNumber(u.phone_number ?? "");
    setPassword("");
    setIntro(u.intro ?? "");
    setRole(u.role);
    setStatusVal(String(u.status) as "0" | "1");
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = editing
        ? {
            fullName,
            phoneNumber: phoneNumber || null,
            intro: intro || null,
            ...(password.trim() ? { password: password.trim() } : {}),
            role,
            status: Number(statusVal) as 0 | 1,
          }
        : {
            username,
            fullName,
            email,
            phoneNumber: phoneNumber || null,
            intro: intro || null,
            ...(password.trim() ? { password: password.trim() } : {}),
            role,
            status: Number(statusVal) as 0 | 1,
          };
      const url = editing ? `/api/admin/users/${editing.id}` : "/api/admin/users";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu tài khoản quản trị thất bại.");
        return;
      }
      setModalOpen(false);
      notify(
        "success",
        editing
          ? "Đã cập nhật phân quyền quản trị viên."
          : "Đã tạo tài khoản quản trị viên mới.",
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  }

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
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        Quản lý người dùng
      </h1>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <button
            type="button"
            onClick={openCreate}
            className="nz-btn-green inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Thêm người dùng
          </button>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <span>Show</span>
            <select
              aria-label="Số dòng hiển thị"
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
            </select>
            <span>entries</span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="admin-users-search">Search:</label>
            <input
              id="admin-users-search"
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
            <table className="w-full table-auto border-collapse text-center text-sm">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-14 px-3 py-3 text-center font-semibold">STT</th>
                  <th className="px-3 py-3 text-center font-semibold">Họ tên</th>
                  <th className="px-3 py-3 text-center font-semibold">Tên đăng nhập</th>
                  <th className="px-3 py-3 text-center font-semibold">Email</th>
                  <th className="px-3 py-3 text-center font-semibold">Số điện thoại</th>
                  <th className="w-32 px-3 py-3 text-center font-semibold">Phân quyền</th>
                  <th className="w-36 px-3 py-3 text-center font-semibold">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pagedItems.map((u, idx) => {
                  const isSelf = u.id === currentAdminId;
                  return (
                    <tr key={u.id} className="hover:bg-admin-bg/80">
                      <td className="px-3 py-3 text-slate-600">{startIdx + idx + 1}</td>
                      <td className="px-3 py-3 text-slate-700">{u.full_name}</td>
                      <td className="px-3 py-3 font-semibold text-slate-800">{u.username}</td>
                      <td className="px-3 py-3 text-slate-700">{u.email}</td>
                      <td className="px-3 py-3 text-slate-700">{u.phone_number ?? ""}</td>
                      <td className="px-3 py-3 text-center">
                        <span className={`inline-flex rounded-full px-3 py-0.5 text-xs font-semibold ${ROLE_BADGE[u.role].cls}`}>
                          {ROLE_BADGE[u.role].label}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(u)}
                            className="inline-flex w-28 items-center justify-center gap-1.5 bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Cập nhật
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            title={isSelf ? "Không thể tự xóa tài khoản đang đăng nhập" : "Xóa tài khoản"}
                            onClick={() => setDeleting(u)}
                            className="inline-flex w-28 items-center justify-center gap-1.5 bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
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
          </div>
        )}
      </section>

      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? "Cập nhật tài khoản quản trị" : "Thêm tài khoản quản trị"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSave(e)} className="space-y-3 p-5 text-xs">
              {editing?.id === currentAdminId && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  Không thể tự hạ quyền hoặc tự khóa tài khoản đang đăng nhập.
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Họ tên *</label>
                  <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Tên đăng nhập *</label>
                  <input required disabled={Boolean(editing)} value={username} onChange={(e) => setUsername(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-100" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Email *</label>
                  <input required type="email" disabled={Boolean(editing)} value={email} onChange={(e) => setEmail(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-100" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Số điện thoại</label>
                  <input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Phân quyền</label>
                  <select
                    disabled={editing?.id === currentAdminId}
                    value={role}
                    onChange={(e) => setRole(e.target.value as AdminRole)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm disabled:bg-slate-100"
                  >
                    <option value="admin">Quản trị (Toàn quyền)</option>
                    <option value="staff">Nhân viên (Hệ số + Cài đặt + Duyệt KH)</option>
                    <option value="user">Cộng tác viên (Nội dung CMS & SEO)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Trạng thái</label>
                  <select
                    disabled={editing?.id === currentAdminId}
                    value={statusVal}
                    onChange={(e) => setStatusVal(e.target.value as "0" | "1")}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm disabled:bg-slate-100"
                  >
                    <option value="1">Hoạt động</option>
                    <option value="0">Tạm khóa</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">
                    {editing ? "Đổi mật khẩu (để trống nếu giữ nguyên)" : "Mật khẩu đăng nhập *"}
                  </label>
                  <input
                    type="password"
                    required={!editing}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editing ? "Nhập mật khẩu mới tối thiểu 6 ký tự..." : "Tối thiểu 6 ký tự"}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">Giới thiệu / Ghi chú</label>
                  <textarea
                    rows={2}
                    value={intro}
                    onChange={(e) => setIntro(e.target.value)}
                    placeholder="Thông tin giới thiệu ngắn về quản trị viên..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700">Hủy bỏ</button>
                <button type="submit" disabled={saving} className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold">
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Đang lưu..." : "Lưu tài khoản"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xác nhận xóa tài khoản quản trị"
        description="Tài khoản quản trị sẽ bị khóa, thu hồi mọi phiên đăng nhập và xóa mềm."
        confirmLabel="Xóa tài khoản"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
