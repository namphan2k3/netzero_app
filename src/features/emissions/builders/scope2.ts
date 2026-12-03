import { z } from "zod";
import {
  calculateElectricity,
  calculateSteam,
  resolveCombustionFactors,
} from "@/features/ghg-engine";
import type { NewEmissionRecordPayload } from "../schema";
import {
  baseActivityMetaSchema,
  buildActivityTitle,
  resolveGwpOrThrow,
  type BuilderContext,
} from "./common";

export const electricityInputSchema = baseActivityMetaSchema.extend({
  emissionId: z.string().uuid("Vui lòng chọn nguồn phát thải."),
  gwpId: z.string().uuid("Vui lòng chọn hệ số GWP."),
  rows: z
    .array(
      z.object({
        annualId: z.string().uuid("Vui lòng chọn hệ số phát thải năm."),
        amountUseMwh: z.union([z.number(), z.string()]),
      }),
    )
    .min(1, "Cần ít nhất 1 dòng tiêu thụ điện."),
});

export const steamInputSchema = baseActivityMetaSchema.extend({
  emissionId: z.string().uuid("Vui lòng chọn nguồn phát thải."),
  gwpId: z.string().uuid("Vui lòng chọn hệ số GWP."),
  rows: z
    .array(
      z.object({
        fuelId: z.string().uuid("Vui lòng chọn loại nhiên liệu."),
        pressure: z.union([z.number(), z.string()]).default(0),
        amountUseTons: z.union([z.number(), z.string()]),
        enthalpy: z.union([z.number(), z.string()]),
        efficiency: z.union([z.number(), z.string()]),
      }),
    )
    .min(1, "Cần ít nhất 1 dòng năng lượng hơi."),
});

export function buildElectricityPayloads(
  rawInput: unknown,
  ctx: BuilderContext,
): NewEmissionRecordPayload[] {
  const input = electricityInputSchema.parse(rawInput);
  const gwp = resolveGwpOrThrow(ctx.bundle, input.gwpId);

  return input.rows.map((row) => {
    const annual = ctx.bundle.annuals.find((a) => a.id === row.annualId);
    if (!annual) {
      throw new Error("Không tìm thấy hệ số phát thải lưới điện theo năm đã chọn.");
    }
    const calc = calculateElectricity({
      amountUseMwh: row.amountUseMwh,
      annualGridFactor: annual.value,
      co2Gwp: gwp.CO2 || 1,
    });

    return {
      name: buildActivityTitle(ctx.companyName, ctx.scopeName),
      customer_id: ctx.customerId,
      company_id: input.companyId,
      scope_id: ctx.scopeId,
      emission_id: input.emissionId,
      fuel_id: null,
      gas_id: null,
      gwp_id: input.gwpId,
      process_id: null,
      annual_id: annual.id,
      source_label: `Lưới điện ${annual.year}`,
      amount: calc.amountUseMwh,
      unit: "MWh",
      heat: null,
      use_default: true,
      start_date: input.startDate,
      end_date: input.endDate,
      note: input.note ?? null,
      document_path: input.documentPath ?? null,
      co2: calc.co2,
      ch4: null,
      n2o: null,
      result: calc.totalTco2e,
      status: input.status,
      tree_age: null,
      tree_name: null,
      tree_type: null,
      tree_growth: null,
    };
  });
}

export function buildSteamPayloads(
  rawInput: unknown,
  ctx: BuilderContext,
): NewEmissionRecordPayload[] {
  const input = steamInputSchema.parse(rawInput);
  const gwp = resolveGwpOrThrow(ctx.bundle, input.gwpId);

  return input.rows.map((row) => {
    const fuel = ctx.bundle.fuels.find((f) => f.id === row.fuelId);
    if (!fuel) {
      throw new Error("Không tìm thấy loại nhiên liệu cho năng lượng hơi.");
    }
    const ef = resolveCombustionFactors(
      ctx.bundle.factors,
      input.emissionId,
      row.fuelId,
    );
    const calc = calculateSteam({
      amountUseTons: row.amountUseTons,
      enthalpy: row.enthalpy,
      efficiency: row.efficiency,
      emissionFactors: ef,
      gwp,
    });

    return {
      name: buildActivityTitle(ctx.companyName, ctx.scopeName),
      customer_id: ctx.customerId,
      company_id: input.companyId,
      scope_id: ctx.scopeId,
      emission_id: input.emissionId,
      fuel_id: fuel.id,
      gas_id: null,
      gwp_id: input.gwpId,
      process_id: null,
      annual_id: null,
      source_label: fuel.name,
      amount: calc.amountUseTons,
      unit: "Tấn",
      heat: null,
      use_default: true,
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
      detail_items: [
        {
          detail_kind: "steam",
          payload: {
            pressure: Number(row.pressure ?? 0),
            enthalpy: Number(row.enthalpy),
            efficiency: Number(row.efficiency),
          },
          total: calc.totalTco2e,
        },
      ],
    };
  });
}
