"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Save,
  UserCircle2,
} from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { SaasShellUser } from "@/lib/saas-shell-data";

interface ProfileFormProps {
  initialUser: SaasShellUser;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NZ";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function ProfileForm({ initialUser }: ProfileFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialUser.fullName);
  const [companyName, setCompanyName] = useState(initialUser.companyName ?? "");
  const [companyField, setCompanyField] = useState(
    initialUser.companyField ?? "",
  );
  const [address, setAddress] = useState(initialUser.address ?? "");
  const [phoneNumber, setPhoneNumber] = useState(initialUser.phoneNumber ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initialUser.avatarUrl ?? "");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      setToast({
        id: String(Date.now()),
        tone: "error",
        message: "Xác nhận mật khẩu mới không khớp.",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          companyName,
          companyField,
          address,
          phoneNumber,
          avatarUrl,
          ...(newPassword ? { newPassword, confirmPassword } : {}),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setToast({
          id: String(Date.now()),
          tone: "error",
          message: data.error ?? "Không thể cập nhật hồ sơ.",
        });
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      setToast({
        id: String(Date.now()),
        tone: "success",
        message: data.message ?? "Đã lưu thay đổi hồ sơ tài khoản.",
      });
      router.refresh();
    } catch {
      setToast({
        id: String(Date.now()),
        tone: "error",
        message: "Không thể kết nối tới máy chủ.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-heading-section font-black tracking-tight text-slate-900">
          Hồ sơ tài khoản
        </h1>
        <p className="text-body-sub text-slate-600">
          Quản lý thông tin cá nhân, doanh nghiệp và bảo mật đăng nhập của bạn.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile Information Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-primary text-heading-card font-black text-white shadow-sm">
              {getInitials(fullName || initialUser.fullName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-title-card font-bold text-slate-900">
                  {fullName || initialUser.fullName}
                </h2>
                <span className="rounded-full bg-brand-primary-light px-2.5 py-0.5 text-caption-min font-bold text-brand-primary">
                  {initialUser.isParent
                    ? "Tài khoản quản trị chính"
                    : "Tài khoản thành viên"}
                </span>
              </div>
              <p className="mt-0.5 text-caption-pill text-slate-500">
                {initialUser.email}
              </p>
            </div>
          </div>

          <div className="mb-4 flex items-center gap-2 text-title-card font-bold text-slate-900">
            <UserCircle2
              className="h-5 w-5 text-brand-primary"
              aria-hidden="true"
            />
            <span>Thông tin tài khoản</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="profile-fullname"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
              >
                Họ và tên <span className="text-rose-600">*</span>
              </label>
              <input
                id="profile-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
              >
                Email đăng nhập
              </label>
              <input
                id="profile-email"
                type="email"
                value={initialUser.email}
                disabled
                className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-body-sub text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="profile-company"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
              >
                Tên công ty
              </label>
              <input
                id="profile-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Nhập tên công ty / tập đoàn"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-field"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
              >
                Lĩnh vực hoạt động
              </label>
              <input
                id="profile-field"
                type="text"
                value={companyField}
                onChange={(e) => setCompanyField(e.target.value)}
                placeholder="Ví dụ: Sản xuất công nghiệp, Năng lượng..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
              >
                Số điện thoại
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="09xx xxx xxx"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-avatar"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
              >
                Đường dẫn ảnh đại diện (tùy chọn)
              </label>
              <input
                id="profile-avatar"
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="profile-address"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
              >
                Địa chỉ liên hệ
              </label>
              <input
                id="profile-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Nhập địa chỉ trụ sở / văn phòng"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>
          </div>
        </section>

        {/* Password Change Section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2 text-title-card font-bold text-slate-900">
            <KeyRound
              className="h-5 w-5 text-brand-primary"
              aria-hidden="true"
            />
            <span>Đổi mật khẩu (để trống nếu không thay đổi)</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="profile-new-password"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
              >
                Mật khẩu mới
              </label>
              <div className="relative">
                <input
                  id="profile-new-password"
                  type={showNewPass ? "text" : "password"}
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-11 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass((p) => !p)}
                  aria-label={showNewPass ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700"
                >
                  {showNewPass ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-confirm-password"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
              >
                Xác nhận mật khẩu mới
              </label>
              <input
                id="profile-confirm-password"
                type={showNewPass ? "text" : "password"}
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={saving}
              className="btn-md inline-flex items-center gap-2 bg-brand-primary text-white shadow-sm transition hover:bg-brand-primary-hover disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{saving ? "Đang lưu thay đổi..." : "Lưu thay đổi"}</span>
            </button>
          </div>
        </section>
      </form>

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
