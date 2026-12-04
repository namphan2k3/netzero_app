import type { MasterDataBundle } from "@/features/master-data/schema";
import type { CatalogOptionSource } from "./registry";

export interface CatalogSelectOption {
  value: string;
  label: string;
}

export type CatalogOptionsMap = Record<
  CatalogOptionSource,
  CatalogSelectOption[]
>;

export interface ActiveEmissionContext {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  parentSlug: string | null;
  isXlnt: boolean;
  isMcl: boolean;
  isProcess: boolean;
  isSteelProcess: boolean;
}

export function buildCatalogOptionsMap(
  bundle: MasterDataBundle,
): CatalogOptionsMap {
  const emissionNameById = new Map(bundle.emissions.map((e) => [e.id, e.name]));
  const emissionNameCounts = new Map<string, number>();
  for (const e of bundle.emissions) {
    emissionNameCounts.set(e.name, (emissionNameCounts.get(e.name) ?? 0) + 1);
  }
  const uniqueGasNames = Array.from(
    new Set(
      bundle.gases
        .filter((g) => g.parent_id !== null)
        .map((g) => g.name.trim())
        .filter(Boolean),
    ),
  );

  return {
    emissions: bundle.emissions
      .slice()
      .sort((a, b) => a.sort - b.sort)
      .map((e) => {
        const parentName = e.parent_id ? emissionNameById.get(e.parent_id) : null;
        const label =
          (emissionNameCounts.get(e.name) ?? 0) > 1 && parentName
            ? `${e.name} (${parentName})`
            : e.name;
        return { value: e.id, label };
      }),
    parentEmissions: bundle.emissions
      .filter((e) => e.parent_id === null)
      .sort((a, b) => a.sort - b.sort)
      .map((e) => ({ value: e.id, label: e.name })),
    emissionsByLegacyId: bundle.emissions
      .filter((e) => e.legacy_id !== null)
      .sort((a, b) => a.sort - b.sort)
      .map((e) => ({ value: String(e.legacy_id), label: e.name })),
    fuels: bundle.fuels
      .slice()
      .sort((a, b) => a.sort - b.sort)
      .map((f) => ({ value: f.id, label: f.name })),
    activeFuels: bundle.fuels
      .filter((f) => f.status === 1)
      .sort((a, b) => a.sort - b.sort)
      .map((f) => ({ value: f.id, label: f.name })),
    gases: bundle.gases
      .slice()
      .sort((a, b) => a.sort - b.sort)
      .map((g) => ({ value: g.id, label: g.name })),
    parentGases: bundle.gases
      .filter((g) => g.parent_id === null)
      .sort((a, b) => a.sort - b.sort)
      .map((g) => ({ value: g.id, label: g.name })),
    gasNames: uniqueGasNames.map((n) => ({ value: n, label: n })),
    processes: bundle.processes
      .slice()
      .sort((a, b) => a.sort - b.sort)
      .map((p) => ({ value: p.id, label: p.name })),
    steelProcesses: bundle.processes
      .filter((p) => p.process_type === 0)
      .sort((a, b) => a.sort - b.sort)
      .map((p) => ({ value: p.id, label: p.name })),
    otherProcesses: bundle.processes
      .filter((p) => p.process_type !== 0)
      .sort((a, b) => a.sort - b.sort)
      .map((p) => ({ value: p.id, label: p.name })),
    parentSteels: bundle.steels
      .filter((s) => s.parent_id === null)
      .sort((a, b) => a.sort - b.sort)
      .map((s) => ({ value: s.id, label: s.name })),
    parentScopes: bundle.scopes
      .filter((s) => s.parent_id === null)
      .sort((a, b) => a.sort - b.sort)
      .map((s) => ({ value: s.id, label: s.name })),
    fuelUnits: [
      { value: "Nghìn tấn", label: "Nghìn tấn" },
      { value: "Triệu lít", label: "Triệu lít" },
    ],
  };
}

export function resolveEmissionContext(
  bundle: MasterDataBundle,
  emissionId: string | null | undefined,
): ActiveEmissionContext | null {
  if (!emissionId) return null;
  const em = bundle.emissions.find((e) => e.id === emissionId);
  if (!em) return null;
  const parent = em.parent_id
    ? bundle.emissions.find((e) => e.id === em.parent_id) ?? null
    : null;
  const grandParent = parent?.parent_id
    ? bundle.emissions.find((e) => e.id === parent.parent_id) ?? null
    : null;

  return {
    id: em.id,
    name: em.name,
    slug: em.slug,
    parentId: em.parent_id,
    parentSlug: parent?.slug ?? null,
    isXlnt:
      em.slug === "xu-ly-nuoc-thai" ||
      parent?.slug === "xu-ly-nuoc-thai" ||
      grandParent?.slug === "xu-ly-nuoc-thai",
    isMcl: em.slug === "moi-chat-lanh",
    isProcess:
      parent?.slug === "phat-thai-tu-qua-trinh-san-xuat" ||
      em.slug === "phat-thai-tu-qua-trinh-san-xuat",
    isSteelProcess: em.slug === "san-xuat-thep",
  };
}
