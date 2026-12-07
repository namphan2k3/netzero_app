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
    path: "/hap-thu-tu-cay-xanh",
    scopeName: "Hấp thụ từ cây xanh",
    searchParams,
  });
}

export default async function GreenTreePage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="hap-thu-tu-cay-xanh" />
    </SaasShell>
  );
}
