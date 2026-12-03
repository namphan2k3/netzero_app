"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, Save, Search, ShieldAlert, Trash2, X } from "lucide-react";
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
  admin: { label: "Quản trị", cls: "bg-emerald-100 text-emerald-800" },
  staff: { label: "Nhân viên", cls: "bg-sky-100 text-sky-800" },
  user: { label: "Cộng tác viên", cls: "bg-amber-100 text-amber-800" },
};

export function AdminUsersView() {
  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [currentAdminId, setCurrentAdminId] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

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
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Quản lý người dùng quản trị
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Phân quyền 3 vai trò (Quản trị / Nhân viên / Cộng tác viên); đổi vai trò hoặc khóa sẽ tự động thu hồi phiên cũ.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Thêm người dùng
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm họ tên, tên đăng nhập, email..."
              className="h-9 w-64 rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs outline-none focus:border-emerald-500"
            />
          </div>
          <span className="text-xs text-slate-500">
            Tổng <strong>{filtered.length}</strong> tài khoản quản trị
          </span>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse text-left text-xs">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-12 rounded-tl-xl px-3 py-3 text-center font-bold">STT</th>
                  <th className="px-3 py-3 font-bold">Họ tên</th>
                  <th className="px-3 py-3 font-bold">Tên đăng nhập</th>
                  <th className="px-3 py-3 font-bold">Email & SĐT</th>
                  <th className="w-32 px-3 py-3 text-center font-bold">Phân quyền</th>
                  <th className="w-28 px-3 py-3 text-center font-bold">Trạng thái</th>
                  <th className="w-36 rounded-tr-xl px-3 py-3 text-center font-bold">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((u, idx) => {
                  const isSelf = u.id === currentAdminId;
                  return (
                    <tr key={u.id} className="hover:bg-emerald-50/40">
                      <td className="px-3 py-2.5 text-center text-slate-500">{idx + 1}</td>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">
                        {u.full_name}
                        {isSelf && (
                          <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                            Đang đăng nhập
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-slate-700">{u.username}</td>
                      <td className="px-3 py-2.5">
                        <div className="text-slate-800">{u.email}</div>
                        {u.phone_number && <div className="text-slate-500">{u.phone_number}</div>}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${ROLE_BADGE[u.role].cls}`}>
                          {ROLE_BADGE[u.role].label}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${
                            u.status === 1
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {u.status === 1 ? "Hoạt động" : "Tạm khóa"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(u)}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                          >
                            <Pencil className="h-3 w-3" />
                            Sửa
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            title={isSelf ? "Không thể tự xóa tài khoản đang đăng nhập" : "Xóa tài khoản"}
                            onClick={() => setDeleting(u)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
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
