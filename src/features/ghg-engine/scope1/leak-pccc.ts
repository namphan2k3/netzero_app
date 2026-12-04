import { z } from "zod";
import { nonNegativeDecimalSchema, round3 } from "../shared/units";

export const leakPcccInputSchema = z
  .object({
    amountPerCylinderKg: nonNegativeDecimalSchema,
    totalCylinders: nonNegativeDecimalSchema,
    dischargedCylinders: nonNegativeDecimalSchema,
    leakRatePercent: nonNegativeDecimalSchema.default(1),
    co2Gwp: z.number().finite().min(0).default(1),
  })
  .refine((d) => d.totalCylinders >= d.dischargedCylinders, {
    message: "Tổng số lượng bình không được nhỏ hơn số bình đã dùng.",
    path: ["totalCylinders"],
  });

export type LeakPcccInput = {
  amountPerCylinderKg: number | string;
  totalCylinders: number | string;
  dischargedCylinders: number | string;
  leakRatePercent?: number | string;
  co2Gwp?: number;
};

export interface LeakPcccResult {
  amountPerCylinderKg: number;
  totalCylinders: number;
  dischargedCylinders: number;
  leakRatePercent: number;
  co2Kg: number;
  totalTco2e: number;
}

/**
 * Scope 1 – Rò rỉ Bình chữa cháy (PCCC)
 * Formula (ScopeOneController::leakPccc & leakPcccOne L1751–1824):
 *   rate  = leakRatePercent / 100
 *   CO2   = (totalCylinders - dischargedCylinders) * amountPerCylinderKg * rate
 *           + dischargedCylinders * amountPerCylinderKg    [kg CO2]
 *   total = round(CO2 * GWP_CO2 / 1000, 3)                 [tCO2e]
 */
export function calculateLeakPccc(rawInput: LeakPcccInput): LeakPcccResult {
  const input = leakPcccInputSchema.parse(rawInput);
  const rate = input.leakRatePercent / 100;
  const co2Raw =
    (input.totalCylinders - input.dischargedCylinders) *
      input.amountPerCylinderKg *
      rate +
    input.dischargedCylinders * input.amountPerCylinderKg;

  return {
    amountPerCylinderKg: round3(input.amountPerCylinderKg),
    totalCylinders: round3(input.totalCylinders),
    dischargedCylinders: round3(input.dischargedCylinders),
    leakRatePercent: input.leakRatePercent,
    co2Kg: round3(co2Raw),
    totalTco2e: round3((co2Raw * input.co2Gwp) / 1000),
  };
}
