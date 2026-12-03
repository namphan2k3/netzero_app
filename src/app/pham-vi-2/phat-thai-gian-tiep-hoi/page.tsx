import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Phạm vi 2 – Phát thải gián tiếp Hơi",
  description:
    "Tính toán phát thải khí nhà kính gián tiếp từ mua năng lượng hơi theo áp suất, enthalpy và hiệu suất lò hơi.",
};

export default async function SteamPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="phat-thai-gian-tiep-hoi" />
    </SaasShell>
  );
}
