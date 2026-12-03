import "server-only";
import { getMasterDataRepo } from "@/lib/repo-factory";
import type { MasterDataTableKey } from "./repository";
import type {
  FuelEntity,
  GasEntity,
  MasterDataBundle,
  ScopeTreeNode,
} from "./schema";

export const masterDataService = {
  async getMasterBundle(): Promise<MasterDataBundle> {
    return getMasterDataRepo().getBundle();
  },

  async getActiveScopeTree(): Promise<ScopeTreeNode[]> {
    const scopes = await getMasterDataRepo().getAllScopes();
    const active = scopes
      .filter((s) => s.status === 1)
      .sort((a, b) => a.sort - b.sort);
    const parents = active.filter((s) => s.parent_id === null);
    return parents.map((parent) => ({
      ...parent,
      children: active.filter((c) => c.parent_id === parent.id),
    }));
  },

  async getActiveGwpEditions(): Promise<GasEntity[]> {
    const gases = await getMasterDataRepo().getAllGases();
    return gases
      .filter((g) => g.status === 1 && g.parent_id === null)
      .sort((a, b) => a.sort - b.sort);
  },

  async getFuelsForEmission(emissionId: string): Promise<FuelEntity[]> {
    const [factors, fuels] = await Promise.all([
      getMasterDataRepo().getAllFactors(),
      getMasterDataRepo().getAllFuels(),
    ]);
    const allowedFuelIds = new Set(
      factors
        .filter((f) => f.emission_id === emissionId && f.status === 1 && f.fuel_id)
        .map((f) => f.fuel_id as string),
    );
    return fuels
      .filter((fuel) => fuel.status === 1 && allowedFuelIds.has(fuel.id))
      .sort((a, b) => a.sort - b.sort);
  },

  async findScopeBySlug(slug: string) {
    const scopes = await getMasterDataRepo().getAllScopes();
    return scopes.find((s) => s.slug === slug && s.status === 1) ?? null;
  },

  async findEmissionBySlug(slug: string) {
    const emissions = await getMasterDataRepo().getAllEmissions();
    return emissions.find((e) => e.slug === slug && e.status === 1) ?? null;
  },

  async createCatalogItem(
    table: MasterDataTableKey,
    payload: Record<string, unknown>,
    actorId?: string | null,
  ) {
    return getMasterDataRepo().createItem(table, payload, actorId);
  },

  async updateCatalogItem(
    table: MasterDataTableKey,
    id: string,
    payload: Record<string, unknown>,
    actorId?: string | null,
  ) {
    return getMasterDataRepo().updateItem(table, id, payload, actorId);
  },

  async deleteCatalogItem(
    table: MasterDataTableKey,
    id: string,
    actorId?: string | null,
  ) {
    return getMasterDataRepo().deleteItem(table, id, actorId);
  },
};
