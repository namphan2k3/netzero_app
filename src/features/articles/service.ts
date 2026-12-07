import "server-only";
import { logger } from "@/lib/logger";
import { getArticleRepo } from "@/lib/repo-factory";
import { revalidateNetZeroPaths } from "@/lib/revalidate-public-paths";
import { resolveSafePublicImageUrl, sanitizeArticleHtml } from "./sanitize";
import {
  articleUpsertInputSchema,
  type ArticleEntity,
  type ArticleListFilter,
  type ArticleUpsertInput,
} from "./schema";

function slugifyArticle(input: string): string {
  return (
    input
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 140) || `bai-viet-${Date.now()}`
  );
}

function safeRevalidateArticles(ctx?: { requestId?: string; actorId?: string }) {
  try {
    revalidateNetZeroPaths(["/", "/tin-tuc", "/sitemap.xml"], ctx);
  } catch {
    // Ignore outside Next.js runtime (e.g., Vitest)
  }
}

export interface HeaderNewsItem {
  id: string;
  legacyId: number | null;
  title: string;
  slug: string;
  summary: string | null;
  externalLink: string | null;
  hasContent: boolean;
  isFeatured: boolean;
  articleType: ArticleEntity["article_type"];
  createdAt: string;
  isRead: boolean;
}

export interface PaginatedArticlesResult {
  items: Array<{
    id: string;
    legacyId: number | null;
    title: string;
    slug: string;
    summary: string | null;
    imageUrl: string | null;
    externalLink: string | null;
    hasContent: boolean;
    articleType: ArticleEntity["article_type"];
    createdAt: string;
    isRead: boolean;
  }>;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export const articlesService = {
  async listPublished(filter?: ArticleListFilter) {
    return getArticleRepo().listPublished(filter);
  },

  async listAllForAdmin(filter?: ArticleListFilter) {
    return getArticleRepo().listAll(filter);
  },

  async getById(id: string) {
    return getArticleRepo().findById(id);
  },

  async getByIdForAdmin(id: string) {
    return getArticleRepo().findById(id);
  },

  async createForAdmin(params: {
    input: ArticleUpsertInput;
    actorId: string;
    requestId?: string;
  }) {
    const parsed = articleUpsertInputSchema.parse(params.input);
    const slug = parsed.slug?.trim()
      ? slugifyArticle(parsed.slug)
      : slugifyArticle(parsed.title);
    const created = await getArticleRepo().create(
      {
        ...parsed,
        slug,
        content: parsed.content ? sanitizeArticleHtml(parsed.content) : null,
      },
      params.actorId,
    );
    safeRevalidateArticles(params);
    logger.info("Created CMS article", {
      module: "articles.admin",
      action: "create",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { id: created.id, type: created.article_type },
    });
    return created;
  },

  async updateForAdmin(params: {
    id: string;
    input: Partial<ArticleUpsertInput>;
    actorId: string;
    requestId?: string;
  }) {
    const parsed = articleUpsertInputSchema.partial().parse(params.input);
    const slug =
      parsed.slug !== undefined && parsed.slug.trim()
        ? slugifyArticle(parsed.slug)
        : undefined;
    const updated = await getArticleRepo().update(
      params.id,
      {
        ...parsed,
        ...(slug ? { slug } : {}),
        ...(parsed.content !== undefined
          ? {
              content: parsed.content
                ? sanitizeArticleHtml(parsed.content)
                : null,
            }
          : {}),
      },
      params.actorId,
    );
    if (updated) safeRevalidateArticles(params);
    return updated;
  },

  async deleteForAdmin(params: {
    id: string;
    actorId: string;
    requestId?: string;
  }) {
    const deleted = await getArticleRepo().softDelete(params.id, params.actorId);
    if (deleted) safeRevalidateArticles(params);
    return deleted;
  },

  async getBySlug(slug: string) {
    return getArticleRepo().findPublishedBySlug(slug);
  },

  async getBySlugOrLegacy(rawSlug: string): Promise<ArticleEntity | null> {
    const clean = decodeURIComponent(rawSlug).trim();
    if (!clean) return null;

    const exact = await getArticleRepo().findPublishedBySlug(clean);
    if (exact) return exact;

    const trailingIdMatch = clean.match(/^(.*)-(\d+)$/);
    if (trailingIdMatch) {
      const baseSlug = trailingIdMatch[1] ?? "";
      const legacyId = Number(trailingIdMatch[2]);
      if (baseSlug) {
        const byBase = await getArticleRepo().findPublishedBySlug(baseSlug);
        if (byBase) return byBase;
      }
      if (Number.isFinite(legacyId)) {
        const all = await getArticleRepo().listPublished();
        const byLegacy = all.find((a) => a.legacy_id === legacyId);
        if (byLegacy) return byLegacy;
      }
    }
    return null;
  },

  async listPaginated(params: {
    customerId: string;
    articleType?: ArticleEntity["article_type"];
    page?: number;
    pageSize?: number;
    query?: string;
  }): Promise<PaginatedArticlesResult> {
    const [all, readIds] = await Promise.all([
      getArticleRepo().listPublished({
        articleType: params.articleType,
        query: params.query,
      }),
      getArticleRepo().listReadArticleIds(params.customerId),
    ]);
    const readSet = new Set(readIds);
    const pageSize = Math.min(Math.max(params.pageSize ?? 5, 1), 30);
    const total = all.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(params.page ?? 1, 1), totalPages);
    const startIdx = (safePage - 1) * pageSize;

    return {
      items: all.slice(startIdx, startIdx + pageSize).map((a) => ({
        id: a.id,
        legacyId: a.legacy_id ?? null,
        title: a.title,
        slug: a.slug,
        summary: a.summary,
        imageUrl: resolveSafePublicImageUrl(a.image_url),
        externalLink: a.external_link,
        hasContent: Boolean(a.content && a.content.trim().length > 0),
        articleType: a.article_type,
        createdAt: a.created_at,
        isRead: readSet.has(a.id),
      })),
      page: safePage,
      pageSize,
      total,
      totalPages,
    };
  },

  async getDetailAndMarkRead(params: {
    customerId: string;
    rawSlug: string;
    markRead?: boolean;
  }) {
    const article = await this.getBySlugOrLegacy(params.rawSlug);
    if (!article) return null;

    if (params.markRead !== false && article.article_type === "news") {
      await getArticleRepo().markAsRead(params.customerId, article.id);
    }

    const [allNews, readIds] = await Promise.all([
      getArticleRepo().listPublished({ articleType: "news" }),
      getArticleRepo().listReadArticleIds(params.customerId),
    ]);
    const readSet = new Set(readIds);
    const unreadCount = allNews.filter((a) => !readSet.has(a.id)).length;

    const categoryLabel =
      article.article_type === "guide"
        ? "Hướng dẫn"
        : article.article_type === "term"
          ? "Chính sách"
          : "Tin tức";

    return {
      article: {
        id: article.id,
        legacyId: article.legacy_id ?? null,
        title: article.title,
        slug: article.slug,
        summary: article.summary,
        contentHtml: sanitizeArticleHtml(article.content),
        externalLink: article.external_link,
        imageUrl: resolveSafePublicImageUrl(article.image_url),
        articleType: article.article_type,
        categoryLabel,
        createdAt: article.created_at,
      },
      unreadCount,
    };
  },

  async listReadArticleIds(customerId: string) {
    return getArticleRepo().listReadArticleIds(customerId);
  },

  async markArticleAsRead(customerId: string, articleId: string) {
    await getArticleRepo().markAsRead(customerId, articleId);
  },

  async getActiveTerm(): Promise<ArticleEntity | null> {
    const terms = await getArticleRepo().listPublished({ articleType: "term" });
    if (terms.length === 0) return null;
    const sorted = [...terms].sort(
      (a, b) => a.sort - b.sort || b.created_at.localeCompare(a.created_at),
    );
    return sorted[0] ?? null;
  },

  async getHeaderFeed(customerId: string): Promise<{
    latestNews: HeaderNewsItem[];
    guides: Array<{ id: string; legacyId: number | null; title: string; slug: string }>;
    unreadCount: number;
  }> {
    const [allPublished, readIds] = await Promise.all([
      getArticleRepo().listPublished(),
      getArticleRepo().listReadArticleIds(customerId),
    ]);
    const readSet = new Set(readIds);
    const newsItems = allPublished.filter((a) => a.article_type === "news");
    const guideItems = allPublished.filter((a) => a.article_type === "guide");

    const sortedNews = [...newsItems].sort(
      (a, b) =>
        a.sort - b.sort || b.created_at.localeCompare(a.created_at),
    );
    const latestNews: HeaderNewsItem[] = sortedNews.slice(0, 15).map((a) => ({
      id: a.id,
      legacyId: a.legacy_id ?? null,
      title: a.title,
      slug: a.slug,
      summary: a.summary,
      externalLink: a.external_link,
      hasContent: Boolean(a.content && a.content.trim().length > 0),
      isFeatured: a.is_featured,
      articleType: a.article_type,
      createdAt: a.created_at,
      isRead: readSet.has(a.id),
    }));

    const unreadCount = newsItems.filter((a) => !readSet.has(a.id)).length;

    return {
      latestNews,
      guides: guideItems.map((g) => ({
        id: g.id,
        legacyId: g.legacy_id ?? null,
        title: g.title,
        slug: g.slug,
      })),
      unreadCount,
    };
  },
};
