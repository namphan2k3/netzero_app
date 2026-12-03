import type {
  EmissionListFilter,
  EmissionRecordEntity,
  EmissionRecordWithDetails,
  MonthlyEmissionPoint,
  NewEmissionRecordPayload,
  ScopeSummaryRow,
} from "./schema";

export interface EmissionRepository {
  list(filter: EmissionListFilter): Promise<EmissionRecordEntity[]>;
  findById(recordId: string): Promise<EmissionRecordWithDetails | null>;
  createBatch(
    records: NewEmissionRecordPayload[],
    actorId?: string | null,
  ): Promise<string[]>;
  updateRecord(
    recordId: string,
    payload: NewEmissionRecordPayload,
    actorId?: string | null,
  ): Promise<boolean>;
  bulkSoftDelete(
    recordIds: string[],
    allowedCompanyIds: string[],
    actorId?: string | null,
  ): Promise<number>;
  getMonthlySummary(
    companyIds: string[],
    year: number,
  ): Promise<MonthlyEmissionPoint[]>;
  getScopeSummary(
    companyIds: string[],
    year: number,
  ): Promise<ScopeSummaryRow[]>;
}
