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
    path: `/pham-vi-1/qua-trinh-san-xuat/cap-nhat/${params.id}`,
    scopeName: "Phát thải từ quá trình sản xuất",
    isUpdate: true,
    searchParams,
  });
}

export default async function EditProductionProcessPage({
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
        scopeSlug="phat-thai-tu-qua-trinh-san-xuat"
        editRecordId={params.id}
      />
    </SaasShell>
  );
}
