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
    path: `/hap-thu-tu-cay-xanh/cap-nhat/${params.id}`,
    scopeName: "Hấp thụ từ cây xanh",
    isUpdate: true,
    searchParams,
  });
}

export default async function EditGreenTreePage({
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
      <ScopeWorkspaceShell
        scopeSlug="hap-thu-tu-cay-xanh"
        editRecordId={params.id}
      />
    </SaasShell>
  );
}
