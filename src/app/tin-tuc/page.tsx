import type { Metadata } from "next";
import { NewsListView } from "@/components/articles/news-list-view";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildPageMetadata({
    path: "/tin-tuc",
    title: (siteName) => `Danh sách tin tức | ${siteName}`,
    description: "Danh sách tin tức",
    absoluteTitle: true,
    searchParams,
  });
}

export default async function NewsPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <NewsListView />
    </SaasShell>
  );
}
