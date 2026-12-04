"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { CustomerProfileEntity } from "@/features/customers/schema";

interface InitialMembership {
  companyId: string;
  canView: boolean;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

interface AdminCustomerChildFormViewProps {
  mode: "create" | "edit";
  parentCustomerId: string;
  companies: Array<{ id: string; name: string }>;
  initialSubUser?: CustomerProfileEntity | null;
  initialMembership?: InitialMembership | null;
}

export function AdminCustomerChildFormView({
  mode,
  parentCustomerId,
  companies,
  initialSubUser,
  initialMembership,
}: AdminCustomerChildFormViewProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(
    initialSubUser?.full_name ?? initialSubUser?.username ?? "",
  );
  const [phoneNumber, setPhoneNumber] = useState(
    initialSubUser?.phone_number ?? "",
  );
  const [email, setEmail] = useState(initialSubUser?.email ?? "");
  const [password, setPassword] = useState("");
  const [companyId, setCompanyId] = useState(
    initialMembership?.companyId ?? companies[0]?.id ?? "",
  );
  const [canAdd, setCanAdd] = useState(initialMembership?.canAdd ?? true);
  const [canEdit, setCanEdit] = useState(initialMembership?.canEdit ?? true);
  const [canDelete, setCanDelete] = useState(
    initialMembership?.canDelete ?? true,
  );
  const [canExport, setCanExport] = useState(
    initialMembership?.canExport ?? true,
  );
  const [status, setStatus] = useState<"0" | "1" | "2">(
    initialSubUser ? (String(initialSubUser.status) as "0" | "1" | "2") : "1",
  );
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const permissions = companyId
        ? [
            {
              companyId,
              canView: true,
              canAdd,
              canEdit,
              canDelete,
              canExport,
            },
          ]
        : [];

      const payload =
        mode === "edit" && initialSubUser
          ? {
              fullName: fullName.trim(),
              email: email.trim(),
              phoneNumber: phoneNumber.trim() || null,
              ...(password.trim() ? { password: password.trim() } : {}),
              status: Number(status) as 0 | 1 | 2,
              permissions,
            }
          : {
              parentCustomerId,
              fullName: fullName.trim(),
              email: email.trim(),
              phoneNumber: phoneNumber.trim() || null,
              password: password.trim() || undefined,
              status: status === "0" ? 0 : 1,
              permissions,
            };

      const url =
        mode === "edit" && initialSubUser
          ? `/api/admin/customer-childs/${initialSubUser.id}`
          : "/api/admin/customer-childs";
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
          message: json.error ?? "Lưu tài khoản con thất bại.",
        });
        return;
      }
      router.push("/admin/customers");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        {mode === "edit" ? "Cập nhật account" : "Thêm account"}
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            {mode === "edit" ? "Thông tin account" : "Tạo tài khoản con"}
          </h2>
          <Link
            href="/admin/customers"
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Link>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-3xl space-y-4">
          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="sub-name" className="text-sm font-medium text-slate-700 sm:text-right">
              Họ và tên <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="sub-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="sub-phone" className="text-sm font-medium text-slate-700 sm:text-right">
              Số điện thoại <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="sub-phone"
                type="text"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="sub-email" className="text-sm font-medium text-slate-700 sm:text-right">
              Email <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="sub-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="sub-pw" className="text-sm font-medium text-slate-700 sm:text-right">
              Password {mode === "create" && <span className="text-rose-600">*</span>}
            </label>
            <div className="sm:col-span-3">
              <input
                id="sub-pw"
                type="text"
                required={mode === "create"}
                minLength={6}
                placeholder={
                  mode === "edit"
                    ? "Nếu không cập nhật hãy để trống"
                    : "Nhập mật khẩu"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="sub-comp" className="text-sm font-medium text-slate-700 sm:text-right">
              Chọn cơ sở được gán
            </label>
            <div className="sm:col-span-3">
              <select
                id="sub-comp"
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-admin-green"
              >
                {companies.length === 0 && <option value="">Không có cơ sở nào</option>}
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <span className="text-sm font-medium text-slate-700 sm:text-right">
              Phân quyền
            </span>
            <div className="flex flex-wrap gap-5 sm:col-span-3">
              {[
                { label: "Thêm", val: canAdd, set: setCanAdd },
                { label: "Sửa", val: canEdit, set: setCanEdit },
                { label: "Xóa", val: canDelete, set: setCanDelete },
                { label: "Export", val: canExport, set: setCanExport },
              ].map((p) => (
                <label key={p.label} className="inline-flex items-center gap-1.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={p.val}
                    onChange={(e) => p.set(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="sub-status" className="text-sm font-medium text-slate-700 sm:text-right">
              Trạng thái <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <select
                id="sub-status"
                required
                value={status}
                onChange={(e) => setStatus(e.target.value as "0" | "1" | "2")}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-admin-green"
              >
                <option value="1">Kích hoạt</option>
                <option value="0">Chưa kích hoạt</option>
                {mode === "edit" && <option value="2">Khóa tài khoản</option>}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 border-t border-admin-divider pt-4">
            <button
              type="submit"
              disabled={saving}
              className="nz-btn-green inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving
                ? "Đang lưu..."
                : mode === "edit"
                  ? "Cập nhật tài khoản"
                  : "Tạo tài khoản"}
            </button>
            <Link
              href="/admin/customers"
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
