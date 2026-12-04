import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { getPublicSiteBranding } from "@/lib/public-site-settings";

interface AuthSplitShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export async function AuthSplitShell({
  title,
  children,
}: AuthSplitShellProps) {
  const branding = await getPublicSiteBranding();

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-slate-900">
      {/* Full-bleed banner background (reads active CMS banner with fallback) */}
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url('${branding.loginBannerUrl}')` }}
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 bg-gradient-to-r from-slate-950/65 via-slate-900/35 to-transparent"
        aria-hidden="true"
      />

      {/* Left Frosted-Glass Form Panel matching app.netzero2050.vn */}
      <div className="relative z-10 flex min-h-screen w-full flex-col justify-between bg-slate-900/55 px-6 py-7 text-white backdrop-blur-md sm:px-10 lg:w-[46%] xl:w-[42%] xl:px-14">
        <div className="mx-auto w-full max-w-md">
          {/* Dual original CIC + NetZero 2050 logos */}
          <div className="mb-6 flex items-center justify-center gap-6">
            <a
              href={branding.website}
              target="_blank"
              rel="noreferrer"
              className="transition hover:opacity-90"
            >
              <Image
                src={branding.logoCicUrl}
                alt="Logo CIC"
                width={96}
                height={52}
                priority
                unoptimized
                className="h-12 w-auto object-contain"
              />
            </a>
            <Link href="/customer/login" className="transition hover:opacity-90">
              <Image
                src={branding.logoAppUrl}
                alt={`Logo ${branding.siteName}`}
                width={150}
                height={64}
                priority
                unoptimized
                className="h-14 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Centered Title with signature green underline */}
          <div className="mb-6 text-center">
            <h1 className="text-heading-section font-bold tracking-tight text-white">
              {title}
            </h1>
            <div className="mx-auto mt-2.5 h-0.5 w-32 rounded-full bg-gradient-to-r from-teal-400 to-lime-400" />
          </div>

          {children}
        </div>

        {/* Bottom CIC Company Information matching company_information.blade.php */}
        <div className="mx-auto mt-8 w-full max-w-md border-t border-white/15 pt-4 text-caption-min text-white/90">
          <h2 className="text-caption-pill font-bold text-white">
            {branding.organization}
          </h2>
          <div className="mt-2 space-y-1.5">
            <p className="flex items-start gap-2">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <span>{branding.address}</span>
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <a
                href={`mailto:${branding.email}`}
                className="inline-flex items-center gap-1.5 hover:text-emerald-300"
              >
                <Mail
                  className="h-3.5 w-3.5 text-emerald-400"
                  aria-hidden="true"
                />
                <span>{branding.email}</span>
              </a>
              <a
                href={`tel:${branding.phone.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1.5 hover:text-emerald-300"
              >
                <Phone
                  className="h-3.5 w-3.5 text-emerald-400"
                  aria-hidden="true"
                />
                <span>{branding.phone}</span>
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-caption-min text-emerald-300">
              <a
                href={branding.website}
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                cic.com.vn
              </a>
              <a
                href={branding.landingUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                app.netzero2050.vn
              </a>
            </div>
          </div>
          <p className="mt-3 text-caption-min text-white/75">
            {/^sản phẩm này của/i.test(branding.copyrightText.trim())
              ? branding.copyrightText.trim()
              : `Sản phẩm này của ${branding.copyrightText.trim()}`}
          </p>
        </div>
      </div>

      {/* Floating Right Social Icons matching app.netzero2050.vn */}
      <div className="fixed bottom-6 right-4 z-20 hidden flex-col gap-2.5 sm:flex">
        <a
          href={branding.facebookUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="Facebook CIC NetZero"
          className="transition hover:scale-105"
        >
          <Image
            src="/images/facebook-img.png"
            alt="Facebook"
            width={36}
            height={36}
            unoptimized
            className="h-9 w-9 rounded-full shadow-lg"
          />
        </a>
        <a
          href={branding.youtubeUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="YouTube CIC"
          className="transition hover:scale-105"
        >
          <Image
            src="/images/youtube-img.png"
            alt="YouTube"
            width={36}
            height={36}
            unoptimized
            className="h-9 w-9 rounded-full shadow-lg"
          />
        </a>
        <a
          href={branding.linkedinUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="LinkedIn CIC"
          className="transition hover:scale-105"
        >
          <Image
            src="/images/linkedin-img.png"
            alt="LinkedIn"
            width={36}
            height={36}
            unoptimized
            className="h-9 w-9 rounded-full shadow-lg"
          />
        </a>
      </div>
    </div>
  );
}
