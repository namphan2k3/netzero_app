"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import type { SiteSettingsEntity } from "@/features/cms/schema";
import { resolvePublicAssetUrl } from "@/lib/format";

export function AdminSettingsView() {
  const [settings, setSettings] = useState<SiteSettingsEntity | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/settings");
        const json = (await res.json()) as {
          ok: boolean;
          item?: SiteSettingsEntity | null;
        };
        if (res.ok && json.ok && json.item) {
          setSettings(json.item);
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const social = (settings?.social_links ?? {}) as Record<
    string,
    string | null | undefined
  >;

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        Quản lý thông tin website
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-4 border-b border-admin-divider pb-3">
          <Link
            href="/admin/info/edit"
            className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            <Pencil className="h-4 w-4" />
            Sửa thông tin
          </Link>
        </div>

        {loading ? (
          <div className="h-56 animate-pulse rounded bg-slate-100" />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            <div className="flex flex-col items-center justify-start md:col-span-3">
              {settings?.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolvePublicAssetUrl(settings.logo_url)}
                  alt={settings.site_name}
                  className="max-h-28 w-auto rounded border border-slate-200 bg-white p-2 object-contain"
                />
              ) : (
                <span className="text-slate-400">—</span>
              )}
              <h2 className="mt-3 text-center text-base font-semibold text-slate-800">
                {settings?.site_name || "CIC NetZero"}
              </h2>
            </div>

            <div className="divide-y divide-slate-200 text-sm md:col-span-9">
              <div className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-3">
                <span className="font-semibold text-slate-600">Tên công ty</span>
                <span className="text-slate-800 sm:col-span-2">
                  {social.full_name || settings?.copyright_text || "—"}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-3">
                <span className="font-semibold text-slate-600">Link CIC</span>
                <span className="text-sky-700 sm:col-span-2">
                  {social.company || "—"}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-3">
                <span className="font-semibold text-slate-600">Link Net Zero</span>
                <span className="text-sky-700 sm:col-span-2">
                  {social.website || "—"}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-3">
                <span className="font-semibold text-slate-600">Địa chỉ</span>
                <span className="text-slate-800 sm:col-span-2">
                  {settings?.address || "—"}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-3">
                <span className="font-semibold text-slate-600">Số điện thoại</span>
                <span className="text-slate-800 sm:col-span-2">
                  {social.phone_footer || settings?.phone_number || "—"}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-3">
                <span className="font-semibold text-slate-600">Email</span>
                <span className="text-slate-800 sm:col-span-2">
                  {settings?.email || "—"}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
