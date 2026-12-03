"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Image as ImageIcon, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import { MediaPickerModal } from "./media-picker-modal";

interface SettingsPayload {
  site_name: string;
  slogan: string;
  email: string;
  phone_number: string;
  address: string;
  tax_code: string;
  copyright_text: string;
  logo_url: string;
  logo_top_url: string;
  logo_cic_url: string;
  logo_app_url: string;
  logo_footer_url: string;
  social_facebook: string;
  social_youtube: string;
  social_linkedin: string;
  social_zalo: string;
  social_website: string;
  social_company: string;
  export_enabled: boolean;
  export_description: string;
  export_footer: string;
  mail_setup: string;
}

const EMPTY_FORM: SettingsPayload = {
  site_name: "CIC NetZero",
  slogan: "",
  email: "",
  phone_number: "",
  address: "",
  tax_code: "",
  copyright_text: "",
  logo_url: "",
  logo_top_url: "",
  logo_cic_url: "",
  logo_app_url: "",
  logo_footer_url: "",
  social_facebook: "",
  social_youtube: "",
  social_linkedin: "",
  social_zalo: "",
  social_website: "",
  social_company: "",
  export_enabled: true,
  export_description: "",
  export_footer: "",
  mail_setup: "",
};

type LogoTargetField =
  | "logo_url"
  | "logo_top_url"
  | "logo_cic_url"
  | "logo_app_url"
  | "logo_footer_url";

export function AdminSettingsView() {
  const [form, setForm] = useState<SettingsPayload>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<LogoTargetField | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings");
      const json = (await res.json()) as {
        ok: boolean;
        item?: {
          site_name: string;
          slogan: string | null;
          email: string | null;
          phone_number: string | null;
          address: string | null;
          tax_code: string | null;
          copyright_text: string | null;
          logo_url: string | null;
          logo_top_url: string | null;
          logo_cic_url: string | null;
          logo_app_url: string | null;
          logo_footer_url: string | null;
          social_links?: Record<string, string | null>;
          export_enabled: boolean;
          export_description: string | null;
          export_footer: string | null;
          mail_setup: string | null;
        } | null;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải cài đặt website.");
        return;
      }
      if (json.item) {
        const s = json.item;
        const social = s.social_links ?? {};
        setForm({
          site_name: s.site_name ?? "CIC NetZero",
          slogan: s.slogan ?? "",
          email: s.email ?? "",
          phone_number: s.phone_number ?? "",
          address: s.address ?? "",
          tax_code: s.tax_code ?? "",
          copyright_text: s.copyright_text ?? "",
          logo_url: s.logo_url ?? "",
          logo_top_url: s.logo_top_url ?? "",
          logo_cic_url: s.logo_cic_url ?? "",
          logo_app_url: s.logo_app_url ?? "",
          logo_footer_url: s.logo_footer_url ?? "",
          social_facebook: social.facebook ?? "",
          social_youtube: social.youtube ?? "",
          social_linkedin: social.linkedin ?? "",
          social_zalo: social.zalo ?? "",
          social_website: social.website ?? "",
          social_company: social.company ?? "",
          export_enabled: Boolean(s.export_enabled),
          export_description: s.export_description ?? "",
          export_footer: s.export_footer ?? "",
          mail_setup: s.mail_setup ?? "",
        });
      }
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site_name: form.site_name,
          slogan: form.slogan || null,
          email: form.email || null,
          phone_number: form.phone_number || null,
          address: form.address || null,
          tax_code: form.tax_code || null,
          copyright_text: form.copyright_text || null,
          logo_url: form.logo_url || null,
          logo_top_url: form.logo_top_url || null,
          logo_cic_url: form.logo_cic_url || null,
          logo_app_url: form.logo_app_url || null,
          logo_footer_url: form.logo_footer_url || null,
          social_links: {
            facebook: form.social_facebook || null,
            youtube: form.social_youtube || null,
            linkedin: form.social_linkedin || null,
            zalo: form.social_zalo || null,
            website: form.social_website || null,
            company: form.social_company || null,
          },
          export_enabled: form.export_enabled,
          export_description: form.export_description || null,
          export_footer: form.export_footer || null,
          mail_setup: form.mail_setup || null,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu cài đặt website thất bại.");
        return;
      }
      notify("success", "Đã lưu cài đặt website & mẫu xuất báo cáo Word.");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Cài đặt thông tin Website & Mẫu Báo cáo
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Cấu hình thông tin doanh nghiệp CIC, logo, mạng xã hội và căn cứ pháp lý xuất trực tiếp vào file Word (.docx).
        </p>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5 text-xs">
          {/* Section 1: General Info */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-bold text-slate-900">
              1. Thông tin doanh nghiệp & Liên hệ
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Tên website *</label>
                <input required value={form.site_name} onChange={(e) => setForm({ ...form, site_name: e.target.value })} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Slogan</label>
                <input value={form.slogan} onChange={(e) => setForm({ ...form, slogan: e.target.value })} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Email liên hệ</label>
                <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Số điện thoại / Hotline</label>
                <input value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Mã số thuế</label>
                <input value={form.tax_code} onChange={(e) => setForm({ ...form, tax_code: e.target.value })} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Dòng bản quyền (Copyright)</label>
                <input value={form.copyright_text} onChange={(e) => setForm({ ...form, copyright_text: e.target.value })} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">Địa chỉ trụ sở</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
            </div>
          </section>

          {/* Section 2: Export Word Config */}
          <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-emerald-900">
                2. Cấu hình Xuất Báo cáo Kiểm kê Word (.docx)
              </h2>
              <label className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800">
                <input
                  type="checkbox"
                  checked={form.export_enabled}
                  onChange={(e) => setForm({ ...form, export_enabled: e.target.checked })}
                  className="h-4 w-4 rounded border-emerald-400 text-emerald-600"
                />
                Cho phép khách hàng xuất báo cáo
              </label>
            </div>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Căn cứ pháp lý trang 1 Báo cáo Word (export_description)
                </label>
                <textarea
                  rows={4}
                  value={form.export_description}
                  onChange={(e) => setForm({ ...form, export_description: e.target.value })}
                  placeholder="Báo cáo kết quả kiểm kê khí nhà kính được lập theo Nghị định 06/2022/NĐ-CP, Nghị định 119/2025/NĐ-CP và hướng dẫn IPCC 2006..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Chân trang Báo cáo Word (export_footer)
                </label>
                <textarea
                  rows={2}
                  value={form.export_footer}
                  onChange={(e) => setForm({ ...form, export_footer: e.target.value })}
                  placeholder="CIC NetZero 2050 — Công ty Cổ phần Công nghệ và Tư vấn CIC"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Logos & Social Links */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-bold text-slate-900">
              3. Logo Hệ thống & Liên kết Mạng xã hội
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {(
                [
                  ["logo_url", "Logo Trang chủ"],
                  ["logo_top_url", "Favicon / Logo Top"],
                  ["logo_cic_url", "Logo CIC"],
                  ["logo_app_url", "Logo NetZero App"],
                  ["logo_footer_url", "Logo Footer"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block font-semibold text-slate-700">{label}</label>
                  <div className="flex gap-1.5">
                    <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="h-9 flex-1 rounded-xl border border-slate-300 px-2.5 text-xs" />
                    <button
                      type="button"
                      onClick={() => setPickerTarget(key)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-2.5 font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Website NetZero</label>
                <input value={form.social_website} onChange={(e) => setForm({ ...form, social_website: e.target.value })} className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Website CIC</label>
                <input value={form.social_company} onChange={(e) => setForm({ ...form, social_company: e.target.value })} className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Facebook</label>
                <input value={form.social_facebook} onChange={(e) => setForm({ ...form, social_facebook: e.target.value })} className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">YouTube</label>
                <input value={form.social_youtube} onChange={(e) => setForm({ ...form, social_youtube: e.target.value })} className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">LinkedIn</label>
                <input value={form.social_linkedin} onChange={(e) => setForm({ ...form, social_linkedin: e.target.value })} className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Zalo</label>
                <input value={form.social_zalo} onChange={(e) => setForm({ ...form, social_zalo: e.target.value })} className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs" />
              </div>
            </div>
          </section>

          {/* Section 4: Mail Setup */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-sm font-bold text-slate-900">
              4. Email nhận thông báo đăng ký mới (mail_setup)
            </h2>
            <p className="mb-2 text-xs text-slate-500">
              Nhập địa chỉ email quản trị nhận thông báo khi có doanh nghiệp đăng ký mới (VD: info@cic.com.vn). Mật khẩu nếu nhập dạng JSON SMTP vẫn được tự động che ẩn.
            </p>
            <textarea
              rows={2}
              value={form.mail_setup}
              onChange={(e) => setForm({ ...form, mail_setup: e.target.value })}
              placeholder="info@cic.com.vn"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
            />
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Đang lưu cài đặt..." : "Lưu cài đặt Website"}
            </button>
          </div>
        </form>
      )}

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        onClose={() => setPickerTarget(null)}
        onSelect={(url) => {
          if (pickerTarget) {
            setForm((prev) => ({ ...prev, [pickerTarget]: url }));
          }
        }}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
