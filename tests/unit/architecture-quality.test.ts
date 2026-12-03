import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";

const SRC_ROOT = path.resolve(__dirname, "../../src");

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (
      entry.isFile() &&
      (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))
    ) {
      results.push(fullPath);
    }
  }
  return results;
}

function toRel(fullPath: string): string {
  return path.relative(SRC_ROOT, fullPath).replace(/\\/g, "/");
}

describe("CIC NetZero Architecture & Code Quality Guards", () => {
  const allFiles = walkFiles(SRC_ROOT);

  it("AQ-01: enforces hard 500-line ceiling across all src/** .ts and .tsx files", () => {
    const violations: string[] = [];
    for (const file of allFiles) {
      const lineCount = fs.readFileSync(file, "utf8").split(/\r?\n/).length;
      if (lineCount > 500) {
        violations.push(`${toRel(file)} (${lineCount} lines)`);
      }
    }
    expect(violations).toEqual([]);
  });

  it("AQ-02: enforces unidirectional layers (config -> lib -> features -> components -> app)", () => {
    const violations: string[] = [];
    for (const file of allFiles) {
      const rel = toRel(file);
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);

      if (rel.startsWith("config/")) {
        for (const line of lines) {
          if (/@\/(features|components|app)\//.test(line)) {
            violations.push(`${rel}: ${line.trim()}`);
          }
        }
      }
      if (rel.startsWith("lib/") || rel.startsWith("features/")) {
        for (const line of lines) {
          if (/@\/(components|app)\//.test(line)) {
            violations.push(`${rel}: ${line.trim()}`);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("AQ-03: blocks direct imports of mock.repo, db.repo, mocks/data, or supabase in app/** and components/**", () => {
    const violations: string[] = [];
    for (const file of allFiles) {
      const rel = toRel(file);
      if (!rel.startsWith("app/") && !rel.startsWith("components/")) continue;

      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      for (const line of lines) {
        if (
          /@\/features\/[^/]+\/(mock\.repo|db\.repo)\b/.test(line) ||
          /@\/mocks\/data\//.test(line) ||
          /@\/lib\/supabase\b/.test(line) ||
          /@supabase\/supabase-js\b/.test(line)
        ) {
          violations.push(`${rel}: ${line.trim()}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("AQ-04: keeps shared UI primitives (src/components/ui/**) domain-agnostic", () => {
    const uiFiles = walkFiles(path.join(SRC_ROOT, "components/ui"));
    const violations: string[] = [];
    for (const file of uiFiles) {
      const rel = toRel(file);
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      for (const line of lines) {
        if (/@\/features\//.test(line) || /@\/components\/admin\//.test(line)) {
          violations.push(`${rel}: ${line.trim()}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("AQ-05: requires all page.tsx and layout.tsx files to be Server Components exporting SEO metadata", () => {
    const appFiles = walkFiles(path.join(SRC_ROOT, "app"));
    const clientViolations: string[] = [];
    const metadataViolations: string[] = [];

    for (const file of appFiles) {
      const base = path.basename(file);
      if (base !== "page.tsx" && base !== "layout.tsx") continue;

      const rel = toRel(file);
      const content = fs.readFileSync(file, "utf8");
      if (/^\s*["']use client["']/m.test(content)) {
        clientViolations.push(rel);
      }
      if (
        !/export\s+(const\s+metadata|async\s+function\s+generateMetadata)/.test(
          content,
        )
      ) {
        metadataViolations.push(rel);
      }
    }
    expect(clientViolations).toEqual([]);
    expect(metadataViolations).toEqual([]);
  });

  it("AQ-06: centralizes revalidatePath exclusively in src/lib/revalidate-public-paths.ts", () => {
    const violations: string[] = [];
    for (const file of allFiles) {
      const rel = toRel(file);
      if (rel === "lib/revalidate-public-paths.ts") continue;
      const content = fs.readFileSync(file, "utf8");
      if (/\brevalidatePath\s*\(/.test(content)) {
        violations.push(rel);
      }
    }
    expect(violations).toEqual([]);
  });

  it("AQ-07: bans browser native dialogs, hardcoded hex colors, and sub-12px fonts in UI", () => {
    const violations: string[] = [];
    for (const file of allFiles) {
      const rel = toRel(file);
      const content = fs.readFileSync(file, "utf8");

      if (/\bwindow\.(confirm|alert|prompt)\s*\(/.test(content)) {
        violations.push(`${rel}: native browser dialog forbidden`);
      }

      if (rel.startsWith("app/") || rel.startsWith("components/")) {
        if (/(?:bg|text|border|ring)-\[#[0-9a-fA-F]{3,8}\]/.test(content)) {
          violations.push(`${rel}: hardcoded hex color in Tailwind class`);
        }
        if (/text-\[(?:[1-9]|1[01])px\]/.test(content)) {
          violations.push(`${rel}: tiny font size (<12px) forbidden`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("AQ-08: keeps src/features/ghg-engine/** strictly pure (zero DB, Supabase, Next.js, or React imports; <= 350 lines)", () => {
    const engineFiles = walkFiles(path.join(SRC_ROOT, "features/ghg-engine"));
    expect(engineFiles.length).toBeGreaterThanOrEqual(14);

    const violations: string[] = [];
    for (const file of engineFiles) {
      const rel = toRel(file);
      const content = fs.readFileSync(file, "utf8");
      const lineCount = content.split(/\r?\n/).length;
      if (lineCount > 350) {
        violations.push(`${rel}: exceeds 350-line pure engine budget (${lineCount} lines)`);
      }
      if (/from\s+["'](?:@\/lib\/supabase|@supabase\/supabase-js|next\/|react|server-only)/.test(content)) {
        violations.push(`${rel}: forbidden framework/DB import in pure ghg-engine`);
      }
    }
    expect(violations).toEqual([]);
  });

  it("AQ-09: enforces complete 5-file structure for all domain feature modules and blocks cross-feature repo imports", () => {
    const requiredFeatures = [
      "master-data",
      "companies",
      "customers",
      "emissions",
      "articles",
      "admin-users",
      "cms",
    ];
    const requiredFiles = [
      "schema.ts",
      "repository.ts",
      "mock.repo.ts",
      "db.repo.ts",
      "service.ts",
    ];

    const missing: string[] = [];
    for (const feat of requiredFeatures) {
      for (const reqFile of requiredFiles) {
        const full = path.join(SRC_ROOT, "features", feat, reqFile);
        if (!fs.existsSync(full)) {
          missing.push(`features/${feat}/${reqFile}`);
        }
      }
    }
    expect(missing).toEqual([]);

    const crossFeatureViolations: string[] = [];
    for (const file of allFiles) {
      const rel = toRel(file);
      const featMatch = rel.match(/^features\/([^/]+)\//);
      if (!featMatch) continue;
      const currentFeature = featMatch[1];
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      for (const line of lines) {
        const imp = line.match(
          /@\/features\/([^/]+)\/(repository|mock\.repo|db\.repo)\b/,
        );
        if (imp && imp[1] !== currentFeature) {
          crossFeatureViolations.push(`${rel}: ${line.trim()}`);
        }
      }
    }
    expect(crossFeatureViolations).toEqual([]);
  });
});
