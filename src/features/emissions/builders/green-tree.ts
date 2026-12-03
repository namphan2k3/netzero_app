import { z } from "zod";
import { calculateGreenTree } from "@/features/ghg-engine";
import type { NewEmissionRecordPayload } from "../schema";
import {
  baseActivityMetaSchema,
  buildActivityTitle,
  type BuilderContext,
} from "./common";

export const greenTreeInputSchema = baseActivityMetaSchema.extend({
  rows: z
    .array(
      z.object({
        treeName: z.string().trim().min(1, "Vui lòng nhập tên cây."),
        treeAge: z.union([z.number(), z.string()]),
        treeCount: z.union([z.number(), z.string()]),
        treeType: z.enum(["hard_wood", "coniferous"]),
        growthRate: z.enum(["S", "M", "F"]),
      }),
    )
    .min(1, "Cần ít nhất 1 dòng cây xanh."),
});

export function buildGreenTreePayloads(
  rawInput: unknown,
  ctx: BuilderContext,
): NewEmissionRecordPayload[] {
  const input = greenTreeInputSchema.parse(rawInput);

  return input.rows.map((row) => {
    const ageNum = Math.max(0, Math.floor(Number(row.treeAge)));
    const factorRow =
      ctx.bundle.greenTrees.find((t) => Number(t.age_label) === ageNum) ??
      ctx.bundle.greenTrees.find((t) => t.age_label === String(row.treeAge)) ??
      ctx.bundle.greenTrees[ctx.bundle.greenTrees.length - 1];

    if (!factorRow) {
      throw new Error("Không tìm thấy bảng hệ số hấp thụ cây xanh theo tuổi.");
    }

    const calc = calculateGreenTree({
      treeCount: row.treeCount,
      treeType: row.treeType,
      growthRate: row.growthRate,
      factorRow,
    });

    return {
      name: buildActivityTitle(ctx.companyName, ctx.scopeName),
      customer_id: ctx.customerId,
      company_id: input.companyId,
      scope_id: ctx.scopeId,
      emission_id: null,
      fuel_id: null,
      gas_id: null,
      gwp_id: null,
      process_id: null,
      annual_id: null,
      source_label: row.treeName,
      amount: calc.treeCount,
      unit: "Cây",
      heat: null,
      use_default: true,
      start_date: input.startDate,
      end_date: input.endDate,
      note: input.note ?? null,
      document_path: input.documentPath ?? null,
      co2: calc.carbonKg,
      ch4: null,
      n2o: null,
      result: calc.co2AbsorbedTons,
      status: input.status,
      tree_age: ageNum,
      tree_name: row.treeName,
      tree_type: row.treeType,
      tree_growth: row.growthRate,
    };
  });
}
