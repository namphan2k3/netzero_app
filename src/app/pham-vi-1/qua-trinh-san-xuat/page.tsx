import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";
import { buildScopePageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildScopePageMetadata({
    path: "/pham-vi-1/qua-trinh-san-xuat",
    scopeName: "Phát thải từ quá trình sản xuất",
    searchParams,
  });
}

export default async function ProductionProcessPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="phat-thai-tu-qua-trinh-san-xuat" />
    </SaasShell>
  );
}
