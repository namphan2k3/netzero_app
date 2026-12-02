import { z } from "zod";
import { nonNegativeDecimalSchema, round3 } from "../shared/units";

export const leakMclOption1Schema = z.object({
  option: z.literal("option1"),
  rechargeKg: nonNegativeDecimalSchema,
  gasGwp: z.number().finite().min(0),
});

export const leakMclOption2Schema = z.object({
  option: z.literal("option2"),
  newKg: nonNegativeDecimalSchema,
  availableKg: nonNegativeDecimalSchema,
  disposalKg: nonNegativeDecimalSchema,
  newRatePercent: z.number().finite().min(0),
  availableRatePercent: z.number().finite().min(0),
  disposalRatePercent: z.number().finite().min(0),
  gasGwp: z.number().finite().min(0),
});

export const leakMclInputSchema = z.discriminatedUnion("option", [
  leakMclOption1Schema,
  leakMclOption2Schema,
]);

export type LeakMclInput =
  | {
      option: "option1";
      rechargeKg: number | string;
      gasGwp: number;
    }
  | {
      option: "option2";
      newKg: number | string;
      availableKg: number | string;
      disposalKg: number | string;
      newRatePercent: number;
      availableRatePercent: number;
      disposalRatePercent: number;
      gasGwp: number;
    };

export interface LeakMclResult {
  option: "option1" | "option2";
  totalGasKg: number;
  co2: number;
  totalTco2e: number;
}

/**
 * Scope 1 – Rò rỉ Môi chất lạnh (MCL)
 * Formula (ScopeOneController::leakMcl & leakMclOne L1647–1749):
 *   Option 1:
 *     CO2   = rechargeKg * GWP
 *     total = round(CO2 / 1000, 3)            [tCO2e]
 *   Option 2:
 *     value = newKg + availableKg + disposalKg
 *     CO2   = (newKg * newRate + availableKg * availableRate + disposalKg * disposalRate) / 100
 *     total = round((CO2 * GWP) / 1000, 3)    [tCO2e]
 */
export function calculateLeakMcl(rawInput: LeakMclInput): LeakMclResult {
  const input = leakMclInputSchema.parse(rawInput);

  if (input.option === "option1") {
    const co2Raw = input.rechargeKg * input.gasGwp;
    return {
      option: "option1",
      totalGasKg: input.rechargeKg,
      co2: round3(co2Raw),
      totalTco2e: round3(co2Raw / 1000),
    };
  }

  const totalGasKg = input.newKg + input.availableKg + input.disposalKg;
  const co2Raw =
    (input.newKg * input.newRatePercent +
      input.availableKg * input.availableRatePercent +
      input.disposalKg * input.disposalRatePercent) /
    100;

  return {
    option: "option2",
    totalGasKg,
    co2: round3(co2Raw),
    totalTco2e: round3((co2Raw * input.gasGwp) / 1000),
  };
}
