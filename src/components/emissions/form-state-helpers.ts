import type { SupportedScopeSlug } from "@/features/emissions/builders";
import {
  createEmptyCombustionRow,
  type CombustionFormState,
} from "./forms/combustion-fields";
import type { ElectricityFormState } from "./forms/electricity-fields";
import type { GreenTreeFormState } from "./forms/green-tree-fields";
import {
  resolveLeakBranch,
  type LeakFormState,
} from "./forms/leak-fields";
import {
  resolveProcessBranch,
  type ProcessFormState,
} from "./forms/process-fields";
import type { SteamFormState } from "./forms/steam-fields";
import type { EditRecordData, WorkspaceOptions } from "./types";

export interface AllScopeStates {
  combustion: CombustionFormState;
  leak: LeakFormState;
  process: ProcessFormState;
  electricity: ElectricityFormState;
  steam: SteamFormState;
  greenTree: GreenTreeFormState;
}

function asStr(val: unknown, fallback = ""): string {
  if (val === null || val === undefined) return fallback;
  return String(val);
}

export function createInitialScopeStates(
  options: WorkspaceOptions,
  editData?: EditRecordData | null,
): AllScopeStates {
  const firstEmId = options.emissions[0]?.id ?? "";
  const firstGwpId = options.gwpEditions[0]?.id ?? "";
  const firstFuels =
    (firstEmId ? options.fuelsByEmission[firstEmId] : undefined) ?? [];
  const firstRefs =
    (firstGwpId ? options.refrigerantsByGwp[firstGwpId] : undefined) ?? [];
  const firstXlntParent = options.leakageParents[0];
  const firstFurnaceId = options.steelFurnaces[0]?.id ?? "";
  const firstAnnualId = options.annuals[0]?.id ?? "";
  const firstTreeAge = options.treeAges[0] ?? "1";

  const rec = editData?.record;
  const detail = editData?.details?.[0]?.payload ?? {};

  const emId = rec?.emission_id ?? firstEmId;
  const gwpId = rec?.gwp_id ?? firstGwpId;
  const fuelsForEm = options.fuelsByEmission[emId] ?? firstFuels;

  const combustion: CombustionFormState = {
    emissionId: emId,
    gwpId,
    rows: rec
      ? [
          {
            fuelId: rec.fuel_id ?? fuelsForEm[0]?.id ?? "",
            unit: rec.unit ?? "Nghìn tấn",
            amountUse: asStr(rec.amount),
            useDefault: rec.use_default,
            customHeatingValue: rec.use_default ? "" : asStr(rec.heat),
            unitValue: "TJ / 1000 tấn",
          },
        ]
      : [createEmptyCombustionRow(firstFuels[0]?.id ?? "")],
  };

  const leak: LeakFormState = {
    emissionId: emId,
    gwpId,
    mclOption: detail.option === "option2" ? "option2" : "option1",
    mclRows: [
      {
        gasId: rec?.gas_id ?? firstRefs[0]?.id ?? "",
        value: asStr(detail.value ?? rec?.amount),
        newKg: asStr(detail.new),
        availableKg: asStr(detail.available),
        disposalKg: asStr(detail.disposal),
      },
    ],
    pcccRateOption: detail.rate_option === "custom" ? "custom" : "default",
    pcccCustomRate: asStr(detail.leak_rate, "5"),
    pcccRows: [
      {
        amountPerCylinderKg: asStr(detail.amount_per_cylinder),
        totalCylinders: asStr(detail.total_cylinders ?? rec?.amount),
        dischargedCylinders: asStr(detail.discharged_cylinders, "0"),
      },
    ],
    xlntParentId: asStr(detail.leakage_parent_id, firstXlntParent?.id ?? ""),
    xlntChildId: asStr(
      detail.leakage_child_id,
      firstXlntParent?.children[0]?.id ?? "",
    ),
    xlntOption: detail.option === "option2" ? "option2" : "option1",
    bodIn: asStr(detail.bod_in),
    bodOut: asStr(detail.bod_out),
    amoniIn: asStr(detail.amoni_in),
    amoniOut: asStr(detail.amoni_out),
    totalWaterM3: asStr(detail.total_water),
    totalStaff: asStr(detail.total_staff),
    workDay: asStr(detail.work_day),
    workHour: asStr(detail.work_hour),
    emissionBod: asStr(detail.emission_bod, "40"),
  };

  const savedFurnaces = Array.isArray(detail.furnace_rows)
    ? (detail.furnace_rows as Array<{ steelId?: string; amount?: unknown }>).map(
        (r) => ({
          steelId: asStr(r.steelId, firstFurnaceId),
          amount: asStr(r.amount),
        }),
      )
    : [{ steelId: firstFurnaceId, amount: "" }];

  const process: ProcessFormState = {
    emissionId: emId,
    gwpId,
    month: Number(detail.month ?? 1) || 1,
    limestone: asStr(detail.limestone),
    caoLimestone: asStr(detail.cao_limestone),
    mgoLimestone: asStr(detail.mgo_limestone),
    clay: asStr(detail.clay),
    caoClay: asStr(detail.cao_clay),
    mgoClay: asStr(detail.mgo_clay),
    totalClinker: asStr(detail.total_clinker),
    cementAmount: asStr(detail.cement_amount ?? rec?.amount),
    clinkerUsed: asStr(detail.clinker_used),
    cokeAmount: asStr(detail.coke_amount),
    cokeOption: detail.coke_option === "no" ? "no" : "yes",
    sinterAmount: asStr(detail.sinter_amount),
    ironProductAmount: asStr(detail.iron_product_amount),
    ironToSteelAmount: asStr(detail.iron_to_steel_amount),
    furnaceRows:
      savedFurnaces.length > 0
        ? savedFurnaces
        : [{ steelId: firstFurnaceId, amount: "" }],
    amountUndergroundDuring: asStr(detail.amount_underground_during),
    amountSurfaceDuring: asStr(detail.amount_surface_during),
    amountUndergroundPost: asStr(detail.amount_underground_post),
    amountSurfacePost: asStr(detail.amount_surface_post),
  };

  const electricity: ElectricityFormState = {
    emissionId: emId,
    gwpId,
    rows: [
      {
        annualId: rec?.annual_id ?? firstAnnualId,
        amountUseMwh: asStr(rec?.amount),
      },
    ],
  };

  const steam: SteamFormState = {
    emissionId: emId,
    gwpId,
    rows: [
      {
        fuelId: rec?.fuel_id ?? fuelsForEm[0]?.id ?? "",
        pressure: asStr(detail.pressure),
        amountUseTons: asStr(rec?.amount),
        enthalpy: asStr(detail.enthalpy),
        efficiency: asStr(detail.efficiency, "85"),
      },
    ],
  };

  const greenTree: GreenTreeFormState = {
    rows: [
      {
        treeName: rec?.tree_name ?? "",
        treeAge: rec?.tree_age !== null && rec?.tree_age !== undefined
          ? String(rec.tree_age)
          : firstTreeAge,
        treeCount: asStr(rec?.amount),
        treeType:
          rec?.tree_type === "coniferous" ? "coniferous" : "hard_wood",
        growthRate:
          rec?.tree_growth === "S" || rec?.tree_growth === "F"
            ? rec.tree_growth
            : "M",
      },
    ],
  };

  return { combustion, leak, process, electricity, steam, greenTree };
}

export function buildSubmitPayload(params: {
  scopeSlug: SupportedScopeSlug;
  options: WorkspaceOptions;
  states: AllScopeStates;
  meta: {
    companyId: string;
    startDate: string;
    endDate: string;
    note: string;
    documentPath: string | null;
    status: 0 | 1;
  };
}): Record<string, unknown> {
  const { scopeSlug, options, states, meta } = params;
  const base = {
    companyId: meta.companyId,
    startDate: meta.startDate,
    endDate: meta.endDate,
    note: meta.note.trim() || null,
    documentPath: meta.documentPath,
    status: meta.status,
  };

  if (scopeSlug === "nguon-co-dinh" || scopeSlug === "nguon-di-dong") {
    return {
      ...base,
      emissionId: states.combustion.emissionId,
      gwpId: states.combustion.gwpId,
      rows: states.combustion.rows,
    };
  }

  if (scopeSlug === "nguon-ro-ri") {
    const em = options.emissions.find((e) => e.id === states.leak.emissionId);
    const branch = resolveLeakBranch(em?.slug);
    if (branch === "mcl") {
      return {
        ...base,
        branch: "mcl",
        emissionId: states.leak.emissionId,
        gwpId: states.leak.gwpId,
        option: states.leak.mclOption,
        rows: states.leak.mclRows,
      };
    }
    if (branch === "pccc") {
      return {
        ...base,
        branch: "pccc",
        emissionId: states.leak.emissionId,
        gwpId: states.leak.gwpId,
        rateOption: states.leak.pcccRateOption,
        customRatePercent: states.leak.pcccCustomRate,
        rows: states.leak.pcccRows,
      };
    }
    return {
      ...base,
      branch: "xlnt",
      emissionId: states.leak.emissionId,
      gwpId: states.leak.gwpId,
      leakageParentId: states.leak.xlntParentId,
      leakageChildId: states.leak.xlntChildId,
      option: states.leak.xlntOption,
      bodIn: states.leak.bodIn || "0",
      bodOut: states.leak.bodOut || "0",
      amoniIn: states.leak.amoniIn || "0",
      amoniOut: states.leak.amoniOut || "0",
      totalWaterM3: states.leak.totalWaterM3 || "0",
      totalStaff: states.leak.totalStaff || "0",
      workDay: states.leak.workDay || "0",
      workHour: states.leak.workHour || "0",
      emissionBod: states.leak.emissionBod || "40",
    };
  }

  if (scopeSlug === "phat-thai-tu-qua-trinh-san-xuat") {
    const em = options.emissions.find(
      (e) => e.id === states.process.emissionId,
    );
    const branch = resolveProcessBranch(em?.slug);
    if (branch === "cement") {
      return {
        ...base,
        branch: "cement",
        emissionId: states.process.emissionId,
        month: states.process.month,
        limestone: states.process.limestone || "0",
        caoLimestone: states.process.caoLimestone || "0",
        mgoLimestone: states.process.mgoLimestone || "0",
        clay: states.process.clay || "0",
        caoClay: states.process.caoClay || "0",
        mgoClay: states.process.mgoClay || "0",
        totalClinker: states.process.totalClinker || "0",
        cementAmount: states.process.cementAmount || "0",
        clinkerUsed: states.process.clinkerUsed || "0",
      };
    }
    if (branch === "steel") {
      return {
        ...base,
        branch: "steel",
        emissionId: states.process.emissionId,
        gwpId: states.process.gwpId || undefined,
        cokeAmount: states.process.cokeAmount || "0",
        cokeOption: states.process.cokeOption,
        sinterAmount: states.process.sinterAmount || "0",
        ironProductAmount: states.process.ironProductAmount || "0",
        ironToSteelAmount: states.process.ironToSteelAmount || "0",
        furnaceRows: states.process.furnaceRows.filter(
          (r) => r.steelId && r.amount,
        ),
      };
    }
    return {
      ...base,
      branch: "coal",
      emissionId: states.process.emissionId,
      gwpId: states.process.gwpId || undefined,
      amountUndergroundDuring: states.process.amountUndergroundDuring || "0",
      amountSurfaceDuring: states.process.amountSurfaceDuring || "0",
      amountUndergroundPost: states.process.amountUndergroundPost || "0",
      amountSurfacePost: states.process.amountSurfacePost || "0",
    };
  }

  if (scopeSlug === "phat-thai-gian-tiep-dien") {
    return {
      ...base,
      emissionId: states.electricity.emissionId,
      gwpId: states.electricity.gwpId,
      rows: states.electricity.rows,
    };
  }

  if (scopeSlug === "phat-thai-gian-tiep-hoi") {
    return {
      ...base,
      emissionId: states.steam.emissionId,
      gwpId: states.steam.gwpId,
      rows: states.steam.rows,
    };
  }

  return {
    ...base,
    rows: states.greenTree.rows,
  };
}
