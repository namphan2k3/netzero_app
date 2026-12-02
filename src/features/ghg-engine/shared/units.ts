import { z } from "zod";

/** Hệ số quy đổi nhiệt trị từ Kcal/kg sang TJ/1000 tấn (ScopeOneController L226, L744) */
export const KCAL_PER_KG_TO_TJ_PER_1000_TONS = 0.004184;

/** Hệ số quy đổi pound sang kg và carbon sang CO2 cho cây xanh (ScopeOneController L4603–4604) */
export const POUND_TO_KG = 0.4536;
export const CARBON_TO_CO2_RATIO = 3.67;

/** Hệ số quy đổi m3 CH4 sang tấn CH4 cho khai thác than (ScopeOneController L3510–3544) */
export const COAL_CH4_DENSITY_FACTOR = 0.00067;

/** Hệ số hóa học cho quá trình sản xuất xi măng (ScopeOneController L3076–3077) */
export const CEMENT_CAO_FACTOR = 0.785;
export const CEMENT_MGO_FACTOR = 1.092;

/**
 * Chuẩn hóa số từ input người dùng (hỗ trợ cả dấu phẩy thập phân kiểu Việt Nam "12,5").
 * Trả về NaN nếu chuỗi không hợp lệ để Zod/engine bắt lỗi.
 */
export function parseDecimalInput(raw: unknown): number {
  if (typeof raw === "number") return raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim().replace(",", ".");
    if (trimmed === "") return 0;
    return Number(trimmed);
  }
  return Number.NaN;
}

export const nonNegativeDecimalSchema = z.preprocess(
  (val) => (val === undefined || val === null || val === "" ? 0 : parseDecimalInput(val)),
  z.number().finite().min(0, "Giá trị phải lớn hơn hoặc bằng 0"),
);

export const positiveDecimalSchema = z.preprocess(
  (val) => parseDecimalInput(val),
  z.number().finite().positive("Giá trị phải lớn hơn 0"),
);

/**
 * Làm tròn 3 chữ số thập phân tương đương PHP `round($x, 3)` (tránh trôi IEEE-754 như 1.005).
 */
export function round3(value: number): number {
  if (!Number.isFinite(value)) {
    throw new Error(`Invalid numeric calculation result: ${String(value)}`);
  }
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.round((Math.abs(value) + 1e-12) * 1000)) / 1000;
}

export interface FuelCalorificSource {
  value: number | null;
  value_million: number | null;
}

/**
 * Lấy nhiệt trị mặc định theo đơn vị đo (ScopeOneController::getFuelesDefault L4385–4392).
 */
export function resolveDefaultFuelHeatingValue(
  fuel: FuelCalorificSource | null | undefined,
  unit: string,
): number {
  if (unit === "Nghìn tấn") {
    return fuel?.value ?? 1;
  }
  if (unit === "Triệu lít") {
    return fuel?.value_million ?? 1;
  }
  return fuel?.value ?? 1;
}

/**
 * Tính nhiệt trị áp dụng cho đốt cố định & đốt di động.
 */
export function resolveHeatingValue(params: {
  useDefault: boolean;
  customValue?: number;
  unitValue?: string;
  unit: string;
  fuel?: FuelCalorificSource | null;
}): number {
  if (params.useDefault) {
    return resolveDefaultFuelHeatingValue(params.fuel, params.unit);
  }
  const raw = params.customValue ?? 0;
  if (params.unitValue === "Kcal / kg") {
    return raw * KCAL_PER_KG_TO_TJ_PER_1000_TONS;
  }
  return raw;
}
