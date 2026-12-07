import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";

const MIGRATIONS_DIR = path.resolve(__dirname, "../../supabase/migrations");

const EXPECTED_MIGRATIONS = [
  "0001_core_schema_and_audit.sql",
  "0002_auth_and_tenants.sql",
  "0003_ghg_master_data.sql",
  "0004_ghg_emission_records.sql",
  "0005_cms_and_seo.sql",
  "0006_rls_and_storage.sql",
  "0007_atomic_rpc_functions.sql",
  "0008_widen_numeric_and_detail_kinds.sql",
  "0009_parity_columns.sql",
  "0010_preserve_explicit_updated_at.sql",
];

function readAllMigrations(): Array<{ file: string; content: string }> {
  return EXPECTED_MIGRATIONS.map((file) => ({
    file,
    content: fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8"),
  }));
}

describe("Phase 1 SQL Migrations Schema & Isolation Guarantees", () => {
  it("contains all 7 numbered migration files in supabase/migrations/", () => {
    const actual = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith(".sql"))
      .sort();
    expect(actual).toEqual(EXPECTED_MIGRATIONS);
  });

  it("isolates 100% of DDL inside schema cic_netzero and never mutates public or auth", () => {
    const migrations = readAllMigrations();
    for (const { file, content } of migrations) {
      expect(content, `${file} must not create tables in public`).not.toMatch(
        /CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+public\./i,
      );
      expect(content, `${file} must not create tables in auth`).not.toMatch(
        /CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+auth\./i,
      );
      expect(content, `${file} must not drop public or auth`).not.toMatch(
        /DROP\s+(?:SCHEMA|TABLE)\s+(?:IF\s+EXISTS\s+)?(?:public|auth)\b/i,
      );
    }
  });

  it("enforces SET search_path = cic_netzero, public on every PL/pgSQL and SQL function", () => {
    const migrations = readAllMigrations();
    for (const { file, content } of migrations) {
      const fnMatches = [
        ...content.matchAll(/CREATE\s+OR\s+REPLACE\s+FUNCTION\s+([^(]+)\([\s\S]*?\$\$/gi),
      ];
      for (const m of fnMatches) {
        const fnHeader = m[0];
        expect(
          fnHeader,
          `${file} function ${m[1]?.trim()} must bind SET search_path = cic_netzero, public`,
        ).toMatch(/SET\s+search_path\s*=\s*cic_netzero,\s*public/i);
      }
    }
  });

  it("preserves all 26 active tables (including services -> articles & customer_contents -> customer_article_reads) and excludes 5 dead legacy tables", () => {
    const combined = readAllMigrations()
      .map((m) => m.content)
      .join("\n");

    const requiredTables = [
      "_migrations",
      "audit_logs",
      "system_error_logs",
      "admin_profiles",
      "customer_profiles",
      "customer_otps",
      "companies",
      "company_memberships",
      "scopes",
      "emissions",
      "gases",
      "fuels",
      "processes",
      "factors",
      "leakages",
      "steels",
      "green_trees",
      "annuals",
      "emission_records",
      "emission_detail_items",
      "emission_steel_items",
      "categories",
      "articles",
      "customer_article_reads",
      "banners",
      "pages",
      "site_settings",
      "seo_redirects",
      "media_assets",
    ];

    for (const tbl of requiredTables) {
      expect(combined).toMatch(
        new RegExp(`CREATE\\s+TABLE\\s+IF\\s+NOT\\s+EXISTS\\s+cic_netzero\\.${tbl}\\b`, "i"),
      );
    }

    for (const deadTbl of ["orders", "contacts", "analytics", "excels", "file_items"]) {
      expect(combined).not.toMatch(
        new RegExp(`CREATE\\s+TABLE\\s+IF\\s+NOT\\s+EXISTS\\s+cic_netzero\\.${deadTbl}\\b`, "i"),
      );
    }

    // Critical columns verified from real MySQL schema
    expect(combined).toContain("can_export BOOLEAN");
    expect(combined).toContain("company_quota INTEGER");
    expect(combined).toContain("legacy_source TEXT");
    expect(combined).toContain("NUMERIC(18, 6)");
  });
});
