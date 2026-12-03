import fs from "node:fs";
import path from "node:path";

export function resolveSafePublicImageUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^data:image\/(?:png|jpeg|webp|svg\+xml);base64,/i.test(trimmed)) {
    return trimmed;
  }
  if (/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/storage\/v1\/object\/public\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^https?:\/\/(?:localhost|127\.0\.0\.1)/i.test(trimmed)) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const localFull = path.join(process.cwd(), "public", normalized.slice(1));
  if (!fs.existsSync(localFull)) {
    return null;
  }
  return normalized;
}

/**
 * Sanitizes article HTML from CMS/legacy MySQL dumps:
 * - Removes `<script>`, `<iframe>`, `<object>`, `<embed>` tags and inline `on*` handlers.
 * - Drops broken legacy local image tags (`localhost` / `127.0.0.1` or missing local `images/uploads/...`).
 */
export function sanitizeArticleHtml(rawHtml: string | null): string {
  if (!rawHtml) return "";

  let cleaned = rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<(iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");

  // Drop broken localhost/127.0.0.1 images or missing local static files
  cleaned = cleaned.replace(
    /<img\b[^>]*src\s*=\s*["']([^"']+)["'][^>]*>/gi,
    (fullTag, src: string) => {
      if (/^https?:\/\/(?:localhost|127\.0\.0\.1)/i.test(src)) {
        return "";
      }
      if (/^https?:\/\//i.test(src)) {
        return fullTag;
      }
      const normalized = src.startsWith("/") ? src : `/${src}`;
      const localFull = path.join(process.cwd(), "public", normalized.slice(1));
      if (!fs.existsSync(localFull)) {
        return "";
      }
      return fullTag.replace(src, normalized);
    },
  );

  return cleaned.trim();
}
