"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  EyeOff,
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
import { AdminChangePasswordModal } from "./admin-change-password-modal";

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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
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
              onClick={() => toggleGroup(item.id)}
              title={item.label}
              className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-caption-pill font-medium transition ${
                isOpen || groupActive
                  ? "bg-admin-green font-semibold text-white shadow-sm"
                  : "text-slate-700 hover:bg-admin-bg/70 hover:text-slate-900"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                {renderNavIcon(
                  item.icon,
                  `h-3.5 w-3.5 shrink-0 ${isOpen || groupActive ? "text-white" : "text-slate-700"}`,
                )}
                <span className="whitespace-nowrap">{item.label}</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                  isOpen || groupActive ? "text-white" : "text-slate-400"
                } ${isOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isOpen && (
              <div className="relative ml-5 space-y-0.5 border-l border-slate-300 py-0.5 pl-2.5">
                {visibleChildren.map((child) => {
                  const active = child.href.includes("?")
                    ? `${pathname}${currentSearch}` === child.href
                    : pathname === child.href;
                  return (
                    <Link
                      key={child.href}
                      href={child.href}
                      onClick={() => setMobileOpen(false)}
                      className={`relative flex items-center gap-2 px-2 py-1.5 text-xs transition ${
                        active
                          ? "border-r-4 border-admin-green bg-admin-bg font-semibold text-admin-green-dark"
                          : "text-slate-600 hover:bg-admin-bg/70 hover:text-slate-900"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          active ? "bg-admin-green" : "bg-slate-400"
                        }`}
                      />
                      <span className="whitespace-nowrap">{child.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      }

      const href = item.href ?? "/admin/banners";
      const active = pathname === href || pathname.startsWith(`${href}/`);

      return (
        <Link
          key={item.id}
          href={href}
          title={item.label}
          onClick={() => setMobileOpen(false)}
          className={`flex items-center gap-2 px-3.5 py-2 text-caption-pill font-medium transition ${
            active
              ? "border-r-4 border-admin-green bg-admin-bg font-semibold text-slate-900"
              : "text-slate-700 hover:bg-admin-bg/70 hover:text-slate-900"
          }`}
        >
          {renderNavIcon(item.icon, "h-3.5 w-3.5 shrink-0 text-slate-700")}
          <span className="whitespace-nowrap leading-snug">{item.label}</span>
        </Link>
      );
    });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* 1. Centered Logo at top of Sidebar matching master.blade.php */}
      <div className="relative flex h-12 items-center justify-center px-3 pt-1.5">
        <Link href="/admin/banners" className="flex items-center justify-center">
          <Image
            src="/images/logo-app-green.png"
            alt="CIC NetZero 2050"
            width={126}
            height={42}
            unoptimized
            priority
            className="h-10 w-auto object-contain"
          />
        </Link>
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={() => setMobileOpen(false)}
          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 2. Profile block below Logo matching master.blade.php */}
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        <Image
          src="/images/user.png"
          alt={admin.username}
          width={44}
          height={44}
          unoptimized
          className="h-11 w-11 shrink-0 rounded-full border-2 border-white bg-slate-200 object-cover shadow-sm"
        />
        <div className="min-w-0 leading-tight">
          <p className="text-xs text-slate-500">Welcome,</p>
          <p className="truncate text-caption-pill font-medium text-slate-800">
            {admin.username}
          </p>
        </div>
      </div>

      {/* 3. Two-section Sidebar menu matching master.blade.php */}
      <nav aria-label="Menu quản trị" className="flex-1 overflow-y-auto py-1">
        <p className="admin-menu-heading px-3.5 pb-1.5 font-bold uppercase text-slate-600">
          THÔNG TIN CHUNG
        </p>
        <div className="space-y-0.5">{renderNavList(visibleGeneralItems)}</div>

        {visibleWebsiteInfoItems.length > 0 && (
          <div className="mt-4 pt-1">
            <p className="admin-menu-heading px-3.5 pb-1.5 font-bold uppercase text-slate-600">
              THÔNG TIN WEBSITE
            </p>
            <div className="space-y-0.5">
              {renderNavList(visibleWebsiteInfoItems)}
            </div>
          </div>
        )}
      </nav>

      {/* 4. Bottom 4-button utility bar matching master.blade.php L714-727 1:1 */}
      <div className="grid grid-cols-4 bg-admin-green-dark text-admin-footer-icon">
        <Link
          href="/admin/info"
          title="Settings"
          className="flex h-10 items-center justify-center transition hover:bg-admin-footer-hover hover:text-admin-footer-icon"
        >
          <Settings className="h-4 w-4" />
        </Link>
        <button
          type="button"
          title="FullScreen"
          onClick={() => {
            if (typeof document !== "undefined") {
              if (!document.fullscreenElement) {
                void document.documentElement.requestFullscreen?.();
              } else {
                void document.exitFullscreen?.();
              }
            }
          }}
          className="flex h-10 items-center justify-center transition hover:bg-admin-footer-hover hover:text-admin-footer-icon"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        <Link
          href="/admin/profile"
          title="Lock"
          className="flex h-10 items-center justify-center transition hover:bg-admin-footer-hover hover:text-admin-footer-icon"
        >
          <EyeOff className="h-4 w-4" />
        </Link>
        <button
          type="button"
          title="Logout"
          aria-label="Đăng xuất quản trị"
          onClick={() => void handleLogout()}
          className="flex h-10 items-center justify-center transition hover:bg-admin-footer-hover hover:text-admin-footer-icon"
        >
          <Power className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-workspace flex min-h-screen bg-admin-bg text-slate-800">
      {/* Desktop Sidebar (230px matching legacy Gentelella .left_col) */}
      <aside className="hidden w-[230px] shrink-0 border-r border-admin-divider bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-60 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean #EDEDED Topbar matching master.blade.php */}
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-admin-divider bg-admin-topbar px-4 sm:px-5">
          <div>
            <button
              type="button"
              aria-label="Mở menu quản trị"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>

          <div ref={userMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((v) => !v)}
              className="flex items-center gap-2 rounded px-2 py-1 text-caption-pill font-medium text-slate-700 hover:bg-black/5"
            >
              <Image
                src="/images/user.png"
                alt={admin.username}
                width={26}
                height={26}
                unoptimized
                className="h-6.5 w-6.5 rounded-full border border-slate-300 bg-white object-cover"
              />
              <span>{admin.username}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-52 rounded-sm border border-admin-divider bg-white py-1 shadow-lg">
                <a
                  href="/"
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setUserMenuOpen(false)}
                  className="block px-4 py-2 text-caption-pill text-slate-700 hover:bg-admin-bg"
                >
                  Truy cập trang web
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setPwModalOpen(true);
                  }}
                  className="block w-full px-4 py-2 text-left text-caption-pill text-slate-700 hover:bg-admin-bg"
                >
                  Đổi mật khẩu
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="flex w-full items-center justify-between px-4 py-2 text-left text-caption-pill text-slate-700 hover:bg-admin-bg"
                >
                  <span>Đăng xuất</span>
                  <LogOut className="h-3.5 w-3.5 text-slate-500" />
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="w-full flex-1 px-4 py-3 sm:px-5">{children}</main>

        <footer className="border-t border-admin-divider bg-white px-5 py-2.5 text-right text-xs text-slate-500">
          Net Zero - Admin Dashboard
        </footer>
      </div>

      <AdminChangePasswordModal
        open={pwModalOpen}
        onClose={() => setPwModalOpen(false)}
      />
    </div>
  );
}
