import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Phạm vi 2 – Phát thải gián tiếp Điện",
  description:
    "Tính toán phát thải khí nhà kính gián tiếp từ tiêu thụ điện lưới (Phạm vi 2) theo hệ số phát thải hằng năm.",
};

export default async function ElectricityPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="phat-thai-gian-tiep-dien" />
    </SaasShell>
  );
}
