"use client";

import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, Save, UserCheck } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { AdminRole } from "@/features/admin-users/schema";
import { ADMIN_ROLE_LABELS } from "./admin-nav";

interface AdminProfileState {
  id: string;
  username: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: AdminRole;
  intro: string;
}

export function AdminProfileView() {
  const [profile, setProfile] = useState<AdminProfileState | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = (tone: "success" | "error", message: string) =>
    setToast({ id: String(Date.now()), tone, message });

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/profile");
        const json = (await res.json()) as {
          ok: boolean;
          profile?: {
            id: string;
            username: string;
            fullName: string;
            email: string;
            phoneNumber: string | null;
            role: AdminRole;
            intro: string | null;
          };
        };
        if (res.ok && json.ok && json.profile) {
          setProfile({
            ...json.profile,
            phoneNumber: json.profile.phoneNumber ?? "",
            intro: json.profile.intro ?? "",
          });
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSavingProfile(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profile.fullName,
          phoneNumber: profile.phoneNumber || null,
          intro: profile.intro || null,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể cập nhật hồ sơ.");
        return;
      }
      notify("success", "Đã cập nhật hồ sơ quản trị viên.");
    } catch {
      notify("error", "Lỗi kết nối máy chủ.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      notify("error", "Mật khẩu xác nhận không khớp.");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "password",
          currentPassword,
          newPassword,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Đổi mật khẩu thất bại.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      notify("success", json.message ?? "Đã đổi mật khẩu thành công.");
    } catch {
      notify("error", "Lỗi kết nối máy chủ.");
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading || !profile) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          HỒ SƠ QUẢN TRỊ VIÊN
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Cập nhật thông tin cá nhân và đổi mật khẩu bảo mật (tự động thu hồi phiên cũ).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <UserCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">
              Thông tin tài khoản
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Tên đăng nhập
              </label>
              <input
                type="text"
                disabled
                value={profile.username}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Vai trò quản trị
              </label>
              <input
                type="text"
                disabled
                value={ADMIN_ROLE_LABELS[profile.role]}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-emerald-700"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Email
            </label>
            <input
              type="email"
              disabled
              value={profile.email}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500"
            />
          </div>

          <div>
            <label
              htmlFor="admin-fullname"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Họ và tên <span className="text-rose-500">*</span>
            </label>
            <input
              id="admin-fullname"
              type="text"
              required
              value={profile.fullName}
              onChange={(e) =>
                setProfile((p) => (p ? { ...p, fullName: e.target.value } : p))
              }
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label
              htmlFor="admin-phone"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Số điện thoại
            </label>
            <input
              id="admin-phone"
              type="text"
              value={profile.phoneNumber}
              onChange={(e) =>
                setProfile((p) =>
                  p ? { ...p, phoneNumber: e.target.value } : p,
                )
              }
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="nz-btn-green inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? "Đang lưu..." : "Lưu thông tin"}
          </button>
        </form>

        <form
          onSubmit={(e) => void handleChangePassword(e)}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <KeyRound className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">Đổi mật khẩu</h2>
          </div>

          <div>
            <label
              htmlFor="admin-cur-pw"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Mật khẩu hiện tại
            </label>
            <input
              id="admin-cur-pw"
              type="password"
              required
              minLength={6}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label
              htmlFor="admin-new-pw"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Mật khẩu mới
            </label>
            <input
              id="admin-new-pw"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label
              htmlFor="admin-cf-pw"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Xác nhận mật khẩu mới
            </label>
            <input
              id="admin-cf-pw"
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="nz-btn-green inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {savingPassword ? "Đang cập nhật..." : "Đổi mật khẩu"}
          </button>
        </form>
      </div>

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
