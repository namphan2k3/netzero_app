"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Maximize2,
  Menu,
  Monitor,
  Power,
  Settings,
  Table2,
  User,
  Users,
  X,
} from "lucide-react";
import type { AdminRole } from "@/features/admin-users/schema";
import {
  ADMIN_NAV_ITEMS,
  ADMIN_WEBSITE_INFO_ITEMS,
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
    case "table":
      return <Table2 className={className} />;
    case "customer":
      return <User className={className} />;
    case "website":
      return <Monitor className={className} />;
    case "users":
      return <Users className={className} />;
    case "settings":
      return <Settings className={className} />;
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

  const visibleGeneralItems = ADMIN_NAV_ITEMS.filter((item) =>
    item.roles.includes(admin.role),
  );
  const visibleWebsiteInfoItems = ADMIN_WEBSITE_INFO_ITEMS.filter((item) =>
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

  function renderNavList(items: AdminNavItem[]) {
    return items.map((item) => {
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
              className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm font-medium transition ${
                groupActive
                  ? "border-r-4 border-admin-green bg-admin-bg font-semibold text-slate-900"
                  : "text-slate-700 hover:bg-admin-bg/70 hover:text-slate-900"
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                {renderNavIcon(item.icon, "h-4 w-4 shrink-0 text-slate-700")}
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && (
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              )}
            </button>

            {!collapsed && isOpen && (
              <div className="ml-6 space-y-0.5 border-l border-slate-200 py-1 pl-3">
                {visibleChildren.map((child) => {
                  const active = child.href.includes("?")
                    ? `${pathname}${currentSearch}` === child.href
                    : pathname === child.href;
                  return (
                    <Link
                      key={child.href}
                      href={child.href}
                      onClick={() => setMobileOpen(false)}
                      className={`block rounded px-2.5 py-2 text-caption-pill transition ${
                        active
                          ? "border-r-4 border-admin-green bg-admin-bg font-semibold text-admin-green-dark"
                          : "text-slate-600 hover:bg-admin-bg/70 hover:text-slate-900"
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

      return (
        <Link
          key={item.id}
          href={href}
          title={item.label}
          onClick={() => setMobileOpen(false)}
          className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition ${
            active
              ? "border-r-4 border-admin-green bg-admin-bg font-semibold text-slate-900"
              : "text-slate-700 hover:bg-admin-bg/70 hover:text-slate-900"
          }`}
        >
          {renderNavIcon(item.icon, "h-4 w-4 shrink-0 text-slate-700")}
          {!collapsed && <span className="leading-snug">{item.label}</span>}
        </Link>
      );
    });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Top Profile Header matching legacy Gentelella ("Welcome, admin" + avatar) */}
      <div className="flex items-center justify-between border-b border-admin-border px-4 py-3.5">
        <Link
          href="/admin/dashboards"
          className="flex min-w-0 items-center gap-3 overflow-hidden"
        >
          <Image
            src="/images/user.png"
            alt={admin.username}
            width={40}
            height={40}
            unoptimized
            className="h-10 w-10 shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover"
          />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-caption-pill text-slate-500">Welcome,</p>
              <p className="truncate text-sm font-semibold text-slate-900">
                {admin.username}
              </p>
            </div>
          )}
        </Link>
        <button
          type="button"
          aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
          onClick={() => setCollapsed((c) => !c)}
          className="hidden h-7 w-7 shrink-0 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-100 lg:inline-flex"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={() => setMobileOpen(false)}
          className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav
        aria-label="Menu quản trị"
        className="flex-1 overflow-y-auto py-3"
      >
        {!collapsed && (
          <p className="px-4 pb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
            THÔNG TIN CHUNG
          </p>
        )}
        <div className="space-y-0.5">{renderNavList(visibleGeneralItems)}</div>

        {visibleWebsiteInfoItems.length > 0 && (
          <div className="mt-5 border-t border-admin-border pt-4">
            {!collapsed && (
              <p className="px-4 pb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                THÔNG TIN WEBSITE
              </p>
            )}
            <div className="space-y-0.5">
              {renderNavList(visibleWebsiteInfoItems)}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom bright green 4-button utility bar matching legacy #57B447 1:1 */}
      <div className="grid grid-cols-4 bg-admin-green-dark text-slate-900">
        <Link
          href="/admin/profile"
          title="Hồ sơ & Cài đặt"
          className="flex h-11 items-center justify-center transition hover:bg-admin-green hover:text-white"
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
          className="flex h-11 items-center justify-center transition hover:bg-admin-green hover:text-white"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        <Link
          href="/"
          prefetch={false}
          title="Truy cập trang SaaS"
          className="flex h-11 items-center justify-center transition hover:bg-admin-green hover:text-white"
        >
          <ExternalLink className="h-4 w-4" />
        </Link>
        <button
          type="button"
          title="Đăng xuất quản trị"
          aria-label="Đăng xuất quản trị"
          onClick={() => void handleLogout()}
          className="flex h-11 items-center justify-center transition hover:bg-admin-danger hover:text-white"
        >
          <Power className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-workspace flex min-h-screen bg-admin-bg text-slate-800">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-admin-divider bg-white transition-all duration-200 lg:block ${
          collapsed ? "w-16" : "w-60"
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
          <div className="relative z-10 h-full w-64 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-admin-divider bg-admin-topbar px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Mở menu quản trị"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Image
              src="/images/logo-app-green.png"
              alt="CIC NetZero 2050"
              width={110}
              height={30}
              unoptimized
              className="h-7 w-auto object-contain"
            />
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              prefetch={false}
              className="hidden items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-caption-pill font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Truy cập trang web
            </Link>

            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded px-2.5 py-1.5 text-sm font-medium text-slate-800 hover:bg-black/5"
              >
                <Image
                  src="/images/user.png"
                  alt={admin.username}
                  width={28}
                  height={28}
                  unoptimized
                  className="h-7 w-7 rounded-full border border-slate-300 bg-white object-cover"
                />
                <span className="hidden sm:inline">{admin.username}</span>
                <ChevronDown className="h-4 w-4 text-slate-500" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-56 rounded border border-admin-divider bg-white py-1 shadow-lg">
                  <Link
                    href="/admin/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-admin-bg"
                  >
                    <User className="h-4 w-4 text-slate-500" />
                    Hồ sơ & Đổi mật khẩu
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-admin-danger hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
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

        {/* Legacy Admin Footer matching master.blade.php */}
        <footer className="border-t border-admin-divider bg-white px-6 py-3 text-right text-sm text-slate-500">
          Net Zero - Admin Dashboard
        </footer>
      </div>
    </div>
  );
}
