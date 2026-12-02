import "server-only";
import { getArticleRepo } from "@/lib/repo-factory";
import type { ArticleEntity, ArticleListFilter } from "./schema";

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

  async getHeaderFeed(customerId: string): Promise<{
    latestNews: ArticleEntity[];
    unreadCount: number;
  }> {
    const [allPublished, readIds] = await Promise.all([
      getArticleRepo().listPublished(),
      getArticleRepo().listReadArticleIds(customerId),
    ]);
    const readSet = new Set(readIds);
    const unreadCount = allPublished.filter((a) => !readSet.has(a.id)).length;
    const latestNews = allPublished
      .filter((a) => a.article_type === "news" || a.article_type === "guide")
      .slice(0, 5);
    return { latestNews, unreadCount };
  },
};
