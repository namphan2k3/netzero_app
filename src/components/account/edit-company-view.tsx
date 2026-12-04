"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { CompanyEntity } from "@/features/companies/schema";

export function EditCompanyView({ company }: { company: CompanyEntity }) {
  const router = useRouter();
  const [name, setName] = useState(company.name);
  const [businessField, setBusinessField] = useState(
    company.business_field ?? "",
  );
  const [address, setAddress] = useState(company.address ?? "");
  const [phoneNumber, setPhoneNumber] = useState(company.phone_number ?? "");
  const [email, setEmail] = useState(company.email ?? "");
  const [fax, setFax] = useState(company.fax ?? "");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/account/companies/${company.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          businessField: businessField.trim() || null,
          address: address.trim() || null,
          phoneNumber: phoneNumber.trim() || null,
          email: email.trim() || null,
          fax: fax.trim() || null,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setToast({
          id: String(Date.now()),
          tone: "error",
          message: json.error ?? "Cập nhật thông tin công ty thất bại.",
        });
        return;
      }
      router.push("/tai-khoan/danh-sach-cong-ty");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          CẬP NHẬT THÔNG TIN CÔNG TY
        </h1>
        <Link
          href="/tai-khoan/danh-sach-cong-ty"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-base font-bold text-slate-900">
          Thông tin công ty
        </h2>
        <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="ec-name" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Tên công ty <span className="text-rose-600">*</span>
            </label>
            <input
              id="ec-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="ec-field" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Lĩnh vực hoạt động <span className="text-rose-600">*</span>
            </label>
            <input
              id="ec-field"
              type="text"
              required
              value={businessField}
              onChange={(e) => setBusinessField(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="ec-addr" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Địa chỉ
            </label>
            <input
              id="ec-addr"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="ec-phone" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Số điện thoại
            </label>
            <input
              id="ec-phone"
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="ec-email" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Email
            </label>
            <input
              id="ec-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="ec-fax" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Mã số thuế
            </label>
            <input
              id="ec-fax"
              type="text"
              value={fax}
              onChange={(e) => setFax(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 md:col-span-2">
            <Link
              href="/tai-khoan/danh-sach-cong-ty"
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
