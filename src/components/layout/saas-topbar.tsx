"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  LogOut,
  Menu,
  Newspaper,
  User,
  Users,
} from "lucide-react";
import type {
  SaasShellGuideItem,
  SaasShellNewsItem,
  SaasShellUser,
} from "@/lib/saas-shell-data";

interface SaasTopbarProps {
  user: SaasShellUser;
  latestNews: SaasShellNewsItem[];
  guides: SaasShellGuideItem[];
  unreadCount: number;
  onToggleSidebar: () => void;
}

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "N";
  return cleaned[0]!.toUpperCase();
}

export function SaasTopbar({
  user,
  latestNews,
  guides,
  unreadCount,
  onToggleSidebar,
}: SaasTopbarProps) {
  const router = useRouter();
  const [openMenu, setOpenMenu] = useState<
    "notifications" | "guides" | "account" | null
  >(null);
  const [notifFilter, setNotifFilter] = useState<"all" | "unread">("all");
  const [darkMode, setDarkMode] = useState(false);
  const [liveUnreadCount, setLiveUnreadCount] = useState(unreadCount);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLiveUnreadCount(unreadCount);
  }, [unreadCount]);

  useEffect(() => {
    function handleUnreadEvent(e: Event) {
      const next = (e as CustomEvent<number>).detail;
      if (typeof next === "number" && Number.isFinite(next)) {
        setLiveUnreadCount(next);
      }
    }
    window.addEventListener("nz:unread-count", handleUnreadEvent);
    return () =>
      window.removeEventListener("nz:unread-count", handleUnreadEvent);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("theme");
      if (saved === "dark") {
        document.documentElement.classList.add("dark-theme");
        setDarkMode(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function toggleTheme() {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark-theme", next);
      try {
        window.localStorage.setItem("theme", next ? "dark" : "light");
      } catch {
        // ignore
      }
      return next;
    });
  }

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

  const filteredNews =
    notifFilter === "unread"
      ? latestNews.filter((n) => !n.isRead)
      : latestNews;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6">
      {/* Left: Hamburger + "Tin nhanh" pill + Scrolling News Marquee */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Mở menu điều hướng"
          className="rounded-lg p-1.5 text-slate-800 hover:bg-slate-100 2xl:hidden"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>

        {latestNews.length > 0 && (
          <div className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden">
            <span className="nz-btn-green inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-caption-pill shadow-sm">
              <Bell className="h-4 w-4 fill-white text-white" aria-hidden="true" />
              <span>Tin nhanh</span>
            </span>

            <div className="hidden min-w-0 flex-1 overflow-hidden md:block">
              <div className="nz-marquee-track items-center gap-8 text-caption-pill text-slate-700">
                {(() => {
                  const featured = latestNews.filter((n) => n.isFeatured);
                  const slidePool = (featured.length > 0 ? featured : latestNews).slice(0, 6);
                  return [...slidePool, ...slidePool].map((news, idx) => {
                    const useExternal = Boolean(
                      !news.hasContent &&
                        news.externalLink &&
                        /^https?:\/\//i.test(news.externalLink),
                    );
                    if (useExternal) {
                      return (
                        <a
                          key={`${news.id}-${idx}`}
                          href={news.externalLink!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap hover:text-brand-primary"
                        >
                          <Newspaper
                            className="h-4 w-4 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                          <span>{news.title}</span>
                        </a>
                      );
                    }
                    return (
                      <Link
                        key={`${news.id}-${idx}`}
                        href={`/bai-viet/${news.slug}`}
                        prefetch={false}
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap hover:text-brand-primary"
                      >
                        <Newspaper
                          className="h-4 w-4 shrink-0 text-emerald-600"
                          aria-hidden="true"
                        />
                        <span>{news.title}</span>
                      </Link>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right: Bell (Tất cả/Chưa đọc) + Headphone (Hướng dẫn) + Theme Toggle + Divider + Avatar/Name */}
      <div
        ref={menuRef}
        className="relative flex shrink-0 items-center gap-2 sm:gap-3"
      >
        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((p) =>
                p === "notifications" ? null : "notifications",
              )
            }
            aria-label="Thông báo bài viết mới"
            className="relative rounded-lg p-1.5 hover:bg-slate-100"
          >
            <Image
              src={
                darkMode
                  ? "/images/notification-white.png"
                  : "/images/notification.png"
              }
              alt="Thông báo"
              width={22}
              height={22}
              unoptimized
              className="h-[22px] w-[22px] object-contain"
            />
            {liveUnreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-caption-min font-bold text-white">
                {liveUnreadCount > 99 ? "99+" : liveUnreadCount}
              </span>
            )}
          </button>

          {openMenu === "notifications" && (
            <div className="absolute right-0 mt-2 w-80 max-w-[92vw] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-caption-pill font-bold text-slate-900">
                  Tất cả
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNotifFilter("all")}
                    className={`rounded-full px-2.5 py-0.5 text-caption-min font-semibold ${
                      notifFilter === "all"
                        ? "bg-brand-primary text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Tất cả ({latestNews.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter("unread")}
                    className={`rounded-full px-2.5 py-0.5 text-caption-min font-semibold ${
                      notifFilter === "unread"
                        ? "bg-brand-primary text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Chưa đọc ({liveUnreadCount})
                  </button>
                </div>
              </div>

              <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {filteredNews.length === 0 ? (
                  <li className="py-4 text-center text-caption-min text-slate-500">
                    Không có thông báo nào!
                  </li>
                ) : (
                  filteredNews.map((item) => {
                    const useExternal = Boolean(
                      !item.hasContent &&
                        item.externalLink &&
                        /^https?:\/\//i.test(item.externalLink),
                    );
                    return (
                      <li key={item.id}>
                        {useExternal ? (
                          <a
                            href={item.externalLink!}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              setOpenMenu(null);
                              void fetch(`/api/articles/${encodeURIComponent(item.slug)}`);
                            }}
                            className={`block rounded-lg px-2 py-2 hover:bg-slate-50 ${
                              !item.isRead ? "bg-emerald-50/40" : ""
                            }`}
                          >
                            <p className="text-caption-min font-semibold text-slate-800 hover:text-brand-primary">
                              {item.title}
                            </p>
                            {item.summary && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                                {item.summary}
                              </p>
                            )}
                            <p className="mt-1 text-xs text-slate-400">
                              {new Date(item.createdAt).toLocaleDateString("vi-VN")}
                            </p>
                          </a>
                        ) : (
                          <Link
                            href={`/bai-viet/${item.slug}`}
                            prefetch={false}
                            onClick={() => setOpenMenu(null)}
                            className={`block rounded-lg px-2 py-2 hover:bg-slate-50 ${
                              !item.isRead ? "bg-emerald-50/40" : ""
                            }`}
                          >
                            <p className="text-caption-min font-semibold text-slate-800 hover:text-brand-primary">
                              {item.title}
                            </p>
                            {item.summary && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                                {item.summary}
                              </p>
                            )}
                            <p className="mt-1 text-xs text-slate-400">
                              {new Date(item.createdAt).toLocaleDateString("vi-VN")}
                            </p>
                          </Link>
                        )}
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          )}
        </div>

        {/* Guide Headphone Icon matching nav_top.blade.php */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((p) => (p === "guides" ? null : "guides"))
            }
            aria-label="Hướng dẫn sử dụng"
            className="rounded-lg p-1.5 hover:bg-slate-100"
          >
            <Image
              src={
                darkMode
                  ? "/images/headphone-white.png"
                  : "/images/head-icon.png"
              }
              alt="Hướng dẫn"
              width={22}
              height={22}
              unoptimized
              className="h-[22px] w-[22px] object-contain"
            />
          </button>

          {openMenu === "guides" && (
            <div className="absolute right-0 mt-2 w-72 max-w-[90vw] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl">
              <h3 className="border-b border-slate-100 pb-2 text-caption-pill font-bold text-slate-900">
                Hướng dẫn
              </h3>
              <ul className="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto">
                {guides.length === 0 ? (
                  <li className="py-3 text-caption-min text-slate-500">
                    Không có bài viết hướng dẫn nào!
                  </li>
                ) : (
                  guides.map((g) => (
                    <li key={g.id}>
                      <Link
                        href={`/bai-viet/${g.slug}`}
                        prefetch={false}
                        onClick={() => setOpenMenu(null)}
                        className="block rounded-lg px-2 py-2 text-caption-min font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-primary"
                      >
                        {g.title}
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
        </div>

        {/* Light / Dark Mode Toggle matching nav_top.blade.php */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Chuyển chế độ hiển thị Sáng/Tối"
          className="rounded-lg p-1.5 hover:bg-slate-100"
        >
          <Image
            src={darkMode ? "/images/moon-icon.png" : "/images/mode-icon.png"}
            alt="Chế độ hiển thị"
            width={22}
            height={22}
            unoptimized
            className="h-[22px] w-[22px] object-contain"
          />
        </button>

        <div className="hidden h-5 w-px bg-slate-300 sm:block" />

        {/* Account Trigger & Right Menu Dropdown matching right_menu.blade.php */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((p) => (p === "account" ? null : "account"))
            }
            className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition hover:bg-slate-100"
          >
            {user.avatarUrl ? (
              <Image
                src={user.avatarUrl}
                alt={user.fullName}
                width={34}
                height={34}
                unoptimized
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-700 text-caption-pill font-bold text-white">
                {getInitials(user.fullName)}
              </span>
            )}
            <span className="hidden max-w-[150px] truncate text-body-sub font-semibold text-slate-800 sm:inline">
              {user.fullName}
            </span>
          </button>

          {openMenu === "account" && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="space-y-0.5">
                <Link
                  href="/tai-khoan"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-body-sub font-medium text-slate-800 hover:bg-slate-100"
                >
                  <User className="h-4 w-4 text-slate-600" aria-hidden="true" />
                  <span>Thông tin</span>
                </Link>
                {user.isParent && (
                  <>
                    <Link
                      href="/tai-khoan/danh-sach-cong-ty"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-caption-pill font-medium text-slate-800 hover:bg-slate-100"
                    >
                      <Building2
                        className="h-4 w-4 text-slate-600"
                        aria-hidden="true"
                      />
                      <span>Quản lý cơ sở</span>
                    </Link>
                    {user.canCreateAccounts && (
                      <Link
                        href="/tai-khoan/danh-sach-user"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-caption-pill font-medium text-slate-800 hover:bg-slate-100"
                      >
                        <Users
                          className="h-4 w-4 text-slate-600"
                          aria-hidden="true"
                        />
                        <span>Quản lý account</span>
                      </Link>
                    )}
                  </>
                )}
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-caption-pill font-medium text-slate-800 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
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
