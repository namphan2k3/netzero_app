"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { CompanyEntity } from "@/features/companies/schema";
import { resolvePublicAssetUrl } from "@/lib/format";

export function EditCompanyView({ company }: { company: CompanyEntity }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState(company.name);
  const [businessField, setBusinessField] = useState(
    company.business_field ?? "",
  );
  const [address, setAddress] = useState(company.address ?? "");
  const [phoneNumber, setPhoneNumber] = useState(company.phone_number ?? "");
  const [email, setEmail] = useState(company.email ?? "");
  const [fax, setFax] = useState(company.fax ?? "");
  const [logoPreview, setLogoPreview] = useState(
    resolvePublicAssetUrl(company.logo_url) || "/images/avatar.png",
  );
  const [logoPayload, setLogoPayload] = useState<string | null>(
    company.logo_url ?? null,
  );
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function handleLogoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setToast({
        id: String(Date.now()),
        tone: "error",
        message: "Ảnh logo công ty tối đa 3MB.",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoPreview(reader.result);
        setLogoPayload(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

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
          ...(logoPayload ? { logoUrl: logoPayload } : {}),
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
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        CẬP NHẬT THÔNG TIN CÔNG TY
      </h1>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-base font-bold text-brand-primary">
          Thông tin công ty
        </h2>

        {/* Company Logo Uploader matching edit-company.blade.php */}
        <div className="mb-6 flex flex-wrap items-center gap-4 border-b border-slate-100 pb-5">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleLogoChange}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="group relative h-20 w-20 overflow-hidden rounded-full border-2 border-slate-200 bg-slate-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoPreview}
              alt={name || "Logo công ty"}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-600 shadow">
              <Pencil className="h-3 w-3" />
            </span>
          </button>
          <div>
            <p className="text-sm font-semibold text-slate-800">{name}</p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Tải logo mới
            </button>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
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
              Lĩnh vực hoạt động
            </label>
            <input
              id="ec-field"
              type="text"
              value={businessField}
              onChange={(e) => setBusinessField(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="ec-addr" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Địa chỉ <span className="text-rose-600">*</span>
            </label>
            <input
              id="ec-addr"
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label htmlFor="ec-email" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Email <span className="text-rose-600">*</span>
            </label>
            <input
              id="ec-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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

          <div className="flex items-center justify-end gap-3 pt-2">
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
