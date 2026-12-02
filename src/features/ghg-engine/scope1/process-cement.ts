import { z } from "zod";
import {
  CEMENT_CAO_FACTOR,
  CEMENT_MGO_FACTOR,
  nonNegativeDecimalSchema,
  round3,
} from "../shared/units";

export const processCementInputSchema = z.object({
  limestone: nonNegativeDecimalSchema,
  caoLimestone: nonNegativeDecimalSchema,
  mgoLimestone: nonNegativeDecimalSchema,
  clay: nonNegativeDecimalSchema,
  caoClay: nonNegativeDecimalSchema,
  mgoClay: nonNegativeDecimalSchema,
  cementAmount: nonNegativeDecimalSchema.default(0),
});

export type ProcessCementInput = {
  limestone: number | string;
  caoLimestone: number | string;
  mgoLimestone: number | string;
  clay: number | string;
  caoClay: number | string;
  mgoClay: number | string;
  cementAmount?: number | string;
};

export interface ProcessCementResult {
  amount: number;
  limestoneEmission: number;
  clayEmission: number;
  totalTco2e: number;
}

/**
 * Scope 1 – Quá trình sản xuất Xi măng (Cement Production)
 * Formula (ScopeOneController::processCement L3059–3084):
 *   e_L   = limestone * (CaO * 0.785 + MgO * 1.092) / 100
 *   e_S   = set * (CaO2 * 0.785 + MgO2 * 1.092) / 100
 *   total = round(e_L + e_S, 3)   [tCO2e]
 */
export function calculateProcessCement(
  rawInput: ProcessCementInput,
): ProcessCementResult {
  const input = processCementInputSchema.parse(rawInput);
  const limestoneEmission =
    (input.limestone *
      (input.caoLimestone * CEMENT_CAO_FACTOR +
        input.mgoLimestone * CEMENT_MGO_FACTOR)) /
    100;
  const clayEmission =
    (input.clay *
      (input.caoClay * CEMENT_CAO_FACTOR + input.mgoClay * CEMENT_MGO_FACTOR)) /
    100;

  return {
    amount: input.cementAmount,
    limestoneEmission,
    clayEmission,
    totalTco2e: round3(limestoneEmission + clayEmission),
  };
}

/**
 * Multi-month aggregator for Cement Excel Import (mirrors CementSourceImport.php L116–160).
 * Sums each month's emission individually rather than multiplying summed CaO/MgO percentages.
 */
export function calculateProcessCementMonthly(
  months: readonly ProcessCementInput[],
): { totalAmount: number; totalTco2e: number; monthly: ProcessCementResult[] } {
  const monthly = months.map((m) => calculateProcessCement(m));
  const totalAmount = monthly.reduce((acc, item) => acc + item.amount, 0);
  const rawTotal = monthly.reduce(
    (acc, item) => acc + item.limestoneEmission + item.clayEmission,
    0,
  );
  return {
    totalAmount: round3(totalAmount),
    totalTco2e: round3(rawTotal),
    monthly,
  };
}
