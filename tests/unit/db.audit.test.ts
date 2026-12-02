import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";

const MIGRATIONS_DIR = path.resolve(__dirname, "../../supabase/migrations");

describe("Phase 1 Audit Log, Updated_At Triggers & Atomic RPC Safety", () => {
  it("defines audit_logs, system_error_logs, resolve_request_actor_id, set_updated_at, and log_audit_event", () => {
    const mig0001 = fs.readFileSync(
      path.join(MIGRATIONS_DIR, "0001_core_schema_and_audit.sql"),
      "utf8",
    );
    expect(mig0001).toContain("cic_netzero.audit_logs");
    expect(mig0001).toContain("cic_netzero.system_error_logs");
    expect(mig0001).toContain("x-cic-actor-id");
    expect(mig0001).toContain("cic_netzero.set_updated_at()");
    expect(mig0001).toContain("cic_netzero.log_audit_event()");
  });

  it("attaches audit triggers on core domain tables across migrations 0002-0005", () => {
    const mig0002 = fs.readFileSync(path.join(MIGRATIONS_DIR, "0002_auth_and_tenants.sql"), "utf8");
    const mig0003 = fs.readFileSync(path.join(MIGRATIONS_DIR, "0003_ghg_master_data.sql"), "utf8");
    const mig0004 = fs.readFileSync(path.join(MIGRATIONS_DIR, "0004_ghg_emission_records.sql"), "utf8");
    const mig0005 = fs.readFileSync(path.join(MIGRATIONS_DIR, "0005_cms_and_seo.sql"), "utf8");

    expect(mig0002).toContain("trg_company_memberships_audit");
    expect(mig0003).toContain("log_audit_event()");
    expect(mig0004).toContain("trg_emission_records_audit");
    expect(mig0004).toContain("trg_emission_detail_items_audit");
    expect(mig0004).toContain("trg_emission_steel_items_audit");
    expect(mig0005).toContain("log_audit_event()");
  });

  it("defines atomic batch write and dashboard aggregation RPCs in migration 0007", () => {
    const mig0007 = fs.readFileSync(
      path.join(MIGRATIONS_DIR, "0007_atomic_rpc_functions.sql"),
      "utf8",
    );
    expect(mig0007).toContain("cic_netzero.create_emission_batch");
    expect(mig0007).toContain("cic_netzero.bulk_soft_delete_emissions");
    expect(mig0007).toContain("cic_netzero.get_company_monthly_emissions");
    expect(mig0007).toContain("cic_netzero.get_company_scope_summary");
  });
});
