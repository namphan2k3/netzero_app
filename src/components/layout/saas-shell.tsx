"use client";

import { useState, type ReactNode } from "react";
import type { SaasShellContext } from "@/lib/saas-shell-data";
import { SaasFooter } from "./saas-footer";
import { SaasSidebar } from "./saas-sidebar";
import { SaasTopbar } from "./saas-topbar";

interface SaasShellProps {
  context: SaasShellContext;
  children: ReactNode;
}

export function SaasShell({ context, children }: SaasShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-slate-50">
      <SaasSidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileOpen}
        isParent={context.user.isParent}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <SaasTopbar
          user={context.user}
          latestNews={context.latestNews}
          unreadCount={context.unreadCount}
          sidebarCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>

        <SaasFooter />
      </div>
    </div>
  );
}
