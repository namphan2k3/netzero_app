import {
  calculateFixedCombustion,
  fixedCombustionInputSchema,
  type CombustionResult,
  type FixedCombustionInput,
} from "./fixed-combustion";

export const mobileCombustionInputSchema = fixedCombustionInputSchema;
export type MobileCombustionInput = FixedCombustionInput;
export type MobileCombustionResult = CombustionResult;

/**
 * Scope 1 – Đốt di động (Mobile Combustion)
 * Formula (ScopeOneController::calculatorMobile L733–766):
 *   Identical energy-factor × GWP equation to Fixed Combustion, using mobile emission factors.
 *   CO2  = (amountUse * heat * EF_CO2 * GWP_CO2) / 1000
 *   CH4  = (amountUse * heat * EF_CH4 * GWP_CH4) / 1000
 *   N2O  = (amountUse * heat * EF_N2O * GWP_N2O) / 1000
 *   result = round(CO2 + CH4 + N2O, 3)  [tCO2e]
 */
export function calculateMobileCombustion(
  rawInput: MobileCombustionInput,
): MobileCombustionResult {
  return calculateFixedCombustion(rawInput);
}
