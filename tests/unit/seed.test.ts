import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { z } from "zod";
import {
  adminProfileRowSchema,
  annualRowSchema,
  articleRowSchema,
  companyMembershipRowSchema,
  companyRowSchema,
  customerArticleReadRowSchema,
  customerProfileRowSchema,
  emissionDetailItemRowSchema,
  emissionRecordRowSchema,
  emissionRowSchema,
  emissionSteelItemRowSchema,
  factorRowSchema,
  fuelRowSchema,
  gasRowSchema,
  greenTreeRowSchema,
  leakageRowSchema,
  processRowSchema,
  scopeRowSchema,
  siteSettingsRowSchema,
  steelRowSchema,
} from "@/lib/db-schemas";

const REPO_ROOT = path.resolve(__dirname, "../..");
const MOCKS_DIR = path.join(REPO_ROOT, "src/mocks/data");
const SEED_SQL_PATH = path.join(REPO_ROOT, "supabase/seed.sql");

function readMockJson(filename: string): unknown[] {
  const full = path.join(MOCKS_DIR, filename);
  return JSON.parse(fs.readFileSync(full, "utf8")) as unknown[];
}

describe("Phase 1 Seed SQL & Normalized Mock Data Verification", () => {
  it("validates 100% of extracted mock JSON files against canonical Zod schemas", () => {
    const specs: Array<{ file: string; schema: z.ZodTypeAny; minRows: number }> = [
      { file: "admin_profiles.json", schema: adminProfileRowSchema, minRows: 6 },
      { file: "customer_profiles.json", schema: customerProfileRowSchema, minRows: 30 },
      { file: "companies.json", schema: companyRowSchema, minRows: 22 },
      { file: "company_memberships.json", schema: companyMembershipRowSchema, minRows: 20 },
      { file: "scopes.json", schema: scopeRowSchema, minRows: 12 },
      { file: "emissions.json", schema: emissionRowSchema, minRows: 38 },
      { file: "gases.json", schema: gasRowSchema, minRows: 137 },
      { file: "fuels.json", schema: fuelRowSchema, minRows: 23 },
      { file: "processes.json", schema: processRowSchema, minRows: 8 },
      { file: "factors.json", schema: factorRowSchema, minRows: 120 },
      { file: "leakages.json", schema: leakageRowSchema, minRows: 14 },
      { file: "steels.json", schema: steelRowSchema, minRows: 13 },
      { file: "green_trees.json", schema: greenTreeRowSchema, minRows: 60 },
      { file: "annuals.json", schema: annualRowSchema, minRows: 2 },
      { file: "emission_records.json", schema: emissionRecordRowSchema, minRows: 160 },
      { file: "emission_detail_items.json", schema: emissionDetailItemRowSchema, minRows: 45 },
      { file: "emission_steel_items.json", schema: emissionSteelItemRowSchema, minRows: 45 },
      { file: "articles.json", schema: articleRowSchema, minRows: 29 },
      { file: "customer_article_reads.json", schema: customerArticleReadRowSchema, minRows: 1 },
      { file: "site_settings.json", schema: siteSettingsRowSchema, minRows: 1 },
    ];

    for (const { file, schema, minRows } of specs) {
      const rows = readMockJson(file);
      expect(rows.length, `${file} expected >= ${minRows} rows`).toBeGreaterThanOrEqual(minRows);
      const parsed = z.array(schema).safeParse(rows);
      expect(
        parsed.success,
        `${file} schema validation failed: ${parsed.success ? "" : parsed.error.message}`,
      ).toBe(true);
    }
  });

  it("preserves both news (contents) and guides/terms (services) inside articles.json", () => {
    const articles = z.array(articleRowSchema).parse(readMockJson("articles.json"));
    const fromContents = articles.filter((a) => a.legacy_source === "contents");
    const fromServices = articles.filter((a) => a.legacy_source === "services");
    expect(fromContents.length).toBeGreaterThanOrEqual(27);
    expect(fromServices.length).toBeGreaterThanOrEqual(2);
  });

  it("contains zero real password hashes or un-anonymized customer emails in repo-committed seeds/mocks", () => {
    const seedSql = fs.readFileSync(SEED_SQL_PATH, "utf8");
    expect(seedSql).toContain("SET LOCAL search_path = cic_netzero, public;");
    expect(seedSql).toContain("ON CONFLICT (legacy_id) DO UPDATE SET");
    expect(seedSql).toContain("ON CONFLICT (legacy_source, legacy_id) DO UPDATE SET");
    expect(seedSql).not.toMatch(/\$2y\$\d{2}\$/);

    const customers = z
      .array(customerProfileRowSchema)
      .parse(readMockJson("customer_profiles.json"));
    for (const c of customers) {
      expect(c.email.endsWith("@mock.netzero.local")).toBe(true);
      expect(c.phone_number).toBeNull();
    }
  });
});
