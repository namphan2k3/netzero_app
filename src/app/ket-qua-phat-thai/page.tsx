import type { Metadata } from "next";
import { SaasShell } from "@/components/layout/saas-shell";
import { ResultsView } from "@/components/results/results-view";
import { masterDataService } from "@/features/master-data/service";
import { decodeHtmlToText } from "@/lib/format";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kết quả phát thải",
  description:
    "Bảng tổng hợp kết quả kiểm kê phát thải khí nhà kính theo Phạm vi 1, Phạm vi 2, Phạm vi 3 và hấp thụ từ cây xanh.",
};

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
