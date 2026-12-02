import type { ArticleEntity, ArticleListFilter } from "./schema";

export interface ArticleRepository {
  listPublished(filter?: ArticleListFilter): Promise<ArticleEntity[]>;
  findPublishedBySlug(slug: string): Promise<ArticleEntity | null>;
  listReadArticleIds(customerId: string): Promise<string[]>;
  markAsRead(customerId: string, articleId: string): Promise<void>;
}
