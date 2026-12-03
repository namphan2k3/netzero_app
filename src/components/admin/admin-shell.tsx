"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  Gauge,
  Globe,
  Layers,
  LayoutDashboard,
  LogOut,
  Maximize2,
  Menu,
  Settings,
  TreePine,
  User,
  Users,
  Wind,
  Wrench,
  X,
} from "lucide-react";
import type { AdminRole } from "@/features/admin-users/schema";
import {
  ADMIN_NAV_ITEMS,
  ADMIN_ROLE_LABELS,
  type AdminNavItem,
} from "./admin-nav";

export interface AdminShellUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: AdminRole;
}

function renderNavIcon(icon: AdminNavItem["icon"], className = "h-4 w-4 shrink-0") {
  switch (icon) {
    case "dashboard":
      return <LayoutDashboard className={className} />;
    case "fuel":
      return <Flame className={className} />;
    case "gas":
      return <Wind className={className} />;
    case "annual":
      return <Calendar className={className} />;
    case "emission":
      return <Gauge className={className} />;
    case "tree":
      return <TreePine className={className} />;
    case "steel":
      return <Wrench className={className} />;
    case "scope":
      return <Layers className={className} />;
    case "customer":
      return <Users className={className} />;
    case "website":
      return <Globe className={className} />;
  }
}

const WEBSITE_PATHS = [
  "/admin/banners",
  "/admin/news",
  "/admin/guides",
  "/admin/terms",
  "/admin/pages",
  "/admin/redirects",
  "/admin/sitemaps",
  "/admin/users",
  "/admin/info",
];

export function AdminWorkspaceShell({
  admin,
  children,
}: {
  admin: AdminShellUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [currentSearch, setCurrentSearch] = useState("");
  const isWebsiteRoute = WEBSITE_PATHS.some((p) => pathname.startsWith(p));
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    scopes: pathname.startsWith("/admin/scopes"),
    website: isWebsiteRoute,
  });

  useEffect(() => {
    setCurrentSearch(typeof window !== "undefined" ? window.location.search : "");
    if (pathname.startsWith("/admin/scopes")) {
      setExpandedGroups((prev) => ({ ...prev, scopes: true }));
    }
    if (WEBSITE_PATHS.some((p) => pathname.startsWith(p))) {
      setExpandedGroups((prev) => ({ ...prev, website: true }));
    }
  }, [pathname]);

  useEffect(() => {
    if (!userMenuOpen) return;
    function onDocClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [userMenuOpen]);

  const visibleItems = ADMIN_NAV_ITEMS.filter((item) =>
    item.roles.includes(admin.role),
  );

  function toggleGroup(id: string) {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
        <Link
          href="/admin/dashboards"
          className="flex items-center gap-2 overflow-hidden"
        >
          <Image
            src="/images/logo-app-green.png"
            alt="CIC NetZero 2050"
            width={132}
            height={36}
            className={collapsed ? "h-7 w-auto object-contain" : "h-8 w-auto object-contain"}
            priority
          />
        </Link>
        <button
          type="button"
          aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
          onClick={() => setCollapsed((c) => !c)}
          className="hidden h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 lg:inline-flex"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={() => setMobileOpen(false)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {!collapsed && (
        <div className="border-b border-slate-100 px-4 py-3">
          <p className="text-xs font-medium text-slate-500">Xin chào,</p>
          <p className="truncate text-sm font-bold text-slate-900">
            {admin.fullName || admin.username}
          </p>
          <span className="mt-1 inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            {ADMIN_ROLE_LABELS[admin.role]}
          </span>
        </div>
      )}

      <nav
        aria-label="Menu quản trị"
        className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3"
      >
        {!collapsed && (
          <p className="px-2.5 pb-1 text-xs font-bold uppercase tracking-wider text-slate-400">
            Thông tin chung
          </p>
        )}

        {visibleItems.map((item) => {
          if (item.children) {
            const visibleChildren = item.children.filter((c) =>
              c.roles.includes(admin.role),
            );
            const isOpen = Boolean(expandedGroups[item.id]);
            const groupActive = visibleChildren.some((c) =>
              pathname.startsWith(c.href.split("?")[0] ?? ""),
            );

            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (collapsed) setCollapsed(false);
                    toggleGroup(item.id);
                  }}
                  title={item.label}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                    groupActive
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {renderNavIcon(item.icon)}
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && (
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  )}
                </button>

                {!collapsed && isOpen && (
                  <div className="mt-1 space-y-0.5 border-l-2 border-emerald-100 pl-3 ml-4">
                    {visibleChildren.map((child) => {
                      const active = child.href.includes("?")
                        ? `${pathname}${currentSearch}` === child.href
                        : pathname === child.href;
                      if (!child.implemented) {
                        return (
                          <div
                            key={child.href}
                            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-slate-400"
                          >
                            <span className="truncate">{child.label}</span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
                              5B
                            </span>
                          </div>
                        );
                      }
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={() => setMobileOpen(false)}
                          className={`block rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                            active
                              ? "bg-emerald-50 font-semibold text-emerald-700"
                              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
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

          const href = item.href ?? "/admin/dashboards";
          const active = pathname === href || pathname.startsWith(`${href}/`);

          if (item.implemented === false) {
            return (
              <div
                key={item.id}
                title={`${item.label} (Đợt 5B)`}
                className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-slate-400"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {renderNavIcon(item.icon)}
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
                    5B
                  </span>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.id}
              href={href}
              title={item.label}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {renderNavIcon(item.icon)}
              {!collapsed && <span className="leading-snug">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom green utility bar matching legacy app.netzero2050.vn/admin 1:1 */}
      <div className="grid grid-cols-4 bg-emerald-600 text-white">
        <Link
          href="/admin/profile"
          title="Hồ sơ & Cài đặt"
          className="flex h-11 items-center justify-center hover:bg-emerald-700"
        >
          <Settings className="h-4 w-4" />
        </Link>
        <button
          type="button"
          title="Toàn màn hình"
          onClick={() => {
            if (typeof document !== "undefined") {
              if (!document.fullscreenElement) {
                void document.documentElement.requestFullscreen?.();
              } else {
                void document.exitFullscreen?.();
              }
            }
          }}
          className="flex h-11 items-center justify-center hover:bg-emerald-700"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        <Link
          href="/"
          prefetch={false}
          title="Truy cập trang SaaS"
          className="flex h-11 items-center justify-center hover:bg-emerald-700"
        >
          <ExternalLink className="h-4 w-4" />
        </Link>
        <button
          type="button"
          title="Đăng xuất quản trị"
          aria-label="Đăng xuất quản trị"
          onClick={() => void handleLogout()}
          className="flex h-11 items-center justify-center hover:bg-rose-600"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200 bg-white transition-all duration-200 lg:block ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Mở menu quản trị"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-slate-800">
              Hệ thống Quản trị CIC NetZero 2050
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              prefetch={false}
              className="hidden items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Truy cập trang SaaS
            </Link>

            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  {(admin.fullName || admin.username).slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline">{admin.username}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <Link
                    href="/admin/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <User className="h-3.5 w-3.5" />
                    Hồ sơ & Đổi mật khẩu
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
