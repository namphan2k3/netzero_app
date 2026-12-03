import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Phạm vi 1 – Phát thải từ quá trình sản xuất",
  description:
    "Tính toán phát thải khí nhà kính từ quá trình sản xuất công nghiệp (Xi măng, Thép, Khai thác than).",
};

export default async function ProductionProcessPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="phat-thai-tu-qua-trinh-san-xuat" />
    </SaasShell>
  );
}
