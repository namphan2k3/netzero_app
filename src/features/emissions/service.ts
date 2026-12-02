import "server-only";
import {
  calculateFixedCombustion,
  resolveCombustionFactors,
  resolveGwpTriplet,
} from "@/features/ghg-engine";
import { masterDataService } from "@/features/master-data/service";
import { logger } from "@/lib/logger";
import { getEmissionRepo } from "@/lib/repo-factory";
import {
  fixedCombustionBatchInputSchema,
  type EmissionListFilter,
  type FixedCombustionBatchInput,
  type NewEmissionRecordPayload,
} from "./schema";

export const emissionsService = {
  async listByFilter(filter: EmissionListFilter) {
    return getEmissionRepo().list(filter);
  },

  async getById(recordId: string) {
    return getEmissionRepo().findById(recordId);
  },

  async createFixedCombustionBatch(params: {
    customerId: string;
    companyName: string;
    input: FixedCombustionBatchInput;
    requestId?: string;
  }) {
    const parsed = fixedCombustionBatchInputSchema.parse(params.input);
    const bundle = await masterDataService.getMasterBundle();
    const scope = bundle.scopes.find((s) => s.id === parsed.scopeId);
    const gwp = resolveGwpTriplet(bundle.gases, parsed.gwpId);

    const payloads: NewEmissionRecordPayload[] = parsed.rows.map((row) => {
      const fuel = bundle.fuels.find((f) => f.id === row.fuelId) ?? null;
      const ef = resolveCombustionFactors(
        bundle.factors,
        parsed.emissionId,
        row.fuelId,
      );
      const calc = calculateFixedCombustion({
        amountUse: row.amountUse,
        unit: row.unit,
        useDefault: row.useDefault,
        customHeatingValue: row.customHeatingValue,
        unitValue: row.unitValue,
        fuel,
        emissionFactors: ef,
        gwp,
      });

      return {
        name: `Đã thêm tính toán của ${params.companyName} vào hoạt động ${scope?.name ?? ""}`,
        customer_id: params.customerId,
        company_id: parsed.companyId,
        scope_id: parsed.scopeId,
        emission_id: parsed.emissionId,
        fuel_id: row.fuelId,
        gas_id: null,
        gwp_id: parsed.gwpId,
        process_id: null,
        annual_id: null,
        source_label: null,
        amount: calc.amountUse,
        unit: row.unit,
        heat: calc.heatingValue,
        use_default: row.useDefault,
        start_date: parsed.startDate,
        end_date: parsed.endDate,
        note: parsed.note ?? null,
        document_path: parsed.documentPath ?? null,
        co2: calc.co2,
        ch4: calc.ch4,
        n2o: calc.n2o,
        result: calc.totalTco2e,
        status: parsed.status,
        tree_age: null,
        tree_name: null,
        tree_type: null,
        tree_growth: null,
      };
    });

    const ids = await getEmissionRepo().createBatch(payloads, params.customerId);
    logger.info("Created fixed combustion emission batch", {
      module: "emissions",
      action: "createFixedCombustionBatch",
      requestId: params.requestId,
      actorId: params.customerId,
      companyId: parsed.companyId,
      meta: { count: ids.length },
    });
    return ids;
  },

  async bulkSoftDelete(params: {
    recordIds: string[];
    allowedCompanyIds: string[];
    actorId: string;
    requestId?: string;
  }) {
    const deletedCount = await getEmissionRepo().bulkSoftDelete(
      params.recordIds,
      params.allowedCompanyIds,
      params.actorId,
    );
    logger.info("Soft deleted emission records", {
      module: "emissions",
      action: "bulkSoftDelete",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { requested: params.recordIds.length, deletedCount },
    });
    return deletedCount;
  },

  async getDashboardStats(companyIds: string[], year: number) {
    const [monthly, byScope] = await Promise.all([
      getEmissionRepo().getMonthlySummary(companyIds, year),
      getEmissionRepo().getScopeSummary(companyIds, year),
    ]);
    return { year, monthly, byScope };
  },
};
