"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImageIcon, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { SiteSettingsEntity } from "@/features/cms/schema";
import { resolvePublicAssetUrl } from "@/lib/format";
import { AdminRichTextEditor } from "./admin-rich-text-editor";
import { MediaPickerModal } from "./media-picker-modal";

type LogoFieldKey =
  | "logo_top_url"
  | "logo_url"
  | "logo_footer_url"
  | "logo_cic_url"
  | "logo_app_url";

export function AdminSettingsEditView({
  initialSettings,
}: {
  initialSettings: SiteSettingsEntity | null;
}) {
  const router = useRouter();
  const s = (initialSettings?.social_links ?? {}) as Record<
    string,
    string | null | undefined
  >;

  const [siteName, setSiteName] = useState(
    initialSettings?.site_name ?? "CIC NetZero 2050",
  );
  const [fullName, setFullName] = useState(s.full_name ?? "");
  const [linkCompany, setLinkCompany] = useState(s.company ?? "");
  const [linkWebsite, setLinkWebsite] = useState(s.website ?? "");
  const [slogan, setSlogan] = useState(initialSettings?.slogan ?? "");
  const [copyrightText, setCopyrightText] = useState(
    initialSettings?.copyright_text ?? "",
  );
  const [summary, setSummary] = useState(s.summary ?? "");

  const [logoTopUrl, setLogoTopUrl] = useState(
    initialSettings?.logo_top_url ?? "",
  );
  const [logoUrl, setLogoUrl] = useState(initialSettings?.logo_url ?? "");
  const [logoFooterUrl, setLogoFooterUrl] = useState(
    initialSettings?.logo_footer_url ?? "",
  );
  const [logoCicUrl, setLogoCicUrl] = useState(
    initialSettings?.logo_cic_url ?? "",
  );
  const [logoAppUrl, setLogoAppUrl] = useState(
    initialSettings?.logo_app_url ?? "",
  );

  const [address, setAddress] = useState(initialSettings?.address ?? "");
  const [mapLink, setMapLink] = useState(s.map ?? "");
  const [phonePrimary, setPhonePrimary] = useState(
    s.phone_footer ?? initialSettings?.phone_number ?? "",
  );
  const [phoneSecondary, setPhoneSecondary] = useState(
    initialSettings?.phone_number ?? "",
  );
  const [email, setEmail] = useState(initialSettings?.email ?? "");
  const [mailSetup, setMailSetup] = useState(initialSettings?.mail_setup ?? "");

  const [facebook, setFacebook] = useState(s.facebook ?? "");
  const [telegram, setTelegram] = useState(s.telegram ?? "");
  const [linkedin, setLinkedin] = useState(s.linkedin ?? "");
  const [zalo, setZalo] = useState(s.zalo ?? "");
  const [youtube, setYoutube] = useState(s.youtube ?? "");

  const [headerCode, setHeaderCode] = useState(s.header ?? "");
  const [cssCode, setCssCode] = useState(s.css ?? "");
  const [bodyCode, setBodyCode] = useState(s.body ?? "");
  const [footerCode, setFooterCode] = useState(s.footer ?? "");

  const [exportDesc, setExportDesc] = useState(
    initialSettings?.export_description ?? "",
  );
  const [exportFooter, setExportFooter] = useState(
    initialSettings?.export_footer ?? "",
  );
  const [setIndex, setSetIndex] = useState<"1" | "0">(
    s.set_index === "0" ? "0" : "1",
  );

  const [mediaTarget, setMediaTarget] = useState<LogoFieldKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const logoRows: Array<{
    key: LogoFieldKey;
    label: string;
    value: string;
    setter: (v: string) => void;
  }> = [
    { key: "logo_top_url", label: "Ảnh favicon", value: logoTopUrl, setter: setLogoTopUrl },
    { key: "logo_url", label: "Logo home", value: logoUrl, setter: setLogoUrl },
    { key: "logo_footer_url", label: "Logo footer", value: logoFooterUrl, setter: setLogoFooterUrl },
    { key: "logo_cic_url", label: "Logo cic", value: logoCicUrl, setter: setLogoCicUrl },
    { key: "logo_app_url", label: "Logo app login", value: logoAppUrl, setter: setLogoAppUrl },
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const preservedInternal: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(s)) {
        if (k.startsWith("_")) preservedInternal[k] = v ?? null;
      }

      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site_name: siteName.trim(),
          slogan: slogan.trim() || null,
          copyright_text: copyrightText.trim() || null,
          logo_top_url: logoTopUrl.trim() || null,
          logo_url: logoUrl.trim() || null,
          logo_footer_url: logoFooterUrl.trim() || null,
          logo_cic_url: logoCicUrl.trim() || null,
          logo_app_url: logoAppUrl.trim() || null,
          address: address.trim() || null,
          phone_number: phoneSecondary.trim() || phonePrimary.trim() || null,
          email: email.trim() || null,
          mail_setup: mailSetup.trim() || null,
          export_description: exportDesc || null,
          export_footer: exportFooter || null,
          social_links: {
            ...preservedInternal,
            full_name: fullName.trim() || null,
            company: linkCompany.trim() || null,
            website: linkWebsite.trim() || null,
            summary: summary || null,
            map: mapLink.trim() || null,
            phone_footer: phonePrimary.trim() || null,
            facebook: facebook.trim() || null,
            telegram: telegram.trim() || null,
            linkedin: linkedin.trim() || null,
            zalo: zalo.trim() || null,
            youtube: youtube.trim() || null,
            header: headerCode || null,
            css: cssCode || null,
            body: bodyCode || null,
            footer: footerCode || null,
            set_index: setIndex,
          },
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setToast({
          id: String(Date.now()),
          tone: "error",
          message: json.error ?? "Cập nhật thông tin website thất bại.",
        });
        return;
      }
      router.push("/admin/info");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        Cập nhật thông tin website
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            Thông tin cấu hình hệ thống
          </h2>
          <Link
            href="/admin/info"
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Link>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-4xl space-y-4">
          {[
            { id: "info-name", label: "Tên website", val: siteName, set: setSiteName, req: true },
            { id: "info-fullname", label: "Tên công ty", val: fullName, set: setFullName, req: false },
            { id: "info-cic", label: "Link website công ty CIC", val: linkCompany, set: setLinkCompany, req: false },
            { id: "info-web", label: "Link website Net Zero", val: linkWebsite, set: setLinkWebsite, req: false },
          ].map((f) => (
            <div key={f.id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
              <label htmlFor={f.id} className="text-sm font-medium text-slate-700 sm:text-right">
                {f.label} {f.req && <span className="text-rose-600">*</span>}
              </label>
              <div className="sm:col-span-3">
                <input
                  id={f.id}
                  type="text"
                  required={f.req}
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
                />
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <label htmlFor="info-slogan" className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Slogan <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <textarea
                id="info-slogan"
                rows={2}
                required
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="info-copy" className="text-sm font-medium text-slate-700 sm:text-right">
              Copy right text <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="info-copy"
                type="text"
                required
                value={copyrightText}
                onChange={(e) => setCopyrightText(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <span className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Giới thiệu ngắn
            </span>
            <div className="sm:col-span-3">
              <AdminRichTextEditor value={summary} onChange={setSummary} minHeight={140} />
            </div>
          </div>

          {logoRows.map((logo) => (
            <div key={logo.key} className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
              <label htmlFor={logo.key} className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
                {logo.label}
              </label>
              <div className="space-y-2 sm:col-span-3">
                <div className="flex gap-2">
                  <input
                    id={logo.key}
                    type="text"
                    value={logo.value}
                    onChange={(e) => logo.setter(e.target.value)}
                    className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
                  />
                  <button
                    type="button"
                    onClick={() => setMediaTarget(logo.key)}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                  >
                    <ImageIcon className="h-4 w-4" />
                    Chọn ảnh
                  </button>
                </div>
                {logo.value && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolvePublicAssetUrl(logo.value)}
                    alt={logo.label}
                    className={`h-14 w-auto rounded border border-slate-200 p-1.5 object-contain ${
                      logo.key === "logo_app_url" || logo.value.includes("white")
                        ? "bg-slate-800"
                        : "bg-slate-50"
                    }`}
                  />
                )}
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="info-addr" className="text-sm font-medium text-slate-700 sm:text-right">
              Địa chỉ <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="info-addr"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <label htmlFor="info-map" className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Link google map
            </label>
            <div className="sm:col-span-3">
              <textarea
                id="info-map"
                rows={2}
                value={mapLink}
                onChange={(e) => setMapLink(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          {[
            { id: "info-p1", label: "Số điện thoại chính", val: phonePrimary, set: setPhonePrimary, type: "text", req: true },
            { id: "info-p2", label: "Số điện thoại phụ", val: phoneSecondary, set: setPhoneSecondary, type: "text", req: false },
            { id: "info-email", label: "Email website", val: email, set: setEmail, type: "email", req: true },
            { id: "info-mail-setup", label: "Email nhận thông báo", val: mailSetup, set: setMailSetup, type: "text", req: false },
          ].map((f) => (
            <div key={f.id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
              <label htmlFor={f.id} className="text-sm font-medium text-slate-700 sm:text-right">
                {f.label} {f.req && <span className="text-rose-600">*</span>}
              </label>
              <div className="sm:col-span-3">
                <input
                  id={f.id}
                  type={f.type}
                  required={f.req}
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
                />
              </div>
            </div>
          ))}

          {[
            { id: "info-fb", label: "Link facebook", val: facebook, set: setFacebook },
            { id: "info-tg", label: "Link telegram", val: telegram, set: setTelegram },
            { id: "info-li", label: "Link Linkedin", val: linkedin, set: setLinkedin },
            { id: "info-zl", label: "Link zalo", val: zalo, set: setZalo },
            { id: "info-yt", label: "Link Youtube", val: youtube, set: setYoutube },
          ].map((f) => (
            <div key={f.id} className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
              <label htmlFor={f.id} className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
                {f.label}
              </label>
              <div className="sm:col-span-3">
                <textarea
                  id={f.id}
                  rows={2}
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
                />
              </div>
            </div>
          ))}

          {[
            { id: "info-hdr", label: "Nội dung header", val: headerCode, set: setHeaderCode },
            { id: "info-css", label: "Nội dung css", val: cssCode, set: setCssCode },
            { id: "info-body", label: "Nội dung body", val: bodyCode, set: setBodyCode },
            { id: "info-ftr", label: "Nội dung footer", val: footerCode, set: setFooterCode },
          ].map((f) => (
            <div key={f.id} className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
              <label htmlFor={f.id} className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
                {f.label}
              </label>
              <div className="sm:col-span-3">
                <textarea
                  id={f.id}
                  rows={3}
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-admin-green"
                />
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <span className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Nội dung hiển thị trong báo cáo
            </span>
            <div className="sm:col-span-3">
              <AdminRichTextEditor value={exportDesc} onChange={setExportDesc} minHeight={160} />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <span className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Nội dung xuất hiện footer trong báo cáo
            </span>
            <div className="sm:col-span-3">
              <AdminRichTextEditor value={exportFooter} onChange={setExportFooter} minHeight={120} />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="info-index" className="text-sm font-medium text-slate-700 sm:text-right">
              Lập chỉ mục <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <select
                id="info-index"
                required
                value={setIndex}
                onChange={(e) => setSetIndex(e.target.value as "1" | "0")}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-admin-green"
              >
                <option value="1">Bật</option>
                <option value="0">Không bật</option>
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
              {saving ? "Đang cập nhật..." : "Cập nhật"}
            </button>
            <Link
              href="/admin/info"
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Quay lại
            </Link>
          </div>
        </form>
      </section>

      <MediaPickerModal
        open={Boolean(mediaTarget)}
        onClose={() => setMediaTarget(null)}
        onSelect={(url) => {
          const row = logoRows.find((r) => r.key === mediaTarget);
          row?.setter(url);
          setMediaTarget(null);
        }}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
