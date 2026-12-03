import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Phạm vi 1 – Nguồn rò rỉ",
  description:
    "Tính toán phát thải phát tán từ Môi chất lạnh (MCL), Bình chữa cháy CO₂ (PCCC) và Xử lý nước thải (XLNT).",
};

export default async function LeakSourcesPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="nguon-ro-ri" />
    </SaasShell>
  );
}
