import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";

const MIGRATIONS_DIR = path.resolve(__dirname, "../../supabase/migrations");

describe("Phase 1 Row Level Security (RLS) & Storage Bucket Enforcement", () => {
  it("enables ROW LEVEL SECURITY on 100% of tables created in cic_netzero", () => {
    const schemaFiles = [
      "0001_core_schema_and_audit.sql",
      "0002_auth_and_tenants.sql",
      "0003_ghg_master_data.sql",
      "0004_ghg_emission_records.sql",
      "0005_cms_and_seo.sql",
    ];

    const createdTables: string[] = [];
    for (const file of schemaFiles) {
      const content = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
      const matches = [
        ...content.matchAll(
          /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+cic_netzero\.([a-z0-9_]+)/gi,
        ),
      ];
      for (const m of matches) {
        if (m[1]) createdTables.push(m[1]);
      }
    }

    const rlsSql = fs.readFileSync(
      path.join(MIGRATIONS_DIR, "0006_rls_and_storage.sql"),
      "utf8",
    );

    expect(createdTables.length).toBe(29);
    const missingRls = createdTables.filter(
      (tbl) =>
        !new RegExp(
          `ALTER\\s+TABLE\\s+cic_netzero\\.${tbl}\\s+ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY`,
          "i",
        ).test(rlsSql),
    );
    expect(missingRls).toEqual([]);
  });

  it("provisions both public and private storage buckets with private bucket strictly non-public", () => {
    const rlsSql = fs.readFileSync(
      path.join(MIGRATIONS_DIR, "0006_rls_and_storage.sql"),
      "utf8",
    );
    expect(rlsSql).toContain("'cic-netzero-public'");
    expect(rlsSql).toContain("'cic-netzero-private-docs'");
    expect(rlsSql).toMatch(/'cic-netzero-private-docs',\s*\r?\n\s*'cic-netzero-private-docs',\s*\r?\n\s*false/i);
  });
});
