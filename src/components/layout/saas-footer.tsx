import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";

interface SaasFooterProps {
  organization?: string;
  logoUrl?: string;
  termHref?: string;
  termLabel?: string;
  termExternal?: boolean;
}

export function SaasFooter({
  organization = siteConfig.organization,
  logoUrl = "/images/logo-cic.png",
  termHref = "/bai-viet/chinh-sach-su-dung-va-bao-mat-thong-tin-tren-website-507",
  termLabel = "Chính sách sử dụng và bảo mật thông tin",
  termExternal = false,
}: SaasFooterProps) {
  const cleanedOrg = organization.trim().replace(/[·|\s]+$/, "").trim();
  const footerText = /^sản phẩm này của/i.test(cleanedOrg)
    ? cleanedOrg
    : `Sản phẩm này của ${cleanedOrg}`;

  return (
    <footer className="mt-auto px-4 py-5 sm:px-6">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 text-body-sub text-slate-700">
        <Image
          src={logoUrl}
          alt="Logo CIC"
          width={62}
          height={28}
          priority
          unoptimized
          className="h-6 w-auto object-contain"
        />
        <span>{footerText}</span>
        <span className="text-slate-400">|</span>
        {termExternal ? (
          <a
            href={termHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-slate-800 hover:text-brand-primary hover:underline"
          >
            {termLabel}
          </a>
        ) : (
          <Link
            href={termHref}
            prefetch={false}
            className="font-medium text-slate-800 hover:text-brand-primary hover:underline"
          >
            {termLabel}
          </Link>
        )}
      </div>
    </footer>
  );
}
