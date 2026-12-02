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
}
