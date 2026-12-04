import { z } from "zod";
import {
  articleRowSchema,
  customerArticleReadRowSchema,
} from "@/lib/db-schemas";

export const articleSchema = articleRowSchema;
export const customerArticleReadSchema = customerArticleReadRowSchema;

export type ArticleEntity = z.infer<typeof articleSchema>;
export type CustomerArticleReadEntity = z.infer<
  typeof customerArticleReadSchema
>;
export type ArticleType = ArticleEntity["article_type"];

export interface ArticleListFilter {
  articleType?: ArticleType;
  categoryId?: string;
  query?: string;
}

export const articleUpsertInputSchema = z.object({
  article_type: z.enum(["news", "guide", "term"]).default("news"),
  title: z.string().trim().min(1, "Vui lòng nhập tiêu đề bài viết.").max(300),
  slug: z.string().trim().max(255).optional(),
  image_url: z.string().trim().max(2000000).nullable().optional(),
  alt: z.string().trim().max(255).nullable().optional(),
  image_meta: z.string().trim().max(255).nullable().optional(),
  summary: z.string().trim().max(2000).nullable().optional(),
  content: z.string().nullable().optional(),
  external_link: z.string().trim().max(500).nullable().optional(),
  video_url: z.string().trim().max(500).nullable().optional(),
  seo_title: z.string().trim().max(300).nullable().optional(),
  seo_description: z.string().trim().max(500).nullable().optional(),
  view_count: z.coerce.number().int().min(0).optional().default(0),
  is_featured: z.boolean().default(false),
  sort: z.coerce.number().int().min(0).max(9999).default(0),
  status: z.union([z.literal(0), z.literal(1)]).default(1),
});

export type ArticleUpsertInput = z.infer<typeof articleUpsertInputSchema>;
