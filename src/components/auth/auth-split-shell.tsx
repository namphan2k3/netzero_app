import Link from "next/link";
import type { ReactNode } from "react";
import { Leaf, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";

interface AuthSplitShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthSplitShell({
  title,
  subtitle,
  children,
}: AuthSplitShellProps) {
  return (
    <div className="min-h-screen bg-slate-100 lg:grid lg:grid-cols-12">
      {/* Left Form Column */}
      <div className="flex min-h-screen flex-col justify-between bg-white px-5 py-8 sm:px-10 lg:col-span-6 lg:px-12 xl:col-span-5 xl:px-16">
        <div className="flex items-center justify-between">
          <Link
            href="/customer/login"
            className="inline-flex items-center gap-2.5 focus:outline-none"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary text-white shadow-sm">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block text-title-card font-black tracking-tight text-slate-900">
                {siteConfig.shortName}
              </span>
              <span className="block text-caption-min font-medium text-brand-primary">
                by CIC Technology
              </span>
            </div>
          </Link>
          <span className="rounded-full bg-brand-primary-light px-3 py-1 text-caption-min font-bold text-brand-primary">
            ISO 14064-1
          </span>
        </div>

        <div className="mx-auto my-8 w-full max-w-md">
          <div className="mb-6">
            <h1 className="text-heading-section font-black text-slate-900">
              {title}
            </h1>
            <p className="mt-1.5 text-body-sub text-slate-600">{subtitle}</p>
          </div>
          {children}
        </div>

        <footer className="border-t border-slate-100 pt-4 text-center text-caption-min text-slate-500">
          © {new Date().getFullYear()} {siteConfig.organization}
        </footer>
      </div>

      {/* Right Brand Hero Panel */}
      <aside className="hidden flex-col justify-between bg-gradient-to-br from-brand-primary via-brand-primary-hover to-brand-navy p-12 text-white lg:col-span-6 lg:flex xl:col-span-7 xl:p-16">
        <div className="flex items-center gap-2 text-caption-pill font-semibold text-emerald-100">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Nền tảng kiểm kê khí nhà kính chuẩn quốc tế</span>
        </div>

        <div className="my-auto max-w-xl space-y-6">
          <h2 className="text-display-hero font-black tracking-tight text-white">
            Kiểm kê phát thải minh bạch. Hướng tới NetZero 2050.
          </h2>
          <p className="text-body-lead text-emerald-50">
            {siteConfig.description}
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-heading-card font-black text-white">Phạm vi 1</p>
              <p className="mt-1 text-caption-min text-emerald-100">
                Cố định, di động, rò rỉ &amp; sản xuất
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-heading-card font-black text-white">Phạm vi 2</p>
              <p className="mt-1 text-caption-min text-emerald-100">
                Điện năng &amp; hơi/nhiệt tiêu thụ
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-heading-card font-black text-white">Cây xanh</p>
              <p className="mt-1 text-caption-min text-emerald-100">
                Bù trừ &amp; hấp thụ CO2e tự nhiên
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2 rounded-2xl border border-white/15 bg-slate-950/25 p-5 text-caption-pill text-emerald-50">
          <p className="font-bold text-white">{siteConfig.organization}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-caption-min">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              {siteConfig.contact.phone}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              {siteConfig.contact.email}
            </span>
          </div>
          <p className="flex items-start gap-1.5 text-caption-min text-emerald-100/90">
            <MapPin
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300"
              aria-hidden="true"
            />
            <span>{siteConfig.contact.address}</span>
          </p>
        </div>
      </aside>
    </div>
  );
}
