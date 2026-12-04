"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { CustomerProfileEntity } from "@/features/customers/schema";

interface EditSubUserViewProps {
  subUser: CustomerProfileEntity;
  companies: Array<{ id: string; name: string }>;
  initialCompanyId: string;
  initialPermissions: {
    canView: boolean;
    canAdd: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canExport: boolean;
  };
}

export function EditSubUserView({
  subUser,
  companies,
  initialCompanyId,
  initialPermissions,
}: EditSubUserViewProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(subUser.full_name ?? "");
  const [address, setAddress] = useState(subUser.address ?? "");
  const [phoneNumber, setPhoneNumber] = useState(subUser.phone_number ?? "");
  const [email, setEmail] = useState(subUser.email);
  const [password, setPassword] = useState("");
  const [companyId, setCompanyId] = useState(
    initialCompanyId || companies[0]?.id || "",
  );
  const [canAdd, setCanAdd] = useState(initialPermissions.canAdd);
  const [canView, setCanView] = useState(initialPermissions.canView);
  const [canEdit, setCanEdit] = useState(initialPermissions.canEdit);
  const [canDelete, setCanDelete] = useState(initialPermissions.canDelete);
  const [canExport, setCanExport] = useState(initialPermissions.canExport);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/account/sub-users/${subUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phoneNumber: phoneNumber.trim() || null,
          address: address.trim() || null,
          ...(password.trim() ? { password: password.trim() } : {}),
          status: subUser.status === 0 ? 0 : 1,
          companyId: companyId || undefined,
          permissions: {
            canView,
            canAdd,
            canEdit,
            canDelete,
            canExport,
          },
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setToast({
          id: String(Date.now()),
          tone: "error",
          message: json.error ?? "Cập nhật tài khoản thất bại.",
        });
        return;
      }
      router.push("/tai-khoan/danh-sach-user");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          CẬP NHẬT THÔNG TIN KHÁCH HÀNG
        </h1>
        <Link
          href="/tai-khoan/danh-sach-user"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="eu-name" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Tên người dùng <span className="text-rose-600">*</span>
            </label>
            <input
              id="eu-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="eu-addr" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Địa chỉ
            </label>
            <input
              id="eu-addr"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="eu-phone" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Số điện thoại
            </label>
            <input
              id="eu-phone"
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="eu-email" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Email <span className="text-rose-600">*</span>
            </label>
            <input
              id="eu-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="eu-pw" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Mật khẩu mới
            </label>
            <input
              id="eu-pw"
              type="password"
              minLength={6}
              placeholder="Nhập mật khẩu mới"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="eu-comp" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Chọn cơ sở được gán
            </label>
            <select
              id="eu-comp"
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Phân quyền
            </span>
            <div className="flex flex-wrap gap-5">
              {[
                { label: "Thêm", val: canAdd, set: setCanAdd },
                { label: "Xem", val: canView, set: setCanView },
                { label: "Sửa", val: canEdit, set: setCanEdit },
                { label: "Xóa", val: canDelete, set: setCanDelete },
                { label: "Export", val: canExport, set: setCanExport },
              ].map((p) => (
                <label key={p.label} className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-800">
                  <input
                    type="checkbox"
                    checked={p.val}
                    onChange={(e) => p.set(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-primary"
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 md:col-span-2">
            <Link
              href="/tai-khoan/danh-sach-user"
              className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Quay lại
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="nz-btn-green inline-flex items-center gap-1.5 rounded-full px-6 py-2 text-sm font-semibold disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Đang cập nhật..." : "Cập nhật"}
            </button>
          </div>
        </form>
      </section>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
