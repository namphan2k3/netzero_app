import { round3 } from "@/features/ghg-engine";
import type { MasterDataBundle } from "@/features/master-data/schema";
import type { EmissionRecordEntity } from "./schema";

export interface ResultActivityRow {
  emissionId: string;
  activityName: string;
  scopeSlug: string;
  totalTco2e: number;
  percentage: number;
}

export interface ResultScopeGroup {
  parentScopeId: string;
  parentScopeName: string;
  parentScopeSlug: string;
  subtotalTco2e: number;
  items: ResultActivityRow[];
}

export interface ResultsSummaryBundle {
  year: number | null;
  companyId: string | null;
  scopeId: string | null;
  availableYears: number[];
  totalEmissions: number;
  greenAbsorption: number;
  groups: ResultScopeGroup[];
  filterScopes: Array<{ id: string; name: string; slug: string }>;
}

const MAIN_SCOPE_SLUGS = ["pham-vi-1", "pham-vi-2", "pham-vi-3"] as const;

export function aggregateResultsSummary(params: {
  allConfirmedRecords: EmissionRecordEntity[];
  bundle: MasterDataBundle;
  year: number | null;
  companyId: string | null;
  scopeId: string | null;
}): ResultsSummaryBundle {
  const { allConfirmedRecords, bundle, year, companyId, scopeId } = params;
  const scopeById = new Map(bundle.scopes.map((s) => [s.id, s]));
  const emissionById = new Map(bundle.emissions.map((e) => [e.id, e]));

  const mainScopes = bundle.scopes
    .filter((s) =>
      (MAIN_SCOPE_SLUGS as readonly string[]).includes(s.slug),
    )
    .sort((a, b) => a.sort - b.sort);
  const mainScopeIds = new Set(mainScopes.map((s) => s.id));
  const childScopes = bundle.scopes
    .filter((s) => s.parent_id !== null && mainScopeIds.has(s.parent_id))
    .sort((a, b) => a.sort - b.sort);
  const childScopeIdSet = new Set(childScopes.map((s) => s.id));
  const greenScope = bundle.scopes.find((s) => s.slug === "hap-thu-tu-cay-xanh");

  const yearSet = new Set<number>();
  for (const r of allConfirmedRecords) {
    if (!r.end_date) continue;
    const y = Number(r.end_date.slice(0, 4));
    if (Number.isFinite(y) && y >= 2015 && y <= 2100) yearSet.add(y);
  }
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  const filtered = allConfirmedRecords.filter((r) => {
    if (companyId && r.company_id !== companyId) return false;
    if (year && (!r.end_date || !r.end_date.startsWith(String(year)))) {
      return false;
    }
    return true;
  });

  // Group confirmed Scope 1/2/3 records by (parentScopeId, emissionId)
  const bucketMap = new Map<
    string,
    { parentScopeId: string; emissionId: string; scopeSlug: string; total: number }
  >();

  let greenAbsorption = 0;

  for (const r of filtered) {
    if (greenScope && r.scope_id === greenScope.id) {
      greenAbsorption += r.result;
      continue;
    }
    if (!r.scope_id || !childScopeIdSet.has(r.scope_id)) continue;
    if (scopeId && r.scope_id !== scopeId) continue;

    const childScope = scopeById.get(r.scope_id);
    if (!childScope?.parent_id) continue;
    const emissionKey = r.emission_id ?? `scope:${childScope.id}`;
    const key = `${childScope.parent_id}::${emissionKey}`;
    const prev = bucketMap.get(key);
    if (prev) {
      prev.total += r.result;
    } else {
      bucketMap.set(key, {
        parentScopeId: childScope.parent_id,
        emissionId: emissionKey,
        scopeSlug: childScope.slug,
        total: r.result,
      });
    }
  }

  let totalEmissions = 0;
  for (const b of bucketMap.values()) {
    totalEmissions += b.total;
  }
  totalEmissions = round3(totalEmissions);
  greenAbsorption = round3(greenAbsorption);

  const groups: ResultScopeGroup[] = [];
  for (const parent of mainScopes) {
    const items: ResultActivityRow[] = [];
    let subtotal = 0;
    for (const b of bucketMap.values()) {
      if (b.parentScopeId !== parent.id) continue;
      const emission = emissionById.get(b.emissionId);
      const childScope = bundle.scopes.find((s) => s.slug === b.scopeSlug);
      const val = round3(b.total);
      subtotal += val;
      items.push({
        emissionId: b.emissionId,
        activityName: emission?.name ?? childScope?.name ?? "Nguồn phát thải",
        scopeSlug: b.scopeSlug,
        totalTco2e: val,
        percentage:
          totalEmissions > 0 ? round3((val / totalEmissions) * 100) : 0,
      });
    }
    if (items.length > 0) {
      const scopeOrder = new Map(childScopes.map((s, idx) => [s.slug, idx]));
      items.sort((a, b) => {
        const sa = scopeOrder.get(a.scopeSlug) ?? 999;
        const sb = scopeOrder.get(b.scopeSlug) ?? 999;
        if (sa !== sb) return sa - sb;
        const ea = emissionById.get(a.emissionId);
        const eb = emissionById.get(b.emissionId);
        return (
          (ea?.sort ?? 999) - (eb?.sort ?? 999) ||
          (ea?.legacy_id ?? 999999) - (eb?.legacy_id ?? 999999)
        );
      });
      groups.push({
        parentScopeId: parent.id,
        parentScopeName: parent.name,
        parentScopeSlug: parent.slug,
        subtotalTco2e: round3(subtotal),
        items,
      });
    }
  }

  return {
    year,
    companyId,
    scopeId,
    availableYears,
    totalEmissions,
    greenAbsorption,
    groups,
    filterScopes: childScopes.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
    })),
  };
}
