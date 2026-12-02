import "server-only";
import { getArticleRepo } from "@/lib/repo-factory";
import type { ArticleListFilter } from "./schema";

export const articlesService = {
  async listPublished(filter?: ArticleListFilter) {
    return getArticleRepo().listPublished(filter);
  },

  async getBySlug(slug: string) {
    return getArticleRepo().findPublishedBySlug(slug);
  },

  async listReadArticleIds(customerId: string) {
    return getArticleRepo().listReadArticleIds(customerId);
  },

  async markArticleAsRead(customerId: string, articleId: string) {
    await getArticleRepo().markAsRead(customerId, articleId);
  },
};
