import "server-only";
import {
  calculateFixedCombustion,
  resolveCombustionFactors,
  resolveGwpTriplet,
  round3,
} from "@/features/ghg-engine";
import { masterDataService } from "@/features/master-data/service";
import { logger } from "@/lib/logger";
import { getEmissionRepo } from "@/lib/repo-factory";
import {
  buildScopePayloads,
  type SupportedScopeSlug,
} from "./builders";
import { aggregateResultsSummary } from "./results";
import {
  fixedCombustionBatchInputSchema,
  type DashboardBundle,
  type EmissionListFilter,
  type FixedCombustionBatchInput,
  type NewEmissionRecordPayload,
  type RecentActivityItem,
  type YearlyCompanyEmissionRow,
} from "./schema";
import { buildScopeWorkspaceData } from "./workspace";

const SCOPE_ROUTE_MAP: Record<string, string> = {
  "nguon-co-dinh": "/pham-vi-1/nguon-co-dinh",
  "nguon-di-dong": "/pham-vi-1/nguon-di-dong",
  "nguon-ro-ri": "/pham-vi-1/nguon-ro-ri",
  "phat-thai-tu-qua-trinh-san-xuat": "/pham-vi-1/qua-trinh-san-xuat",
  "phat-thai-gian-tiep-dien": "/pham-vi-2/phat-thai-gian-tiep-dien",
  "phat-thai-gian-tiep-hoi": "/pham-vi-2/phat-thai-gian-tiep-hoi",
  "hap-thu-tu-cay-xanh": "/hap-thu-tu-cay-xanh",
  "ket-qua-tinh-toan": "/ket-qua-phat-thai",
};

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

  async createScopeRecords(params: {
    scopeSlug: SupportedScopeSlug;
    customerId: string;
    companyName: string;
    input: unknown;
    requestId?: string;
  }) {
    const bundle = await masterDataService.getMasterBundle();
    const scope = bundle.scopes.find((s) => s.slug === params.scopeSlug);
    if (!scope) {
      throw new Error(`Không tìm thấy phạm vi "${params.scopeSlug}".`);
    }

    const payloads = buildScopePayloads(params.scopeSlug, params.input, {
      customerId: params.customerId,
      companyName: params.companyName,
      scopeId: scope.id,
      scopeName: scope.name,
      bundle,
    });

    const ids = await getEmissionRepo().createBatch(payloads, params.customerId);
    logger.info("Created scope emission records", {
      module: "emissions",
      action: "createScopeRecords",
      requestId: params.requestId,
      actorId: params.customerId,
      meta: { scopeSlug: params.scopeSlug, count: ids.length },
    });
    return { ids, count: ids.length };
  },

  async createBatchPayloads(params: {
    payloads: NewEmissionRecordPayload[];
    actorId: string;
    source: string;
    requestId?: string;
  }) {
    const ids = await getEmissionRepo().createBatch(
      params.payloads,
      params.actorId,
    );
    logger.info("Created emission batch payloads", {
      module: "emissions",
      action: "createBatchPayloads",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { source: params.source, count: ids.length },
    });
    return { ids, count: ids.length };
  },

  async updateScopeRecord(params: {
    recordId: string;
    scopeSlug: SupportedScopeSlug;
    customerId: string;
    companyName: string;
    input: unknown;
    requestId?: string;
  }) {
    const bundle = await masterDataService.getMasterBundle();
    const scope = bundle.scopes.find((s) => s.slug === params.scopeSlug);
    if (!scope) {
      throw new Error(`Không tìm thấy phạm vi "${params.scopeSlug}".`);
    }

    const payloads = buildScopePayloads(params.scopeSlug, params.input, {
      customerId: params.customerId,
      companyName: params.companyName,
      scopeId: scope.id,
      scopeName: scope.name,
      bundle,
    });
    const first = payloads[0];
    if (!first) {
      throw new Error("Dữ liệu cập nhật không hợp lệ.");
    }

    const updated = await getEmissionRepo().updateRecord(
      params.recordId,
      first,
      params.customerId,
    );
    logger.info("Updated scope emission record", {
      module: "emissions",
      action: "updateScopeRecord",
      requestId: params.requestId,
      actorId: params.customerId,
      meta: { scopeSlug: params.scopeSlug, recordId: params.recordId, updated },
    });
    return updated;
  },

  async getScopeWorkspace(params: {
    scopeSlug: SupportedScopeSlug;
    companyIds: string[];
    companyNamesById: Record<string, string>;
    year?: number | null;
    companyId?: string | null;
    page?: number;
    pageSize?: number;
  }) {
    const bundle = await masterDataService.getMasterBundle();
    const scope = bundle.scopes.find((s) => s.slug === params.scopeSlug);
    if (!scope) {
      throw new Error(`Không tìm thấy phạm vi "${params.scopeSlug}".`);
    }

    const allScopeRecords = await getEmissionRepo().list({
      companyIds: params.companyIds,
      scopeId: scope.id,
    });

    return buildScopeWorkspaceData({
      scopeSlug: params.scopeSlug,
      allScopeRecords,
      bundle,
      companyNamesById: params.companyNamesById,
      year: params.year ?? null,
      companyId: params.companyId ?? null,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 10,
    });
  },

  async getResultsSummary(params: {
    companyIds: string[];
    year?: number | null;
    companyId?: string | null;
    scopeId?: string | null;
  }) {
    const [allConfirmedRecords, bundle] = await Promise.all([
      getEmissionRepo().list({
        companyIds: params.companyIds,
        status: 1,
      }),
      masterDataService.getMasterBundle(),
    ]);

    return aggregateResultsSummary({
      allConfirmedRecords,
      bundle,
      year: params.year ?? null,
      companyId: params.companyId ?? null,
      scopeId: params.scopeId ?? null,
    });
  },

  async getResultsReportData(params: {
    companyIds: string[];
    year?: number | null;
    companyId?: string | null;
    scopeId?: string | null;
  }) {
    const [allConfirmedRecords, bundle] = await Promise.all([
      getEmissionRepo().list({
        companyIds: params.companyIds,
        status: 1,
      }),
      masterDataService.getMasterBundle(),
    ]);

    const summary = aggregateResultsSummary({
      allConfirmedRecords,
      bundle,
      year: params.year ?? null,
      companyId: params.companyId ?? null,
      scopeId: params.scopeId ?? null,
    });

    const filteredRecords = allConfirmedRecords.filter((r) => {
      if (params.companyId && r.company_id !== params.companyId) return false;
      if (
        params.year &&
        (!r.end_date || !r.end_date.startsWith(String(params.year)))
      ) {
        return false;
      }
      if (params.scopeId && r.scope_id !== params.scopeId) return false;
      return true;
    });

    let minStartDate: string | null = null;
    let maxEndDate: string | null = null;
    for (const r of filteredRecords) {
      if (r.start_date && (!minStartDate || r.start_date < minStartDate)) {
        minStartDate = r.start_date;
      }
      if (r.end_date && (!maxEndDate || r.end_date > maxEndDate)) {
        maxEndDate = r.end_date;
      }
    }

    return {
      summary,
      records: filteredRecords,
      bundle,
      minStartDate,
      maxEndDate,
    };
  },

  async getDashboardStats(companyIds: string[], year: number) {
    const [monthly, byScope] = await Promise.all([
      getEmissionRepo().getMonthlySummary(companyIds, year),
      getEmissionRepo().getScopeSummary(companyIds, year),
    ]);
    return { year, monthly, byScope };
  },

  async getDashboardBundle(params: {
    companyIds: string[];
    companyNamesById: Record<string, string>;
    year: number;
    chartCompanyId?: string;
    activityCompanyId?: string;
    activityPage?: number;
    activityPageSize?: number;
  }): Promise<DashboardBundle> {
    const currentYear = new Date().getFullYear();
    const pageSize = Math.min(Math.max(params.activityPageSize ?? 5, 1), 20);
    const requestedPage = Math.max(params.activityPage ?? 1, 1);

    const chartCompanyIds =
      params.chartCompanyId && params.companyIds.includes(params.chartCompanyId)
        ? [params.chartCompanyId]
        : params.companyIds;

    const [monthlySeries, byScope, allConfirmedRecords, allActivityRecords, masterBundle] =
      await Promise.all([
        getEmissionRepo().getMonthlySummary(chartCompanyIds, params.year),
        getEmissionRepo().getScopeSummary(params.companyIds, params.year),
        getEmissionRepo().list({ companyIds: params.companyIds, status: 1 }),
        getEmissionRepo().list({ companyIds: params.companyIds }),
        masterDataService.getMasterBundle(),
      ]);

    const scopeById = new Map(masterBundle.scopes.map((s) => [s.id, s]));

    const scope1Row = byScope.find((s) => s.parentScopeSlug === "pham-vi-1");
    const scope2Row = byScope.find((s) => s.parentScopeSlug === "pham-vi-2");
    const scope3Row = byScope.find((s) => s.parentScopeSlug === "pham-vi-3");

    const scope1 = round3(scope1Row?.currentYearTotal ?? 0);
    const scope2 = round3(scope2Row?.currentYearTotal ?? 0);
    const scope3 = round3(scope3Row?.currentYearTotal ?? 0);
    const prevScope1 = round3(scope1Row?.previousYearTotal ?? 0);
    const prevScope2 = round3(scope2Row?.previousYearTotal ?? 0);
    const prevScope3 = round3(scope3Row?.previousYearTotal ?? 0);

    const yearSet = new Set<number>();
    const yearlyMap = new Map<number, Record<string, number>>();

    for (const r of allConfirmedRecords) {
      if (!r.end_date || !r.company_id) continue;
      const y = Number(r.end_date.slice(0, 4));
      if (!Number.isFinite(y) || y < 2015 || y > 2100) continue;
      yearSet.add(y);

      const bucket = yearlyMap.get(y) ?? {};
      bucket[r.company_id] = round3((bucket[r.company_id] ?? 0) + r.result);
      yearlyMap.set(y, bucket);
    }

    if (yearSet.size === 0) {
      yearSet.add(params.year || currentYear);
    }
    const availableYears = Array.from(yearSet).sort((a, b) => b - a);

    const chartYears = Array.from(yearlyMap.keys()).sort((a, b) => a - b);
    const yearlyByCompany: YearlyCompanyEmissionRow[] = (
      chartYears.length > 0 ? chartYears : [params.year - 1, params.year]
    ).map((y) => {
      const existing = yearlyMap.get(y) ?? {};
      const totalsByCompany: Record<string, number> = {};
      for (const cid of params.companyIds) {
        totalsByCompany[cid] = round3(existing[cid] ?? 0);
      }
      return { year: y, totalsByCompany };
    });

    // 1:1 HomeController::getHistoriesByCompany — includes all company records (completed & draft) newest first
    const filteredActivities = params.activityCompanyId
      ? allActivityRecords.filter((r) => r.company_id === params.activityCompanyId)
      : allActivityRecords;

    const total = filteredActivities.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(requestedPage, totalPages);
    const startIdx = (safePage - 1) * pageSize;

    const items: RecentActivityItem[] = filteredActivities
      .slice(startIdx, startIdx + pageSize)
      .map((r) => {
        const scope = r.scope_id ? scopeById.get(r.scope_id) : undefined;
        const companyName =
          (r.company_id ? params.companyNamesById[r.company_id] : undefined) ??
          "Cơ sở";
        const scopeName = scope?.name ?? "Kiểm kê KNK";
        const scopeHref =
          (scope?.slug ? SCOPE_ROUTE_MAP[scope.slug] : undefined) ??
          "/ket-qua-phat-thai";

        return {
          id: r.id,
          title:
            r.name ??
            `Đã cập nhật dữ liệu của ${companyName} vào ${scopeName}`,
          companyId: r.company_id ?? "",
          companyName,
          scopeName,
          scopeHref,
          result: round3(r.result),
          endDate: r.end_date,
          createdAt: r.created_at,
        };
      });

    return {
      year: params.year,
      availableYears,
      kpi: {
        total: round3(scope1 + scope2 + scope3),
        prevTotal: round3(prevScope1 + prevScope2 + prevScope3),
        scope1,
        prevScope1,
        scope2,
        prevScope2,
        scope3,
        prevScope3,
      },
      monthlySeries,
      yearlyByCompany,
      activities: {
        items,
        page: safePage,
        pageSize,
        total,
        totalPages,
      },
    };
  },
};
