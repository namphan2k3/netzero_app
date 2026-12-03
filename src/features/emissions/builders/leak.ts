import { z } from "zod";
import {
  calculateLeakMcl,
  calculateLeakPccc,
  calculateLeakXlnt,
} from "@/features/ghg-engine";
import type { NewEmissionRecordPayload } from "../schema";
import {
  baseActivityMetaSchema,
  buildActivityTitle,
  resolveGwpOrThrow,
  type BuilderContext,
} from "./common";

const leakMclSchema = baseActivityMetaSchema.extend({
  branch: z.literal("mcl"),
  emissionId: z.string().uuid("Vui lòng chọn nguồn phát thải."),
  gwpId: z.string().uuid("Vui lòng chọn hệ số GWP."),
  option: z.enum(["option1", "option2"]),
  rows: z
    .array(
      z.object({
        gasId: z.string().uuid("Vui lòng chọn loại môi chất lạnh."),
        value: z.union([z.number(), z.string()]).optional(),
        newKg: z.union([z.number(), z.string()]).optional(),
        availableKg: z.union([z.number(), z.string()]).optional(),
        disposalKg: z.union([z.number(), z.string()]).optional(),
      }),
    )
    .min(1, "Cần ít nhất 1 dòng môi chất lạnh."),
});

const leakPcccSchema = baseActivityMetaSchema.extend({
  branch: z.literal("pccc"),
  emissionId: z.string().uuid("Vui lòng chọn nguồn phát thải."),
  gwpId: z.string().uuid("Vui lòng chọn hệ số GWP."),
  rateOption: z.enum(["default", "custom"]).default("default"),
  customRatePercent: z.union([z.number(), z.string()]).optional(),
  rows: z
    .array(
      z.object({
        amountPerCylinderKg: z.union([z.number(), z.string()]),
        totalCylinders: z.union([z.number(), z.string()]),
        dischargedCylinders: z.union([z.number(), z.string()]),
      }),
    )
    .min(1, "Cần ít nhất 1 dòng bình chữa cháy."),
});

const leakXlntSchema = baseActivityMetaSchema.extend({
  branch: z.literal("xlnt"),
  emissionId: z.string().uuid("Vui lòng chọn nguồn phát thải."),
  gwpId: z.string().uuid("Vui lòng chọn hệ số GWP."),
  leakageParentId: z.string().uuid("Vui lòng chọn loại nước thải."),
  leakageChildId: z.string().uuid("Vui lòng chọn hình thức xử lý nước thải."),
  option: z.enum(["option1", "option2"]),
  bodIn: z.union([z.number(), z.string()]).optional(),
  bodOut: z.union([z.number(), z.string()]).optional(),
  amoniIn: z.union([z.number(), z.string()]).optional(),
  amoniOut: z.union([z.number(), z.string()]).optional(),
  totalWaterM3: z.union([z.number(), z.string()]).optional(),
  totalStaff: z.union([z.number(), z.string()]).optional(),
  workDay: z.union([z.number(), z.string()]).optional(),
  workHour: z.union([z.number(), z.string()]).optional(),
  emissionBod: z.union([z.number(), z.string()]).default(40),
});

export const leakInputSchema = z.discriminatedUnion("branch", [
  leakMclSchema,
  leakPcccSchema,
  leakXlntSchema,
]);

export type LeakInput = z.infer<typeof leakInputSchema>;

export function buildLeakPayloads(
  rawInput: unknown,
  ctx: BuilderContext,
): NewEmissionRecordPayload[] {
  const input = leakInputSchema.parse(rawInput);
  const gwp = resolveGwpOrThrow(ctx.bundle, input.gwpId);

  if (input.branch === "mcl") {
    return input.rows.map((row) => {
      const gas = ctx.bundle.gases.find((g) => g.id === row.gasId);
      if (!gas) {
        throw new Error("Không tìm thấy loại môi chất lạnh đã chọn.");
      }
      const gasGwp = gas.value ?? 0;
      const rateRow = ctx.bundle.leakages.find(
        (l) => l.gas_id === gas.id && l.status === 1,
      );

      const calc =
        input.option === "option1"
          ? calculateLeakMcl({
              option: "option1",
              rechargeKg: row.value ?? 0,
              gasGwp,
            })
          : calculateLeakMcl({
              option: "option2",
              newKg: row.newKg ?? 0,
              availableKg: row.availableKg ?? 0,
              disposalKg: row.disposalKg ?? 0,
              newRatePercent: rateRow?.new_rate ?? 5,
              availableRatePercent: rateRow?.available_rate ?? 5,
              disposalRatePercent: rateRow?.disposal_rate ?? 5,
              gasGwp,
            });

      return {
        name: buildActivityTitle(ctx.companyName, ctx.scopeName),
        customer_id: ctx.customerId,
        company_id: input.companyId,
        scope_id: ctx.scopeId,
        emission_id: input.emissionId,
        fuel_id: null,
        gas_id: gas.id,
        gwp_id: input.gwpId,
        process_id: null,
        annual_id: null,
        source_label: gas.name,
        amount: calc.totalGasKg,
        unit: "Kg",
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
        detail_items: [
          {
            detail_kind: "leak_mcl",
            payload:
              input.option === "option1"
                ? { option: "option1", value: calc.totalGasKg }
                : {
                    option: "option2",
                    new: Number(row.newKg ?? 0),
                    available: Number(row.availableKg ?? 0),
                    disposal: Number(row.disposalKg ?? 0),
                  },
            total: calc.totalTco2e,
          },
        ],
      };
    });
  }

  if (input.branch === "pccc") {
    const leakRatePercent =
      input.rateOption === "custom" ? (input.customRatePercent ?? 5) : 5;
    return input.rows.map((row) => {
      const calc = calculateLeakPccc({
        amountPerCylinderKg: row.amountPerCylinderKg,
        totalCylinders: row.totalCylinders,
        dischargedCylinders: row.dischargedCylinders,
        leakRatePercent,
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
        annual_id: null,
        source_label: "CO2",
        amount: calc.totalCylinders,
        unit: "Bình",
        heat: null,
        use_default: input.rateOption === "default",
        start_date: input.startDate,
        end_date: input.endDate,
        note: input.note ?? null,
        document_path: input.documentPath ?? null,
        co2: calc.co2Kg,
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
            detail_kind: "leak_pccc",
            payload: {
              rate_option: input.rateOption,
              leak_rate: calc.leakRatePercent,
              amount_per_cylinder: calc.amountPerCylinderKg,
              total_cylinders: calc.totalCylinders,
              discharged_cylinders: calc.dischargedCylinders,
            },
            total: calc.totalTco2e,
          },
        ],
      };
    });
  }

  // XLNT: `leakageChildId` is a child emission under `xu-ly-nuoc-thai` -> lookup bo/mcf in `leakages`
  const childEmission = ctx.bundle.emissions.find(
    (e) => e.id === input.leakageChildId,
  );
  const leakageFactor = ctx.bundle.leakages.find(
    (l) => l.emission_id === input.leakageChildId && l.status === 1,
  );
  if (!childEmission || !leakageFactor) {
    throw new Error("Không tìm thấy hệ số xử lý nước thải đã chọn.");
  }

  const calc =
    input.option === "option1"
      ? calculateLeakXlnt({
          option: "option1",
          bodIn: input.bodIn ?? 0,
          bodOut: input.bodOut ?? 0,
          amoniIn: input.amoniIn ?? 0,
          amoniOut: input.amoniOut ?? 0,
          totalWaterM3: input.totalWaterM3 ?? 0,
          bo: leakageFactor.bo ?? 0.6,
          mcf: leakageFactor.mcf ?? 0,
          ch4Gwp: gwp.CH4 || 1,
          n2oGwp: gwp.N2O || 1,
        })
      : calculateLeakXlnt({
          option: "option2",
          totalStaff: input.totalStaff ?? 0,
          workDay: input.workDay ?? 0,
          workHour: input.workHour ?? 0,
          emissionBod: input.emissionBod ?? 40,
          bo: leakageFactor.bo ?? 0.6,
          mcf: leakageFactor.mcf ?? 0,
          ch4Gwp: gwp.CH4 || 1,
          n2oGwp: gwp.N2O || 1,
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
      gwp_id: input.gwpId,
      process_id: null,
      annual_id: null,
      source_label: childEmission.name,
      amount: calc.activityValue,
      unit: input.option === "option1" ? "m3" : "Nhân sự",
      heat: null,
      use_default: true,
      start_date: input.startDate,
      end_date: input.endDate,
      note: input.note ?? null,
      document_path: input.documentPath ?? null,
      co2: null,
      ch4: calc.ch4Kg,
      n2o: calc.n2oKg,
      result: calc.totalTco2e,
      status: input.status,
      tree_age: null,
      tree_name: null,
      tree_type: null,
      tree_growth: null,
      detail_items: [
        {
          detail_kind: "leak_xlnt",
          payload: {
            option: input.option,
            leakage_parent_id: input.leakageParentId,
            leakage_child_id: input.leakageChildId,
            bod_in: input.bodIn ?? null,
            bod_out: input.bodOut ?? null,
            amoni_in: input.amoniIn ?? null,
            amoni_out: input.amoniOut ?? null,
            total_water: input.totalWaterM3 ?? null,
            total_staff: input.totalStaff ?? null,
            work_day: input.workDay ?? null,
            work_hour: input.workHour ?? null,
            emission_bod: input.emissionBod ?? 40,
          },
          total: calc.totalTco2e,
        },
      ],
    },
  ];
}
