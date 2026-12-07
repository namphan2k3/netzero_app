import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

const PUBLIC_ROOT = path.resolve(process.cwd(), "public");
const UPLOADS_ROOT = path.resolve(PUBLIC_ROOT, "images", "uploads");

export const PUBLIC_MEDIA_BUCKET = env.SUPABASE_STORAGE_BUCKET;

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
};

export function detectMediaContentType(objectPath: string): string {
  const ext = path.extname(objectPath).toLowerCase();
  return MIME_BY_EXT[ext] ?? "application/octet-stream";
}

export function buildPublicMediaRouteUrl(
  objectPath: string,
  bucket: string = PUBLIC_MEDIA_BUCKET,
): string {
  const cleanObject = objectPath.trim().replace(/^\/+/, "");
  return `/media/${bucket}/${cleanObject}`;
}

export function sanitizeMediaObjectSegments(segments: string[]): string | null {
  if (!Array.isArray(segments) || segments.length === 0) return null;
  const clean: string[] = [];
  for (const seg of segments) {
    const trimmed = seg.trim();
    if (
      !trimmed ||
      trimmed === "." ||
      trimmed === ".." ||
      trimmed.includes("..") ||
      trimmed.includes("\\") ||
      /[\x00-\x1f]/.test(trimmed)
    ) {
      return null;
    }
    clean.push(trimmed);
  }
  return clean.join("/");
}

export async function readLocalPublicMediaFallback(
  objectPath: string,
): Promise<{ bytes: Buffer; contentType: string } | null> {
  const clean = sanitizeMediaObjectSegments(objectPath.split("/"));
  if (!clean) return null;

  const candidates = [
    path.resolve(UPLOADS_ROOT, clean),
    path.resolve(PUBLIC_ROOT, clean),
  ];

  for (const candidate of candidates) {
    if (!candidate.startsWith(`${PUBLIC_ROOT}${path.sep}`)) {
      continue;
    }
    try {
      const bytes = await fs.readFile(candidate);
      return { bytes, contentType: detectMediaContentType(candidate) };
    } catch {
      // Try next local candidate
    }
  }
  return null;
}

export async function savePublicMediaFallback(
  objectPath: string,
  buffer: Buffer,
): Promise<string> {
  const clean = sanitizeMediaObjectSegments(objectPath.split("/"));
  if (!clean) {
    throw new Error("Đường dẫn tệp ảnh không hợp lệ.");
  }
  const dest = path.resolve(UPLOADS_ROOT, clean);
  if (!dest.startsWith(`${UPLOADS_ROOT}${path.sep}`)) {
    throw new Error("Đường dẫn lưu ảnh vượt ngoài thư mục cho phép.");
  }
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, buffer);
  return dest;
}

export async function removePublicMediaFallback(objectPath: string): Promise<void> {
  const clean = sanitizeMediaObjectSegments(objectPath.split("/"));
  if (!clean) return;
  const target = path.resolve(UPLOADS_ROOT, clean);
  if (!target.startsWith(`${UPLOADS_ROOT}${path.sep}`)) return;
  await fs.unlink(target).catch(() => undefined);
}
