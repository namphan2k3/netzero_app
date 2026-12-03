import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hấp thụ từ cây xanh",
  description:
    "Ước tính lượng CO₂ hấp thụ hằng năm từ hệ thống cây xanh theo tuổi cây, loại cây và tốc độ tăng trưởng.",
};

export default async function GreenTreePage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="hap-thu-tu-cay-xanh" />
    </SaasShell>
  );
}
