#!/usr/bin/env node
/**
 * Applies SQL migrations in `supabase/migrations/` sequentially against `DATABASE_URL`.
 * Strictly isolated inside schema `cic_netzero` (never touches `public`, `cic_robotics`, or `auth`).
 *
 * Flags:
 *   --dry-run   Validate & list pending migrations without touching DB
 *   --seed      Also apply `supabase/seed.sql` after migrations
 *   --reset     Drop & recreate ONLY schema `cic_netzero` (BLOCKED on NODE_ENV=production)
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const MIGRATIONS_DIR = path.join(ROOT_DIR, "supabase", "migrations");
const SEED_FILE = path.join(ROOT_DIR, "supabase", "seed.sql");

function loadMigrationFiles() {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort();
}

function sha256(content) {
  return crypto.createHash("sha256").update(content).digest("hex");
}

async function run() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const withSeed = args.has("--seed");
  const doReset = args.has("--reset");

  const files = loadMigrationFiles();
  console.log(`[db:migrate] Tìm thấy ${files.length} tệp migration trong supabase/migrations/`);

  if (dryRun) {
    for (const f of files) {
      const content = fs.readFileSync(path.join(MIGRATIONS_DIR, f), "utf8");
      console.log(`  [DRY-RUN] ${f} (${sha256(content).slice(0, 12)})`);
    }
    if (withSeed) {
      console.log(`  [DRY-RUN] seed.sql exists=${fs.existsSync(SEED_FILE)}`);
    }
    return;
  }

  if (doReset && process.env.NODE_ENV === "production") {
    console.error("[db:migrate] BỊ CHẶN: Nghiêm cấm chạy --reset trên NODE_ENV=production.");
    process.exit(1);
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("[db:migrate] Thiếu biến môi trường DATABASE_URL.");
    process.exit(1);
  }

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    if (doReset) {
      console.log("[db:migrate] Resetting ONLY schema cic_netzero...");
      await client.query("DROP SCHEMA IF EXISTS cic_netzero CASCADE;");
    }

    await client.query("CREATE SCHEMA IF NOT EXISTS cic_netzero;");
    await client.query(`
      CREATE TABLE IF NOT EXISTS cic_netzero._migrations (
        filename TEXT PRIMARY KEY,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    const appliedRes = await client.query(
      "SELECT filename, checksum FROM cic_netzero._migrations;",
    );
    const applied = new Map(appliedRes.rows.map((r) => [r.filename, r.checksum]));

    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
      const hash = sha256(sql);
      if (applied.has(file)) {
        if (applied.get(file) !== hash) {
          throw new Error(
            `Checksum mismatch cho migration đã chạy: ${file}. Tạo file migration mới thay vì sửa file cũ.`,
          );
        }
        console.log(`  [SKIP] ${file}`);
        continue;
      }

      console.log(`  [APPLY] ${file}`);
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query(
          "INSERT INTO cic_netzero._migrations (filename, checksum) VALUES ($1, $2) ON CONFLICT (filename) DO NOTHING;",
          [file, hash],
        );
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }

    if (withSeed) {
      if (!fs.existsSync(SEED_FILE)) {
        throw new Error("Không tìm thấy supabase/seed.sql. Chạy `npm run db:extract-mysql` trước.");
      }
      console.log("  [SEED] Đang nạp supabase/seed.sql vào cic_netzero...");
      const seedSql = fs.readFileSync(SEED_FILE, "utf8");
      await client.query(seedSql);
      console.log("  [SEED] Hoàn tất nạp dữ liệu.");
    }

    console.log("[db:migrate] PASSED – Hoàn tất migration schema cic_netzero.");
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error("[db:migrate] FAILED:", err.message);
  process.exit(1);
});
