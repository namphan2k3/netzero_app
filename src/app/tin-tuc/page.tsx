import type { Metadata } from "next";
import { NewsListView } from "@/components/articles/news-list-view";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Danh sách tin tức",
  description:
    "Cập nhật tin tức mới nhất về kiểm kê khí nhà kính, trung hòa carbon và phát triển bền vững từ CIC NetZero.",
};

export default async function NewsPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <NewsListView />
    </SaasShell>
  );
}
