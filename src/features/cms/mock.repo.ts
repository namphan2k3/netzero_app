import "server-only";
import { z } from "zod";
import { ensureUuid } from "@/lib/types";
import bannersRaw from "@/mocks/data/banners.json";
import pagesRaw from "@/mocks/data/pages.json";
import redirectsRaw from "@/mocks/data/seo_redirects.json";
import settingsRaw from "@/mocks/data/site_settings.json";
import type { CmsRepository } from "./repository";
import {
  bannerSchema,
  pageSchema,
  seoRedirectSchema,
  siteSettingsSchema,
  type BannerEntity,
  type MediaAssetEntity,
  type PageEntity,
  type SeoRedirectEntity,
  type SiteSettingsEntity,
} from "./schema";

const bannersStore: BannerEntity[] = z.array(bannerSchema).parse(bannersRaw);
const pagesStore: PageEntity[] = z.array(pageSchema).parse(pagesRaw);
const redirectsStore: SeoRedirectEntity[] = z
  .array(seoRedirectSchema)
  .parse(redirectsRaw);
const settingsStore: SiteSettingsEntity[] = z
  .array(siteSettingsSchema)
  .parse(settingsRaw);
const mediaStore: MediaAssetEntity[] = [];

export const mockCmsRepo: CmsRepository = {
  async listBanners() {
    return [...bannersStore].sort(
      (a, b) =>
        a.banner_type - b.banner_type ||
        a.sort - b.sort ||
        (a.legacy_id ?? Number.MAX_SAFE_INTEGER) -
          (b.legacy_id ?? Number.MAX_SAFE_INTEGER),
    );
  },

  async createBanner(input) {
    const now = new Date().toISOString();
    const created: BannerEntity = {
      id: ensureUuid(),
      legacy_id: null,
      name: input.name,
      link: input.link ?? null,
      image_url: input.image_url ?? null,
      alt: input.alt ?? null,
      meta: input.meta ?? null,
      banner_type: input.banner_type ?? 1,
      sort: input.sort ?? 0,
      status: input.status ?? 1,
      created_at: now,
      updated_at: now,
    };
    bannersStore.push(created);
    return created;
  },

  async updateBanner(id, input) {
    const idx = bannersStore.findIndex((b) => b.id === id);
    if (idx < 0) return null;
    const prev = bannersStore[idx]!;
    const updated: BannerEntity = {
      ...prev,
      name: input.name ?? prev.name,
      link: input.link !== undefined ? input.link : prev.link,
      image_url: input.image_url !== undefined ? input.image_url : prev.image_url,
      alt: input.alt !== undefined ? input.alt : prev.alt,
      meta: input.meta !== undefined ? input.meta : prev.meta,
      banner_type: input.banner_type ?? prev.banner_type,
      sort: input.sort ?? prev.sort,
      status: input.status ?? prev.status,
      updated_at: new Date().toISOString(),
    };
    bannersStore[idx] = updated;
    return updated;
  },

  async deleteBanner(id) {
    const idx = bannersStore.findIndex((b) => b.id === id);
    if (idx < 0) return false;
    bannersStore.splice(idx, 1);
    return true;
  },

  async listPages() {
    return pagesStore
      .filter((p) => p.deleted_at === null)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async createPage(input) {
    const now = new Date().toISOString();
    const created: PageEntity = {
      id: ensureUuid(),
      legacy_id: null,
      title: input.title,
      slug: input.slug,
      summary: input.summary ?? null,
      content: input.content ?? null,
      seo_title: input.seo_title ?? null,
      link: input.link ?? null,
      status: input.status ?? 1,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    pagesStore.push(created);
    return created;
  },

  async updatePage(id, input) {
    const idx = pagesStore.findIndex((p) => p.id === id && p.deleted_at === null);
    if (idx < 0) return null;
    const prev = pagesStore[idx]!;
    const updated: PageEntity = {
      ...prev,
      title: input.title ?? prev.title,
      slug: input.slug ?? prev.slug,
      summary: input.summary !== undefined ? input.summary : prev.summary,
      content: input.content !== undefined ? input.content : prev.content,
      seo_title: input.seo_title !== undefined ? input.seo_title : prev.seo_title,
      link: input.link !== undefined ? input.link : prev.link,
      status: input.status ?? prev.status,
      updated_at: new Date().toISOString(),
    };
    pagesStore[idx] = updated;
    return updated;
  },

  async softDeletePage(id) {
    const idx = pagesStore.findIndex((p) => p.id === id && p.deleted_at === null);
    if (idx < 0) return false;
    pagesStore[idx] = {
      ...pagesStore[idx]!,
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return true;
  },

  async listRedirects() {
    return [...redirectsStore].sort(
      (a, b) =>
        a.sort - b.sort ||
        (a.legacy_id ?? Number.MAX_SAFE_INTEGER) -
          (b.legacy_id ?? Number.MAX_SAFE_INTEGER),
    );
  },

  async createRedirect(input) {
    const dup = redirectsStore.some(
      (r) => r.source_path.toLowerCase() === input.source_path.toLowerCase(),
    );
    if (dup) {
      throw new Error("Đường dẫn nguồn này đã tồn tại trong bảng chuyển hướng.");
    }
    const now = new Date().toISOString();
    const created: SeoRedirectEntity = {
      id: ensureUuid(),
      legacy_id: null,
      source_path: input.source_path,
      target_path: input.target_path,
      sort: input.sort ?? 0,
      status: input.status ?? 1,
      created_at: now,
      updated_at: now,
    };
    redirectsStore.push(created);
    return created;
  },

  async updateRedirect(id, input) {
    const idx = redirectsStore.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    const prev = redirectsStore[idx]!;
    if (
      input.source_path &&
      redirectsStore.some(
        (r) =>
          r.id !== id &&
          r.source_path.toLowerCase() === input.source_path!.toLowerCase(),
      )
    ) {
      throw new Error("Đường dẫn nguồn này đã tồn tại trong bảng chuyển hướng.");
    }
    const updated: SeoRedirectEntity = {
      ...prev,
      source_path: input.source_path ?? prev.source_path,
      target_path: input.target_path ?? prev.target_path,
      sort: input.sort ?? prev.sort,
      status: input.status ?? prev.status,
      updated_at: new Date().toISOString(),
    };
    redirectsStore[idx] = updated;
    return updated;
  },

  async deleteRedirect(id) {
    const idx = redirectsStore.findIndex((r) => r.id === id);
    if (idx < 0) return false;
    redirectsStore.splice(idx, 1);
    return true;
  },

  async getSiteSettings() {
    return settingsStore[0] ?? null;
  },

  async updateSiteSettings(input) {
    const now = new Date().toISOString();
    if (settingsStore.length === 0) {
      const created: SiteSettingsEntity = {
        id: ensureUuid(),
        legacy_id: 1,
        site_name: input.site_name,
        slogan: input.slogan ?? null,
        logo_url: input.logo_url ?? null,
        logo_top_url: input.logo_top_url ?? null,
        logo_cic_url: input.logo_cic_url ?? null,
        logo_app_url: input.logo_app_url ?? null,
        logo_footer_url: input.logo_footer_url ?? null,
        email: input.email ?? null,
        phone_number: input.phone_number ?? null,
        address: input.address ?? null,
        tax_code: input.tax_code ?? null,
        copyright_text: input.copyright_text ?? null,
        social_links: input.social_links ?? {},
        export_enabled: input.export_enabled ?? true,
        export_description: input.export_description ?? null,
        export_footer: input.export_footer ?? null,
        mail_setup: input.mail_setup ?? null,
        created_at: now,
        updated_at: now,
      };
      settingsStore.push(created);
      return created;
    }

    const prev = settingsStore[0]!;
    const updated: SiteSettingsEntity = {
      ...prev,
      site_name: input.site_name,
      slogan: input.slogan !== undefined ? input.slogan : prev.slogan,
      logo_url: input.logo_url !== undefined ? input.logo_url : prev.logo_url,
      logo_top_url:
        input.logo_top_url !== undefined ? input.logo_top_url : prev.logo_top_url,
      logo_cic_url:
        input.logo_cic_url !== undefined ? input.logo_cic_url : prev.logo_cic_url,
      logo_app_url:
        input.logo_app_url !== undefined ? input.logo_app_url : prev.logo_app_url,
      logo_footer_url:
        input.logo_footer_url !== undefined
          ? input.logo_footer_url
          : prev.logo_footer_url,
      email: input.email !== undefined ? input.email : prev.email,
      phone_number:
        input.phone_number !== undefined ? input.phone_number : prev.phone_number,
      address: input.address !== undefined ? input.address : prev.address,
      tax_code: input.tax_code !== undefined ? input.tax_code : prev.tax_code,
      copyright_text:
        input.copyright_text !== undefined
          ? input.copyright_text
          : prev.copyright_text,
      social_links:
        input.social_links !== undefined ? input.social_links : prev.social_links,
      export_enabled:
        input.export_enabled !== undefined
          ? input.export_enabled
          : prev.export_enabled,
      export_description:
        input.export_description !== undefined
          ? input.export_description
          : prev.export_description,
      export_footer:
        input.export_footer !== undefined ? input.export_footer : prev.export_footer,
      mail_setup:
        input.mail_setup !== undefined ? input.mail_setup : prev.mail_setup,
      updated_at: now,
    };
    settingsStore[0] = updated;
    return updated;
  },

  async listMedia() {
    return [...mediaStore].sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    );
  },

  async findMediaById(id) {
    return mediaStore.find((m) => m.id === id) ?? null;
  },

  async createMedia(input) {
    const created: MediaAssetEntity = {
      id: ensureUuid(),
      bucket: input.bucket,
      object_path: input.object_path,
      public_url: input.public_url ?? null,
      mime_type: input.mime_type ?? null,
      size_bytes: input.size_bytes ?? null,
      alt: input.alt ?? null,
      uploaded_by: input.uploaded_by ?? null,
      created_at: new Date().toISOString(),
    };
    mediaStore.unshift(created);
    return created;
  },

  async deleteMedia(id) {
    const idx = mediaStore.findIndex((m) => m.id === id);
    if (idx < 0) return false;
    mediaStore.splice(idx, 1);
    return true;
  },
};
