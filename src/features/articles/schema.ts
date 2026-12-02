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
