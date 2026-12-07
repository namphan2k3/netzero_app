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
    path: "/pham-vi-1/nguon-co-dinh",
    scopeName: "Nguồn cố định",
    searchParams,
  });
}

export default async function FixedCombustionPage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="nguon-co-dinh" />
    </SaasShell>
  );
}
