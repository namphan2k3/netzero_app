import type {
  AnnualEntity,
  EmissionEntity,
  FactorEntity,
  FuelEntity,
  GasEntity,
  GreenTreeEntity,
  LeakageEntity,
  MasterDataBundle,
  ProcessEntity,
  ScopeEntity,
  SteelEntity,
} from "./schema";

export type MasterDataTableKey =
  | "scopes"
  | "emissions"
  | "gases"
  | "fuels"
  | "processes"
  | "factors"
  | "leakages"
  | "steels"
  | "green_trees"
  | "annuals";

export interface MasterDataRepository {
  getAllScopes(): Promise<ScopeEntity[]>;
  getAllEmissions(): Promise<EmissionEntity[]>;
  getAllGases(): Promise<GasEntity[]>;
  getAllFuels(): Promise<FuelEntity[]>;
  getAllProcesses(): Promise<ProcessEntity[]>;
  getAllFactors(): Promise<FactorEntity[]>;
  getAllLeakages(): Promise<LeakageEntity[]>;
  getAllSteels(): Promise<SteelEntity[]>;
  getAllGreenTrees(): Promise<GreenTreeEntity[]>;
  getAllAnnuals(): Promise<AnnualEntity[]>;
  getBundle(): Promise<MasterDataBundle>;
  createItem(
    table: MasterDataTableKey,
    payload: Record<string, unknown>,
    actorId?: string | null,
  ): Promise<Record<string, unknown>>;
  updateItem(
    table: MasterDataTableKey,
    id: string,
    payload: Record<string, unknown>,
    actorId?: string | null,
  ): Promise<Record<string, unknown> | null>;
  deleteItem(
    table: MasterDataTableKey,
    id: string,
    actorId?: string | null,
  ): Promise<boolean>;
}
