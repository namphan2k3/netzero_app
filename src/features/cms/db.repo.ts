import "server-only";
import { z } from "zod";
import { getSupabaseClient } from "@/lib/supabase";
import { ensureUuid, translatePgError } from "@/lib/types";
import type { CmsRepository } from "./repository";
import {
  bannerSchema,
  mediaAssetSchema,
  pageSchema,
  seoRedirectSchema,
  siteSettingsSchema,
} from "./schema";

export const dbCmsRepo: CmsRepository = {
  async listBanners() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("banners")
      .select("*")
      .order("banner_type", { ascending: true })
      .order("sort", { ascending: true })
      .order("legacy_id", { ascending: true, nullsFirst: false });
    if (error) throw new Error(translatePgError(error));
    return z.array(bannerSchema).parse(data ?? []);
  },

  async createBanner(input) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("banners")
      .insert({
        id: ensureUuid(),
        name: input.name,
        link: input.link ?? null,
        image_url: input.image_url ?? null,
        alt: input.alt ?? null,
        meta: input.meta ?? null,
        banner_type: input.banner_type ?? 1,
        sort: input.sort ?? 0,
        status: input.status ?? 1,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return bannerSchema.parse(data);
  },

  async updateBanner(id, input) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("banners")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? bannerSchema.parse(data) : null;
  },

  async deleteBanner(id) {
    const supabase = getSupabaseClient();
    const { error, count } = await supabase
      .from("banners")
      .delete({ count: "exact" })
      .eq("id", id);
    if (error) throw new Error(translatePgError(error));
    return (count ?? 0) > 0;
  },

  async listPages() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("pages")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (error) throw new Error(translatePgError(error));
    return z.array(pageSchema).parse(data ?? []);
  },

  async createPage(input) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("pages")
      .insert({
        id: ensureUuid(),
        title: input.title,
        slug: input.slug,
        summary: input.summary ?? null,
        content: input.content ?? null,
        seo_title: input.seo_title ?? null,
        link: input.link ?? null,
        status: input.status ?? 1,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return pageSchema.parse(data);
  },

  async updatePage(id, input) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("pages")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", id)
      .is("deleted_at", null)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? pageSchema.parse(data) : null;
  },

  async softDeletePage(id) {
    const supabase = getSupabaseClient();
    const now = new Date().toISOString();
    const { error, count } = await supabase
      .from("pages")
      .update({ deleted_at: now, updated_at: now }, { count: "exact" })
      .eq("id", id)
      .is("deleted_at", null);
    if (error) throw new Error(translatePgError(error));
    return (count ?? 0) > 0;
  },

  async listRedirects() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("seo_redirects")
      .select("*")
      .order("sort", { ascending: true })
      .order("legacy_id", { ascending: true, nullsFirst: false });
    if (error) throw new Error(translatePgError(error));
    return z.array(seoRedirectSchema).parse(data ?? []);
  },

  async createRedirect(input) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("seo_redirects")
      .insert({
        id: ensureUuid(),
        source_path: input.source_path,
        target_path: input.target_path,
        sort: input.sort ?? 0,
        status: input.status ?? 1,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return seoRedirectSchema.parse(data);
  },

  async updateRedirect(id, input) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("seo_redirects")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? seoRedirectSchema.parse(data) : null;
  },

  async deleteRedirect(id) {
    const supabase = getSupabaseClient();
    const { error, count } = await supabase
      .from("seo_redirects")
      .delete({ count: "exact" })
      .eq("id", id);
    if (error) throw new Error(translatePgError(error));
    return (count ?? 0) > 0;
  },

  async getSiteSettings() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? siteSettingsSchema.parse(data) : null;
  },

  async updateSiteSettings(input) {
    const supabase = getSupabaseClient();
    const existing = await this.getSiteSettings();
    const now = new Date().toISOString();

    if (!existing) {
      const { data, error } = await supabase
        .from("site_settings")
        .insert({
          id: ensureUuid(),
          legacy_id: 1,
          ...input,
          social_links: input.social_links ?? {},
          export_enabled: input.export_enabled ?? true,
        })
        .select("*")
        .single();
      if (error) throw new Error(translatePgError(error));
      return siteSettingsSchema.parse(data);
    }

    const { data, error } = await supabase
      .from("site_settings")
      .update({ ...input, updated_at: now })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return siteSettingsSchema.parse(data);
  },

  async listMedia() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("media_assets")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(translatePgError(error));
    return z.array(mediaAssetSchema).parse(data ?? []);
  },

  async findMediaById(id) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("media_assets")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? mediaAssetSchema.parse(data) : null;
  },

  async createMedia(input) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("media_assets")
      .insert({
        id: ensureUuid(),
        bucket: input.bucket,
        object_path: input.object_path,
        public_url: input.public_url ?? null,
        mime_type: input.mime_type ?? null,
        size_bytes: input.size_bytes ?? null,
        alt: input.alt ?? null,
        uploaded_by: input.uploaded_by ?? null,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return mediaAssetSchema.parse(data);
  },

  async deleteMedia(id) {
    const supabase = getSupabaseClient();
    const { error, count } = await supabase
      .from("media_assets")
      .delete({ count: "exact" })
      .eq("id", id);
    if (error) throw new Error(translatePgError(error));
    return (count ?? 0) > 0;
  },
};
