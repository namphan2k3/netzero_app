import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Phạm vi 1 – Nguồn cố định",
  description:
    "Tính toán và kiểm kê phát thải khí nhà kính từ các nguồn đốt cố định (Phạm vi 1) theo tiêu chuẩn IPCC 2006 / ISO 14064-1.",
};

export default async function FixedCombustionPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="nguon-co-dinh" />
    </SaasShell>
  );
}
