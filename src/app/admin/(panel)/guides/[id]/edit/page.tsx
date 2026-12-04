import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminArticleFormView } from "@/components/admin/admin-article-form-view";
import { articlesService } from "@/features/articles/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Cập nhật bài viết hướng dẫn | Quản trị CIC NetZero 2050",
};

export default async function AdminGuidesEditRoute({
  params,
}: {
  params: { id: string };
}) {
  await requireAdminSession(["admin", "staff", "user"]);
  const article = await articlesService.getById(params.id);
  if (!article) notFound();
  return <AdminArticleFormView articleType="guide" mode="edit" initialArticle={article} />;
}
