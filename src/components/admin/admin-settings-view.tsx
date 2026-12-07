"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Globe, Mail, MapPin, Pencil, Phone } from "lucide-react";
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

  const phones = [social.phone_footer, settings?.phone_number]
    .filter((v): v is string => Boolean(v && v.trim()))
    .filter((v, idx, arr) => arr.indexOf(v) === idx);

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
                  className="max-h-28 w-auto bg-white p-2 object-contain"
                />
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </div>

            <div className="space-y-3 text-sm text-slate-700 md:col-span-9">
              <h2 className="text-lg font-semibold text-slate-800">
                {social.full_name || settings?.copyright_text || settings?.site_name || "CIC NetZero"}
              </h2>
              {settings?.address && (
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  <span>{settings.address}</span>
                </p>
              )}
              {phones.length > 0 && (
                <p className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-slate-500" />
                  <span>{phones.join(" - ")}</span>
                </p>
              )}
              {settings?.email && (
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-slate-500" />
                  <span>{settings.email}</span>
                </p>
              )}
              {social.company && (
                <p className="flex items-center gap-2.5">
                  <Globe className="h-4 w-4 shrink-0 text-slate-500" />
                  <a
                    href={social.company}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-700 hover:underline"
                  >
                    {social.company}
                  </a>
                </p>
              )}
              {social.website && (
                <p className="flex items-center gap-2.5">
                  <Globe className="h-4 w-4 shrink-0 text-slate-500" />
                  <a
                    href={social.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-700 hover:underline"
                  >
                    {social.website}
                  </a>
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
