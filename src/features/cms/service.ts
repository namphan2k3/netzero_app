import "server-only";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { getCmsRepo } from "@/lib/repo-factory";
import { revalidateNetZeroPaths } from "@/lib/revalidate-public-paths";
import {
  buildPublicMediaRouteUrl,
  PUBLIC_MEDIA_BUCKET,
  removePublicMediaFallback,
  savePublicMediaFallback,
} from "@/lib/storage/public-media";
import { getSupabaseClient } from "@/lib/supabase";
import {
  bannerUpsertSchema,
  MASKED_SECRET_PLACEHOLDER,
  maskMailSetup,
  mediaCreateSchema,
  pageUpsertSchema,
  seoRedirectUpsertSchema,
  siteSettingsUpdateSchema,
  slugifyVietnamese,
  type BannerUpsertInput,
  type MediaAssetEntity,
  type PageUpsertInput,
  type SeoRedirectUpsertInput,
  type SiteSettingsEntity,
  type SiteSettingsUpdateInput,
} from "./schema";

const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
]);

function safeRevalidate(paths: string[], ctx?: { requestId?: string; actorId?: string }) {
  try {
    revalidateNetZeroPaths(paths, ctx);
  } catch {
    // Ignore outside Next.js request lifecycle (e.g., Vitest unit runs)
  }
}

function validateImagePayload(buffer: Buffer, mimeType: string): void {
  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    throw new Error("Chỉ chấp nhận tệp ảnh JPEG, PNG, WEBP hoặc SVG an toàn.");
  }
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_MEDIA_BYTES) {
    throw new Error("Kích thước ảnh không hợp lệ (tối đa 5MB).");
  }
  if (mimeType === "image/jpeg") {
    if (buffer.length < 3 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
      throw new Error("Tệp JPEG không hợp lệ.");
    }
  } else if (mimeType === "image/png") {
    const sig = buffer.subarray(0, 4).toString("hex");
    if (sig !== "89504e47") {
      throw new Error("Tệp PNG không hợp lệ.");
    }
  } else if (mimeType === "image/webp") {
    const riff = buffer.subarray(0, 4).toString("ascii");
    const webp = buffer.subarray(8, 12).toString("ascii");
    if (riff !== "RIFF" || webp !== "WEBP") {
      throw new Error("Tệp WEBP không hợp lệ.");
    }
  } else if (mimeType === "image/svg+xml") {
    const text = buffer.toString("utf8");
    if (
      !/<svg\b/i.test(text) ||
      /<script\b|on[a-z]+\s*=|javascript:|<foreignObject\b/i.test(text)
    ) {
      throw new Error("Tệp SVG chứa mã kịch bản không an toàn hoặc sai định dạng.");
    }
  }
}

function normalizePathValue(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export const cmsService = {
  // ---- Banners ----
  async listBanners() {
    return getCmsRepo().listBanners();
  },

  async createBanner(params: {
    input: BannerUpsertInput;
    actorId: string;
    requestId?: string;
  }) {
    const parsed = bannerUpsertSchema.parse(params.input);
    const created = await getCmsRepo().createBanner(parsed);
    safeRevalidate(["/"], params);
    logger.info("Created CMS banner", {
      module: "cms.banners",
      action: "create",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { id: created.id },
    });
    return created;
  },

  async updateBanner(params: {
    id: string;
    input: Partial<BannerUpsertInput>;
    actorId: string;
    requestId?: string;
  }) {
    const parsed = bannerUpsertSchema.partial().parse(params.input);
    const updated = await getCmsRepo().updateBanner(params.id, parsed);
    if (updated) safeRevalidate(["/"], params);
    return updated;
  },

  async deleteBanner(params: { id: string; actorId: string; requestId?: string }) {
    const deleted = await getCmsRepo().deleteBanner(params.id);
    if (deleted) safeRevalidate(["/"], params);
    return deleted;
  },

  // ---- Pages ----
  async listPages() {
    return getCmsRepo().listPages();
  },

  async createPage(params: {
    input: PageUpsertInput;
    actorId: string;
    requestId?: string;
  }) {
    const parsed = pageUpsertSchema.parse(params.input);
    const slug = parsed.slug?.trim()
      ? slugifyVietnamese(parsed.slug)
      : slugifyVietnamese(parsed.title);
    const created = await getCmsRepo().createPage({ ...parsed, slug });
    safeRevalidate(["/", "/sitemap.xml"], params);
    return created;
  },

  async updatePage(params: {
    id: string;
    input: Partial<PageUpsertInput>;
    actorId: string;
    requestId?: string;
  }) {
    const parsed = pageUpsertSchema.partial().parse(params.input);
    const slug =
      parsed.slug !== undefined && parsed.slug.trim()
        ? slugifyVietnamese(parsed.slug)
        : undefined;
    const updated = await getCmsRepo().updatePage(params.id, {
      ...parsed,
      ...(slug ? { slug } : {}),
    });
    if (updated) safeRevalidate(["/", "/sitemap.xml"], params);
    return updated;
  },

  async deletePage(params: { id: string; actorId: string; requestId?: string }) {
    const deleted = await getCmsRepo().softDeletePage(params.id);
    if (deleted) safeRevalidate(["/", "/sitemap.xml"], params);
    return deleted;
  },

  // ---- Redirects ----
  async listRedirects() {
    return getCmsRepo().listRedirects();
  },

  async createRedirect(params: {
    input: SeoRedirectUpsertInput;
    actorId: string;
    requestId?: string;
  }) {
    const parsed = seoRedirectUpsertSchema.parse(params.input);
    return getCmsRepo().createRedirect({
      ...parsed,
      source_path: normalizePathValue(parsed.source_path),
      target_path: normalizePathValue(parsed.target_path),
    });
  },

  async updateRedirect(params: {
    id: string;
    input: Partial<SeoRedirectUpsertInput>;
    actorId: string;
    requestId?: string;
  }) {
    const parsed = seoRedirectUpsertSchema.partial().parse(params.input);
    return getCmsRepo().updateRedirect(params.id, {
      ...parsed,
      ...(parsed.source_path
        ? { source_path: normalizePathValue(parsed.source_path) }
        : {}),
      ...(parsed.target_path
        ? { target_path: normalizePathValue(parsed.target_path) }
        : {}),
    });
  },

  async deleteRedirect(params: { id: string; actorId: string; requestId?: string }) {
    return getCmsRepo().deleteRedirect(params.id);
  },

  // ---- Site Settings ----
  async getSiteSettingsRaw(): Promise<SiteSettingsEntity | null> {
    return getCmsRepo().getSiteSettings();
  },

  async getSiteSettingsForAdmin(): Promise<SiteSettingsEntity | null> {
    const settings = await getCmsRepo().getSiteSettings();
    if (!settings) return null;
    return {
      ...settings,
      mail_setup: maskMailSetup(settings.mail_setup),
    };
  },

  async updateSiteSettings(params: {
    input: SiteSettingsUpdateInput;
    actorId: string;
    requestId?: string;
  }): Promise<SiteSettingsEntity> {
    const parsed = siteSettingsUpdateSchema.parse(params.input);
    const existing = await getCmsRepo().getSiteSettings();

    // Preserve previous mail_setup if the caller echoed back masked placeholder
    let nextMailSetup = parsed.mail_setup;
    if (
      typeof nextMailSetup === "string" &&
      nextMailSetup.includes(MASKED_SECRET_PLACEHOLDER)
    ) {
      nextMailSetup = existing?.mail_setup ?? null;
    }

    const updated = await getCmsRepo().updateSiteSettings({
      ...parsed,
      mail_setup: nextMailSetup,
    });
    safeRevalidate(["/", "/tin-tuc", "/sitemap.xml"], params);
    logger.info("Updated site settings", {
      module: "cms.settings",
      action: "update",
      requestId: params.requestId,
      actorId: params.actorId,
    });
    return {
      ...updated,
      mail_setup: maskMailSetup(updated.mail_setup),
    };
  },

  // ---- Media Library ----
  async listMedia(): Promise<MediaAssetEntity[]> {
    return getCmsRepo().listMedia();
  },

  async uploadMedia(params: {
    fileName: string;
    mimeType: string;
    buffer: Buffer;
    alt?: string | null;
    actorId: string;
    requestId?: string;
  }): Promise<MediaAssetEntity> {
    validateImagePayload(params.buffer, params.mimeType);

    const ext =
      params.mimeType === "image/png"
        ? "png"
        : params.mimeType === "image/webp"
          ? "webp"
          : params.mimeType === "image/svg+xml"
            ? "svg"
            : "jpg";
    const baseName = slugifyVietnamese(
      params.fileName.replace(/\.[^.]+$/, ""),
    ).slice(0, 60);
    const objectPath = `media/${new Date().toISOString().slice(0, 7)}/${Date.now()}-${baseName}.${ext}`;

    let publicUrl: string;
    if (env.DATA_SOURCE === "db") {
      publicUrl = buildPublicMediaRouteUrl(objectPath, PUBLIC_MEDIA_BUCKET);
      let uploadedToRemote = false;
      try {
        const supabase = getSupabaseClient();
        const { error } = await supabase.storage
          .from(PUBLIC_MEDIA_BUCKET)
          .upload(objectPath, params.buffer, {
            contentType: params.mimeType,
            upsert: false,
          });
        if (!error) {
          uploadedToRemote = true;
        } else {
          logger.warn("Supabase public media upload failed; using local fallback", {
            module: "cms.media",
            action: "upload",
            requestId: params.requestId,
            actorId: params.actorId,
            meta: { reason: error.message, objectPath },
          });
        }
      } catch (err) {
        logger.warn("Supabase public storage unreachable; using local fallback", {
          module: "cms.media",
          action: "upload",
          requestId: params.requestId,
          actorId: params.actorId,
          meta: {
            reason: err instanceof Error ? err.message : String(err),
            objectPath,
          },
        });
      }

      if (!uploadedToRemote) {
        await savePublicMediaFallback(objectPath, params.buffer);
      }
    } else {
      publicUrl = `data:${params.mimeType};base64,${params.buffer.toString("base64")}`;
    }

    const validated = mediaCreateSchema.parse({
      bucket: PUBLIC_MEDIA_BUCKET,
      object_path: objectPath,
      public_url: publicUrl,
      mime_type: params.mimeType,
      size_bytes: params.buffer.byteLength,
      alt: params.alt?.trim() || baseName,
      uploaded_by: params.actorId,
    });

    const created = await getCmsRepo().createMedia(validated);
    logger.info("Uploaded public CMS media asset", {
      module: "cms.media",
      action: "upload",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { id: created.id, mimeType: params.mimeType, size: params.buffer.byteLength },
    });
    return created;
  },

  async deleteMedia(params: { id: string; actorId: string; requestId?: string }) {
    const asset = await getCmsRepo().findMediaById(params.id);
    if (!asset) return false;
    if (env.DATA_SOURCE === "db") {
      try {
        const supabase = getSupabaseClient();
        await supabase.storage.from(asset.bucket).remove([asset.object_path]);
      } catch {
        // Proceed with local fallback cleanup & DB deletion even if Storage was offline
      }
      await removePublicMediaFallback(asset.object_path);
    }
    return getCmsRepo().deleteMedia(params.id);
  },

  revalidateSitemap(ctx?: { requestId?: string; actorId?: string }) {
    safeRevalidate(["/sitemap.xml", "/", "/tin-tuc"], ctx);
  },

  async resolveActiveRedirect(rawPathname: string): Promise<string | null> {
    const norm = rawPathname.trim().replace(/\/+$/, "") || "/";
    const redirects = await getCmsRepo().listRedirects();
    for (const r of redirects) {
      if (r.status !== 1) continue;
      let src = r.source_path.trim();
      try {
        if (/^https?:\/\//i.test(src)) {
          src = new URL(src).pathname;
        }
      } catch {
        // Keep raw source_path
      }
      src = src.replace(/\/+$/, "") || "/";
      if (src.toLowerCase() === norm.toLowerCase()) {
        return r.target_path.trim();
      }
    }
    return null;
  },

  async findPublishedPageBySlug(rawSlugOrPath: string) {
    const clean = rawSlugOrPath.trim().replace(/^\/+|\/+$/g, "").toLowerCase();
    if (!clean) return null;
    const pages = await getCmsRepo().listPages();
    return (
      pages.find((p) => {
        if (p.status !== 1 || p.deleted_at !== null) return false;
        if (p.slug.toLowerCase() === clean) return true;
        if (p.link) {
          let linkPath = p.link.trim();
          try {
            if (/^https?:\/\//i.test(linkPath)) linkPath = new URL(linkPath).pathname;
          } catch {
            // Keep raw link
          }
          if (linkPath.replace(/^\/+|\/+$/g, "").toLowerCase() === clean) return true;
        }
        return false;
      }) ?? null
    );
  },

  async listActiveBanners(bannerType?: number) {
    const all = await getCmsRepo().listBanners();
    return all
      .filter((b) => b.status === 1 && (bannerType === undefined || b.banner_type === bannerType))
      .sort((a, b) => a.sort - b.sort);
  },

  async resolvePageSeoMetadata(
    pathOrSlug: string,
    fallback: { title: string; description: string },
  ): Promise<{ title: string; description: string }> {
    const page = await this.findPublishedPageBySlug(pathOrSlug).catch(() => null);
    if (!page) return fallback;
    return {
      title: page.seo_title?.trim() || page.title || fallback.title,
      description: page.summary?.trim() || fallback.description,
    };
  },
};
