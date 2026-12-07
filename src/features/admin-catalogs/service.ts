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
} from "./registry";
import {
  buildCatalogOptionsMap,
  resolveEmissionContext,
  type ActiveEmissionContext,
  type CatalogOptionsMap,
  type CatalogSelectOption,
} from "./options";
import { parseCatalogPayload } from "./validation";

export type { ActiveEmissionContext, CatalogOptionsMap, CatalogSelectOption };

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

function sortRowsLikeLegacy(
  rows: Array<Record<string, unknown>>,
  resource: AdminCatalogResource,
  fuelLegacyOrder?: Map<string, number>,
): Array<Record<string, unknown>> {
  return rows.slice().sort((a, b) => {
    if (resource === "green_trees") {
      const la = Number(a.legacy_id ?? Number.MAX_SAFE_INTEGER);
      const lb = Number(b.legacy_id ?? Number.MAX_SAFE_INTEGER);
      if (la !== lb) return la - lb;
      return String(a.created_at ?? "").localeCompare(String(b.created_at ?? ""));
    }
    if (resource === "factors") {
      const fa = String(a.fuel_id ?? "");
      const fb = String(b.fuel_id ?? "");
      const la = fa
        ? (fuelLegacyOrder?.get(fa) ?? Number.MAX_SAFE_INTEGER)
        : Number.MAX_SAFE_INTEGER;
      const lb = fb
        ? (fuelLegacyOrder?.get(fb) ?? Number.MAX_SAFE_INTEGER)
        : Number.MAX_SAFE_INTEGER;
      if (la !== lb) return la - lb;
      if (fa !== fb) return fa.localeCompare(fb);
    }
    const sa = Number(a.sort ?? 0);
    const sb = Number(b.sort ?? 0);
    if (sa !== sb) return sa - sb;
    const ca = String(a.created_at ?? "");
    const cb = String(b.created_at ?? "");
    return cb.localeCompare(ca);
  });
}

export const adminCatalogsService = {
  async listResource(params: {
    resource: AdminCatalogResource;
    legacyScopeId?: number | null;
    filterValue?: string | null;
  }) {
    const cfg = CATALOG_CONFIGS[params.resource];
    const bundle = await masterDataService.getMasterBundle();
    const options = buildCatalogOptionsMap(bundle);
    let rows = selectBundleRows(params.resource, bundle);
    let activeScopeName: string | null = null;
    const activeEmission =
      cfg.filterKey?.field === "emission_id"
        ? resolveEmissionContext(bundle, params.filterValue)
        : null;

    // 1:1 ScopesController@index: ONLY child scopes of the selected parent scope
    if (params.resource === "scopes" && params.legacyScopeId) {
      const parent = bundle.scopes.find(
        (s) => s.legacy_id === params.legacyScopeId,
      );
      if (parent) {
        activeScopeName = parent.name;
        rows = rows.filter((r) => r.parent_id === parent.id);
      }
    } else if (cfg.filterKey && params.filterValue) {
      if (cfg.filterKey.field === "emission_id") {
        const matchingIds = new Set<string>([params.filterValue]);
        let added = true;
        while (added) {
          added = false;
          for (const e of bundle.emissions) {
            if (
              e.parent_id &&
              matchingIds.has(e.parent_id) &&
              !matchingIds.has(e.id)
            ) {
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

    const fuelLegacyOrder =
      params.resource === "factors"
        ? new Map(
            bundle.fuels.map((f) => [
              f.id,
              f.legacy_id ?? Number.MAX_SAFE_INTEGER,
            ]),
          )
        : undefined;
    rows = sortRowsLikeLegacy(rows, params.resource, fuelLegacyOrder);

    return {
      resource: params.resource,
      rows,
      options,
      activeScopeName,
      activeEmission,
    };
  },

  async getResourceItem(params: {
    resource: AdminCatalogResource;
    id: string;
    emissionId?: string | null;
  }) {
    const bundle = await masterDataService.getMasterBundle();
    const options = buildCatalogOptionsMap(bundle);
    const rows = selectBundleRows(params.resource, bundle);
    const item = rows.find((r) => r.id === params.id) ?? null;
    const emissionIdToCheck =
      params.emissionId ??
      (typeof item?.emission_id === "string" ? item.emission_id : null);
    const activeEmission = resolveEmissionContext(bundle, emissionIdToCheck);

    let emissionName: string | null = null;
    if (params.resource === "leakages" && typeof item?.emission_id === "string") {
      emissionName =
        bundle.emissions.find((e) => e.id === item.emission_id)?.name ?? null;
    }

    return {
      item,
      options,
      activeEmission,
      emissionName,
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

    // 1:1 LeakagesController@store for XLNT: auto-create level-4 emission from emission_name
    if (params.resource === "leakages") {
      const emissionName =
        typeof payload.emission_name === "string"
          ? payload.emission_name.trim()
          : "";
      delete payload.emission_name;
      if (emissionName && typeof payload.emission_id === "string") {
        const level4Payload = parseCatalogPayload("emissions", {
          name: emissionName,
          parent_id: payload.emission_id,
          is_default: true,
          sort: payload.sort ?? 0,
          status: 1,
        });
        const createdEm = await masterDataService.createCatalogItem(
          "emissions",
          level4Payload,
          params.actorId,
        );
        payload.emission_id = createdEm.id;
      }
    }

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

    if (params.resource === "leakages") {
      const emissionName =
        typeof payload.emission_name === "string"
          ? payload.emission_name.trim()
          : "";
      delete payload.emission_name;
      if (emissionName && typeof payload.emission_id === "string") {
        const bundle = await masterDataService.getMasterBundle();
        const linked = bundle.emissions.find((e) => e.id === payload.emission_id);
        if (linked && linked.name !== emissionName) {
          await masterDataService.updateCatalogItem(
            "emissions",
            linked.id,
            { name: emissionName },
            params.actorId,
          );
        }
      }
    }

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
    const bundle = await masterDataService.getMasterBundle();

    // Protect default catalog items (processes, gases, emissions) from deletion 1:1 with legacy
    const existingRows = selectBundleRows(params.resource, bundle);
    const targetRow = existingRows.find((r) => r.id === params.id);
    if (targetRow && targetRow.is_default === true) {
      throw new Error("Không thể xóa mục mặc định của hệ thống.");
    }

    // Cascade delete dependent children like legacy Controllers
    if (params.resource === "gases") {
      for (const child of bundle.gases.filter((g) => g.parent_id === params.id)) {
        await masterDataService.deleteCatalogItem("gases", child.id, params.actorId);
      }
    } else if (params.resource === "steels") {
      for (const child of bundle.steels.filter((s) => s.parent_id === params.id)) {
        await masterDataService.deleteCatalogItem("steels", child.id, params.actorId);
      }
    } else if (params.resource === "fueles") {
      for (const f of bundle.factors.filter((row) => row.fuel_id === params.id)) {
        await masterDataService.deleteCatalogItem("factors", f.id, params.actorId);
      }
    } else if (params.resource === "emissions") {
      for (const child of bundle.emissions.filter((e) => e.parent_id === params.id)) {
        await masterDataService.deleteCatalogItem("emissions", child.id, params.actorId);
      }
      for (const f of bundle.factors.filter((row) => row.emission_id === params.id)) {
        await masterDataService.deleteCatalogItem("factors", f.id, params.actorId);
      }
    }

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
      totalConfirmedRecords = (recRes.data ?? []).length;
      totalEmissionsTco2e = (recRes.data ?? []).reduce(
        (acc, r) => acc + Number((r as { result?: number }).result ?? 0),
        0,
      );
      recentAudits = (auditRes.data ?? []).map((a) => ({
        id: String((a as { id: string }).id),
        tableName: String((a as { table_name: string }).table_name),
        action: String((a as { action: string }).action),
        createdAt: String((a as { created_at: string }).created_at),
      }));
    } else {
      const companiesMod = await import("@/mocks/data/companies.json");
      const recordsMod = await import("@/mocks/data/emission_records.json");
      totalCompanies = companiesMod.default.length;
      const confirmed = recordsMod.default.filter(
        (r) => r.status === 1 && r.deleted_at === null,
      );
      totalConfirmedRecords = confirmed.length;
      totalEmissionsTco2e = confirmed.reduce(
        (acc, r) => acc + Number(r.result ?? 0),
        0,
      );
      recentAudits = [
        {
          id: "mock-audit-1",
          tableName: "fuels",
          action: "UPDATE",
          createdAt: new Date().toISOString(),
        },
        {
          id: "mock-audit-2",
          tableName: "annuals",
          action: "UPDATE",
          createdAt: new Date(Date.now() - 3600_000).toISOString(),
        },
      ];
    }

    return {
      kpis: {
        totalCustomers: parentCustomers.length,
        activeCustomers,
        totalCompanies,
        totalConfirmedRecords,
        totalEmissionsTco2e: Math.round(totalEmissionsTco2e * 100) / 100,
        totalAdmins: admins.length,
        totalArticles: articles.length,
        totalFuels: bundle.fuels.length,
        totalGases: bundle.gases.length,
        totalAnnuals: bundle.annuals.length,
        totalGreenTrees: bundle.greenTrees.length,
      },
      recentAudits,
    };
  },
};
