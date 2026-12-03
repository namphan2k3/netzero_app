import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import {
  createPrivateDocumentSignedUrl,
  isSupabaseConfigured,
  uploadToPrivateDocsBucket,
} from "@/lib/storage/supabase-storage-bridge";
import { ensureUuid } from "@/lib/types";

export const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set([
  ".jpeg",
  ".jpg",
  ".png",
  ".webp",
  ".xlsx",
  ".xls",
  ".pdf",
]);

const MIME_BY_EXT: Record<string, string> = {
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".xls": "application/vnd.ms-excel",
  ".pdf": "application/pdf",
};

const LOCAL_PRIVATE_ROOT = path.resolve(process.cwd(), ".local-private-docs");

export function validateEvidenceFile(params: {
  fileName: string;
  sizeBytes: number;
}): { ok: true; ext: string; contentType: string } | { ok: false; error: string } {
  const ext = path.extname(params.fileName).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: "Định dạng không hỗ trợ. Chỉ chấp nhận JPEG, PNG, WEBP, XLSX, XLS, PDF.",
    };
  }
  if (params.sizeBytes <= 0) {
    return { ok: false, error: "Tệp minh chứng rỗng." };
  }
  if (params.sizeBytes > MAX_EVIDENCE_BYTES) {
    return { ok: false, error: "Kích thước tệp vượt quá giới hạn 5MB." };
  }
  return {
    ok: true,
    ext,
    contentType: MIME_BY_EXT[ext] ?? "application/octet-stream",
  };
}

function sanitizeSafeObjectPath(rawPath: string): string | null {
  const normalized = rawPath.trim().replace(/^\/+/, "").replace(/\\/g, "/");
  if (!normalized || normalized.includes("..")) return null;
  return normalized;
}

export async function uploadEvidenceDocument(params: {
  companyId: string;
  fileName: string;
  bytes: Uint8Array;
}): Promise<{ ok: boolean; objectPath: string | null; error: string | null }> {
  const check = validateEvidenceFile({
    fileName: params.fileName,
    sizeBytes: params.bytes.byteLength,
  });
  if (!check.ok) {
    return { ok: false, objectPath: null, error: check.error };
  }

  const safeId = ensureUuid();
  const objectPath = `evidences/${params.companyId}/${safeId}${check.ext}`;

  if (env.DATA_SOURCE === "db" && isSupabaseConfigured()) {
    const uploaded = await uploadToPrivateDocsBucket(
      objectPath,
      params.bytes,
      check.contentType,
    );
    if (uploaded.ok && uploaded.objectPath) {
      return { ok: true, objectPath: uploaded.objectPath, error: null };
    }
    logger.warn("Supabase private storage unavailable; falling back to protected local store", {
      module: "storage",
      action: "uploadEvidenceDocument",
      companyId: params.companyId,
      meta: { reason: uploaded.error },
    });
  }

  const localFull = path.join(LOCAL_PRIVATE_ROOT, objectPath);
  await fs.mkdir(path.dirname(localFull), { recursive: true });
  await fs.writeFile(localFull, params.bytes);
  return { ok: true, objectPath: `local:${objectPath}`, error: null };
}

export async function resolveEvidenceDownload(params: {
  recordId: string;
  documentPath: string;
  expiresInSec?: number;
}): Promise<{
  mode: "signed-url" | "stream";
  signedUrl: string;
  expiresInSec: number;
}> {
  const expiresInSec = Math.min(Math.max(params.expiresInSec ?? 900, 60), 1800);

  if (params.documentPath.startsWith("local:")) {
    return {
      mode: "stream",
      signedUrl: `/api/private-docs?recordId=${encodeURIComponent(params.recordId)}&download=1`,
      expiresInSec,
    };
  }

  if (env.DATA_SOURCE === "db" && isSupabaseConfigured()) {
    const res = await createPrivateDocumentSignedUrl(
      params.documentPath,
      expiresInSec,
    );
    if (res.ok && res.signedUrl) {
      return {
        mode: "signed-url",
        signedUrl: res.signedUrl,
        expiresInSec: res.expiresInSec,
      };
    }
  }

  return {
    mode: "stream",
    signedUrl: `/api/private-docs?recordId=${encodeURIComponent(params.recordId)}&download=1`,
    expiresInSec,
  };
}

export async function readLocalPrivateEvidence(
  documentPath: string,
): Promise<{ bytes: Uint8Array; fileName: string; contentType: string } | null> {
  const stripped = documentPath.startsWith("local:")
    ? documentPath.slice("local:".length)
    : documentPath;
  const safePath = sanitizeSafeObjectPath(stripped);
  if (!safePath) return null;

  const fullPath = path.resolve(LOCAL_PRIVATE_ROOT, safePath);
  if (!fullPath.startsWith(LOCAL_PRIVATE_ROOT)) return null;

  try {
    const buffer = await fs.readFile(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    return {
      bytes: new Uint8Array(buffer),
      fileName: path.basename(fullPath),
      contentType: MIME_BY_EXT[ext] ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
}
