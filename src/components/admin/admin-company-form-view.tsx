"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { CompanyEntity } from "@/features/companies/schema";

interface AdminCompanyFormViewProps {
  mode: "create" | "edit";
  initialCompany?: CompanyEntity | null;
  customerId?: string | null;
  customerOptions?: Array<{ id: string; name: string; email: string }>;
}

export function AdminCompanyFormView({
  mode,
  initialCompany,
  customerId,
  customerOptions = [],
}: AdminCompanyFormViewProps) {
  const router = useRouter();
  const [ownerId, setOwnerId] = useState(
    customerId ?? customerOptions[0]?.id ?? "",
  );
  const [name, setName] = useState(initialCompany?.name ?? "");
  const [businessField, setBusinessField] = useState(
    initialCompany?.business_field ?? "",
  );
  const [address, setAddress] = useState(initialCompany?.address ?? "");
  const [phoneNumber, setPhoneNumber] = useState(
    initialCompany?.phone_number ?? "",
  );
  const [email, setEmail] = useState(initialCompany?.email ?? "");
  const [fax, setFax] = useState(initialCompany?.fax ?? "");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload =
        mode === "edit" && initialCompany
          ? {
              name: name.trim(),
              businessField: businessField.trim() || null,
              address: address.trim() || null,
              phoneNumber: phoneNumber.trim() || null,
              email: email.trim() || null,
              fax: fax.trim() || null,
            }
          : {
              customerId: ownerId,
              name: name.trim(),
              businessField: businessField.trim() || null,
              address: address.trim() || null,
              phoneNumber: phoneNumber.trim() || null,
              email: email.trim() || null,
              fax: fax.trim() || null,
            };

      const url =
        mode === "edit" && initialCompany
          ? `/api/admin/companies/${initialCompany.id}`
          : "/api/admin/companies";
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
          message: json.error ?? "Lưu cơ sở thất bại.",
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
        {mode === "edit" ? "Cập nhật cơ sở" : "Thêm cơ sở"}
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            {mode === "edit" ? "Thông tin cơ sở" : "Thêm cơ sở mới"}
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
          {mode === "create" && !customerId && (
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
              <label htmlFor="comp-owner" className="text-sm font-medium text-slate-700 sm:text-right">
                Khách hàng <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-3">
                <select
                  id="comp-owner"
                  required
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-admin-green"
                >
                  {customerOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="comp-name" className="text-sm font-medium text-slate-700 sm:text-right">
              Tên cơ sở <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="comp-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="comp-field" className="text-sm font-medium text-slate-700 sm:text-right">
              Lĩnh vực
            </label>
            <div className="sm:col-span-3">
              <input
                id="comp-field"
                type="text"
                value={businessField}
                onChange={(e) => setBusinessField(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="comp-addr" className="text-sm font-medium text-slate-700 sm:text-right">
              Địa chỉ
            </label>
            <div className="sm:col-span-3">
              <input
                id="comp-addr"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="comp-phone" className="text-sm font-medium text-slate-700 sm:text-right">
              Số điện thoại <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="comp-phone"
                type="text"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="comp-email" className="text-sm font-medium text-slate-700 sm:text-right">
              Email <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="comp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="comp-fax" className="text-sm font-medium text-slate-700 sm:text-right">
              Mã số thuế
            </label>
            <div className="sm:col-span-3">
              <input
                id="comp-fax"
                type="text"
                value={fax}
                onChange={(e) => setFax(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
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
                  ? "Cập nhật cơ sở"
                  : "Thêm cơ sở"}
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
