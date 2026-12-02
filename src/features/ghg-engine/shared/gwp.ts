/**
 * Pure reference lookup helpers mirroring ScopeOneController & ScopeTwoController.
 * Zero DB calls — operates strictly on in-memory master tables passed in by callers.
 */

export interface GasLookupRow {
  id: string;
  parent_id: string | null;
  name: string;
  value: number | null;
}

export interface FactorLookupRow {
  emission_id: string | null;
  fuel_id: string | null;
  process_id: string | null;
  name: string;
  value: number | null;
  status?: number;
}

export interface LeakageLookupRow {
  emission_id: string | null;
  gas_id: string | null;
  new_rate: number | null;
  available_rate: number | null;
  disposal_rate: number | null;
  bo: number | null;
  mcf: number | null;
}

export interface ProcessLookupRow {
  id: string;
  slug: string;
}

export interface GwpTriplet {
  CO2: number;
  CH4: number;
  N2O: number;
}

/**
 * Mirror `getEmissionNumber($gwpId)` (ScopeOne L4394, ScopeTwo L1101).
 */
export function resolveGwpTriplet(
  gases: readonly GasLookupRow[],
  gwpId: string | null | undefined,
): GwpTriplet {
  const result: GwpTriplet = { CO2: 1, CH4: 1, N2O: 1 };
  if (!gwpId) return result;

  for (const g of gases) {
    if (g.parent_id !== gwpId || g.value === null) continue;
    if (g.name === "CO2") result.CO2 = g.value;
    else if (g.name === "CH4") result.CH4 = g.value;
    else if (g.name === "N2O") result.N2O = g.value;
  }
  return result;
}

/**
 * Mirror `getEmissionByFactor($emissionId, $fuelId)` (ScopeOne L4418–4440).
 */
export function resolveCombustionFactors(
  factors: readonly FactorLookupRow[],
  emissionId: string,
  fuelId: string,
  onlyActive = false,
): GwpTriplet {
  const result: GwpTriplet = { CO2: 1, CH4: 1, N2O: 1 };
  for (const f of factors) {
    if (f.emission_id !== emissionId || f.fuel_id !== fuelId) continue;
    if (onlyActive && f.status !== undefined && f.status !== 1) continue;
    if (f.value === null) continue;
    if (f.name === "CO2") result.CO2 = f.value;
    else if (f.name === "CH4") result.CH4 = f.value;
    else if (f.name === "N2O") result.N2O = f.value;
  }
  return result;
}

/**
 * Mirror `getLeakageCoefficient($gwpId, $gasId)` (ScopeOne L1879–1894).
 */
export function resolveGasGwpValue(
  gases: readonly GasLookupRow[],
  gwpId: string | null | undefined,
  gasId: string | null | undefined,
): number {
  if (!gwpId || !gasId) return 1;
  let gas = gases.find((g) => g.parent_id === gwpId && g.id === gasId);
  if (!gas) {
    const original = gases.find((g) => g.id === gasId);
    if (original) {
      gas = gases.find((g) => g.parent_id === gwpId && g.name === original.name);
    }
  }
  return gas?.value ?? 1;
}

export interface LeakageCoefficients {
  newRate: number;
  availableRate: number;
  disposalRate: number;
  bo: number;
  mcf: number;
}

/**
 * Mirror `getListLeakageCoefficient($emissionId, $gasId)` (ScopeOne L1896–1938).
 */
export function resolveLeakageCoefficients(
  leakages: readonly LeakageLookupRow[],
  gases: readonly GasLookupRow[],
  emissionId: string | null | undefined,
  gasId?: string | null,
): LeakageCoefficients {
  let match: LeakageLookupRow | undefined;

  if (emissionId && gasId) {
    const targetGas = gases.find((g) => g.id === gasId);
    if (targetGas) {
      const sameNameGasIds = new Set(
        gases.filter((g) => g.name === targetGas.name).map((g) => g.id),
      );
      match = leakages.find(
        (l) => l.emission_id === emissionId && l.gas_id !== null && sameNameGasIds.has(l.gas_id),
      );
    }
  }

  if (!match && emissionId) {
    match = leakages.find((l) => l.emission_id === emissionId && l.gas_id === null);
  }
  if (!match && emissionId) {
    match = leakages.find((l) => l.emission_id === emissionId);
  }

  if (!match) {
    return { newRate: 1, availableRate: 1, disposalRate: 1, bo: 1, mcf: 1 };
  }

  return {
    newRate: match.new_rate ?? 0,
    availableRate: match.available_rate ?? 0,
    disposalRate: match.disposal_rate ?? 0,
    bo: match.bo ?? 0,
    mcf: match.mcf ?? 0,
  };
}

/**
 * Mirror `getProcessCoalCoefficient` & `getProcessCoalCoefficientBySlug` (ScopeOne L4110–4131).
 */
export function resolveCoalCh4Factor(
  factors: readonly FactorLookupRow[],
  emissionId: string,
  processId: string | null | undefined,
): number {
  if (!processId) return 1;
  const factor = factors.find(
    (f) => f.emission_id === emissionId && f.process_id === processId,
  );
  if (factor && factor.name === "CH4" && factor.value !== null) {
    return factor.value;
  }
  return 1;
}

export function resolveCoalCh4FactorBySlug(
  factors: readonly FactorLookupRow[],
  processes: readonly ProcessLookupRow[],
  emissionId: string,
  slug: string,
): number {
  const proc = processes.find((p) => p.slug === slug);
  if (!proc) return 1;
  return resolveCoalCh4Factor(factors, emissionId, proc.id);
}
