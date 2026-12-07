import type { Metadata } from "next";
import { SaasShell } from "@/components/layout/saas-shell";
import { ResultsView } from "@/components/results/results-view";
import { masterDataService } from "@/features/master-data/service";
import { decodeHtmlToText } from "@/lib/format";
import { getSaasShellContext } from "@/lib/saas-shell-data";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildPageMetadata({
    path: "/ket-qua-phat-thai",
    title: (siteName) => `Kết Quả Tính Toán Phát Thải – ${siteName}`,
    description: (siteName) =>
      `Xem chi tiết kết quả tính toán lượng phát thải khí nhà kính từ các nguồn trong hệ thống ${siteName}. Phân tích, đánh giá và xuất báo cáo dễ dàng, chính xác.`,
    absoluteTitle: true,
    searchParams,
  });
}

export default async function ResultsPage() {
  const [shell, bundle] = await Promise.all([
    getSaasShellContext(),
    masterDataService.getMasterBundle(),
  ]);
  const resultScope = bundle.scopes.find((s) => s.slug === "ket-qua-phat-thai");
  const description = decodeHtmlToText(resultScope?.description);

  return (
    <SaasShell context={shell}>
      <ResultsView description={description || undefined} />
    </SaasShell>
  );
}
