#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = process.cwd();

const REQUIRED_FILES = [
  "AGENTS.md",
  ".env.example",
  "next.config.mjs",
  "tailwind.config.ts",
  "tsconfig.json",
  "vitest.config.ts",
  ".agent/rules/01-project.md",
  ".agent/rules/02-architecture.md",
  ".agent/rules/03-code-style.md",
  ".agent/rules/04-do-and-dont.md",
  ".agent/workflows/before-commit.md",
  "docs/00-bat-dau-tu-day.md",
  "docs/02-data-model.md",
  "docs/03-kien-truc.md",
  "docs/04-task-board.md",
  "docs/11-nhat-ky-update-production.md",
  "docs/phases/README.md",
  "docs/phases/phase-00-foundation.md",
  "docs/phases/phase-01-database-and-migration.md",
  "docs/phases/phase-02-ghg-calculation-engine.md",
  "docs/phases/phase-03-auth-and-saas-frontend.md",
  "docs/phases/phase-04-spreadsheets-and-reports.md",
  "docs/phases/phase-05-admin-cms-and-deploy.md",
  "supabase/migrations/0001_core_schema_and_audit.sql",
  "supabase/migrations/0002_auth_and_tenants.sql",
  "supabase/migrations/0003_ghg_master_data.sql",
  "supabase/migrations/0004_ghg_emission_records.sql",
  "supabase/migrations/0005_cms_and_seo.sql",
  "supabase/migrations/0006_rls_and_storage.sql",
  "supabase/migrations/0007_atomic_rpc_functions.sql",
  "supabase/seed.sql",
  "scripts/migrate-db.mjs",
  "scripts/migrate-from-mysql-dump.mjs",
  "scripts/backup-restore-db.mjs",
  "src/config/site.ts",
  "src/lib/db-schemas.ts",
  "src/lib/env.ts",
  "src/lib/logger.ts",
  "src/lib/types.ts",
  "src/lib/supabase.ts",
  "src/lib/repo-factory.ts",
  "src/lib/revalidate-public-paths.ts",
  "src/lib/auth/session-token.ts",
  "src/lib/auth/tenant-guard.ts",
  "src/lib/mail.ts",
  "src/lib/logger-db-sink.ts",
  "src/features/system/service.ts",
  "src/features/master-data/service.ts",
  "src/features/companies/service.ts",
  "src/features/customers/service.ts",
  "src/features/emissions/service.ts",
  "src/features/articles/service.ts",
  "src/app/api/master-data/summary/route.ts",
  "src/features/ghg-engine/index.ts",
  "src/features/ghg-engine/shared/units.ts",
  "src/features/ghg-engine/shared/gwp.ts",
  "src/features/ghg-engine/scope1/fixed-combustion.ts",
  "src/features/ghg-engine/scope1/mobile-combustion.ts",
  "src/features/ghg-engine/scope1/leak-mcl.ts",
  "src/features/ghg-engine/scope1/leak-pccc.ts",
  "src/features/ghg-engine/scope1/leak-xlnt.ts",
  "src/features/ghg-engine/scope1/process-cement.ts",
  "src/features/ghg-engine/scope1/process-steel.ts",
  "src/features/ghg-engine/scope1/process-coal.ts",
  "src/features/ghg-engine/scope2/electricity.ts",
  "src/features/ghg-engine/scope2/steam.ts",
  "src/features/ghg-engine/absorption/green-tree.ts",
  "src/app/layout.tsx",
  "src/app/page.tsx",
  "src/app/api/health/route.ts",
];

const missing = REQUIRED_FILES.filter(
  (rel) => !fs.existsSync(path.join(ROOT_DIR, rel)),
);

if (missing.length > 0) {
  console.error("[CI Smoke Test] FAILED – Thiếu các tệp nền tảng bắt buộc:");
  for (const file of missing) {
    console.error(`  - ${file}`);
  }
  process.exit(1);
}

console.log(
  `[CI Smoke Test] PASSED – Đầy đủ ${REQUIRED_FILES.length}/${REQUIRED_FILES.length} tệp nền tảng Phase 0–3A.`,
);
