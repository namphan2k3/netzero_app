"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ChevronDown,
  HelpCircle,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  UserCircle2,
  Users,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import type {
  SaasShellNewsItem,
  SaasShellUser,
} from "@/lib/saas-shell-data";

interface SaasTopbarProps {
  user: SaasShellUser;
  latestNews: SaasShellNewsItem[];
  unreadCount: number;
  sidebarCollapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NZ";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function SaasTopbar({
  user,
  latestNews,
  unreadCount,
  sidebarCollapsed,
  onToggleCollapse,
  onOpenMobile,
}: SaasTopbarProps) {
  const router = useRouter();
  const [tickerIdx, setTickerIdx] = useState(0);
  const [openMenu, setOpenMenu] = useState<
    "notifications" | "support" | "account" | null
  >(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (latestNews.length <= 1) return;
    const timer = setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % latestNews.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [latestNews.length]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/customer/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const currentTicker = latestNews[tickerIdx];

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      {/* Left controls + News ticker */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Mở menu điều hướng"
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={
            sidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"
          }
          className="hidden rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 lg:inline-flex"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        {currentTicker && (
          <div className="hidden min-w-0 max-w-xl items-center gap-2.5 overflow-hidden rounded-full border border-emerald-200 bg-brand-primary-light py-1 pl-1.5 pr-4 md:flex">
            <span className="shrink-0 rounded-full bg-brand-primary px-2.5 py-0.5 text-caption-min font-bold text-white">
              Tin nhanh
            </span>
            <Link
              href={`/bai-viet/${currentTicker.slug}`}
              prefetch={false}
              className="truncate text-caption-min font-medium text-emerald-950 hover:text-brand-primary hover:underline"
            >
              {currentTicker.title}
            </Link>
          </div>
        )}
      </div>

      {/* Right actions */}
      <div
        ref={menuContainerRef}
        className="relative flex shrink-0 items-center gap-1.5 sm:gap-2"
      >
        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) =>
                prev === "notifications" ? null : "notifications",
              )
            }
            aria-label="Thông báo bài viết mới"
            className="relative rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-caption-min font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {openMenu === "notifications" && (
            <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-caption-pill font-bold text-slate-900">
                  Tin tức &amp; Hướng dẫn mới
                </span>
                <span className="rounded-full bg-brand-primary-light px-2 py-0.5 text-caption-min font-bold text-brand-primary">
                  {unreadCount} chưa đọc
                </span>
              </div>
              <ul className="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto">
                {latestNews.length === 0 ? (
                  <li className="py-4 text-center text-caption-min text-slate-500">
                    Chưa có thông báo mới.
                  </li>
                ) : (
                  latestNews.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/bai-viet/${item.slug}`}
                        prefetch={false}
                        onClick={() => setOpenMenu(null)}
                        className="block rounded-lg px-2 py-2 text-caption-min font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-primary"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))
                )}
              </ul>
              <Link
                href="/tin-tuc"
                prefetch={false}
                onClick={() => setOpenMenu(null)}
                className="mt-2 block border-t border-slate-100 pt-2 text-center text-caption-min font-bold text-brand-primary hover:underline"
              >
                Xem tất cả tin tức
              </Link>
            </div>
          )}
        </div>

        {/* Support Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) => (prev === "support" ? null : "support"))
            }
            aria-label="Hỗ trợ kỹ thuật CIC"
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-caption-pill font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">Hỗ trợ</span>
          </button>

          {openMenu === "support" && (
            <div className="absolute right-0 mt-2 w-72 max-w-[90vw] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
              <p className="text-caption-pill font-bold text-slate-900">
                {siteConfig.contact.supportLabel}
              </p>
              <div className="mt-3 space-y-2 text-caption-min text-slate-600">
                <a
                  href={`tel:${siteConfig.contact.phone.replace(/\s+/g, "")}`}
                  className="flex items-center gap-2 font-semibold text-brand-primary hover:underline"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span>Hotline: {siteConfig.contact.phone}</span>
                </a>
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="flex items-center gap-2 hover:text-brand-primary"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{siteConfig.contact.email}</span>
                </a>
                <p className="pt-1 text-slate-500">{siteConfig.contact.address}</p>
              </div>
            </div>
          )}
        </div>

        {/* Account Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) => (prev === "account" ? null : "account"))
            }
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-1.5 pr-2.5 transition hover:border-slate-300 hover:bg-white"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-primary text-caption-min font-bold text-white">
              {getInitials(user.fullName)}
            </span>
            <span className="hidden max-w-[140px] truncate text-caption-pill font-semibold text-slate-800 sm:inline">
              {user.fullName}
            </span>
            <ChevronDown
              className="h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
          </button>

          {openMenu === "account" && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="border-b border-slate-100 px-3 py-2.5">
                <p className="truncate text-caption-pill font-bold text-slate-900">
                  {user.fullName}
                </p>
                <p className="truncate text-caption-min text-slate-500">
                  {user.email}
                </p>
              </div>

              <div className="py-1">
                <Link
                  href="/tai-khoan"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-caption-pill font-medium text-slate-700 hover:bg-slate-100"
                >
                  <UserCircle2 className="h-4 w-4 text-slate-500" />
                  <span>Hồ sơ tài khoản</span>
                </Link>
                <Link
                  href="/tai-khoan/danh-sach-cong-ty"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-caption-pill font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Building2 className="h-4 w-4 text-slate-500" />
                  <span>Danh sách cơ sở</span>
                </Link>
                {user.isParent && (
                  <Link
                    href="/tai-khoan/danh-sach-user"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-caption-pill font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Users className="h-4 w-4 text-slate-500" />
                    <span>Quản lý tài khoản con</span>
                  </Link>
                )}
              </div>

              <div className="border-t border-slate-100 pt-1">
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-caption-pill font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{loggingOut ? "Đang đăng xuất..." : "Đăng xuất"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
