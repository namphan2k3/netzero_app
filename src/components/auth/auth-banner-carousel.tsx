"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Plus, X } from "lucide-react";
import type { PublicBannerSlide } from "@/lib/public-site-settings";

export function AuthBannerCarousel({
  slides,
}: {
  slides: PublicBannerSlide[];
}) {
  const [index, setIndex] = useState(0);
  const safeSlides =
    slides.length > 0
      ? slides
      : [
          {
            id: "fallback",
            name: "Đồng hành cùng các doanh nghiệp Việt, cung cấp các Giải pháp trọn gói tốt nhất",
            imageUrl: "/images/banner_1751862532.png",
            link: null,
          },
        ];

  useEffect(() => {
    if (safeSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % safeSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [safeSlides.length]);

  const current = safeSlides[index] ?? safeSlides[0]!;

  return (
    <>
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700"
        style={{ backgroundImage: `url('${current.imageUrl}')` }}
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 bg-gradient-to-r from-slate-950/55 via-slate-900/20 to-transparent"
        aria-hidden="true"
      />
    </>
  );
}

export function AuthFloatingSocial({
  facebookUrl,
  zaloUrl,
  youtubeUrl,
  linkedinUrl,
}: {
  facebookUrl: string;
  zaloUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { href: facebookUrl, label: "Facebook CIC NetZero", src: "/images/facebook-img.png", alt: "Facebook" },
    { href: zaloUrl, label: "Zalo CIC NetZero", src: "/images/zalo-img.png", alt: "Zalo" },
    { href: youtubeUrl, label: "YouTube CIC", src: "/images/youtube-img.png", alt: "YouTube" },
    { href: linkedinUrl, label: "LinkedIn CIC", src: "/images/linkedin-img.png", alt: "LinkedIn" },
  ];

  return (
    <div className="fixed bottom-6 right-4 z-30 flex flex-col items-end gap-2.5">
      <div className={`${mobileOpen ? "flex" : "hidden"} flex-col gap-2.5 sm:flex`}>
        {links.map((item) => (
          <a
            key={item.alt}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            aria-label={item.label}
            className="transition hover:scale-105"
          >
            <Image
              src={item.src}
              alt={item.alt}
              width={36}
              height={36}
              unoptimized
              className="h-9 w-9 rounded-full shadow-lg"
            />
          </a>
        ))}
      </div>
      <button
        type="button"
        aria-label={mobileOpen ? "Đóng liên hệ" : "Mở liên hệ"}
        onClick={() => setMobileOpen((v) => !v)}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-primary text-white shadow-lg sm:hidden"
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
      </button>
    </div>
  );
}
