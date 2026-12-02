/**
 * Định dạng số theo chuẩn Việt Nam (dấu chấm ngăn cách hàng nghìn, dấu phẩy thập phân).
 */
export function formatViNumber(value: number, fractionDigits = 2): string {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatViCompact(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(Math.round(value));
}

export function formatViDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

export function calcPercentDelta(current: number, previous: number): {
  direction: "up" | "down" | "flat";
  percent: number;
  label: string;
} {
  if (previous <= 0) {
    return { direction: "flat", percent: 0, label: "Giảm 0% so với năm trước" };
  }
  const raw = ((current - previous) / previous) * 100;
  const rounded = Math.abs(Math.round(raw * 10) / 10);
  if (raw > 0) {
    return {
      direction: "up",
      percent: rounded,
      label: `Tăng ${rounded}% so với năm trước`,
    };
  }
  return {
    direction: "down",
    percent: rounded,
    label: `Giảm ${rounded}% so với năm trước`,
  };
}
