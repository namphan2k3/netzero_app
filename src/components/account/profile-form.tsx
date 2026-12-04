"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Pencil } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { SaasShellUser } from "@/lib/saas-shell-data";

interface ProfileFormProps {
  initialUser: SaasShellUser;
}

function getInitial(name: string): string {
  const cleaned = name.trim();
  return cleaned ? cleaned[0]!.toUpperCase() : "N";
}

export function ProfileForm({ initialUser }: ProfileFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(initialUser.fullName);
  const [companyName, setCompanyName] = useState(initialUser.companyName ?? "");
  const [companyField, setCompanyField] = useState(
    initialUser.companyField ?? "",
  );
  const [address, setAddress] = useState(initialUser.address ?? "");
  const [phoneNumber, setPhoneNumber] = useState(initialUser.phoneNumber ?? "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialUser.avatarUrl,
  );
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function showToast(tone: ToastMessage["tone"], message: string) {
    setToast({ id: String(Date.now()), tone, message });
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 180_000) {
      showToast(
        "warning",
        "Ảnh đại diện nên nhỏ hơn 180KB để tải nhanh và ổn định.",
      );
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast("error", "Vui lòng nhập họ tên.");
      return;
    }
    if (newPassword && newPassword.length < 6) {
      showToast("error", "Mật khẩu mới phải có ít nhất 6 ký tự.");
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
          ...(newPassword
            ? { newPassword, confirmPassword: newPassword }
            : {}),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showToast("error", data.error ?? "Cập nhật hồ sơ thất bại.");
        return;
      }
      setNewPassword("");
      showToast("success", data.message ?? "Đã lưu thay đổi thành công.");
      router.refresh();
    } catch {
      showToast("error", "Không thể kết nối tới máy chủ.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl space-y-6 pb-10">
      <h1 className="text-heading-card font-black uppercase tracking-tight text-slate-900">
        HỒ SƠ TÀI KHOẢN
      </h1>

      <form onSubmit={handleSubmit} noValidate className="space-y-1">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Avatar Header Row matching profile.blade.php */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Đổi ảnh đại diện"
              className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-heading-card font-bold text-white shadow-sm"
            >
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={fullName}
                  width={64}
                  height={64}
                  unoptimized
                  className="h-16 w-16 rounded-full object-cover"
                />
              ) : (
                <span>{getInitial(fullName || initialUser.fullName)}</span>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm">
                <Pencil className="h-3 w-3" aria-hidden="true" />
              </span>
            </button>

            <div>
              <p className="text-body-std font-semibold text-slate-900">
                {fullName || initialUser.fullName}
              </p>
              <p className="text-caption-pill text-slate-500">
                {initialUser.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="nz-btn-green rounded-xl px-5 py-2.5 text-caption-pill shadow-sm"
          >
            Tải ảnh mới
          </button>
        </div>

        {/* Hairline Rows matching profile.blade.php */}
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <label
              htmlFor="profile-fullname"
              className="shrink-0 text-body-sub font-medium text-slate-800"
            >
              Họ tên
            </label>
            <input
              id="profile-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-body-sub text-slate-700 focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <label
              htmlFor="profile-company"
              className="shrink-0 text-body-sub font-medium text-slate-800"
            >
              Công ty
            </label>
            <input
              id="profile-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Nhập tên công ty"
              className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-body-sub text-slate-700 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <label
              htmlFor="profile-field"
              className="shrink-0 text-body-sub font-medium text-slate-800"
            >
              Lĩnh vực
            </label>
            <input
              id="profile-field"
              type="text"
              value={companyField}
              onChange={(e) => setCompanyField(e.target.value)}
              placeholder="Nhập lĩnh vực"
              className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-body-sub text-slate-700 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <label
              htmlFor="profile-address"
              className="shrink-0 text-body-sub font-medium text-slate-800"
            >
              Địa chỉ
            </label>
            <input
              id="profile-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Nhập địa chỉ"
              className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-body-sub text-slate-700 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <label
              htmlFor="profile-email"
              className="shrink-0 text-body-sub font-medium text-slate-800"
            >
              Email
            </label>
            <input
              id="profile-email"
              type="email"
              value={initialUser.email}
              readOnly
              className="w-full max-w-xs cursor-default border-0 bg-transparent text-right text-body-sub text-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <label
              htmlFor="profile-phone"
              className="shrink-0 text-body-sub font-medium text-slate-800"
            >
              Số điện thoại
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="Nhập số điện thoại"
              className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-body-sub text-slate-700 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <label
              htmlFor="profile-password"
              className="shrink-0 text-body-sub font-medium text-slate-800"
            >
              Mật khẩu mới
            </label>
            <input
              id="profile-password"
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới"
              className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-body-sub text-slate-700 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-8">
          <button
            type="submit"
            disabled={saving}
            className="nz-btn-green inline-flex items-center gap-2 rounded-lg px-6 py-2.5 text-caption-pill shadow-sm"
          >
            {saving && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
          </button>
        </div>
      </form>

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
