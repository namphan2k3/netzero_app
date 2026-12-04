import "server-only";
import { adminUsersService } from "@/features/admin-users/service";
import { articlesService } from "@/features/articles/service";
import { customersService } from "@/features/customers/service";
import { masterDataService } from "@/features/master-data/service";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { getSupabaseClient } from "@/lib/supabase";
import {
  CATALOG_CONFIGS,
  type AdminCatalogResource,
  type CatalogOptionSource,
} from "./registry";
import { parseCatalogPayload } from "./validation";

export interface CatalogSelectOption {
  value: string;
  label: string;
}

export type CatalogOptionsMap = Record<
  CatalogOptionSource,
  CatalogSelectOption[]
>;

function buildOptionsMap(
  bundle: Awaited<ReturnType<typeof masterDataService.getMasterBundle>>,
): CatalogOptionsMap {
  const emissionNameById = new Map(bundle.emissions.map((e) => [e.id, e.name]));
  const emissionNameCounts = new Map<string, number>();
  for (const e of bundle.emissions) {
    emissionNameCounts.set(e.name, (emissionNameCounts.get(e.name) ?? 0) + 1);
  }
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
    fuels: bundle.fuels
      .slice()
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
    processes: bundle.processes
      .slice()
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
  };
}

function selectBundleRows(
  resource: AdminCatalogResource,
  bundle: Awaited<ReturnType<typeof masterDataService.getMasterBundle>>,
): Array<Record<string, unknown>> {
  switch (resource) {
    case "fueles":
      return bundle.fuels as unknown as Array<Record<string, unknown>>;
    case "gases":
      return bundle.gases as unknown as Array<Record<string, unknown>>;
    case "annuals":
      return bundle.annuals as unknown as Array<Record<string, unknown>>;
    case "emissions":
      return bundle.emissions as unknown as Array<Record<string, unknown>>;
    case "factors":
      return bundle.factors as unknown as Array<Record<string, unknown>>;
    case "leakages":
      return bundle.leakages as unknown as Array<Record<string, unknown>>;
    case "processes":
      return bundle.processes as unknown as Array<Record<string, unknown>>;
    case "steels":
      return bundle.steels as unknown as Array<Record<string, unknown>>;
    case "green_trees":
      return bundle.greenTrees as unknown as Array<Record<string, unknown>>;
    case "scopes":
      return bundle.scopes as unknown as Array<Record<string, unknown>>;
  }
}

export const adminCatalogsService = {
  async listResource(params: {
    resource: AdminCatalogResource;
    legacyScopeId?: number | null;
    filterValue?: string | null;
  }) {
    const cfg = CATALOG_CONFIGS[params.resource];
    const bundle = await masterDataService.getMasterBundle();
    const options = buildOptionsMap(bundle);
    let rows = selectBundleRows(params.resource, bundle);

    // Support legacy `/admin/scopes?id=1|2|3|12` shortcut smoothly
    if (params.resource === "scopes" && params.legacyScopeId) {
      const parent = bundle.scopes.find(
        (s) => s.legacy_id === params.legacyScopeId,
      );
      if (parent) {
        rows = rows.filter(
          (r) => r.parent_id === parent.id || r.id === parent.id,
        );
      }
    } else if (cfg.filterKey && params.filterValue) {
      if (cfg.filterKey.field === "emission_id") {
        const matchingIds = new Set<string>([params.filterValue]);
        let added = true;
        while (added) {
          added = false;
          for (const e of bundle.emissions) {
            if (e.parent_id && matchingIds.has(e.parent_id) && !matchingIds.has(e.id)) {
              matchingIds.add(e.id);
              added = true;
            }
          }
        }
        rows = rows.filter(
          (r) =>
            typeof r.emission_id === "string" && matchingIds.has(r.emission_id),
        );
      } else {
        rows = rows.filter((r) => r[cfg.filterKey!.field] === params.filterValue);
      }
    }

    return {
      resource: params.resource,
      rows,
      options,
    };
  },

  async createResource(params: {
    resource: AdminCatalogResource;
    input: unknown;
    actorId: string;
    requestId?: string;
  }) {
    const cfg = CATALOG_CONFIGS[params.resource];
    const payload = parseCatalogPayload(params.resource, params.input);
    const created = await masterDataService.createCatalogItem(
      cfg.table,
      payload,
      params.actorId,
    );
    logger.info("Admin created catalog item", {
      module: "admin.catalogs",
      action: "create",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { resource: params.resource, table: cfg.table, id: created.id },
    });
    return created;
  },

  async updateResource(params: {
    resource: AdminCatalogResource;
    id: string;
    input: unknown;
    actorId: string;
    requestId?: string;
  }) {
    const cfg = CATALOG_CONFIGS[params.resource];
    const payload = parseCatalogPayload(params.resource, params.input);
    const updated = await masterDataService.updateCatalogItem(
      cfg.table,
      params.id,
      payload,
      params.actorId,
    );
    logger.info("Admin updated catalog item", {
      module: "admin.catalogs",
      action: "update",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { resource: params.resource, table: cfg.table, id: params.id },
    });
    return updated;
  },

  async deleteResource(params: {
    resource: AdminCatalogResource;
    id: string;
    actorId: string;
    requestId?: string;
  }) {
    const cfg = CATALOG_CONFIGS[params.resource];
    const deleted = await masterDataService.deleteCatalogItem(
      cfg.table,
      params.id,
      params.actorId,
    );
    logger.info("Admin deleted catalog item", {
      module: "admin.catalogs",
      action: "delete",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { resource: params.resource, table: cfg.table, id: params.id, deleted },
    });
    return deleted;
  },

  async getAdminDashboardSummary() {
    const [customers, admins, articles, bundle] = await Promise.all([
      customersService.listAll(),
      adminUsersService.listAll(),
      articlesService.listPublished(),
      masterDataService.getMasterBundle(),
    ]);

    const parentCustomers = customers.filter((c) => c.parent_customer_id === null);
    const activeCustomers = parentCustomers.filter((c) => c.status === 1).length;

    let totalCompanies = 0;
    let totalConfirmedRecords = 0;
    let totalEmissionsTco2e = 0;
    let recentAudits: Array<{
      id: string;
      tableName: string;
      action: string;
      createdAt: string;
    }> = [];

    if (env.DATA_SOURCE === "db") {
      const supabase = getSupabaseClient();
      const [compRes, recRes, auditRes] = await Promise.all([
        supabase.from("companies").select("id", { count: "exact", head: true }),
        supabase
          .from("emission_records")
          .select("result")
          .eq("status", 1)
          .is("deleted_at", null),
        supabase
          .from("audit_logs")
          .select("id,table_name,action,created_at")
          .order("created_at", { ascending: false })
          .limit(8),
      ]);
      totalCompanies = compRes.count ?? 0;
      const rows = (recRes.data ?? []) as Array<{ result: number | string }>;
      totalConfirmedRecords = rows.length;
      totalEmissionsTco2e = rows.reduce(
        (acc, r) => acc + (Number(r.result) || 0),
        0,
      );
      recentAudits = ((auditRes.data ?? []) as Array<{
        id: string;
        table_name: string;
        action: string;
        created_at: string;
      }>).map((a) => ({
        id: a.id,
        tableName: a.table_name,
        action: a.action,
        createdAt: a.created_at,
      }));
    } else {
      totalCompanies = parentCustomers.length;
      totalConfirmedRecords = 160;
      totalEmissionsTco2e = 1539807.534;
    }

    return {
      kpis: {
        totalCustomers: parentCustomers.length,
        activeCustomers,
        totalCompanies,
        totalConfirmedRecords,
        totalEmissionsTco2e: Math.round(totalEmissionsTco2e * 100) / 100,
        totalArticles: articles.length,
        totalAdmins: admins.length,
      },
      catalogCounts: {
        fueles: bundle.fuels.length,
        gases: bundle.gases.length,
        annuals: bundle.annuals.length,
        emissions: bundle.emissions.length,
        factors: bundle.factors.length,
        leakages: bundle.leakages.length,
        processes: bundle.processes.length,
        steels: bundle.steels.length,
        green_trees: bundle.greenTrees.length,
        scopes: bundle.scopes.length,
      },
      recentAudits,
    };
  },
};
