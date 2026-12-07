#!/usr/bin/env node
/**
 * Extracts all 26 active tables from the latest NetZero MySQL production dump
 * (`d:\Workspace\netzero\database\netzerlwfeoj_db_2026-12-02.sql`) and emits:
 *   1. `supabase/seed.sql` (idempotent PostgreSQL seed inside `cic_netzero`)
 *   2. `src/mocks/data/*.json` (mock datasets matching PostgreSQL shape 100%)
 *
 * Security default: anonymizes personal emails, phone numbers, addresses, and OAuth IDs
 * of real customers/admins for Git-safe seeds/mocks. Pass `--include-pii --sql-out <path>`
 * only when generating an untracked private production cutover file.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildUpsertSql,
  deterministicUuid,
  extractMysqlTableRows,
  toNullableDate,
  toNullableInt,
  toNullableNumber,
  toNullableString,
  toNullableTimestamp,
} from "./lib/mysql-dump-parser.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const DEFAULT_DUMP_PATH = path.resolve(
  ROOT_DIR,
  "..",
  "netzero",
  "database",
  "netzerlwfeoj_db_2026-12-02.sql",
);

function parseArgs(argv) {
  let dumpPath = DEFAULT_DUMP_PATH;
  let includePii = false;
  let sqlOut = path.join(ROOT_DIR, "supabase", "seed.sql");
  let writeMocks = true;

  for (let i = 0; i < argv.length; i++) {
    if ((argv[i] === "--dump" || argv[i] === "--input") && argv[i + 1]) {
      dumpPath = path.resolve(argv[++i]);
    }
    else if (argv[i] === "--include-pii") includePii = true;
    else if (argv[i] === "--sql-out" && argv[i + 1]) sqlOut = path.resolve(argv[++i]);
    else if (argv[i] === "--no-mocks") writeMocks = false;
  }
  return { dumpPath, includePii, sqlOut, writeMocks };
}

function mapAdminRole(roleInt) {
  if (roleInt === 1) return "admin";
  if (roleInt === 2) return "staff";
  return "user";
}

function classifyDetailKind(row, emissionSlug) {
  if (row.pressure || row.enthalpy || row.efficiency) return "steam";
  if (row.limestone || row.CaO || row.MgO || row.total_clinker || row.cement || row.clinker) {
    return "process_cement";
  }
  if (
    row.amount_use_in ||
    row.amount_use_out ||
    row.amount_use_1 ||
    row.amount_use_2 ||
    row.amount_use_3_1 ||
    row.amount_use_4
  ) {
    return "process_coal";
  }
  if (row.bod_in || row.amoni_in || row.total_water || row.total_staff || row.emission_bod) {
    return "leak_xlnt";
  }
  if (emissionSlug === "binh-chua-chay") return "leak_pccc";
  if (emissionSlug === "moi-chat-lanh" || row.new || row.available || row.disposal || row.option) {
    return "leak_mcl";
  }
  return "other";
}

function buildDetailPayload(row) {
  const skip = new Set(["id", "source_id", "total", "created_at", "updated_at"]);
  const payload = {};
  for (const [k, v] of Object.entries(row)) {
    if (skip.has(k)) continue;
    const cleaned = toNullableString(v);
    if (cleaned !== null) payload[k] = cleaned;
  }
  return payload;
}

function orderParentsFirst(rows, idKey = "id", parentKey = "parent_id") {
  const byId = new Map(rows.map((r) => [r[idKey], r]));
  const visited = new Set();
  const ordered = [];

  function visit(row) {
    if (!row || visited.has(row[idKey])) return;
    visited.add(row[idKey]);
    const pid = row[parentKey];
    if (pid && byId.has(pid)) visit(byId.get(pid));
    ordered.push(row);
  }
  for (const r of rows) visit(r);
  return ordered;
}

function run() {
  const { dumpPath, includePii, sqlOut, writeMocks } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(dumpPath)) {
    console.error(`[db:extract-mysql] Không tìm thấy file dump: ${dumpPath}`);
    process.exit(1);
  }

  const sql = fs.readFileSync(dumpPath, "utf8");
  const idMap = (ns, rows) => {
    const map = new Map();
    for (const r of rows) {
      const lid = toNullableInt(r.id);
      if (lid !== null) map.set(lid, deterministicUuid(ns, lid));
    }
    return map;
  };
  const lookup = (map, rawId) => {
    const lid = toNullableInt(rawId);
    return lid !== null && map.has(lid) ? map.get(lid) : null;
  };

  // --- Extract Raw MySQL Rows ---
  const rawUsers = extractMysqlTableRows(sql, "users");
  const rawCustomers = extractMysqlTableRows(sql, "customers");
  const rawCompanies = extractMysqlTableRows(sql, "companies");
  const rawCustomerCompanies = extractMysqlTableRows(sql, "customer_companies");
  const rawScopes = extractMysqlTableRows(sql, "scopes");
  const rawEmissions = extractMysqlTableRows(sql, "emissions");
  const rawGases = extractMysqlTableRows(sql, "gases");
  const rawFuels = extractMysqlTableRows(sql, "fueles");
  const rawProcesses = extractMysqlTableRows(sql, "processes");
  const rawFactors = extractMysqlTableRows(sql, "factors");
  const rawLeakages = extractMysqlTableRows(sql, "leakages");
  const rawSteels = extractMysqlTableRows(sql, "steels");
  const rawGreenTrees = extractMysqlTableRows(sql, "green_trees");
  const rawAnnuals = extractMysqlTableRows(sql, "annuals");
  const rawSources = extractMysqlTableRows(sql, "sources");
  const rawSourceValues = extractMysqlTableRows(sql, "source_values");
  const rawSourceSteels = extractMysqlTableRows(sql, "source_steels");
  const rawCategories = extractMysqlTableRows(sql, "categories");
  const rawContents = extractMysqlTableRows(sql, "contents");
  const rawServices = extractMysqlTableRows(sql, "services");
  const rawCustomerContents = extractMysqlTableRows(sql, "customer_contents");
  const rawBanners = extractMysqlTableRows(sql, "banners");
  const rawPages = extractMysqlTableRows(sql, "pages");
  const rawPageInfos = extractMysqlTableRows(sql, "page_infos");
  const rawRedirects = extractMysqlTableRows(sql, "redirects");

  // --- Build Deterministic UUID Maps ---
  const adminIds = idMap("admin_profiles", rawUsers);
  const customerIds = idMap("customer_profiles", rawCustomers);
  const companyIds = idMap("companies", rawCompanies);
  const scopeIds = idMap("scopes", rawScopes);
  const emissionIds = idMap("emissions", rawEmissions);
  const gasIds = idMap("gases", rawGases);
  const fuelIds = idMap("fuels", rawFuels);
  const processIds = idMap("processes", rawProcesses);
  const steelIds = idMap("steels", rawSteels);
  const annualIds = idMap("annuals", rawAnnuals);
  const recordIds = idMap("emission_records", rawSources);
  const categoryIds = idMap("categories", rawCategories);
  const contentArticleIds = idMap("articles:contents", rawContents);
  const serviceArticleIds = idMap("articles:services", rawServices);

  const emissionSlugById = new Map(
    rawEmissions.map((e) => [toNullableInt(e.id), toNullableString(e.slug) ?? ""]),
  );
  const sourceEmissionId = new Map(
    rawSources.map((s) => [toNullableInt(s.id), toNullableInt(s.emission_id)]),
  );

  // --- Transform Normalized Rows ---
  const adminProfiles = rawUsers.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(adminIds, lid),
      legacy_id: lid,
      username: includePii
        ? toNullableString(r.user_name) ?? `admin_${lid}`
        : `admin_${lid}`,
      full_name: includePii
        ? toNullableString(r.name) ?? `Admin ${lid}`
        : `Quản trị viên #${lid}`,
      email: includePii
        ? toNullableString(r.email) ?? `admin_${lid}@netzero.local`
        : `admin-${lid}@mock.netzero.local`,
      phone_number: includePii ? toNullableString(r.phone_number) : null,
      role: mapAdminRole(toNullableInt(r.role)),
      avatar_url: toNullableString(r.avatar),
      intro: toNullableString(r.intro),
      status: 1,
      deleted_at: toNullableTimestamp(r.deleted_at),
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const customerProfiles = orderParentsFirst(rawCustomers, "id", "customer_id").map((r) => {
    const lid = toNullableInt(r.id);
    const rawStatus = toNullableInt(r.status);
    const safeStatus = rawStatus === 0 || rawStatus === 1 || rawStatus === 2 ? rawStatus : 1;
    return {
      id: lookup(customerIds, lid),
      legacy_id: lid,
      parent_customer_id: lookup(customerIds, r.customer_id),
      username: includePii ? toNullableString(r.username) : `customer_${lid}`,
      full_name: includePii
        ? toNullableString(r.fullname) ?? toNullableString(r.last_name)
        : `Doanh nghiệp #${lid}`,
      last_name: includePii ? toNullableString(r.last_name) : null,
      email: includePii
        ? toNullableString(r.email) ?? `customer_${lid}@netzero.local`
        : `customer-${lid}@mock.netzero.local`,
      phone_number: includePii ? toNullableString(r.phone_number) : null,
      address: includePii ? toNullableString(r.address) : null,
      gender: toNullableInt(r.gender),
      birth_date: includePii ? toNullableString(r.birth_date) : null,
      avatar_url: includePii ? toNullableString(r.image) : null,
      company_name: toNullableString(r.company_name),
      company_field: toNullableString(r.company_field),
      company_quota: Math.max(0, toNullableInt(r.company_number) ?? 1),
      can_create_accounts: toNullableInt(r.check) === 1,
      role: toNullableInt(r.role) ?? 1,
      oauth_provider: toNullableString(r.provider),
      oauth_provider_id: includePii ? toNullableString(r.provider_id) : null,
      google_id: includePii ? toNullableString(r.google_id) : null,
      facebook_id: includePii ? toNullableString(r.facebook_id) : null,
      email_verified: toNullableInt(r.verify_email) === 1,
      status: safeStatus,
      last_login_at: toNullableTimestamp(r.logined_at),
      deleted_at: toNullableTimestamp(r.deleted_at),
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const companies = rawCompanies.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(companyIds, lid),
      legacy_id: lid,
      name: toNullableString(r.name) ?? `Cơ sở #${lid}`,
      logo_url: toNullableString(r.logo),
      detail: toNullableString(r.detail),
      business_field: toNullableString(r.business_field),
      address: includePii ? toNullableString(r.address) : toNullableString(r.address),
      email: includePii ? toNullableString(r.email) : `company-${lid}@mock.netzero.local`,
      phone_number: includePii ? toNullableString(r.phone_number) : null,
      fax: includePii ? toNullableString(r.fax) : null,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const seenMembership = new Set();
  const companyMemberships = [];
  for (const r of rawCustomerCompanies) {
    const lid = toNullableInt(r.id);
    const cid = lookup(customerIds, r.customer_id);
    const coId = lookup(companyIds, r.company_id);
    if (!cid || !coId) continue;
    const key = `${cid}:${coId}`;
    if (seenMembership.has(key)) continue;
    seenMembership.add(key);
    companyMemberships.push({
      id: deterministicUuid("company_memberships", lid),
      legacy_id: lid,
      customer_id: cid,
      company_id: coId,
      can_view: toNullableInt(r.view) !== 0,
      can_add: toNullableInt(r.add) === 1,
      can_edit: toNullableInt(r.edit) === 1,
      can_delete: toNullableInt(r.delete) === 1,
      can_export: toNullableInt(r.export) === 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    });
  }

  const scopes = orderParentsFirst(rawScopes).map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(scopeIds, lid),
      legacy_id: lid,
      parent_id: lookup(scopeIds, r.parent_id),
      name: toNullableString(r.name) ?? `Scope ${lid}`,
      slug: toNullableString(r.slug) ?? `scope-${lid}`,
      description: toNullableString(r.description),
      note: toNullableString(r.note),
      image_url: toNullableString(r.image),
      scope_type: toNullableString(r.type),
      emission_legacy_id: toNullableInt(r.emission_id),
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const emissions = orderParentsFirst(rawEmissions).map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(emissionIds, lid),
      legacy_id: lid,
      parent_id: lookup(emissionIds, r.parent_id),
      name: toNullableString(r.name) ?? `Emission ${lid}`,
      slug: toNullableString(r.slug) ?? `emission-${lid}`,
      value: toNullableNumber(r.value),
      is_default: toNullableInt(r.default) === 1,
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const gases = orderParentsFirst(rawGases).map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(gasIds, lid),
      legacy_id: lid,
      parent_id: lookup(gasIds, r.parent_id),
      name: toNullableString(r.name) ?? `Gas ${lid}`,
      value: toNullableNumber(r.value),
      is_default: toNullableInt(r.default) === 1,
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const fuels = rawFuels.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(fuelIds, lid),
      legacy_id: lid,
      name: toNullableString(r.name) ?? `Fuel ${lid}`,
      unit: toNullableString(r.unit),
      value: toNullableNumber(r.value),
      value_million: toNullableNumber(r.value_million),
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const processes = rawProcesses.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(processIds, lid),
      legacy_id: lid,
      name: toNullableString(r.name) ?? `Process ${lid}`,
      slug: toNullableString(r.slug) ?? `process-${lid}`,
      value: toNullableNumber(r.value),
      process_type: toNullableInt(r.type),
      is_default: toNullableInt(r.default) === 1,
      sort: toNullableInt(r.sort) ?? 0,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const factors = rawFactors.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: deterministicUuid("factors", lid),
      legacy_id: lid,
      emission_id: lookup(emissionIds, r.emission_id),
      fuel_id: lookup(fuelIds, r.fuel_id),
      process_id: lookup(processIds, r.process_id),
      name: toNullableString(r.name) ?? `Factor ${lid}`,
      value: toNullableNumber(r.value),
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const leakages = rawLeakages.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: deterministicUuid("leakages", lid),
      legacy_id: lid,
      emission_id: lookup(emissionIds, r.emission_id),
      gas_id: lookup(gasIds, r.gas_id),
      new_rate: toNullableNumber(r.new),
      available_rate: toNullableNumber(r.available),
      disposal_rate: toNullableNumber(r.disposal),
      bo: toNullableNumber(r.BO),
      mcf: toNullableNumber(r.MCF),
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const steels = orderParentsFirst(rawSteels).map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(steelIds, lid),
      legacy_id: lid,
      parent_id: lookup(steelIds, r.parent_id),
      name: toNullableString(r.name) ?? `Steel ${lid}`,
      slug: toNullableString(r.slug) ?? `steel-${lid}`,
      unit: toNullableString(r.unit),
      step: toNullableString(r.step),
      value: toNullableNumber(r.value),
      co2_factor: toNullableNumber(r.CO2),
      ch4_factor: toNullableNumber(r.CH4),
      is_default: toNullableInt(r.default) === 1,
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const greenTrees = rawGreenTrees.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: deterministicUuid("green_trees", lid),
      legacy_id: lid,
      age_label: toNullableString(r.age) ?? String(lid),
      hw_s: toNullableNumber(r.HW_S),
      hw_m: toNullableNumber(r.HW_M),
      hw_f: toNullableNumber(r.HW_F),
      c_s: toNullableNumber(r.C_S),
      c_m: toNullableNumber(r.C_M),
      c_f: toNullableNumber(r.C_F),
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const annuals = rawAnnuals.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(annualIds, lid),
      legacy_id: lid,
      year: toNullableInt(r.year) ?? 2023,
      value: toNullableNumber(r.value) ?? 0,
      sort: toNullableInt(r.sort) ?? 0,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const emissionRecords = rawSources.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(recordIds, lid),
      legacy_id: lid,
      name: toNullableString(r.name),
      customer_id: lookup(customerIds, r.customer_id),
      company_id: lookup(companyIds, r.company),
      scope_id: lookup(scopeIds, r.scope_id),
      emission_id: lookup(emissionIds, r.emission_id),
      fuel_id: lookup(fuelIds, r.fuel_id),
      gas_id: lookup(gasIds, r.gas_id),
      gwp_id: lookup(gasIds, r.gwp_id),
      process_id: lookup(processIds, r.process_id),
      annual_id: lookup(annualIds, r.annual_id),
      source_label: toNullableString(r.source),
      amount: toNullableNumber(r.amount),
      unit: toNullableString(r.unit),
      heat: toNullableNumber(r.heat),
      use_default: toNullableInt(r.use_default) === 1,
      start_date: toNullableDate(r.start_date),
      end_date: toNullableDate(r.end_date),
      note: toNullableString(r.note),
      document_path: toNullableString(r.document),
      co2: toNullableNumber(r.CO2),
      ch4: toNullableNumber(r.CH4),
      n2o: toNullableNumber(r.N2O),
      result: toNullableNumber(r.result) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      tree_age: toNullableInt(r.age),
      tree_name: toNullableString(r.tree_name),
      tree_type: toNullableString(r.type),
      tree_growth: toNullableString(r.growth),
      deleted_at: toNullableTimestamp(r.deleted_at),
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const emissionDetailItems = [];
  for (const r of rawSourceValues) {
    const lid = toNullableInt(r.id);
    const recId = lookup(recordIds, r.source_id);
    if (!recId) continue;
    const emId = sourceEmissionId.get(toNullableInt(r.source_id));
    const emSlug = emId ? emissionSlugById.get(emId) ?? "" : "";
    emissionDetailItems.push({
      id: deterministicUuid("emission_detail_items", lid),
      legacy_id: lid,
      record_id: recId,
      detail_kind: classifyDetailKind(r, emSlug),
      payload: buildDetailPayload(r),
      total: toNullableNumber(r.total),
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    });
  }

  const emissionSteelItems = [];
  for (const r of rawSourceSteels) {
    const lid = toNullableInt(r.id);
    const recId = lookup(recordIds, r.source_id);
    if (!recId) continue;
    emissionSteelItems.push({
      id: deterministicUuid("emission_steel_items", lid),
      legacy_id: lid,
      record_id: recId,
      steel_id: lookup(steelIds, r.steel_id),
      amount: toNullableNumber(r.amount) ?? 0,
      total: toNullableNumber(r.total) ?? 0,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    });
  }

  const categories = orderParentsFirst(rawCategories).map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: lookup(categoryIds, lid),
      legacy_id: lid,
      parent_id: lookup(categoryIds, r.parent_id),
      name: toNullableString(r.name) ?? `Danh mục ${lid}`,
      slug: toNullableString(r.slug) ?? `danh-muc-${lid}`,
      intro: toNullableString(r.intro),
      summary: toNullableString(r.summary),
      image_url: toNullableString(r.image),
      alt: toNullableString(r.alt),
      seo_title: toNullableString(r.title_seo),
      seo_description: toNullableString(r.meta),
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const articles = [
    ...orderParentsFirst(rawContents).map((r) => {
      const lid = toNullableInt(r.id);
      return {
        id: lookup(contentArticleIds, lid),
        legacy_source: "contents",
        legacy_id: lid,
        parent_id: lookup(contentArticleIds, r.parent_id),
        category_id: lookup(categoryIds, r.category),
        article_type: "news",
        title: toNullableString(r.title) ?? `Bài viết ${lid}`,
        slug: toNullableString(r.slug) ?? `bai-viet-${lid}`,
        image_url: toNullableString(r.image),
        alt: toNullableString(r.alt),
        summary: toNullableString(r.summary),
        content: toNullableString(r.content),
        external_link: toNullableString(r.link),
        video_url: toNullableString(r.video),
        seo_title: toNullableString(r.title_seo),
        seo_description: toNullableString(r.meta),
        view_count: toNullableInt(r.view) ?? 0,
        is_featured: toNullableInt(r.check) === 1,
        sort: toNullableInt(r.sort) ?? 0,
        status: toNullableInt(r.status) === 0 ? 0 : 1,
        author_admin_id: lookup(adminIds, r.user_id),
        deleted_at: toNullableTimestamp(r.deleted_at),
        created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
        updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
      };
    }),
    ...orderParentsFirst(rawServices).map((r) => {
      const lid = toNullableInt(r.id);
      const rawType = toNullableInt(r.type);
      return {
        id: lookup(serviceArticleIds, lid),
        legacy_source: "services",
        legacy_id: lid,
        parent_id: lookup(serviceArticleIds, r.parent_id),
        category_id: lookup(categoryIds, r.category),
        article_type: rawType === 2 ? "term" : "guide",
        title: toNullableString(r.title) ?? `Hướng dẫn ${lid}`,
        slug: toNullableString(r.slug) ?? `huong-dan-${lid}`,
        image_url: toNullableString(r.image),
        alt: toNullableString(r.alt),
        summary: toNullableString(r.summary),
        content: toNullableString(r.content),
        external_link: toNullableString(r.link),
        video_url: toNullableString(r.video),
        seo_title: toNullableString(r.title_seo),
        seo_description: toNullableString(r.meta),
        view_count: toNullableInt(r.view) ?? 0,
        is_featured: toNullableInt(r.check) === 1,
        sort: toNullableInt(r.sort) ?? 0,
        status: toNullableInt(r.status) === 0 ? 0 : 1,
        author_admin_id: lookup(adminIds, r.user_id),
        deleted_at: toNullableTimestamp(r.deleted_at),
        created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
        updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
      };
    }),
  ];

  const seenRead = new Set();
  const customerArticleReads = [];
  for (const r of rawCustomerContents) {
    const lid = toNullableInt(r.id);
    const cid = lookup(customerIds, r.customer_id);
    const artId =
      lookup(contentArticleIds, r.content_id) ?? lookup(serviceArticleIds, r.content_id);
    if (!cid || !artId) continue;
    const key = `${cid}:${artId}`;
    if (seenRead.has(key)) continue;
    seenRead.add(key);
    customerArticleReads.push({
      id: deterministicUuid("customer_article_reads", lid),
      legacy_id: lid,
      customer_id: cid,
      article_id: artId,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
    });
  }

  const banners = rawBanners.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: deterministicUuid("banners", lid),
      legacy_id: lid,
      name: toNullableString(r.name) ?? `Banner ${lid}`,
      link: toNullableString(r.link),
      image_url: toNullableString(r.image),
      alt: toNullableString(r.alt),
      meta: toNullableString(r.meta),
      banner_type: toNullableInt(r.type) ?? 1,
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const pages = rawPages.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: deterministicUuid("pages", lid),
      legacy_id: lid,
      title: toNullableString(r.title) ?? `Trang ${lid}`,
      slug: toNullableString(r.slug) ?? `trang-${lid}`,
      summary: toNullableString(r.summary),
      content: toNullableString(r.content),
      seo_title: toNullableString(r.title_seo),
      link: toNullableString(r.link),
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      deleted_at: toNullableTimestamp(r.deleted_at),
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const siteSettings = rawPageInfos.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: deterministicUuid("site_settings", lid),
      legacy_id: lid,
      site_name: toNullableString(r.name) ?? "CIC NetZero",
      slogan: toNullableString(r.slogan),
      logo_url: toNullableString(r.logo),
      logo_top_url: toNullableString(r.logo_top),
      logo_cic_url: toNullableString(r.logo_cic),
      logo_app_url: toNullableString(r.logo_app),
      logo_footer_url: toNullableString(r.logo_footer),
      email: toNullableString(r.email),
      phone_number: toNullableString(r.phone_number),
      address: toNullableString(r.address),
      tax_code: toNullableString(r.mst),
      copyright_text: toNullableString(r.copy_right),
      social_links: {
        facebook: toNullableString(r.facebook),
        zalo: toNullableString(r.zalo),
        youtube: toNullableString(r.youtube),
        linkedin: toNullableString(r.linkedin),
        website: toNullableString(r.link_website),
        company: toNullableString(r.link_company),
        full_name: toNullableString(r.full_name),
        phone_footer: toNullableString(r.phone_footer),
        address2: toNullableString(r.address2),
      },
      export_enabled: toNullableInt(r.export_status) !== 0,
      export_description: toNullableString(r.description_export),
      export_footer: toNullableString(r.footer_export),
      mail_setup: includePii ? toNullableString(r.mail_setup) : null,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  const seoRedirects = rawRedirects.map((r) => {
    const lid = toNullableInt(r.id);
    return {
      id: deterministicUuid("seo_redirects", lid),
      legacy_id: lid,
      source_path: toNullableString(r.link) ?? `/legacy-${lid}`,
      target_path: toNullableString(r.redirect) ?? "/",
      sort: toNullableInt(r.sort) ?? 0,
      status: toNullableInt(r.status) === 0 ? 0 : 1,
      created_at: toNullableTimestamp(r.created_at) ?? "2025-07-01T00:00:00Z",
      updated_at: toNullableTimestamp(r.updated_at) ?? "2025-07-01T00:00:00Z",
    };
  });

  // --- Emit Idempotent supabase/seed.sql ---
  const sqlBlocks = [
    "-- ============================================================================",
    "-- CIC NetZero Seed SQL (generated from netzerlwfeoj_db_2026-12-02.sql)",
    `-- Mode: ${includePii ? "PRODUCTION-PII (DO NOT COMMIT)" : "GIT-SAFE ANONYMIZED"}`,
    "-- Idempotent: safe to re-run without duplicating rows.",
    "-- ============================================================================",
    "BEGIN;",
    "SET LOCAL search_path = cic_netzero, public;",
    "SET LOCAL cic_netzero.preserve_updated_at = 'on';",
    "",
    buildUpsertSql("admin_profiles", Object.keys(adminProfiles[0] ?? {}), adminProfiles, "legacy_id"),
    buildUpsertSql("customer_profiles", Object.keys(customerProfiles[0] ?? {}), customerProfiles, "legacy_id"),
    buildUpsertSql("companies", Object.keys(companies[0] ?? {}), companies, "legacy_id"),
    buildUpsertSql("company_memberships", Object.keys(companyMemberships[0] ?? {}), companyMemberships, "legacy_id"),
    buildUpsertSql("scopes", Object.keys(scopes[0] ?? {}), scopes, "legacy_id"),
    buildUpsertSql("emissions", Object.keys(emissions[0] ?? {}), emissions, "legacy_id"),
    buildUpsertSql("gases", Object.keys(gases[0] ?? {}), gases, "legacy_id"),
    buildUpsertSql("fuels", Object.keys(fuels[0] ?? {}), fuels, "legacy_id"),
    buildUpsertSql("processes", Object.keys(processes[0] ?? {}), processes, "legacy_id"),
    buildUpsertSql("factors", Object.keys(factors[0] ?? {}), factors, "legacy_id"),
    buildUpsertSql("leakages", Object.keys(leakages[0] ?? {}), leakages, "legacy_id"),
    buildUpsertSql("steels", Object.keys(steels[0] ?? {}), steels, "legacy_id"),
    buildUpsertSql("green_trees", Object.keys(greenTrees[0] ?? {}), greenTrees, "legacy_id"),
    buildUpsertSql("annuals", Object.keys(annuals[0] ?? {}), annuals, "legacy_id"),
    buildUpsertSql("emission_records", Object.keys(emissionRecords[0] ?? {}), emissionRecords, "legacy_id"),
    buildUpsertSql("emission_detail_items", Object.keys(emissionDetailItems[0] ?? {}), emissionDetailItems, "legacy_id"),
    buildUpsertSql("emission_steel_items", Object.keys(emissionSteelItems[0] ?? {}), emissionSteelItems, "legacy_id"),
    buildUpsertSql("categories", Object.keys(categories[0] ?? {}), categories, "legacy_id"),
    buildUpsertSql("articles", Object.keys(articles[0] ?? {}), articles, "legacy_source, legacy_id"),
    buildUpsertSql("customer_article_reads", Object.keys(customerArticleReads[0] ?? {}), customerArticleReads, "legacy_id"),
    buildUpsertSql("banners", Object.keys(banners[0] ?? {}), banners, "legacy_id"),
    buildUpsertSql("pages", Object.keys(pages[0] ?? {}), pages, "legacy_id"),
    buildUpsertSql("site_settings", Object.keys(siteSettings[0] ?? {}), siteSettings, "legacy_id"),
    buildUpsertSql("seo_redirects", Object.keys(seoRedirects[0] ?? {}), seoRedirects, "legacy_id"),
    "COMMIT;",
    "",
  ];

  fs.mkdirSync(path.dirname(sqlOut), { recursive: true });
  fs.writeFileSync(sqlOut, sqlBlocks.join("\n"), "utf8");

  // --- Emit Normalized JSON Mock Files ---
  const datasets = {
    admin_profiles: adminProfiles,
    customer_profiles: customerProfiles,
    companies,
    company_memberships: companyMemberships,
    scopes,
    emissions,
    gases,
    fuels,
    processes,
    factors,
    leakages,
    steels,
    green_trees: greenTrees,
    annuals,
    emission_records: emissionRecords,
    emission_detail_items: emissionDetailItems,
    emission_steel_items: emissionSteelItems,
    categories,
    articles,
    customer_article_reads: customerArticleReads,
    banners,
    pages,
    site_settings: siteSettings,
    seo_redirects: seoRedirects,
  };

  if (writeMocks) {
    const mocksDir = path.join(ROOT_DIR, "src", "mocks", "data");
    fs.mkdirSync(mocksDir, { recursive: true });
    for (const [name, data] of Object.entries(datasets)) {
      fs.writeFileSync(
        path.join(mocksDir, `${name}.json`),
        `${JSON.stringify(data, null, 2)}\n`,
        "utf8",
      );
    }
  }

  console.log(`[db:extract-mysql] SUCCESS -> ${path.relative(ROOT_DIR, sqlOut)}`);
  for (const [name, data] of Object.entries(datasets)) {
    console.log(`  - ${name.padEnd(24)}: ${data.length} rows`);
  }
}

run();
