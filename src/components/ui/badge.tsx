import type { HTMLAttributes } from "react";

type BadgeTone = "primary" | "neutral" | "info" | "warning";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  primary:
    "border-brand-primary/25 bg-brand-primary-light text-brand-primary",
  neutral: "border-slate-200 bg-slate-100 text-slate-700",
  info: "border-sky-200 bg-sky-50 text-sky-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
};

export function Badge({
  tone = "primary",
  className = "",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-caption-pill font-semibold ${TONE_CLASSES[tone]} ${className}`}
      {...props}
    />
  );
}
