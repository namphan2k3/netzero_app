import { z } from "zod";
import type { GwpTriplet } from "../shared/gwp";
import {
  nonNegativeDecimalSchema,
  resolveHeatingValue,
  round3,
  type FuelCalorificSource,
} from "../shared/units";

export const fixedCombustionInputSchema = z.object({
  amountUse: nonNegativeDecimalSchema,
  unit: z.string().default("Nghìn tấn"),
  useDefault: z.boolean().default(true),
  customHeatingValue: nonNegativeDecimalSchema.optional(),
  unitValue: z.string().default("TJ / 1000 tấn"),
  fuel: z
    .object({
      value: z.number().nullable(),
      value_million: z.number().nullable(),
    })
    .nullable()
    .optional(),
  emissionFactors: z.object({
    CO2: z.number().finite(),
    CH4: z.number().finite(),
    N2O: z.number().finite(),
  }),
  gwp: z.object({
    CO2: z.number().finite(),
    CH4: z.number().finite(),
    N2O: z.number().finite(),
  }),
});

export type FixedCombustionInput = {
  amountUse: number | string;
  unit?: string;
  useDefault?: boolean;
  customHeatingValue?: number | string;
  unitValue?: string;
  fuel?: FuelCalorificSource | null;
  emissionFactors: GwpTriplet;
  gwp: GwpTriplet;
};

export interface CombustionResult {
  amountUse: number;
  heatingValue: number;
  co2: number;
  ch4: number;
  n2o: number;
  totalTco2e: number;
}

/**
 * Scope 1 – Đốt cố định (Fixed Combustion)
 * Formula (ScopeOneController::calculatorFixed L216–247):
 *   heat = useDefault ? defaultFuelHeat(unit) : (unitValue === 'Kcal / kg' ? custom * 0.004184 : custom)
 *   CO2  = (amountUse * heat * EF_CO2 * GWP_CO2) / 1000
 *   CH4  = (amountUse * heat * EF_CH4 * GWP_CH4) / 1000
 *   N2O  = (amountUse * heat * EF_N2O * GWP_N2O) / 1000
 *   result = round(CO2 + CH4 + N2O, 3)  [tCO2e]
 */
export function calculateFixedCombustion(
  rawInput: FixedCombustionInput,
): CombustionResult {
  const input = fixedCombustionInputSchema.parse(rawInput);
  const heatingValue = resolveHeatingValue({
    useDefault: input.useDefault,
    customValue: input.customHeatingValue,
    unitValue: input.unitValue,
    unit: input.unit,
    fuel: input.fuel,
  });

  const co2 =
    (input.amountUse * heatingValue * input.emissionFactors.CO2 * input.gwp.CO2) /
    1000;
  const ch4 =
    (input.amountUse * heatingValue * input.emissionFactors.CH4 * input.gwp.CH4) /
    1000;
  const n2o =
    (input.amountUse * heatingValue * input.emissionFactors.N2O * input.gwp.N2O) /
    1000;

  return {
    amountUse: input.amountUse,
    heatingValue,
    co2,
    ch4,
    n2o,
    totalTco2e: round3(co2 + ch4 + n2o),
  };
}
