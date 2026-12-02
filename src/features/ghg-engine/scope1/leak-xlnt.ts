import { z } from "zod";
import { nonNegativeDecimalSchema, round3 } from "../shared/units";

const xlntBaseSchema = z.object({
  bo: z.number().finite().min(0),
  mcf: z.number().finite().min(0),
  ch4Gwp: z.number().finite().min(0).default(1),
  n2oGwp: z.number().finite().min(0).default(1),
});

export const leakXlntOption1Schema = xlntBaseSchema.extend({
  option: z.literal("option1"),
  bodIn: nonNegativeDecimalSchema,
  bodOut: nonNegativeDecimalSchema,
  amoniIn: nonNegativeDecimalSchema,
  amoniOut: nonNegativeDecimalSchema,
  totalWaterM3: nonNegativeDecimalSchema,
});

export const leakXlntOption2Schema = xlntBaseSchema.extend({
  option: z.literal("option2"),
  totalStaff: nonNegativeDecimalSchema,
  workDay: nonNegativeDecimalSchema,
  workHour: nonNegativeDecimalSchema,
  emissionBod: nonNegativeDecimalSchema.default(40),
});

export const leakXlntInputSchema = z.discriminatedUnion("option", [
  leakXlntOption1Schema,
  leakXlntOption2Schema,
]);

export type LeakXlntInput =
  | {
      option: "option1";
      bodIn: number | string;
      bodOut: number | string;
      amoniIn: number | string;
      amoniOut: number | string;
      totalWaterM3: number | string;
      bo: number;
      mcf: number;
      ch4Gwp?: number;
      n2oGwp?: number;
    }
  | {
      option: "option2";
      totalStaff: number | string;
      workDay: number | string;
      workHour: number | string;
      emissionBod?: number | string;
      bo: number;
      mcf: number;
      ch4Gwp?: number;
      n2oGwp?: number;
    };

export interface LeakXlntResult {
  option: "option1" | "option2";
  activityValue: number;
  ch4Kg: number;
  n2oKg: number;
  totalTco2e: number;
}

/**
 * Scope 1 – Rò rỉ Xử lý nước thải (XLNT)
 * Formula (ScopeOneController::leakXlnt L1826–1877):
 *   EFG = BO * MCF
 *   Option 1 (đo trực tiếp BOD & Amoni):
 *     BOD   = (bodIn - bodOut) * totalWater / 1000
 *     N2O   = (amoniIn - amoniOut) * totalWater / 1000
 *   Option 2 (ước tính theo nhân sự):
 *     BOD   = (workHour / 24) * workDay * totalStaff * emissionBod / 1000
 *     N2O   = 0
 *   CH4     = BOD * EFG
 *   total   = round((CH4 * GWP_CH4 + N2O * GWP_N2O) / 1000, 3)   [tCO2e]
 */
export function calculateLeakXlnt(rawInput: LeakXlntInput): LeakXlntResult {
  const input = leakXlntInputSchema.parse(rawInput);
  const efg = input.bo * input.mcf;

  let bod = 0;
  let n2oRaw = 0;
  let activityValue = 0;

  if (input.option === "option1") {
    bod = ((input.bodIn - input.bodOut) * input.totalWaterM3) / 1000;
    n2oRaw = ((input.amoniIn - input.amoniOut) * input.totalWaterM3) / 1000;
    activityValue = input.totalWaterM3;
  } else {
    bod =
      ((input.workHour / 24) *
        input.workDay *
        input.totalStaff *
        input.emissionBod) /
      1000;
    n2oRaw = 0;
    activityValue = input.totalStaff;
  }

  const ch4Raw = bod * efg;
  const totalRaw = (ch4Raw * input.ch4Gwp + n2oRaw * input.n2oGwp) / 1000;

  return {
    option: input.option,
    activityValue,
    ch4Kg: round3(ch4Raw),
    n2oKg: round3(n2oRaw),
    totalTco2e: round3(totalRaw),
  };
}
