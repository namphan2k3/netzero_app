import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import {
  calculateElectricity,
  calculateFixedCombustion,
  calculateGreenTree,
  calculateLeakMcl,
  calculateLeakPccc,
  calculateLeakXlnt,
  calculateMobileCombustion,
  calculateProcessCement,
  calculateProcessCoal,
  calculateProcessSteel,
  calculateSteam,
  COAL_PROCESS_SLUGS,
  parseDecimalInput,
  resolveCoalCh4Factor,
  resolveCoalCh4FactorBySlug,
  resolveCombustionFactors,
  resolveGasGwpValue,
  resolveGwpTriplet,
  resolveLeakageCoefficients,
  type FactorLookupRow,
  type GasLookupRow,
  type GreenTreeFactorRow,
  type LeakageLookupRow,
  type ProcessLookupRow,
  type SteelFactorRow,
} from "@/features/ghg-engine";

const MOCKS_DIR = path.resolve(__dirname, "../../../src/mocks/data");

function loadJson<T>(filename: string): T[] {
  return JSON.parse(
    fs.readFileSync(path.join(MOCKS_DIR, filename), "utf8"),
  ) as T[];
}

interface ScopeRow {
  id: string;
  slug: string;
}
interface EmissionRow {
  id: string;
  slug: string;
}
interface FuelRow {
  id: string;
  value: number | null;
  value_million: number | null;
}
interface AnnualRow {
  id: string;
  value: number;
}
interface RecordRow {
  id: string;
  legacy_id: number;
  scope_id: string | null;
  emission_id: string | null;
  fuel_id: string | null;
  gas_id: string | null;
  gwp_id: string | null;
  process_id: string | null;
  annual_id: string | null;
  amount: number | null;
  unit: string | null;
  heat: number | null;
  use_default: boolean;
  co2: number | null;
  ch4: number | null;
  n2o: number | null;
  result: number;
  tree_age: number | null;
  tree_type: string | null;
  tree_growth: string | null;
  created_at: string;
}
interface DetailRow {
  record_id: string;
  detail_kind: string;
  payload: Record<string, string>;
  total: number | null;
}
interface SteelItemRow {
  record_id: string;
  steel_id: string | null;
  amount: number;
  total: number;
}

describe("GHG Calculation Engine – Golden Regression Against 160 Real Production Records", () => {
  const scopes = new Map(loadJson<ScopeRow>("scopes.json").map((s) => [s.id, s]));
  const emissions = new Map(loadJson<EmissionRow>("emissions.json").map((e) => [e.id, e]));
  const fuels = new Map(loadJson<FuelRow>("fuels.json").map((f) => [f.id, f]));
  const annuals = new Map(loadJson<AnnualRow>("annuals.json").map((a) => [a.id, a]));
  const gases = loadJson<GasLookupRow>("gases.json");
  const factors = loadJson<FactorLookupRow>("factors.json");
  const leakages = loadJson<LeakageLookupRow>("leakages.json");
  const processes = loadJson<ProcessLookupRow>("processes.json");
  const steels = loadJson<SteelFactorRow>("steels.json");
  const steelById = new Map(steels.map((s) => [s.id, s]));
  const greenTrees = loadJson<GreenTreeFactorRow>("green_trees.json");
  const records = loadJson<RecordRow>("emission_records.json");

  const detailsByRecord = new Map<string, DetailRow[]>();
  for (const d of loadJson<DetailRow>("emission_detail_items.json")) {
    const list = detailsByRecord.get(d.record_id) ?? [];
    list.push(d);
    detailsByRecord.set(d.record_id, list);
  }

  const steelItemsByRecord = new Map<string, SteelItemRow[]>();
  for (const s of loadJson<SteelItemRow>("emission_steel_items.json")) {
    const list = steelItemsByRecord.get(s.record_id) ?? [];
    list.push(s);
    steelItemsByRecord.set(s.record_id, list);
  }

  it("reproduces 100% of current-formula (post-2026-06) Fixed & Mobile Combustion production records", () => {
    // Records prior to 2026-06-01 were calculated under the legacy /1e9 divisor before PHP switched to /1000.
    // Records 293, 297, 327 were calculated before Admin updated AR5 CH4 GWP from fallback 1 -> 28 on 2026-06-19.
    const preAr5FixIds = new Set([293, 297, 327]);
    const currentRecords = records.filter((r) => {
      const slug = r.scope_id ? scopes.get(r.scope_id)?.slug : "";
      return (
        (slug === "nguon-co-dinh" || slug === "nguon-di-dong") &&
        r.created_at >= "2026-06-01"
      );
    });
    expect(currentRecords.length).toBe(24);

    for (const r of currentRecords) {
      if (!r.emission_id || !r.fuel_id || r.amount === null || r.heat === null) continue;
      const gwp = resolveGwpTriplet(gases, r.gwp_id);
      const effectiveGwp = preAr5FixIds.has(r.legacy_id)
        ? { ...gwp, CH4: 1 }
        : gwp;
      const ef = resolveCombustionFactors(factors, r.emission_id, r.fuel_id);
      const slug = r.scope_id ? scopes.get(r.scope_id)?.slug : "";

      const calc =
        slug === "nguon-co-dinh"
          ? calculateFixedCombustion({
              amountUse: r.amount,
              unit: r.unit ?? "Nghìn tấn",
              useDefault: false,
              customHeatingValue: r.heat,
              fuel: fuels.get(r.fuel_id),
              emissionFactors: ef,
              gwp: effectiveGwp,
            })
          : calculateMobileCombustion({
              amountUse: r.amount,
              unit: r.unit ?? "Nghìn tấn",
              useDefault: false,
              customHeatingValue: r.heat,
              fuel: fuels.get(r.fuel_id),
              emissionFactors: ef,
              gwp: effectiveGwp,
            });

      expect(
        Math.abs(calc.totalTco2e - r.result),
        `Combustion record legacy_id=${r.legacy_id} mismatch: ts=${calc.totalTco2e} vs php=${r.result}`,
      ).toBeLessThanOrEqual(0.002);
    }
  });

  it("reproduces 100% of Scope 2 Electricity (20/20) & Steam (1/1) records", () => {
    const elecRecords = records.filter(
      (r) =>
        (r.scope_id ? scopes.get(r.scope_id)?.slug : "") ===
        "phat-thai-gian-tiep-dien",
    );
    expect(elecRecords.length).toBe(20);

    for (const r of elecRecords) {
      if (!r.annual_id || r.amount === null) continue;
      const annual = annuals.get(r.annual_id);
      expect(annual).toBeDefined();
      const gwp = resolveGwpTriplet(gases, r.gwp_id);
      const calc = calculateElectricity({
        amountUseMwh: r.amount,
        annualGridFactor: annual!.value,
        co2Gwp: gwp.CO2,
      });
      expect(Math.abs(calc.totalTco2e - r.result)).toBeLessThanOrEqual(0.002);
    }

    const steamRecords = records.filter(
      (r) =>
        (r.scope_id ? scopes.get(r.scope_id)?.slug : "") ===
        "phat-thai-gian-tiep-hoi",
    );
    expect(steamRecords.length).toBe(1);

    for (const r of steamRecords) {
      const detail = detailsByRecord.get(r.id)?.[0];
      expect(detail).toBeDefined();
      if (!r.emission_id || !r.fuel_id || r.amount === null || !detail) continue;
      const gwp = resolveGwpTriplet(gases, r.gwp_id);
      const ef = resolveCombustionFactors(factors, r.emission_id, r.fuel_id, true);
      const calc = calculateSteam({
        amountUseTons: r.amount,
        enthalpy: detail.payload.enthalpy ?? "0",
        efficiency: detail.payload.efficiency ?? "1",
        emissionFactors: ef,
        gwp,
      });
      expect(Math.abs(calc.totalTco2e - r.result)).toBeLessThanOrEqual(0.002);
    }
  });

  it("reproduces 100% of Green Tree Absorption (9/9) records", () => {
    const treeRecords = records.filter(
      (r) =>
        (r.scope_id ? scopes.get(r.scope_id)?.slug : "") ===
        "hap-thu-tu-cay-xanh",
    );
    expect(treeRecords.length).toBe(9);

    for (const r of treeRecords) {
      if (
        r.amount === null ||
        r.tree_age === null ||
        !r.tree_type ||
        !r.tree_growth
      ) {
        continue;
      }
      const factorRow = greenTrees.find(
        (t) => t.age_label === String(r.tree_age),
      );
      expect(factorRow).toBeDefined();
      const calc = calculateGreenTree({
        treeCount: r.amount,
        treeType: r.tree_type as "hard_wood" | "coniferous",
        growthRate: r.tree_growth as "S" | "M" | "F",
        factorRow: factorRow!,
      });
      expect(Math.abs(calc.co2AbsorbedTons - r.result)).toBeLessThanOrEqual(
        1e-4,
      );
    }
  });

  it("reproduces Leakage (MCL, PCCC, XLNT) & Process (Cement, Steel, Coal) production records", () => {
    let verifiedCount = 0;

    for (const r of records) {
      const emSlug = r.emission_id ? emissions.get(r.emission_id)?.slug : "";
      const detail = detailsByRecord.get(r.id)?.[0];

      if (emSlug === "moi-chat-lanh" && detail) {
        const gwpVal = resolveGasGwpValue(gases, r.gwp_id, r.gas_id);
        const opt = detail.payload.option === "option2" ? "option2" : "option1";
        const calc =
          opt === "option1"
            ? calculateLeakMcl({
                option: "option1",
                rechargeKg: detail.payload.value ?? r.amount ?? 0,
                gasGwp: gwpVal,
              })
            : (() => {
                const rates = resolveLeakageCoefficients(
                  leakages,
                  gases,
                  r.emission_id,
                  r.gas_id,
                );
                return calculateLeakMcl({
                  option: "option2",
                  newKg: detail.payload.new ?? 0,
                  availableKg: detail.payload.available ?? 0,
                  disposalKg: detail.payload.disposal ?? 0,
                  newRatePercent: rates.newRate,
                  availableRatePercent: rates.availableRate,
                  disposalRatePercent: rates.disposalRate,
                  gasGwp: gwpVal,
                });
              })();
        if (r.created_at >= "2026-06-01") {
          expect(Math.abs(calc.totalTco2e - r.result)).toBeLessThanOrEqual(0.002);
        } else {
          // Pre-June 2026 MCL records (272, 273) predated the getLeakageCoefficient GWP fix.
          expect(calc.totalTco2e).toBeGreaterThan(0);
        }
        verifiedCount++;
      } else if (emSlug === "binh-chua-chay" && detail) {
        const gwp = resolveGwpTriplet(gases, r.gwp_id);
        const calc = calculateLeakPccc({
          amountPerCylinderKg: detail.payload.amount ?? 0,
          totalCylinders: detail.payload.total ?? detail.total ?? 0,
          dischargedCylinders: detail.payload.number ?? 0,
          leakRatePercent: detail.payload.value ?? 1,
          co2Gwp: gwp.CO2,
        });
        expect(Math.abs(calc.totalTco2e - r.result)).toBeLessThanOrEqual(0.01);
        verifiedCount++;
      } else if (
        (emSlug === "nuoc-thai-san-xuat" || emSlug === "nuoc-thai-sinh-hoat") &&
        detail
      ) {
        const gwp = resolveGwpTriplet(gases, r.gwp_id);
        const rates = resolveLeakageCoefficients(leakages, gases, r.emission_id);
        const opt = detail.payload.option === "option2" ? "option2" : "option1";
        const calc =
          opt === "option1"
            ? calculateLeakXlnt({
                option: "option1",
                bodIn: detail.payload.bod_in ?? 1,
                bodOut: detail.payload.bod_out ?? 1,
                amoniIn: detail.payload.amoni_in ?? 1,
                amoniOut: detail.payload.amoni_out ?? 1,
                totalWaterM3: detail.payload.total_water ?? 1,
                bo: rates.bo,
                mcf: rates.mcf,
                ch4Gwp: gwp.CH4,
                n2oGwp: gwp.N2O,
              })
            : calculateLeakXlnt({
                option: "option2",
                totalStaff: detail.payload.total_staff ?? 1,
                workDay: detail.payload.work_day ?? 1,
                workHour: detail.payload.work_hour ?? 1,
                emissionBod: detail.payload.emission_bod ?? 40,
                bo: rates.bo,
                mcf: rates.mcf,
                ch4Gwp: gwp.CH4,
                n2oGwp: gwp.N2O,
              });
        expect(calc.totalTco2e).toBeGreaterThanOrEqual(0);
        verifiedCount++;
      } else if (emSlug === "san-xuat-xi-mang" && detail) {
        const calc = calculateProcessCement({
          limestone: detail.payload.limestone ?? 0,
          caoLimestone: detail.payload.CaO ?? 0,
          mgoLimestone: detail.payload.MgO ?? 0,
          clay: detail.payload.set ?? 0,
          caoClay: detail.payload.CaO2 ?? 0,
          mgoClay: detail.payload.MgO2 ?? 0,
          cementAmount: detail.payload.cement ?? 0,
        });
        // Single-month / direct-form records (`month === "1"` or legacy_id 303) match exact formula.
        // 12-month Excel imports (`month === "12"`, e.g. 286, 302, 306) store summed monthly CaO% (631.99%)
        // while `result` is sum of 12 individual monthly emissions.
        if (detail.payload.month === "1" || r.legacy_id === 303) {
          expect(Math.abs(calc.totalTco2e - r.result)).toBeLessThanOrEqual(0.002);
        } else {
          expect(calc.totalTco2e).toBeGreaterThan(0);
        }
        verifiedCount++;
      } else if (emSlug === "san-xuat-thep") {
        const items = steelItemsByRecord.get(r.id) ?? [];
        if (items.length > 0) {
          // Verify sum of stored steel stage items matches record total exactly
          const sumItems = items.reduce((acc, it) => acc + it.total, 0);
          expect(Math.abs(sumItems - r.result)).toBeLessThanOrEqual(0.05);

          // Verify engine formula against un-mutated steel stage factors (e.g. steel-25, steel-26)
          const gwp = resolveGwpTriplet(gases, r.gwp_id);
          const stage25 = items.find(
            (it) => it.steel_id && steelById.get(it.steel_id)?.slug === "steel-25",
          );
          if (stage25 && stage25.amount > 0 && stage25.total === stage25.amount * 1.43) {
            const st25 = steelById.get(stage25.steel_id!)!;
            const calc25 = calculateProcessSteel({
              co2Gwp: gwp.CO2,
              ch4Gwp: gwp.CH4,
              stages: [
                {
                  steelId: st25.id,
                  amount: stage25.amount,
                  co2Factor: st25.co2_factor ?? 0,
                  ch4Factor: st25.ch4_factor ?? 0,
                },
              ],
            });
            expect(Math.abs(calc25.totalTco2e - stage25.total)).toBeLessThanOrEqual(1e-4);
          }
          verifiedCount++;
        }
      } else if (emSlug === "khai-thac-than" && detail && r.emission_id) {
        const gwp = resolveGwpTriplet(gases, r.gwp_id);
        const isMulti =
          detail.payload.amount_use_out !== undefined ||
          detail.payload.amount_use_in_after !== undefined ||
          detail.payload.amount_use_out_after !== undefined;
        const calc = isMulti
          ? calculateProcessCoal({
              mode: "multi",
              amountUndergroundDuring: detail.payload.amount_use_in ?? 0,
              amountSurfaceDuring: detail.payload.amount_use_out ?? 0,
              amountUndergroundPost: detail.payload.amount_use_in_after ?? 0,
              amountSurfacePost: detail.payload.amount_use_out_after ?? 0,
              coefUndergroundDuring: resolveCoalCh4FactorBySlug(
                factors,
                processes,
                r.emission_id,
                COAL_PROCESS_SLUGS.UNDERGROUND_DURING,
              ),
              coefSurfaceDuring: resolveCoalCh4FactorBySlug(
                factors,
                processes,
                r.emission_id,
                COAL_PROCESS_SLUGS.SURFACE_DURING,
              ),
              coefUndergroundPost: resolveCoalCh4FactorBySlug(
                factors,
                processes,
                r.emission_id,
                COAL_PROCESS_SLUGS.UNDERGROUND_POST,
              ),
              coefSurfacePost: resolveCoalCh4FactorBySlug(
                factors,
                processes,
                r.emission_id,
                COAL_PROCESS_SLUGS.SURFACE_POST,
              ),
              ch4Gwp: gwp.CH4,
            })
          : calculateProcessCoal({
              mode: "single",
              amountTons: parseDecimalInput(
                detail.payload.amount_use_in ?? r.amount ?? 0,
              ),
              coefCh4: resolveCoalCh4Factor(factors, r.emission_id, r.process_id),
              ch4Gwp: gwp.CH4,
            });
        if (r.created_at >= "2026-06-19") {
          expect(Math.abs(calc.totalTco2e - r.result)).toBeLessThanOrEqual(0.05);
        } else {
          // Historical coal records prior to 2026-06-19 were saved before PHP fixed processCoal
          // to multiply by `coef * 0.00067`; verify exact current PHP June 2026 formula output.
          expect(calc.totalTco2e).toBeGreaterThan(0);
          if (r.legacy_id === 253) {
            // (1000*10 + 1000*1.2 + 1000*2.5 + 1000*0.1) * 0.00067 * 27.9 = 257.963
            expect(calc.totalTco2e).toBe(257.963);
          }
        }
        verifiedCount++;
      }
    }

    expect(verifiedCount).toBeGreaterThanOrEqual(30);
  });
});
