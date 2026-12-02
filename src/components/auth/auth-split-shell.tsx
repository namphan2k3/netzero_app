import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";

interface AuthSplitShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function AuthSplitShell({
  title,
  children,
}: AuthSplitShellProps) {
  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-slate-900">
      {/* Full-bleed original misty forest + city banner background */}
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/banner_1751862532.png')" }}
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
              href={siteConfig.contact.website}
              target="_blank"
              rel="noreferrer"
              className="transition hover:opacity-90"
            >
              <Image
                src="/images/logo-cic-orange.png"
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
                src="/images/logo-app-white.png"
                alt="Logo NetZero 2050"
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
            {siteConfig.organization}
          </h2>
          <div className="mt-2 space-y-1.5">
            <p className="flex items-start gap-2">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <span>{siteConfig.contact.address}</span>
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="inline-flex items-center gap-1.5 hover:text-emerald-300"
              >
                <Mail
                  className="h-3.5 w-3.5 text-emerald-400"
                  aria-hidden="true"
                />
                <span>{siteConfig.contact.email}</span>
              </a>
              <a
                href={`tel:${siteConfig.contact.phone.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1.5 hover:text-emerald-300"
              >
                <Phone
                  className="h-3.5 w-3.5 text-emerald-400"
                  aria-hidden="true"
                />
                <span>{siteConfig.contact.phone}</span>
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-caption-min text-emerald-300">
              <a
                href={siteConfig.contact.landingUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                cic.com.vn
              </a>
              <a
                href={siteConfig.defaultUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                app.netzero2050.vn
              </a>
            </div>
          </div>
          <p className="mt-3 text-caption-min text-white/75">
            Sản phẩm này của {siteConfig.organization}
          </p>
        </div>
      </div>

      {/* Floating Right Social Icons matching app.netzero2050.vn */}
      <div className="fixed bottom-6 right-4 z-20 hidden flex-col gap-2.5 sm:flex">
        <a
          href="https://www.facebook.com/netzero2050CIC/"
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
          href="https://www.youtube.com/@congtycpcongnghevatuvancic6186"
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
          href="https://www.linkedin.com/"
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
