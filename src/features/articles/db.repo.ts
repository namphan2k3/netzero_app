import "server-only";
import { z } from "zod";
import { getSupabaseClient } from "@/lib/supabase";
import { ensureUuid, translatePgError } from "@/lib/types";
import type { ArticleRepository } from "./repository";
import { articleSchema } from "./schema";

export const dbArticleRepo: ArticleRepository = {
  async listPublished(filter) {
    const supabase = getSupabaseClient();
    let query = supabase
      .from("articles")
      .select("*")
      .eq("status", 1)
      .is("deleted_at", null)
      .order("sort", { ascending: true })
      .order("created_at", { ascending: false });

    if (filter?.articleType) query = query.eq("article_type", filter.articleType);
    if (filter?.categoryId) query = query.eq("category_id", filter.categoryId);
    if (filter?.query?.trim()) {
      const safe = filter.query.trim().replace(/[,()]/g, " ");
      query = query.or(`title.ilike.%${safe}%,summary.ilike.%${safe}%`);
    }

    const { data, error } = await query;
    if (error) throw new Error(translatePgError(error));
    return z.array(articleSchema).parse(data ?? []);
  },

  async listAll(filter) {
    const supabase = getSupabaseClient();
    let query = supabase
      .from("articles")
      .select("*")
      .is("deleted_at", null)
      .order("sort", { ascending: true })
      .order("created_at", { ascending: false });

    if (filter?.articleType) query = query.eq("article_type", filter.articleType);
    if (filter?.categoryId) query = query.eq("category_id", filter.categoryId);
    if (filter?.query?.trim()) {
      const safe = filter.query.trim().replace(/[,()]/g, " ");
      query = query.or(`title.ilike.%${safe}%,summary.ilike.%${safe}%`);
    }

    const { data, error } = await query;
    if (error) throw new Error(translatePgError(error));
    return z.array(articleSchema).parse(data ?? []);
  },

  async findById(id) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? articleSchema.parse(data) : null;
  },

  async findPublishedBySlug(slug) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .eq("slug", slug)
      .eq("status", 1)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? articleSchema.parse(data) : null;
  },

  async create(input, authorAdminId) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("articles")
      .insert({
        id: ensureUuid(),
        legacy_source: input.article_type === "news" ? "contents" : "services",
        article_type: input.article_type,
        title: input.title,
        slug: input.slug,
        image_url: input.image_url ?? null,
        alt: input.alt ?? null,
        summary: input.summary ?? null,
        content: input.content ?? null,
        external_link: input.external_link ?? null,
        video_url: input.video_url ?? null,
        seo_title: input.seo_title ?? null,
        seo_description: input.seo_description ?? null,
        is_featured: input.is_featured ?? false,
        sort: input.sort ?? 0,
        status: input.status ?? 1,
        author_admin_id: authorAdminId ?? null,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return articleSchema.parse(data);
  },

  async update(id, input) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("articles")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", id)
      .is("deleted_at", null)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? articleSchema.parse(data) : null;
  },

  async softDelete(id) {
    const supabase = getSupabaseClient();
    const now = new Date().toISOString();
    const { error, count } = await supabase
      .from("articles")
      .update({ status: 0, deleted_at: now, updated_at: now }, { count: "exact" })
      .eq("id", id)
      .is("deleted_at", null);
    if (error) throw new Error(translatePgError(error));
    return (count ?? 0) > 0;
  },

  async listReadArticleIds(customerId) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("customer_article_reads")
      .select("article_id")
      .eq("customer_id", customerId);
    if (error) throw new Error(translatePgError(error));
    return ((data ?? []) as Array<{ article_id: string }>).map(
      (r) => r.article_id,
    );
  },

  async markAsRead(customerId, articleId) {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("customer_article_reads")
      .upsert(
        {
          id: ensureUuid(),
          customer_id: customerId,
          article_id: articleId,
        },
        { onConflict: "customer_id,article_id", ignoreDuplicates: true },
      );
    if (error) throw new Error(translatePgError(error));
  },
};
