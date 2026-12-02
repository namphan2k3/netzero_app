"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  ChevronDown,
  Flame,
  Globe2,
  LayoutDashboard,
  Leaf,
  Newspaper,
  TreePine,
  UserCircle2,
  Users,
  X,
  Zap,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { SAAS_NAV_GROUPS, type NavItem } from "./saas-nav-config";

interface SaasSidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  isParent: boolean;
  onCloseMobile: () => void;
}

function NavIcon({ icon }: { icon: NavItem["icon"] }) {
  const cls = "h-4 w-4 shrink-0";
  switch (icon) {
    case "dashboard":
      return <LayoutDashboard className={cls} aria-hidden="true" />;
    case "scope1":
      return <Flame className={cls} aria-hidden="true" />;
    case "scope2":
      return <Zap className={cls} aria-hidden="true" />;
    case "scope3":
      return <Globe2 className={cls} aria-hidden="true" />;
    case "tree":
      return <TreePine className={cls} aria-hidden="true" />;
    case "report":
      return <BarChart3 className={cls} aria-hidden="true" />;
    case "news":
      return <Newspaper className={cls} aria-hidden="true" />;
    case "profile":
      return <UserCircle2 className={cls} aria-hidden="true" />;
    case "companies":
      return <Building2 className={cls} aria-hidden="true" />;
    case "users":
      return <Users className={cls} aria-hidden="true" />;
  }
}

export function SaasSidebar({
  collapsed,
  mobileOpen,
  isParent,
  onCloseMobile,
}: SaasSidebarProps) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    "scope-1": pathname.startsWith("/pham-vi-1"),
    "scope-2": pathname.startsWith("/pham-vi-2"),
  });

  function toggleExpand(id: string) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function renderNavContent(isCompact: boolean) {
    return (
      <div className="flex h-full flex-col bg-brand-navy text-slate-200">
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-4">
          <Link
            href="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white shadow-sm">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </span>
            {!isCompact && (
              <div className="truncate leading-tight">
                <span className="block truncate text-title-card font-black tracking-tight text-white">
                  {siteConfig.shortName}
                </span>
                <span className="block truncate text-caption-min text-emerald-400">
                  CIC GHG Platform
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng thanh điều hướng"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Điều hướng chính"
          className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
        >
          {SAAS_NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter(
              (item) => !item.parentOnly || isParent,
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title} className="space-y-1">
                {!isCompact && (
                  <p className="px-3 pb-1 text-caption-min font-bold uppercase tracking-wider text-slate-400">
                    {group.title}
                  </p>
                )}

                {visibleItems.map((item) => {
                  const hasChildren = Boolean(item.children?.length);
                  const isActiveDirect =
                    item.href === "/"
                      ? pathname === "/"
                      : Boolean(item.href && pathname === item.href);
                  const hasActiveChild = Boolean(
                    item.children?.some((c) => pathname.startsWith(c.href)),
                  );
                  const isOpen = openGroups[item.id] ?? hasActiveChild;

                  if (hasChildren) {
                    return (
                      <div key={item.id}>
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.id)}
                          title={isCompact ? item.label : undefined}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-caption-pill font-semibold transition ${
                            hasActiveChild
                              ? "bg-brand-primary/20 text-emerald-300"
                              : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-3 overflow-hidden">
                            <NavIcon icon={item.icon} />
                            {!isCompact && (
                              <span className="truncate">{item.label}</span>
                            )}
                          </span>
                          {!isCompact && (
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 transition-transform ${
                                isOpen ? "rotate-180" : ""
                              }`}
                              aria-hidden="true"
                            />
                          )}
                        </button>

                        {!isCompact && isOpen && item.children && (
                          <div className="mt-1 space-y-0.5 pl-7">
                            {item.children.map((child) => {
                              const childActive = pathname === child.href;
                              return (
                                <Link
                                  key={child.href}
                                  href={child.href}
                                  prefetch={false}
                                  onClick={onCloseMobile}
                                  className={`block rounded-lg px-3 py-2 text-caption-min font-medium transition ${
                                    childActive
                                      ? "bg-brand-primary text-white font-bold"
                                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                                  }`}
                                >
                                  {child.label}
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  if (!item.href) {
                    return (
                      <div
                        key={item.id}
                        title={item.label}
                        className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-2.5 text-caption-pill font-semibold text-slate-500"
                      >
                        <span className="flex items-center gap-3 overflow-hidden">
                          <NavIcon icon={item.icon} />
                          {!isCompact && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </span>
                        {!isCompact && item.badge && (
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-caption-min font-medium text-slate-400">
                            {item.badge}
                          </span>
                        )}
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      prefetch={
                        item.href === "/" || item.href.startsWith("/tai-khoan")
                      }
                      onClick={onCloseMobile}
                      title={isCompact ? item.label : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-caption-pill font-semibold transition ${
                        isActiveDirect
                          ? "bg-brand-primary text-white shadow-sm"
                          : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                      }`}
                    >
                      <NavIcon icon={item.icon} />
                      {!isCompact && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>
    );
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(collapsed)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
