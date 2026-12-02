"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRightToLine,
  BarChart3,
  ChevronDown,
  Home,
  X,
} from "lucide-react";

interface SaasSidebarProps {
  open: boolean;
  onClose: () => void;
}

const SCOPE1_CHILDREN = [
  { label: "Nguồn cố định", href: "/pham-vi-1/nguon-co-dinh" },
  { label: "Nguồn di động", href: "/pham-vi-1/nguon-di-dong" },
  { label: "Nguồn rò rỉ", href: "/pham-vi-1/nguon-ro-ri" },
  { label: "Phát thải từ QTSX", href: "/pham-vi-1/qua-trinh-san-xuat" },
];

const SCOPE2_CHILDREN = [
  { label: "Phát thải gián tiếp - Điện", href: "/pham-vi-2/phat-thai-gian-tiep-dien" },
  { label: "Phát thải gián tiếp - Hơi", href: "/pham-vi-2/phat-thai-gian-tiep-hoi" },
];

export function SaasSidebar({ open, onClose }: SaasSidebarProps) {
  const pathname = usePathname();
  const [sections, setSections] = useState({
    calc: true,
    scope1: pathname.startsWith("/pham-vi-1"),
    scope2: pathname.startsWith("/pham-vi-2"),
    analysis: true,
    news: true,
  });

  function toggle(key: keyof typeof sections) {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function renderMenu() {
    const isHome = pathname === "/";
    const isScope1 = pathname.startsWith("/pham-vi-1");
    const isScope2 = pathname.startsWith("/pham-vi-2");
    const isTree = pathname.startsWith("/hap-thu-tu-cay-xanh");
    const isResult = pathname.startsWith("/ket-qua-phat-thai");
    const isNews = pathname.startsWith("/tin-tuc") || pathname.startsWith("/bai-viet");

    return (
      <div className="flex h-full flex-col border-r border-slate-200 bg-white text-slate-800 shadow-sm">
        {/* Top Green NetZero 2050 Logo matching left_menu.blade.php */}
        <div className="relative flex items-center justify-center px-5 py-6">
          <Link href="/" onClick={onClose} className="inline-block">
            <Image
              src="/images/logo-app-green.png"
              alt="NetZero 2050"
              width={136}
              height={74}
              unoptimized
              className="h-16 w-auto object-contain"
            />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thanh điều hướng"
            className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 2xl:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Menu Tree matching left_menu.blade.php */}
        <nav
          aria-label="Điều hướng chính"
          className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-6 text-caption-pill"
        >
          <Link
            href="/"
            onClick={onClose}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 font-semibold transition ${
              isHome
                ? "bg-emerald-50 text-brand-primary"
                : "text-slate-800 hover:bg-slate-100"
            }`}
          >
            <Home
              className={`h-4 w-4 shrink-0 ${
                isHome ? "text-brand-primary" : "text-slate-700"
              }`}
              aria-hidden="true"
            />
            <span>DASHBOARD</span>
          </Link>

          {/* Tính toán */}
          <div>
            <button
              type="button"
              onClick={() => toggle("calc")}
              className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 font-semibold text-slate-800 hover:bg-slate-100"
            >
              <span className="flex items-center gap-3">
                <BarChart3 className="h-4 w-4 text-slate-700" aria-hidden="true" />
                <span>Tính toán</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 text-slate-500 transition-transform ${
                  sections.calc ? "rotate-0" : "-rotate-90"
                }`}
                aria-hidden="true"
              />
            </button>

            {sections.calc && (
              <div className="mt-1 space-y-1 pl-3">
                {/* Phạm vi 1 */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggle("scope1")}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition ${
                      isScope1
                        ? "bg-emerald-50 text-brand-primary font-semibold"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <ArrowRightToLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1 text-left">Phạm vi 1</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                        sections.scope1 ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {sections.scope1 && (
                    <ul className="mt-1 space-y-0.5 pl-7">
                      {SCOPE1_CHILDREN.map((c) => (
                        <li key={c.href}>
                          <Link
                            href={c.href}
                            prefetch={false}
                            onClick={onClose}
                            className={`block rounded-lg px-2.5 py-1.5 text-caption-min transition ${
                              pathname === c.href
                                ? "bg-emerald-50 font-semibold text-brand-primary"
                                : "text-slate-600 hover:bg-slate-100 hover:text-brand-primary"
                            }`}
                          >
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Phạm vi 2 */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggle("scope2")}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition ${
                      isScope2
                        ? "bg-emerald-50 text-brand-primary font-semibold"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <ArrowRightToLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1 text-left">Phạm vi 2</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                        sections.scope2 ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {sections.scope2 && (
                    <ul className="mt-1 space-y-0.5 pl-7">
                      {SCOPE2_CHILDREN.map((c) => (
                        <li key={c.href}>
                          <Link
                            href={c.href}
                            prefetch={false}
                            onClick={onClose}
                            className={`block rounded-lg px-2.5 py-1.5 text-caption-min transition ${
                              pathname === c.href
                                ? "bg-emerald-50 font-semibold text-brand-primary"
                                : "text-slate-600 hover:bg-slate-100 hover:text-brand-primary"
                            }`}
                          >
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Phạm vi 3 */}
                <div className="flex cursor-default items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-500">
                  <ArrowRightToLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Phạm vi 3</span>
                </div>

                {/* Hấp thụ từ cây xanh */}
                <Link
                  href="/hap-thu-tu-cay-xanh"
                  prefetch={false}
                  onClick={onClose}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition ${
                    isTree
                      ? "bg-emerald-50 font-semibold text-brand-primary"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <ArrowRightToLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Hấp thụ từ cây xanh</span>
                </Link>
              </div>
            )}
          </div>

          {/* Phân tích khí thải */}
          <div>
            <button
              type="button"
              onClick={() => toggle("analysis")}
              className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 font-semibold text-slate-800 hover:bg-slate-100"
            >
              <span className="flex items-center gap-3">
                <BarChart3 className="h-4 w-4 text-slate-700" aria-hidden="true" />
                <span>Phân tích khí thải</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 text-slate-500 transition-transform ${
                  sections.analysis ? "rotate-0" : "-rotate-90"
                }`}
                aria-hidden="true"
              />
            </button>

            {sections.analysis && (
              <div className="mt-1 pl-3">
                <Link
                  href="/ket-qua-phat-thai"
                  prefetch={false}
                  onClick={onClose}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition ${
                    isResult
                      ? "bg-emerald-50 font-semibold text-brand-primary"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <ArrowRightToLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Kết quả phát thải</span>
                </Link>
              </div>
            )}
          </div>

          {/* Tin tức */}
          <div>
            <button
              type="button"
              onClick={() => toggle("news")}
              className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 font-semibold text-slate-800 hover:bg-slate-100"
            >
              <span className="flex items-center gap-3">
                <BarChart3 className="h-4 w-4 text-slate-700" aria-hidden="true" />
                <span>Tin tức</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 text-slate-500 transition-transform ${
                  sections.news ? "rotate-0" : "-rotate-90"
                }`}
                aria-hidden="true"
              />
            </button>

            {sections.news && (
              <div className="mt-1 pl-3">
                <Link
                  href="/tin-tuc"
                  prefetch={false}
                  onClick={onClose}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition ${
                    isNews
                      ? "bg-emerald-50 font-semibold text-brand-primary"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <ArrowRightToLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Danh sách tin tức</span>
                </Link>
              </div>
            )}
          </div>
        </nav>
      </div>
    );
  }

  return (
    <>
      {/* Fixed Desktop Sidebar on wide screens (>= 1536px / 2xl) matching app.netzero2050.vn */}
      <aside className="hidden w-64 shrink-0 2xl:block">
        <div className="sticky top-0 h-screen">{renderMenu()}</div>
      </aside>

      {/* Slide-out Drawer when hamburger clicked (matching 1280px & mobile on app.netzero2050.vn) */}
      {open && (
        <div className="fixed inset-0 z-50 flex 2xl:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-64 max-w-[85vw] shadow-2xl">
            {renderMenu()}
          </aside>
        </div>
      )}
    </>
  );
}
