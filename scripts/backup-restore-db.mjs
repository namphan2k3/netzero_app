#!/usr/bin/env node
/**
 * Schema-isolated JSON backup & restore tool for `cic_netzero` only.
 * Usage:
 *   node scripts/backup-restore-db.mjs backup
 *   node scripts/backup-restore-db.mjs restore [snapshot-file]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const BACKUP_DIR = path.join(ROOT_DIR, "supabase", "backups");

function loadEnvFiles() {
  for (const name of [".env.local", ".env.production", ".env"]) {
    const filePath = path.join(ROOT_DIR, name);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env) || !process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const BACKUP_ORDER_BY = {
  customer_profiles: "ORDER BY parent_customer_id NULLS FIRST, created_at ASC",
  scopes: "ORDER BY parent_id NULLS FIRST, sort ASC, created_at ASC",
  emissions: "ORDER BY parent_id NULLS FIRST, sort ASC, created_at ASC",
  gases: "ORDER BY parent_id NULLS FIRST, sort ASC, created_at ASC",
  steels: "ORDER BY parent_id NULLS FIRST, sort ASC, created_at ASC",
};

function sortRowsParentsFirst(rows) {
  return rows.slice().sort((a, b) => {
    const aHasParent = a.parent_id != null || a.parent_customer_id != null ? 1 : 0;
    const bHasParent = b.parent_id != null || b.parent_customer_id != null ? 1 : 0;
    return aHasParent - bHasParent;
  });
}

const TABLES_IN_ORDER = [
  "admin_profiles",
  "customer_profiles",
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

async function backup(client) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const snapshot = {
    schema: "cic_netzero",
    exportedAt: new Date().toISOString(),
    tables: {},
  };

  for (const tbl of TABLES_IN_ORDER) {
    const orderClause = BACKUP_ORDER_BY[tbl] ?? "";
    const res = await client.query(`SELECT * FROM cic_netzero.${tbl} ${orderClause};`);
    snapshot.tables[tbl] = res.rows;
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outFile = path.join(BACKUP_DIR, `snapshot-cic_netzero-${stamp}.json`);
  fs.writeFileSync(outFile, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  console.log(`[db:backup] PASSED -> ${outFile}`);
}

async function restore(client, fileArg) {
  if (!fileArg || !fs.existsSync(fileArg)) {
    throw new Error("Vui lòng chỉ định đường dẫn file snapshot hợp lệ để restore.");
  }
  const snapshot = JSON.parse(fs.readFileSync(fileArg, "utf8"));
  if (snapshot.schema !== "cic_netzero") {
    throw new Error(`Snapshot không thuộc schema cic_netzero (nhận: ${snapshot.schema}).`);
  }

  await client.query("BEGIN");
  try {
    await client.query("SET LOCAL search_path = cic_netzero, public;");
    await client.query("SET LOCAL cic_netzero.preserve_updated_at = 'on';");
    for (const tbl of TABLES_IN_ORDER) {
      const rows = sortRowsParentsFirst(snapshot.tables?.[tbl] ?? []);
      for (const row of rows) {
        const cols = Object.keys(row);
        if (!cols.length) continue;
        const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(", ");
        const values = cols.map((c) => row[c]);
        await client.query(
          `INSERT INTO cic_netzero.${tbl} (${cols.join(", ")}) VALUES (${placeholders}) ON CONFLICT (id) DO NOTHING;`,
          values,
        );
      }
    }
    await client.query("COMMIT");
    console.log(`[db:restore] PASSED từ ${fileArg}`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  }
}

async function run() {
  loadEnvFiles();
  const [cmd, fileArg] = process.argv.slice(2);
  if (cmd !== "backup" && cmd !== "restore") {
    console.error("Usage: node scripts/backup-restore-db.mjs <backup|restore> [file]");
    process.exit(1);
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("[db:backup-restore] Thiếu biến môi trường DATABASE_URL.");
    process.exit(1);
  }

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    if (cmd === "backup") await backup(client);
    else await restore(client, fileArg);
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error("[db:backup-restore] FAILED:", err.message);
  process.exit(1);
});
