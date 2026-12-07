#!/usr/bin/env node
/**
 * Đồng bộ toàn bộ ảnh tĩnh / fallback (`public/images/**`) và hồ sơ minh chứng local
 * (`.local-private-docs/**`) lên Supabase Storage buckets (`cic-netzero-public` &
 * `cic-netzero-private-docs`) khi triển khai hoặc chuyển sang Supabase Production mới.
 *
 * Cách dùng:
 *   npm run storage:sync:dry
 *   npm run storage:sync
 *   node scripts/sync-storage-to-supabase.mjs --rewrite-db-urls
 */

import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

function loadEnvFiles() {
  for (const name of [".env.local", ".env"]) {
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

const MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".xls": "application/vnd.ms-excel",
};

function detectContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_BY_EXT[ext] ?? "application/octet-stream";
}

async function walkFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  const out = [];
  const entries = await fsp.readdir(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await walkFiles(full)));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function buildPublicPlan(publicImagesDir, files) {
  const uploadsMediaPrefix = "uploads/media/";
  return files.map((fullPath) => {
    const rel = path.relative(publicImagesDir, fullPath).replace(/\\/g, "/");
    const objectPath = rel.startsWith(uploadsMediaPrefix)
      ? rel.slice("uploads/".length)
      : `legacy/images/${rel}`;
    return {
      fullPath,
      objectPath,
      contentType: detectContentType(fullPath),
      sizeBytes: fs.statSync(fullPath).size,
    };
  });
}

function buildPrivatePlan(privateRootDir, files) {
  return files.map((fullPath) => {
    const rel = path.relative(privateRootDir, fullPath).replace(/\\/g, "/");
    return {
      fullPath,
      objectPath: rel,
      contentType: detectContentType(fullPath),
      sizeBytes: fs.statSync(fullPath).size,
    };
  });
}

async function rewriteDatabaseUrls(publicBucket) {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    console.log("[storage:sync] Bỏ qua --rewrite-db-urls vì chưa có DATABASE_URL.");
    return;
  }

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const pattern = `https?://[^/]+/storage/v1/object/public/${publicBucket}/`;
    const replacement = `/media/${publicBucket}/`;

    const updates = [
      `UPDATE cic_netzero.media_assets SET public_url = regexp_replace(public_url, $1, $2) WHERE public_url ~ $1`,
      `UPDATE cic_netzero.banners SET image_url = regexp_replace(image_url, $1, $2) WHERE image_url ~ $1`,
      `UPDATE cic_netzero.articles SET image_url = regexp_replace(image_url, $1, $2) WHERE image_url ~ $1`,
      `UPDATE cic_netzero.emission_records SET document_path = substr(document_path, 7) WHERE document_path LIKE 'local:%'`,
    ];

    let totalUpdated = 0;
    for (let i = 0; i < updates.length; i++) {
      const res =
        i < 3
          ? await client.query(updates[i], [pattern, replacement])
          : await client.query(updates[i]);
      totalUpdated += res.rowCount ?? 0;
    }
    console.log(`[storage:sync] Đã chuẩn hóa ${totalUpdated} bản ghi DB không phụ thuộc domain Supabase cũ.`);
  } finally {
    await client.end();
  }
}

async function run() {
  loadEnvFiles();
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const rewriteDb = args.has("--rewrite-db-urls");

  const publicBucket = process.env.SUPABASE_STORAGE_BUCKET || "cic-netzero-public";
  const privateBucket =
    process.env.SUPABASE_PRIVATE_DOCS_BUCKET || "cic-netzero-private-docs";

  const publicImagesDir = path.join(ROOT_DIR, "public", "images");
  const privateDocsDir = path.join(ROOT_DIR, ".local-private-docs");

  const [publicFiles, privateFiles] = await Promise.all([
    walkFiles(publicImagesDir),
    walkFiles(privateDocsDir),
  ]);

  const publicPlan = buildPublicPlan(publicImagesDir, publicFiles);
  const privatePlan = buildPrivatePlan(privateDocsDir, privateFiles);

  const totalBytes = [...publicPlan, ...privatePlan].reduce(
    (sum, item) => sum + item.sizeBytes,
    0,
  );
  console.log(
    `[storage:sync] Phát hiện ${publicPlan.length} ảnh public (-> ${publicBucket}) và ${privatePlan.length} minh chứng private (-> ${privateBucket}), tổng ${(totalBytes / (1024 * 1024)).toFixed(2)} MB.`,
  );

  if (dryRun) {
    console.log("[storage:sync] DRY RUN – 5 tệp public mẫu:");
    for (const item of publicPlan.slice(0, 5)) {
      console.log(`  - ${item.objectPath} (${item.contentType}, ${item.sizeBytes} B)`);
    }
    if (privatePlan.length > 0) {
      console.log("[storage:sync] DRY RUN – minh chứng private mẫu:");
      for (const item of privatePlan.slice(0, 5)) {
        console.log(`  - ${item.objectPath} (${item.contentType}, ${item.sizeBytes} B)`);
      }
    }
    return;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "[storage:sync] LỖI: Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong môi trường.",
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: buckets, error: bucketErr } = await supabase.storage.listBuckets();
  if (bucketErr) {
    console.error(
      `[storage:sync] LỖI: Không thể kết nối Supabase Storage (${bucketErr.message}). Hãy đảm bảo dịch vụ Storage đang chạy hoặc dự án Supabase Cloud đã mở.`,
    );
    process.exit(1);
  }

  const existingNames = new Set((buckets ?? []).map((b) => b.name));
  for (const required of [publicBucket, privateBucket]) {
    if (!existingNames.has(required)) {
      console.error(
        `[storage:sync] Thiếu bucket "${required}". Hãy chạy npm run db:migrate (file 0006_rls_and_storage.sql) trước khi sync.`,
      );
      process.exit(1);
    }
  }

  let uploadedCount = 0;
  for (const task of [
    ...publicPlan.map((p) => ({ ...p, bucket: publicBucket })),
    ...privatePlan.map((p) => ({ ...p, bucket: privateBucket })),
  ]) {
    const bytes = await fsp.readFile(task.fullPath);
    const { error } = await supabase.storage
      .from(task.bucket)
      .upload(task.objectPath, bytes, {
        contentType: task.contentType,
        upsert: true,
      });
    if (error) {
      throw new Error(
        `Upload thất bại (${task.bucket}/${task.objectPath}): ${error.message}`,
      );
    }
    uploadedCount += 1;
  }

  console.log(`[storage:sync] HOÀN TẤT: Đã đồng bộ ${uploadedCount} tệp lên Supabase Storage.`);

  if (rewriteDb) {
    await rewriteDatabaseUrls(publicBucket);
  }
}

run().catch((err) => {
  console.error("[storage:sync] Thất bại:", err instanceof Error ? err.message : err);
  process.exit(1);
});
