import { z } from "zod";
import { nonNegativeDecimalSchema, round3 } from "../shared/units";

export const electricityInputSchema = z.object({
  amountUseMwh: nonNegativeDecimalSchema,
  annualGridFactor: z.number().finite().min(0),
  co2Gwp: z.number().finite().positive().default(1),
});

export type ElectricityInput = {
  amountUseMwh: number | string;
  annualGridFactor: number;
  co2Gwp?: number;
};

export interface ElectricityResult {
  amountUseMwh: number;
  co2: number;
  totalTco2e: number;
}

/**
 * Scope 2 – Phát thải gián tiếp từ tiêu thụ Điện (Purchased Electricity)
 * Formula (ScopeTwoController::calculatorElectricity L174–183):
 *   CO2    = amountUseMwh * annualGridFactor  (tCO2)
 *   result = round(CO2 * GWP_CO2, 3)          (tCO2e)
 */
export function calculateElectricity(
  rawInput: ElectricityInput,
): ElectricityResult {
  const input = electricityInputSchema.parse(rawInput);
  const co2 = input.amountUseMwh * input.annualGridFactor;
  return {
    amountUseMwh: input.amountUseMwh,
    co2,
    totalTco2e: round3(co2 * input.co2Gwp),
  };
}
