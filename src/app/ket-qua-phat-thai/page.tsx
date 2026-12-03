import type { Metadata } from "next";
import { SaasShell } from "@/components/layout/saas-shell";
import { ResultsView } from "@/components/results/results-view";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kết quả phát thải",
  description:
    "Bảng tổng hợp kết quả kiểm kê phát thải khí nhà kính theo Phạm vi 1, Phạm vi 2, Phạm vi 3 và hấp thụ từ cây xanh.",
};

export default async function ResultsPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ResultsView />
    </SaasShell>
  );
}
