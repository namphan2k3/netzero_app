import { z } from "zod";
import {
  CARBON_TO_CO2_RATIO,
  nonNegativeDecimalSchema,
  POUND_TO_KG,
} from "../shared/units";

export interface GreenTreeFactorRow {
  age_label: string;
  hw_s: number | null;
  hw_m: number | null;
  hw_f: number | null;
  c_s: number | null;
  c_m: number | null;
  c_f: number | null;
}

export const greenTreeInputSchema = z.object({
  treeCount: nonNegativeDecimalSchema,
  treeType: z.enum(["hard_wood", "coniferous"]),
  growthRate: z.enum(["S", "M", "F"]),
  factorRow: z.object({
    age_label: z.string(),
    hw_s: z.number().nullable(),
    hw_m: z.number().nullable(),
    hw_f: z.number().nullable(),
    c_s: z.number().nullable(),
    c_m: z.number().nullable(),
    c_f: z.number().nullable(),
  }),
});

export type GreenTreeInput = {
  treeCount: number | string;
  treeType: "hard_wood" | "coniferous";
  growthRate: "S" | "M" | "F";
  factorRow: GreenTreeFactorRow;
};

export interface GreenTreeResult {
  treeCount: number;
  absorptionFactorLb: number;
  carbonKg: number;
  co2AbsorbedTons: number;
}

function resolveTreeFactor(
  row: GreenTreeFactorRow,
  treeType: "hard_wood" | "coniferous",
  growthRate: "S" | "M" | "F",
): number {
  if (treeType === "hard_wood") {
    if (growthRate === "S") return row.hw_s ?? 0;
    if (growthRate === "M") return row.hw_m ?? 0;
    return row.hw_f ?? 0;
  }
  if (growthRate === "S") return row.c_s ?? 0;
  if (growthRate === "M") return row.c_m ?? 0;
  return row.c_f ?? 0;
}

/**
 * Hấp thụ CO2 từ Cây xanh (Green Tree Absorption)
 * Formula (ScopeOneController::calculatorGreenTree L4595–4605):
 *   F4  = green_trees[HW_{S|M|F} | C_{S|M|F}]  (lb carbon / tree / year)
 *   G4  = C4 * F4 * 0.4536                     (kg carbon absorbed -> stored in `co2`)
 *   CO2 = G4 * 3.67 / 1000                     (tCO2 absorbed -> stored in `result`)
 */
export function calculateGreenTree(rawInput: GreenTreeInput): GreenTreeResult {
  const input = greenTreeInputSchema.parse(rawInput);
  const f4 = resolveTreeFactor(
    input.factorRow,
    input.treeType,
    input.growthRate,
  );
  const carbonKg = input.treeCount * f4 * POUND_TO_KG;
  const co2AbsorbedTons = (carbonKg * CARBON_TO_CO2_RATIO) / 1000;

  return {
    treeCount: input.treeCount,
    absorptionFactorLb: f4,
    carbonKg,
    co2AbsorbedTons,
  };
}
