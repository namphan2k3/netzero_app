"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { AdminProfileEntity, AdminRole } from "@/features/admin-users/schema";
import { AdminRichTextEditor } from "./admin-rich-text-editor";

interface AdminUserFormViewProps {
  mode: "create" | "edit";
  initialUser?: AdminProfileEntity | null;
  currentAdminId: string;
}

export function AdminUserFormView({
  mode,
  initialUser,
  currentAdminId,
}: AdminUserFormViewProps) {
  const router = useRouter();
  const isSelf = Boolean(initialUser && initialUser.id === currentAdminId);

  const [role, setRole] = useState<AdminRole>(initialUser?.role ?? "admin");
  const [fullName, setFullName] = useState(initialUser?.full_name ?? "");
  const [username, setUsername] = useState(initialUser?.username ?? "");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState(initialUser?.email ?? "");
  const [phoneNumber, setPhoneNumber] = useState(initialUser?.phone_number ?? "");
  const [intro, setIntro] = useState(initialUser?.intro ?? "");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload =
        mode === "edit" && initialUser
          ? {
              username: username.trim(),
              fullName: fullName.trim(),
              email: email.trim(),
              phoneNumber: phoneNumber.trim() || null,
              ...(password.trim() ? { password: password.trim() } : {}),
              intro: intro || null,
              role,
              status: initialUser.status,
            }
          : {
              username: username.trim(),
              fullName: fullName.trim(),
              email: email.trim(),
              phoneNumber: phoneNumber.trim() || null,
              ...(password.trim() ? { password: password.trim() } : {}),
              role,
              status: 1,
            };

      const url =
        mode === "edit" && initialUser
          ? `/api/admin/users/${initialUser.id}`
          : "/api/admin/users";
      const res = await fetch(url, {
        method: mode === "edit" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setToast({
          id: String(Date.now()),
          tone: "error",
          message: json.error ?? "Lưu người dùng thất bại.",
        });
        return;
      }
      router.push("/admin/users");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        {mode === "edit" ? "Cập nhật người dùng" : "Thêm người dùng"}
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            {mode === "edit" ? "Thông tin người dùng" : "Thêm người dùng mới"}
          </h2>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Link>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-3xl space-y-4">
          {mode === "edit" && (
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
              <label htmlFor="usr-role" className="text-sm font-medium text-slate-700 sm:text-right">
                Phân quyền <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-3">
                <select
                  id="usr-role"
                  required
                  disabled={isSelf}
                  value={role}
                  onChange={(e) => setRole(e.target.value as AdminRole)}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-admin-green disabled:bg-slate-100"
                >
                  <option value="admin">Quản trị</option>
                  <option value="staff">Nhân viên</option>
                  <option value="user">Cộng tác viên</option>
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="usr-name" className="text-sm font-medium text-slate-700 sm:text-right">
              Họ tên <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="usr-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="usr-username" className="text-sm font-medium text-slate-700 sm:text-right">
              Tên đăng nhập <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="usr-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          {mode === "edit" && (
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
              <label htmlFor="usr-pw-edit" className="text-sm font-medium text-slate-700 sm:text-right">
                Mật khẩu
              </label>
              <div className="sm:col-span-3">
                <input
                  id="usr-pw-edit"
                  type="text"
                  minLength={6}
                  placeholder="Nhập mật khẩu mới (nếu cập nhật)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="usr-email" className="text-sm font-medium text-slate-700 sm:text-right">
              Email <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="usr-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="usr-phone" className="text-sm font-medium text-slate-700 sm:text-right">
              Số điện thoại
            </label>
            <div className="sm:col-span-3">
              <input
                id="usr-phone"
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          {mode === "create" && (
            <>
              <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
                <label htmlFor="usr-pw-create" className="text-sm font-medium text-slate-700 sm:text-right">
                  Mật khẩu <span className="text-rose-600">*</span>
                </label>
                <div className="sm:col-span-3">
                  <input
                    id="usr-pw-create"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
                <label htmlFor="usr-role-create" className="text-sm font-medium text-slate-700 sm:text-right">
                  Phân quyền <span className="text-rose-600">*</span>
                </label>
                <div className="sm:col-span-3">
                  <select
                    id="usr-role-create"
                    required
                    value={role}
                    onChange={(e) => setRole(e.target.value as AdminRole)}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-admin-green"
                  >
                    <option value="admin">Quản trị</option>
                    <option value="staff">Nhân viên</option>
                    <option value="user">Cộng tác viên</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {mode === "edit" && (
            <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
              <span className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
                Giới thiệu
              </span>
              <div className="sm:col-span-3">
                <AdminRichTextEditor value={intro} onChange={setIntro} minHeight={160} />
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-3 border-t border-admin-divider pt-4">
            <button
              type="submit"
              disabled={saving}
              className="nz-btn-green inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Đang lưu..." : mode === "edit" ? "Cập nhật" : "Thêm người dùng"}
            </button>
            <Link
              href="/admin/users"
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Quay lại
            </Link>
          </div>
        </form>
      </section>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
