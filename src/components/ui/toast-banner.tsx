"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastTone = "success" | "error" | "warning" | "info";

export interface ToastMessage {
  id: string;
  tone: ToastTone;
  message: string;
}

export interface ToastBannerProps {
  toast: ToastMessage | null;
  onClose?: () => void;
  onDismiss?: () => void;
}

const TONE_STYLES: Record<ToastTone, string> = {
  success: "border-brand-primary/30 bg-white text-slate-900",
  error: "border-rose-200 bg-white text-slate-900",
  warning: "border-amber-200 bg-white text-slate-900",
  info: "border-sky-200 bg-white text-slate-900",
};

const ICON_STYLES: Record<ToastTone, string> = {
  success: "text-brand-primary",
  error: "text-rose-600",
  warning: "text-amber-600",
  info: "text-sky-600",
};

export function ToastBanner({ toast, onClose, onDismiss }: ToastBannerProps) {
  const closeHandler = onClose ?? onDismiss ?? (() => {});
  const [fading, setFading] = useState(false);
  const [paused, setPaused] = useState(false);
  const onCloseRef = useRef(closeHandler);
  onCloseRef.current = closeHandler;

  useEffect(() => {
    if (!toast || paused) return;
    setFading(false);
    const holdMs =
      toast.tone === "error" || toast.tone === "warning" ? 5000 : 3200;

    const fadeTimer = window.setTimeout(() => setFading(true), holdMs);
    const closeTimer = window.setTimeout(() => {
      onCloseRef.current();
    }, holdMs + 700);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(closeTimer);
    };
  }, [toast, paused]);

  if (!toast) return null;

  const Icon =
    toast.tone === "success"
      ? CheckCircle2
      : toast.tone === "info"
        ? Info
        : AlertCircle;

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`fixed left-3.5 right-3.5 top-20 z-[100] flex items-start gap-3 rounded-2xl border p-4 shadow-xl transition-all duration-700 ease-out sm:left-auto sm:right-6 sm:top-20 sm:max-w-[420px] ${TONE_STYLES[toast.tone]} ${
        fading ? "-translate-y-2 scale-95 opacity-0" : "translate-y-0 scale-100 opacity-100"
      }`}
    >
      <Icon
        className={`mt-0.5 h-5 w-5 shrink-0 ${ICON_STYLES[toast.tone]}`}
        aria-hidden="true"
      />
      <p className="flex-1 text-body-sub font-medium text-slate-800">
        {toast.message}
      </p>
      <button
        type="button"
        onClick={closeHandler}
        aria-label="Đóng thông báo"
        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
