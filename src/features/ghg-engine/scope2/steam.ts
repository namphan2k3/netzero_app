import { z } from "zod";
import type { GwpTriplet } from "../shared/gwp";
import {
  nonNegativeDecimalSchema,
  positiveDecimalSchema,
  round3,
} from "../shared/units";

export const steamInputSchema = z.object({
  amountUseTons: nonNegativeDecimalSchema,
  enthalpy: nonNegativeDecimalSchema,
  efficiency: positiveDecimalSchema,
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

export type SteamInput = {
  amountUseTons: number | string;
  enthalpy: number | string;
  efficiency: number | string;
  emissionFactors: GwpTriplet;
  gwp: GwpTriplet;
};

export interface SteamResult {
  amountUseTons: number;
  co2: number;
  ch4: number;
  n2o: number;
  totalTco2e: number;
}

/**
 * Scope 2 – Phát thải gián tiếp từ tiêu thụ Hơi (Purchased Steam)
 * Formula (ScopeTwoController::calculatorSteam L704–713):
 *   CO2    = (amountUse * enthalpy / efficiency) * EF_CO2 / 1_000_000
 *   CH4    = (amountUse * enthalpy / efficiency) * EF_CH4 / 1_000_000
 *   N2O    = (amountUse * enthalpy / efficiency) * EF_N2O / 1_000_000
 *   result = round(CO2 * GWP_CO2 + CH4 * GWP_CH4 + N2O * GWP_N2O, 3)  [tCO2e]
 */
export function calculateSteam(rawInput: SteamInput): SteamResult {
  const input = steamInputSchema.parse(rawInput);
  const baseEnergy = (input.amountUseTons * input.enthalpy) / input.efficiency;
  const co2 = (baseEnergy * input.emissionFactors.CO2) / 1_000_000;
  const ch4 = (baseEnergy * input.emissionFactors.CH4) / 1_000_000;
  const n2o = (baseEnergy * input.emissionFactors.N2O) / 1_000_000;

  return {
    amountUseTons: input.amountUseTons,
    co2,
    ch4,
    n2o,
    totalTco2e: round3(
      co2 * input.gwp.CO2 + ch4 * input.gwp.CH4 + n2o * input.gwp.N2O,
    ),
  };
}
