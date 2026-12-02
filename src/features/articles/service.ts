import "server-only";
import { getArticleRepo } from "@/lib/repo-factory";
import type { ArticleEntity, ArticleListFilter } from "./schema";

export interface HeaderNewsItem {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  articleType: ArticleEntity["article_type"];
  createdAt: string;
  isRead: boolean;
}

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
    latestNews: HeaderNewsItem[];
    guides: Array<{ id: string; title: string; slug: string }>;
    unreadCount: number;
  }> {
    const [allPublished, readIds] = await Promise.all([
      getArticleRepo().listPublished(),
      getArticleRepo().listReadArticleIds(customerId),
    ]);
    const readSet = new Set(readIds);
    const newsItems = allPublished.filter((a) => a.article_type === "news");
    const guideItems = allPublished.filter((a) => a.article_type === "guide");

    const latestNews: HeaderNewsItem[] = newsItems.slice(0, 15).map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      summary: a.summary,
      articleType: a.article_type,
      createdAt: a.created_at,
      isRead: readSet.has(a.id),
    }));

    const unreadCount = newsItems.filter((a) => !readSet.has(a.id)).length;

    return {
      latestNews,
      guides: guideItems.map((g) => ({
        id: g.id,
        title: g.title,
        slug: g.slug,
      })),
      unreadCount,
    };
  },
};
