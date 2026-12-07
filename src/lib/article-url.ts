export interface ArticleSlugInput {
  slug: string;
  legacy_id?: number | null;
  legacyId?: number | null;
}

/**
 * Chuẩn hóa slug bài viết khớp bản gốc `/bai-viet/{slug}-{id}` nếu có `legacy_id`.
 * Bài mới chưa có `legacy_id` giữ nguyên `/bai-viet/{slug}`.
 */
export function buildArticleSlug(article: ArticleSlugInput): string {
  const cleanSlug = article.slug.trim().replace(/^\/+|\/+$/g, "");
  const lid = article.legacy_id ?? article.legacyId ?? null;
  if (lid !== null && lid !== undefined && Number.isFinite(lid)) {
    const suffix = `-${lid}`;
    if (!cleanSlug.endsWith(suffix)) {
      return `${cleanSlug}${suffix}`;
    }
  }
  return cleanSlug;
}

/**
 * Trả về URL nội bộ chuẩn cho trang chi tiết bài viết `/bai-viet/...`.
 */
export function buildArticleHref(article: ArticleSlugInput): string {
  return `/bai-viet/${encodeURIComponent(buildArticleSlug(article))}`;
}
