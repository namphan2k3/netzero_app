import { z } from "zod";
import { nonNegativeDecimalSchema } from "../shared/units";

export const STEEL_STAGE_SLUGS = {
  GD1: "qua-trinh-luyen-coc",
  GD2: "qua-trinh-thieu-ket",
  GD3: "qua-trinh-luyen-gang",
  GD4: "qua-trinh-luyen-thep",
} as const;

export interface SteelFactorRow {
  id: string;
  parent_id: string | null;
  slug: string;
  co2_factor: number | null;
  ch4_factor: number | null;
  sort: number;
}

export const steelStageEntrySchema = z.object({
  steelId: z.string().nullable(),
  amount: nonNegativeDecimalSchema,
  co2Factor: z.number().finite().min(0),
  ch4Factor: z.number().finite().min(0),
});

export const processSteelInputSchema = z.object({
  option: z.enum(["yes", "no"]).default("yes"),
  co2Gwp: z.number().finite().min(0),
  ch4Gwp: z.number().finite().min(0),
  stages: z.array(steelStageEntrySchema).min(1),
});

export type ProcessSteelInput = {
  option?: "yes" | "no";
  co2Gwp: number;
  ch4Gwp: number;
  stages: Array<{
    steelId: string | null;
    amount: number | string;
    co2Factor: number;
    ch4Factor: number;
  }>;
};

export interface SteelStageResult {
  steelId: string | null;
  amount: number;
  co2: number;
  ch4: number;
  totalTco2e: number;
}

export interface ProcessSteelResult {
  option: "yes" | "no";
  totalAmount: number;
  totalCo2: number;
  totalCh4: number;
  totalTco2e: number;
  items: SteelStageResult[];
}

/**
 * Helper: Resolve ordered child factor rows for a Steel parent stage (`GD1..GD4`).
 */
export function resolveSteelStageChildren(
  steels: readonly SteelFactorRow[],
  stageSlug: string,
): SteelFactorRow[] {
  const parent = steels.find((s) => s.slug === stageSlug && s.parent_id === null);
  if (!parent) return [];
  return steels
    .filter((s) => s.parent_id === parent.id)
    .sort((a, b) => a.sort - b.sort);
}

/**
 * Scope 1 – Quá trình sản xuất Thép (Steel Production – GD1..GD4)
 * Formula (ScopeOneController::processSteel L3131–3225):
 *   For each stage item i (GD1, GD2, GD3_1, GD3_2, GD4 technologies):
 *     CO2_i   = amount_i * coef_CO2_i
 *     CH4_i   = amount_i * coef_CH4_i
 *     total_i = CO2_i * GWP_CO2 + CH4_i * GWP_CH4
 *   Totals are exact sums across all stages (not rounded to 3 decimals in PHP processSteel).
 */
export function calculateProcessSteel(
  rawInput: ProcessSteelInput,
): ProcessSteelResult {
  const input = processSteelInputSchema.parse(rawInput);

  let totalAmount = 0;
  let totalCo2 = 0;
  let totalCh4 = 0;
  let totalTco2e = 0;

  const items: SteelStageResult[] = input.stages.map((stage) => {
    const co2 = stage.amount * stage.co2Factor;
    const ch4 = stage.amount * stage.ch4Factor;
    const itemTotal = co2 * input.co2Gwp + ch4 * input.ch4Gwp;

    totalAmount += stage.amount;
    totalCo2 += co2;
    totalCh4 += ch4;
    totalTco2e += itemTotal;

    return {
      steelId: stage.steelId,
      amount: stage.amount,
      co2,
      ch4,
      totalTco2e: itemTotal,
    };
  });

  return {
    option: input.option,
    totalAmount,
    totalCo2,
    totalCh4,
    totalTco2e,
    items,
  };
}
