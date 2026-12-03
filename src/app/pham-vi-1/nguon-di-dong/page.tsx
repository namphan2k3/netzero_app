import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Phạm vi 1 – Nguồn di động",
  description:
    "Tính toán và kiểm kê phát thải khí nhà kính từ các phương tiện, thiết bị di động (Phạm vi 1).",
};

export default async function MobileCombustionPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="nguon-di-dong" />
    </SaasShell>
  );
}
