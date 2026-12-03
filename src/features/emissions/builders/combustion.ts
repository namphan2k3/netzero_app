import { z } from "zod";
import {
  calculateFixedCombustion,
  calculateMobileCombustion,
  resolveCombustionFactors,
} from "@/features/ghg-engine";
import type { NewEmissionRecordPayload } from "../schema";
import {
  baseActivityMetaSchema,
  buildActivityTitle,
  resolveGwpOrThrow,
  type BuilderContext,
} from "./common";

export const combustionRowSchema = z.object({
  fuelId: z.string().uuid("Vui lòng chọn loại nhiên liệu."),
  unit: z.string().min(1, "Vui lòng chọn đơn vị tính.").default("Nghìn tấn"),
  amountUse: z.union([z.number(), z.string()]),
  useDefault: z.boolean().default(true),
  customHeatingValue: z.union([z.number(), z.string()]).optional(),
  unitValue: z.string().default("TJ / 1000 tấn"),
});

export const combustionInputSchema = baseActivityMetaSchema.extend({
  emissionId: z.string().uuid("Vui lòng chọn nguồn phát thải."),
  gwpId: z.string().uuid("Vui lòng chọn hệ số GWP."),
  rows: z.array(combustionRowSchema).min(1, "Cần ít nhất 1 dòng nhiên liệu."),
});

export type CombustionInput = z.infer<typeof combustionInputSchema>;

export function buildCombustionPayloads(
  kind: "fixed" | "mobile",
  rawInput: unknown,
  ctx: BuilderContext,
): NewEmissionRecordPayload[] {
  const input = combustionInputSchema.parse(rawInput);
  const gwp = resolveGwpOrThrow(ctx.bundle, input.gwpId);
  const calcFn =
    kind === "fixed" ? calculateFixedCombustion : calculateMobileCombustion;

  return input.rows.map((row) => {
    const fuel = ctx.bundle.fuels.find((f) => f.id === row.fuelId) ?? null;
    if (!fuel) {
      throw new Error("Không tìm thấy loại nhiên liệu đã chọn.");
    }
    const ef = resolveCombustionFactors(
      ctx.bundle.factors,
      input.emissionId,
      row.fuelId,
    );
    const calc = calcFn({
      amountUse: row.amountUse,
      unit: row.unit,
      useDefault: row.useDefault,
      customHeatingValue: row.customHeatingValue,
      unitValue: row.unitValue,
      fuel,
      emissionFactors: ef,
      gwp,
    });

    return {
      name: buildActivityTitle(ctx.companyName, ctx.scopeName),
      customer_id: ctx.customerId,
      company_id: input.companyId,
      scope_id: ctx.scopeId,
      emission_id: input.emissionId,
      fuel_id: row.fuelId,
      gas_id: null,
      gwp_id: input.gwpId,
      process_id: null,
      annual_id: null,
      source_label: null,
      amount: calc.amountUse,
      unit: row.unit,
      heat: calc.heatingValue,
      use_default: row.useDefault,
      start_date: input.startDate,
      end_date: input.endDate,
      note: input.note ?? null,
      document_path: input.documentPath ?? null,
      co2: calc.co2,
      ch4: calc.ch4,
      n2o: calc.n2o,
      result: calc.totalTco2e,
      status: input.status,
      tree_age: null,
      tree_name: null,
      tree_type: null,
      tree_growth: null,
    };
  });
}
