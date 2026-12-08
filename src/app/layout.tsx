import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { buildSiteJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { getPublicSiteBranding } from "@/lib/public-site-settings";
import {
  buildRobotsDirective,
  resolveCanonicalBaseUrl,
} from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getPublicSiteBranding().catch(() => ({
    siteName: "Net Zero",
    logoUrl: "/images/logo-app-green.png",
    faviconUrl: "/images/favicon.png",
    setIndex: true,
  }));
  const siteName = branding.siteName || "Net Zero";
  const baseUrl = resolveCanonicalBaseUrl();
  const defaultTitle = `${siteName} – Hệ Thống Tính Toán Phát Thải Khí Nhà Kính Chính Xác`;
  const defaultDesc = `${siteName} giúp doanh nghiệp theo dõi, tính toán và quản lý lượng khí nhà kính phát thải một cách hiệu quả. Hướng tới phát triển bền vững và giảm thiểu tác động môi trường.`;
  const ogImageUrl = /^https?:\/\//i.test(branding.logoUrl)
    ? branding.logoUrl
    : `${baseUrl}${branding.logoUrl.startsWith("/") ? "" : "/"}${branding.logoUrl}`;

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: defaultTitle,
      template: `%s | ${siteName}`,
    },
    description: defaultDesc,
    authors: [{ name: siteName }],
    robots: buildRobotsDirective({ setIndex: branding.setIndex }),
    openGraph: {
      siteName,
      type: "website",
      locale: "vi_VN",
      title: defaultTitle,
      description: defaultDesc,
      images: [{ url: ogImageUrl, alt: defaultTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: defaultDesc,
      images: [ogImageUrl],
    },
    icons: {
      icon: branding.faviconUrl || "/images/favicon.png",
      shortcut: branding.faviconUrl || "/images/favicon.png",
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const branding = await getPublicSiteBranding().catch(() => null);
  const siteJsonLd = branding
    ? buildSiteJsonLd(branding, resolveCanonicalBaseUrl())
    : null;

  return (
    <html lang="vi" className={inter.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{if(window.localStorage.getItem("theme")==="dark"){document.documentElement.classList.add("dark-theme");}}catch(e){}',
          }}
        />
      </head>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900">
        {siteJsonLd ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteJsonLd) }}
          />
        ) : null}
        {children}
      </body>
    </html>
  );
}
