import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import {
  assertEditableScopeRecord,
  getSaasShellContext,
} from "@/lib/saas-shell-data";
import { buildScopePageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildScopePageMetadata({
    path: `/pham-vi-1/nguon-di-dong/cap-nhat/${params.id}`,
    scopeName: "Nguồn di động",
    isUpdate: true,
    searchParams,
  });
}

export default async function EditMobileCombustionPage({
  params,
}: {
  params: { id: string };
}) {
  const shell = await getSaasShellContext();
  await assertEditableScopeRecord({
    customerId: shell.user.id,
    recordId: params.id,
  });
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="nguon-di-dong" editRecordId={params.id} />
    </SaasShell>
  );
}
