import type {
  ArticleEntity,
  ArticleListFilter,
  ArticleUpsertInput,
} from "./schema";

export interface ArticleRepository {
  listPublished(filter?: ArticleListFilter): Promise<ArticleEntity[]>;
  listAll(filter?: ArticleListFilter): Promise<ArticleEntity[]>;
  findById(id: string): Promise<ArticleEntity | null>;
  findPublishedBySlug(slug: string): Promise<ArticleEntity | null>;
  create(
    input: ArticleUpsertInput & { slug: string },
    authorAdminId?: string | null,
  ): Promise<ArticleEntity>;
  update(
    id: string,
    input: Partial<ArticleUpsertInput & { slug: string }>,
    actorId?: string | null,
  ): Promise<ArticleEntity | null>;
  softDelete(id: string, actorId?: string | null): Promise<boolean>;
  listReadArticleIds(customerId: string): Promise<string[]>;
  markAsRead(customerId: string, articleId: string): Promise<void>;
}
