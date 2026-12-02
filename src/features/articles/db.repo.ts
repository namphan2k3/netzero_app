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
      query = query.ilike("title", `%${filter.query.trim()}%`);
    }

    const { data, error } = await query;
    if (error) throw new Error(translatePgError(error));
    return z.array(articleSchema).parse(data ?? []);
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
