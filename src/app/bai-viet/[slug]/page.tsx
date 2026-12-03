import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleDetailView } from "@/components/articles/article-detail-view";
import { SaasShell } from "@/components/layout/saas-shell";
import { articlesService } from "@/features/articles/service";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const found = await articlesService.getBySlugOrLegacy(params.slug);
  return {
    title: found?.seo_title?.trim() || found?.title || "Chi tiết bài viết",
    description:
      found?.seo_description?.trim() ||
      found?.summary ||
      "Chi tiết tin tức, hướng dẫn tính toán khí nhà kính và chính sách sử dụng CIC NetZero.",
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const shell = await getSaasShellContext();
  const detail = await articlesService.getDetailAndMarkRead({
    customerId: shell.user.id,
    rawSlug: params.slug,
    markRead: false,
  });

  if (!detail) {
    notFound();
  }

  const updatedShell = {
    ...shell,
    unreadCount: detail.unreadCount,
  };

  return (
    <SaasShell context={updatedShell}>
      <ArticleDetailView
        article={detail.article}
        unreadCount={detail.unreadCount}
      />
    </SaasShell>
  );
}
