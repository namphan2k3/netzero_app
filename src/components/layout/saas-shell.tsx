"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import type { SaasShellContext } from "@/lib/saas-shell-data";
import { SaasFooter } from "./saas-footer";
import { SaasSidebar } from "./saas-sidebar";
import { SaasTopbar } from "./saas-topbar";

interface SaasShellProps {
  context: SaasShellContext;
  withDashboardBg?: boolean;
  children: ReactNode;
}

export function SaasShell({
  context,
  withDashboardBg = true,
  children,
}: SaasShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileSocialOpen, setMobileSocialOpen] = useState(false);

  return (
    <div
      className={`nz-saas-shell flex min-h-screen w-full overflow-x-clip ${
        withDashboardBg ? "nz-bg-dashboard" : "nz-bg-plain"
      }`}
    >
      <SaasSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <SaasTopbar
          user={context.user}
          latestNews={context.latestNews}
          guides={context.guides}
          unreadCount={context.unreadCount}
          onToggleSidebar={() => setSidebarOpen((p) => !p)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>

        <SaasFooter
          organization={context.branding?.copyrightText}
          logoUrl="/images/logo-cic.png"
          termHref={context.termLink?.href}
          termLabel={context.termLink?.title}
          termExternal={context.termLink?.external}
        />
      </div>

      {/* Floating Right Social Icons matching app.netzero2050.vn (Facebook, Zalo, YouTube, LinkedIn) */}
      <div className="fixed bottom-12 right-2.5 z-20 flex flex-col items-center gap-2">
        <div
          className={`flex-col gap-2 ${
            mobileSocialOpen ? "flex" : "hidden sm:flex"
          }`}
        >
          <a
            href={context.branding?.facebookUrl || "https://www.facebook.com/netzero2050CIC/"}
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
              className="h-9 w-9 rounded-full shadow-md"
            />
          </a>
          <a
            href={context.branding?.zaloUrl || "https://zalo.me/"}
            target="_blank"
            rel="noreferrer"
            aria-label="Zalo CIC NetZero"
            className="transition hover:scale-105"
          >
            <Image
              src="/images/zalo-img.png"
              alt="Zalo"
              width={36}
              height={36}
              unoptimized
              className="h-9 w-9 rounded-full shadow-md"
            />
          </a>
          <a
            href={context.branding?.youtubeUrl || "https://www.youtube.com/@congtycpcongnghevatuvancic6186"}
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
              className="h-9 w-9 rounded-full shadow-md"
            />
          </a>
          <a
            href={context.branding?.linkedinUrl || "https://www.linkedin.com/"}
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
              className="h-9 w-9 rounded-full shadow-md"
            />
          </a>
        </div>
        <button
          type="button"
          aria-label="Mở liên kết mạng xã hội"
          onClick={() => setMobileSocialOpen((v) => !v)}
          className="nz-btn-green flex h-9 w-9 items-center justify-center rounded-full text-lg font-bold shadow-lg sm:hidden"
        >
          {mobileSocialOpen ? "×" : "+"}
        </button>
      </div>
    </div>
  );
}
