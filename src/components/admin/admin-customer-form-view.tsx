"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { CustomerProfileEntity } from "@/features/customers/schema";

interface AdminCustomerFormViewProps {
  mode: "create" | "edit";
  initialCustomer?: CustomerProfileEntity | null;
}

export function AdminCustomerFormView({
  mode,
  initialCustomer,
}: AdminCustomerFormViewProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(
    initialCustomer?.full_name ?? initialCustomer?.username ?? "",
  );
  const [companyName, setCompanyName] = useState(
    initialCustomer?.company_name ?? "",
  );
  const [companyField, setCompanyField] = useState(
    initialCustomer?.company_field ?? "",
  );
  const [address, setAddress] = useState(initialCustomer?.address ?? "");
  const [phoneNumber, setPhoneNumber] = useState(
    initialCustomer?.phone_number ?? "",
  );
  const [email, setEmail] = useState(initialCustomer?.email ?? "");
  const [password, setPassword] = useState("");
  const [companyQuota, setCompanyQuota] = useState(
    String(initialCustomer?.company_quota ?? 1),
  );
  const [canCreateAccounts, setCanCreateAccounts] = useState<"1" | "0">(
    initialCustomer?.can_create_accounts === false ? "0" : "1",
  );
  const [status, setStatus] = useState<"0" | "1" | "2">(
    initialCustomer ? (String(initialCustomer.status) as "0" | "1" | "2") : "1",
  );
  const [permAdd, setPermAdd] = useState(true);
  const [permEdit, setPermEdit] = useState(true);
  const [permDelete, setPermDelete] = useState(true);
  const [permExport, setPermExport] = useState(true);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload =
        mode === "edit" && initialCustomer
          ? {
              fullName: fullName.trim(),
              email: email.trim(),
              phoneNumber: phoneNumber.trim() || null,
              companyName: companyName.trim() || null,
              companyField: companyField.trim() || null,
              companyQuota: Number(companyQuota) || 0,
              canCreateAccounts: canCreateAccounts === "1",
              ...(password.trim() ? { password: password.trim() } : {}),
              status: Number(status) as 0 | 1 | 2,
            }
          : {
              fullName: fullName.trim(),
              email: email.trim(),
              phoneNumber: phoneNumber.trim() || null,
              address: address.trim() || null,
              companyName: companyName.trim() || null,
              companyField: companyField.trim() || null,
              companyQuota: Number(companyQuota) || 1,
              canCreateAccounts: canCreateAccounts === "1",
              password: password.trim() || undefined,
              status: Number(status) as 0 | 1 | 2,
            };

      const url =
        mode === "edit" && initialCustomer
          ? `/api/admin/customers/${initialCustomer.id}`
          : "/api/admin/customers";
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
          message: json.error ?? "Lưu khách hàng thất bại.",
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
        {mode === "edit" ? "Cập nhật khách hàng" : "Thêm khách hàng"}
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            {mode === "edit" ? "Thông tin khách hàng" : "Tạo tài khoản khách hàng"}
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
            <label htmlFor="cust-name" className="text-sm font-medium text-slate-700 sm:text-right">
              Họ và tên <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="cust-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="cust-company" className="text-sm font-medium text-slate-700 sm:text-right">
              Tên công ty <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="cust-company"
                type="text"
                required={mode === "create"}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="cust-field" className="text-sm font-medium text-slate-700 sm:text-right">
              Lĩnh vực <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="cust-field"
                type="text"
                required={mode === "create"}
                value={companyField}
                onChange={(e) => setCompanyField(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          {mode === "create" && (
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
              <label htmlFor="cust-addr" className="text-sm font-medium text-slate-700 sm:text-right">
                Địa chỉ <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-3">
                <input
                  id="cust-addr"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="cust-phone" className="text-sm font-medium text-slate-700 sm:text-right">
              Số điện thoại <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="cust-phone"
                type="text"
                required={mode === "create"}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="cust-email" className="text-sm font-medium text-slate-700 sm:text-right">
              Email <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="cust-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="cust-pw" className="text-sm font-medium text-slate-700 sm:text-right">
              Password {mode === "create" && <span className="text-rose-600">*</span>}
            </label>
            <div className="sm:col-span-3">
              <input
                id="cust-pw"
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
            <label htmlFor="cust-quota" className="text-sm font-medium text-slate-700 sm:text-right">
              Số cơ sở được thêm <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="cust-quota"
                type="number"
                required
                min={0}
                value={companyQuota}
                onChange={(e) => setCompanyQuota(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          {mode === "create" && (
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
              <span className="text-sm font-medium text-slate-700 sm:text-right">
                Phân quyền
              </span>
              <div className="flex flex-wrap gap-5 sm:col-span-3">
                {[
                  { label: "Thêm", val: permAdd, set: setPermAdd },
                  { label: "Sửa", val: permEdit, set: setPermEdit },
                  { label: "Xóa", val: permDelete, set: setPermDelete },
                  { label: "Export", val: permExport, set: setPermExport },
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
          )}

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="cust-check" className="text-sm font-medium text-slate-700 sm:text-right">
              Cho phép thêm tài khoản <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <select
                id="cust-check"
                required
                value={canCreateAccounts}
                onChange={(e) => setCanCreateAccounts(e.target.value as "1" | "0")}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-admin-green"
              >
                <option value="1">Cho phép</option>
                <option value="0">Không cho phép</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="cust-status" className="text-sm font-medium text-slate-700 sm:text-right">
              Trạng thái <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <select
                id="cust-status"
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
