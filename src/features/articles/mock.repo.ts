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
        if (
          q &&
          !a.title.toLowerCase().includes(q) &&
          !(a.summary ?? "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.sort - b.sort || b.created_at.localeCompare(a.created_at));
  },

  async listAll(filter) {
    const q = filter?.query?.trim().toLowerCase();
    return articlesStore
      .filter((a) => {
        if (a.deleted_at !== null) return false;
        if (filter?.articleType && a.article_type !== filter.articleType) {
          return false;
        }
        if (filter?.categoryId && a.category_id !== filter.categoryId) {
          return false;
        }
        if (
          q &&
          !a.title.toLowerCase().includes(q) &&
          !(a.summary ?? "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.sort - b.sort || b.created_at.localeCompare(a.created_at));
  },

  async findById(id) {
    return articlesStore.find((a) => a.id === id && a.deleted_at === null) ?? null;
  },

  async findPublishedBySlug(slug) {
    return (
      articlesStore.find(
        (a) => a.slug === slug && a.status === 1 && a.deleted_at === null,
      ) ?? null
    );
  },

  async create(input, authorAdminId) {
    const now = new Date().toISOString();
    const created: ArticleEntity = {
      id: ensureUuid(),
      legacy_source: input.article_type === "news" ? "contents" : "services",
      legacy_id: null,
      parent_id: null,
      category_id: null,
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
      view_count: input.view_count ?? 0,
      is_featured: input.is_featured ?? false,
      sort: input.sort ?? 0,
      status: input.status ?? 1,
      author_admin_id: authorAdminId ?? null,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    articlesStore.unshift(created);
    return created;
  },

  async update(id, input) {
    const idx = articlesStore.findIndex((a) => a.id === id && a.deleted_at === null);
    if (idx < 0) return null;
    const prev = articlesStore[idx]!;
    const updated: ArticleEntity = {
      ...prev,
      article_type: input.article_type ?? prev.article_type,
      title: input.title ?? prev.title,
      slug: input.slug ?? prev.slug,
      image_url: input.image_url !== undefined ? input.image_url : prev.image_url,
      alt: input.alt !== undefined ? input.alt : prev.alt,
      summary: input.summary !== undefined ? input.summary : prev.summary,
      content: input.content !== undefined ? input.content : prev.content,
      external_link:
        input.external_link !== undefined ? input.external_link : prev.external_link,
      video_url: input.video_url !== undefined ? input.video_url : prev.video_url,
      seo_title: input.seo_title !== undefined ? input.seo_title : prev.seo_title,
      seo_description:
        input.seo_description !== undefined
          ? input.seo_description
          : prev.seo_description,
      is_featured:
        input.is_featured !== undefined ? input.is_featured : prev.is_featured,
      sort: input.sort ?? prev.sort,
      status: input.status ?? prev.status,
      updated_at: new Date().toISOString(),
    };
    articlesStore[idx] = updated;
    return updated;
  },

  async softDelete(id) {
    const idx = articlesStore.findIndex((a) => a.id === id && a.deleted_at === null);
    if (idx < 0) return false;
    const now = new Date().toISOString();
    articlesStore[idx] = {
      ...articlesStore[idx]!,
      status: 0,
      deleted_at: now,
      updated_at: now,
    };
    return true;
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
