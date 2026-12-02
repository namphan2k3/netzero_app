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
  "src/config/site.ts",
  "src/lib/env.ts",
  "src/lib/logger.ts",
  "src/lib/types.ts",
  "src/lib/supabase.ts",
  "src/lib/repo-factory.ts",
  "src/lib/revalidate-public-paths.ts",
  "src/features/system/service.ts",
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
  `[CI Smoke Test] PASSED – Đầy đủ ${REQUIRED_FILES.length}/${REQUIRED_FILES.length} tệp nền tảng Phase 0.`,
);
