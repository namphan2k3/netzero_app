import { z } from "zod";
import {
  COAL_PROCESS_SLUGS,
  STEEL_STAGE_SLUGS,
  calculateProcessCement,
  calculateProcessCoal,
  calculateProcessSteel,
  parseDecimalInput,
  resolveSteelStageChildren,
} from "@/features/ghg-engine";
import type { NewEmissionRecordPayload } from "../schema";
import {
  baseActivityMetaSchema,
  buildActivityTitle,
  resolveGwpOrThrow,
  type BuilderContext,
} from "./common";

const cementSchema = baseActivityMetaSchema.extend({
  branch: z.literal("cement"),
  emissionId: z.string().uuid("Vui lòng chọn nguồn phát thải."),
  month: z.number().int().min(1).max(12).default(1),
  limestone: z.union([z.number(), z.string()]),
  caoLimestone: z.union([z.number(), z.string()]),
  mgoLimestone: z.union([z.number(), z.string()]),
  clay: z.union([z.number(), z.string()]),
  caoClay: z.union([z.number(), z.string()]),
  mgoClay: z.union([z.number(), z.string()]),
  totalClinker: z.union([z.number(), z.string()]).default(0),
  cementAmount: z.union([z.number(), z.string()]).default(0),
  clinkerUsed: z.union([z.number(), z.string()]).default(0),
});

const steelSchema = baseActivityMetaSchema.extend({
  branch: z.literal("steel"),
  emissionId: z.string().uuid("Vui lòng chọn nguồn phát thải."),
  gwpId: z.string().uuid("Vui lòng chọn hệ số GWP.").optional(),
  cokeAmount: z.union([z.number(), z.string()]).default(0),
  cokeOption: z.enum(["yes", "no"]).default("yes"),
  sinterAmount: z.union([z.number(), z.string()]).default(0),
  ironProductAmount: z.union([z.number(), z.string()]).default(0),
  ironToSteelAmount: z.union([z.number(), z.string()]).default(0),
  furnaceRows: z
    .array(
      z.object({
        steelId: z.string().uuid("Vui lòng chọn công nghệ lò luyện thép."),
        amount: z.union([z.number(), z.string()]),
      }),
    )
    .default([]),
});

const coalSchema = baseActivityMetaSchema.extend({
  branch: z.literal("coal"),
  emissionId: z.string().uuid("Vui lòng chọn nguồn phát thải."),
  gwpId: z.string().uuid("Vui lòng chọn hệ số GWP.").optional(),
  amountUndergroundDuring: z.union([z.number(), z.string()]).default(0),
  amountSurfaceDuring: z.union([z.number(), z.string()]).default(0),
  amountUndergroundPost: z.union([z.number(), z.string()]).default(0),
  amountSurfacePost: z.union([z.number(), z.string()]).default(0),
});

export const processInputSchema = z.discriminatedUnion("branch", [
  cementSchema,
  steelSchema,
  coalSchema,
]);

export type ProcessInput = z.infer<typeof processInputSchema>;

function pickDefaultGwpId(ctx: BuilderContext, requested?: string): string {
  if (requested) return requested;
  const ar6 = ctx.bundle.gases.find(
    (g) => g.parent_id === null && g.name.toUpperCase().includes("AR6"),
  );
  const first = ar6 ?? ctx.bundle.gases.find((g) => g.parent_id === null);
  if (!first) throw new Error("Chưa có dữ liệu hệ số GWP.");
  return first.id;
}

export function buildProcessPayloads(
  rawInput: unknown,
  ctx: BuilderContext,
): NewEmissionRecordPayload[] {
  const input = processInputSchema.parse(rawInput);

  if (input.branch === "cement") {
    const calc = calculateProcessCement({
      limestone: input.limestone,
      caoLimestone: input.caoLimestone,
      mgoLimestone: input.mgoLimestone,
      clay: input.clay,
      caoClay: input.caoClay,
      mgoClay: input.mgoClay,
      cementAmount: input.cementAmount,
    });

    return [
      {
        name: buildActivityTitle(ctx.companyName, ctx.scopeName),
        customer_id: ctx.customerId,
        company_id: input.companyId,
        scope_id: ctx.scopeId,
        emission_id: input.emissionId,
        fuel_id: null,
        gas_id: null,
        gwp_id: null,
        process_id: null,
        annual_id: null,
        source_label: "Sản xuất xi măng",
        amount: calc.amount,
        unit: "Tấn",
        heat: null,
        use_default: true,
        start_date: input.startDate,
        end_date: input.endDate,
        note: input.note ?? null,
        document_path: input.documentPath ?? null,
        co2: calc.totalTco2e,
        ch4: null,
        n2o: null,
        result: calc.totalTco2e,
        status: input.status,
        tree_age: null,
        tree_name: null,
        tree_type: null,
        tree_growth: null,
        detail_items: [
          {
            detail_kind: "process_cement",
            payload: {
              month: input.month,
              limestone: input.limestone,
              cao_limestone: input.caoLimestone,
              mgo_limestone: input.mgoLimestone,
              clay: input.clay,
              cao_clay: input.caoClay,
              mgo_clay: input.mgoClay,
              total_clinker: input.totalClinker,
              cement_amount: input.cementAmount,
              clinker_used: input.clinkerUsed,
            },
            total: calc.totalTco2e,
          },
        ],
      },
    ];
  }

  const resolvedGwpId = pickDefaultGwpId(ctx, input.gwpId);
  const gwp = resolveGwpOrThrow(ctx.bundle, resolvedGwpId);

  if (input.branch === "steel") {
    const gd1 = resolveSteelStageChildren(ctx.bundle.steels, STEEL_STAGE_SLUGS.GD1);
    const gd2 = resolveSteelStageChildren(ctx.bundle.steels, STEEL_STAGE_SLUGS.GD2);
    const gd3 = resolveSteelStageChildren(ctx.bundle.steels, STEEL_STAGE_SLUGS.GD3);
    const gd4 = resolveSteelStageChildren(ctx.bundle.steels, STEEL_STAGE_SLUGS.GD4);

    const gd1Row = input.cokeOption === "yes" ? gd1[0] : (gd1[1] ?? gd1[0]);
    const gd2Row = gd2[0];
    const gd3ProductRow = gd3[0];
    const gd3TransferRow = gd3[1] ?? gd3[0];

    const stages: Array<{
      steelId: string | null;
      amount: number | string;
      co2Factor: number;
      ch4Factor: number;
    }> = [];

    if (gd1Row && parseDecimalInput(input.cokeAmount) > 0) {
      stages.push({
        steelId: gd1Row.id,
        amount: input.cokeAmount,
        co2Factor: gd1Row.co2_factor ?? 0,
        ch4Factor: gd1Row.ch4_factor ?? 0,
      });
    }
    if (gd2Row && parseDecimalInput(input.sinterAmount) > 0) {
      stages.push({
        steelId: gd2Row.id,
        amount: input.sinterAmount,
        co2Factor: gd2Row.co2_factor ?? 0,
        ch4Factor: gd2Row.ch4_factor ?? 0,
      });
    }
    if (gd3ProductRow && parseDecimalInput(input.ironProductAmount) > 0) {
      stages.push({
        steelId: gd3ProductRow.id,
        amount: input.ironProductAmount,
        co2Factor: gd3ProductRow.co2_factor ?? 0,
        ch4Factor: gd3ProductRow.ch4_factor ?? 0,
      });
    }
    if (gd3TransferRow && parseDecimalInput(input.ironToSteelAmount) > 0) {
      stages.push({
        steelId: gd3TransferRow.id,
        amount: input.ironToSteelAmount,
        co2Factor: gd3TransferRow.co2_factor ?? 0,
        ch4Factor: gd3TransferRow.ch4_factor ?? 0,
      });
    }

    for (const row of input.furnaceRows) {
      const furnace = gd4.find((s) => s.id === row.steelId);
      if (furnace && parseDecimalInput(row.amount) > 0) {
        stages.push({
          steelId: furnace.id,
          amount: row.amount,
          co2Factor: furnace.co2_factor ?? 0,
          ch4Factor: furnace.ch4_factor ?? 0,
        });
      }
    }

    if (stages.length === 0) {
      throw new Error("Vui lòng nhập ít nhất 1 giai đoạn sản xuất thép có sản lượng > 0.");
    }

    const calc = calculateProcessSteel({
      option: input.cokeOption,
      co2Gwp: gwp.CO2 || 1,
      ch4Gwp: gwp.CH4 || 27.9,
      stages,
    });

    return [
      {
        name: buildActivityTitle(ctx.companyName, ctx.scopeName),
        customer_id: ctx.customerId,
        company_id: input.companyId,
        scope_id: ctx.scopeId,
        emission_id: input.emissionId,
        fuel_id: null,
        gas_id: null,
        gwp_id: resolvedGwpId,
        process_id: null,
        annual_id: null,
        source_label: "Sản xuất thép",
        amount: calc.totalAmount,
        unit: "Tấn",
        heat: null,
        use_default: true,
        start_date: input.startDate,
        end_date: input.endDate,
        note: input.note ?? null,
        document_path: input.documentPath ?? null,
        co2: calc.totalCo2,
        ch4: calc.totalCh4,
        n2o: null,
        result: calc.totalTco2e,
        status: input.status,
        tree_age: null,
        tree_name: null,
        tree_type: null,
        tree_growth: null,
        detail_items: [
          {
            detail_kind: "process_steel",
            payload: {
              coke_amount: input.cokeAmount,
              coke_option: input.cokeOption,
              sinter_amount: input.sinterAmount,
              iron_product_amount: input.ironProductAmount,
              iron_to_steel_amount: input.ironToSteelAmount,
              furnace_rows: input.furnaceRows,
            },
            total: calc.totalTco2e,
          },
        ],
        steel_items: calc.items.map((item) => ({
          steel_id: item.steelId,
          amount: item.amount,
          total: item.totalTco2e,
        })),
      },
    ];
  }

  // Coal mining
  const findCoalCoef = (slug: string, fallback: number): number => {
    const proc = ctx.bundle.processes.find((p) => p.slug === slug);
    if (!proc) return fallback;
    const f = ctx.bundle.factors.find((item) => item.process_id === proc.id);
    return f?.value ?? proc.value ?? fallback;
  };

  const calc = calculateProcessCoal({
    mode: "multi",
    amountUndergroundDuring: input.amountUndergroundDuring,
    amountSurfaceDuring: input.amountSurfaceDuring,
    amountUndergroundPost: input.amountUndergroundPost,
    amountSurfacePost: input.amountSurfacePost,
    coefUndergroundDuring: findCoalCoef(COAL_PROCESS_SLUGS.UNDERGROUND_DURING, 18),
    coefSurfaceDuring: findCoalCoef(COAL_PROCESS_SLUGS.SURFACE_DURING, 1.2),
    coefUndergroundPost: findCoalCoef(COAL_PROCESS_SLUGS.UNDERGROUND_POST, 2.5),
    coefSurfacePost: findCoalCoef(COAL_PROCESS_SLUGS.SURFACE_POST, 0.1),
    ch4Gwp: gwp.CH4 || 27.9,
  });

  return [
    {
      name: buildActivityTitle(ctx.companyName, ctx.scopeName),
      customer_id: ctx.customerId,
      company_id: input.companyId,
      scope_id: ctx.scopeId,
      emission_id: input.emissionId,
      fuel_id: null,
      gas_id: null,
      gwp_id: resolvedGwpId,
      process_id: null,
      annual_id: null,
      source_label: "Khai thác than",
      amount: calc.amount,
      unit: "Tấn",
      heat: null,
      use_default: true,
      start_date: input.startDate,
      end_date: input.endDate,
      note: input.note ?? null,
      document_path: input.documentPath ?? null,
      co2: null,
      ch4: calc.ch4Tons,
      n2o: null,
      result: calc.totalTco2e,
      status: input.status,
      tree_age: null,
      tree_name: null,
      tree_type: null,
      tree_growth: null,
      detail_items: [
        {
          detail_kind: "process_coal",
          payload: {
            amount_underground_during: input.amountUndergroundDuring,
            amount_surface_during: input.amountSurfaceDuring,
            amount_underground_post: input.amountUndergroundPost,
            amount_surface_post: input.amountSurfacePost,
          },
          total: calc.totalTco2e,
        },
      ],
    },
  ];
}
