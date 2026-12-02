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
    const res = await client.query(`SELECT * FROM cic_netzero.${tbl};`);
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
    for (const tbl of TABLES_IN_ORDER) {
      const rows = snapshot.tables?.[tbl] ?? [];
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
