import "server-only";
import { z } from "zod";
import { ensureUuid } from "@/lib/types";
import articlesRaw from "@/mocks/data/articles.json";
import readsRaw from "@/mocks/data/customer_article_reads.json";
import type { ArticleRepository } from "./repository";
import {
  articleSchema,
  customerArticleReadSchema,
  type ArticleEntity,
  type CustomerArticleReadEntity,
} from "./schema";

const articlesStore: ArticleEntity[] = z.array(articleSchema).parse(articlesRaw);
const readsStore: CustomerArticleReadEntity[] = z
  .array(customerArticleReadSchema)
  .parse(readsRaw);

export const mockArticleRepo: ArticleRepository = {
  async listPublished(filter) {
    const q = filter?.query?.trim().toLowerCase();
    return articlesStore
      .filter((a) => {
        if (a.status !== 1 || a.deleted_at !== null) return false;
        if (filter?.articleType && a.article_type !== filter.articleType) {
          return false;
        }
        if (filter?.categoryId && a.category_id !== filter.categoryId) {
          return false;
        }
        if (q && !a.title.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.sort - b.sort || b.created_at.localeCompare(a.created_at));
  },

  async findPublishedBySlug(slug) {
    return (
      articlesStore.find(
        (a) => a.slug === slug && a.status === 1 && a.deleted_at === null,
      ) ?? null
    );
  },

  async listReadArticleIds(customerId) {
    return readsStore
      .filter((r) => r.customer_id === customerId)
      .map((r) => r.article_id);
  },

  async markAsRead(customerId, articleId) {
    const exists = readsStore.some(
      (r) => r.customer_id === customerId && r.article_id === articleId,
    );
    if (exists) return;
    readsStore.push({
      id: ensureUuid(),
      legacy_id: null,
      customer_id: customerId,
      article_id: articleId,
      created_at: new Date().toISOString(),
    });
  },
};
