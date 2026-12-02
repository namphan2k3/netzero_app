import { z } from "zod";
import {
  COAL_CH4_DENSITY_FACTOR,
  nonNegativeDecimalSchema,
  round3,
} from "../shared/units";

export const COAL_PROCESS_SLUGS = {
  UNDERGROUND_DURING: "trong-khai-thac-ham-lo",
  UNDERGROUND_POST: "sau-khai-thac-ham-lo",
  SURFACE_DURING: "trong-khai-thac-lo-thien",
  SURFACE_POST: "sau-khai-thac-lo-thien",
} as const;

export const processCoalMultiInputSchema = z.object({
  mode: z.literal("multi"),
  amountUndergroundDuring: nonNegativeDecimalSchema,
  amountSurfaceDuring: nonNegativeDecimalSchema,
  amountUndergroundPost: nonNegativeDecimalSchema,
  amountSurfacePost: nonNegativeDecimalSchema,
  coefUndergroundDuring: z.number().finite().min(0),
  coefSurfaceDuring: z.number().finite().min(0),
  coefUndergroundPost: z.number().finite().min(0),
  coefSurfacePost: z.number().finite().min(0),
  ch4Gwp: z.number().finite().min(0),
});

export const processCoalSingleInputSchema = z.object({
  mode: z.literal("single"),
  amountTons: nonNegativeDecimalSchema,
  coefCh4: z.number().finite().min(0),
  ch4Gwp: z.number().finite().min(0),
});

export const processCoalInputSchema = z.discriminatedUnion("mode", [
  processCoalMultiInputSchema,
  processCoalSingleInputSchema,
]);

export type ProcessCoalInput =
  | {
      mode: "multi";
      amountUndergroundDuring: number | string;
      amountSurfaceDuring: number | string;
      amountUndergroundPost: number | string;
      amountSurfacePost: number | string;
      coefUndergroundDuring: number;
      coefSurfaceDuring: number;
      coefUndergroundPost: number;
      coefSurfacePost: number;
      ch4Gwp: number;
    }
  | {
      mode: "single";
      amountTons: number | string;
      coefCh4: number;
      ch4Gwp: number;
    };

export interface ProcessCoalResult {
  amount: number;
  ch4Tons: number;
  totalTco2e: number;
}

/**
 * Scope 1 – Quá trình Khai thác than (Coal Mining)
 * Formula (ScopeOneController::processCoal & processCoalOne L3478–3553):
 *   Multi (4 streams):
 *     CH4 = (in * c_u_during + out * c_s_during + in_after * c_u_post + out_after * c_s_post) * 0.00067
 *     amount = round(in + out, 3)
 *     total  = round(CH4 * GWP_CH4, 3)   [tCO2e]
 *   Single:
 *     CH4   = amountTons * coefCh4 * 0.00067
 *     total = round(CH4 * GWP_CH4, 3)    [tCO2e]
 */
export function calculateProcessCoal(
  rawInput: ProcessCoalInput,
): ProcessCoalResult {
  const input = processCoalInputSchema.parse(rawInput);

  if (input.mode === "single") {
    const ch4 = input.amountTons * input.coefCh4 * COAL_CH4_DENSITY_FACTOR;
    return {
      amount: input.amountTons,
      ch4Tons: round3(ch4),
      totalTco2e: round3(ch4 * input.ch4Gwp),
    };
  }

  const ch4Total =
    (input.amountUndergroundDuring * input.coefUndergroundDuring +
      input.amountSurfaceDuring * input.coefSurfaceDuring +
      input.amountUndergroundPost * input.coefUndergroundPost +
      input.amountSurfacePost * input.coefSurfacePost) *
    COAL_CH4_DENSITY_FACTOR;

  return {
    amount: round3(input.amountUndergroundDuring + input.amountSurfaceDuring),
    ch4Tons: round3(ch4Total),
    totalTco2e: round3(ch4Total * input.ch4Gwp),
  };
}
