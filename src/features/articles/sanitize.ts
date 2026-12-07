import fs from "node:fs";
import path from "node:path";
import { resolvePublicAssetUrl } from "@/lib/format";

export function resolveSafePublicImageUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^data:image\/(?:png|jpeg|webp|svg\+xml);base64,/i.test(trimmed)) {
    return trimmed;
  }
  const normalizedStorageUrl = resolvePublicAssetUrl(trimmed);
  if (normalizedStorageUrl.startsWith("/media/cic-netzero-public/")) {
    return normalizedStorageUrl;
  }
  if (/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/images\/default-image\.jpg$/i.test(trimmed)) {
    const defFull = path.join(process.cwd(), "public", "images", "default-image.jpg");
    return fs.existsSync(defFull) ? "/images/default-image.jpg" : null;
  }
  if (/^https?:\/\/(?:localhost|127\.0\.0\.1)/i.test(trimmed)) return null;

  const resolved = normalizedStorageUrl;
  if (!resolved) return null;
  if (/^https?:\/\//i.test(resolved)) return resolved;

  const localFull = path.join(process.cwd(), "public", resolved.slice(1));
  if (!fs.existsSync(localFull)) {
    return null;
  }
  return resolved;
}

/**
 * Sanitizes article HTML from CMS/legacy MySQL dumps:
 * - Removes `<script>`, `<iframe>`, `<object>`, `<embed>` tags and inline `on*` handlers.
 * - Rewrites legacy `app.netzero2050.vn/public/images/...` & relative paths to verified local `/images/...`.
 * - Drops broken localhost/missing local static images.
 */
export function sanitizeArticleHtml(rawHtml: string | null): string {
  if (!rawHtml) return "";

  let cleaned = rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<(iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");

  cleaned = cleaned.replace(
    /<img\b[^>]*src\s*=\s*["']([^"']+)["'][^>]*>/gi,
    (fullTag, src: string) => {
      const safeUrl = resolveSafePublicImageUrl(src);
      if (!safeUrl) {
        return "";
      }
      return fullTag.replace(src, safeUrl);
    },
  );

  return cleaned.trim();
}
