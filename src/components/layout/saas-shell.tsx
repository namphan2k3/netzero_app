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
  withDashboardBg = false,
  children,
}: SaasShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div
      className={`flex min-h-screen w-full overflow-x-clip ${
        withDashboardBg ? "nz-bg-dashboard" : "bg-white"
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
          logoUrl={context.branding?.logoFooterUrl}
        />
      </div>

      {/* Floating Right Social Icons matching app.netzero2050.vn */}
      <div className="fixed bottom-12 right-2.5 z-20 hidden flex-col gap-2 sm:flex">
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
            width={34}
            height={34}
            unoptimized
            className="h-8 w-8 rounded-full shadow-md"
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
            width={34}
            height={34}
            unoptimized
            className="h-8 w-8 rounded-full shadow-md"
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
            width={34}
            height={34}
            unoptimized
            className="h-8 w-8 rounded-full shadow-md"
          />
        </a>
      </div>
    </div>
  );
}
