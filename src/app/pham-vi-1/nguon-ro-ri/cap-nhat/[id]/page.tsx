import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cập nhật Nguồn rò rỉ",
  description: "Chỉnh sửa bản ghi kiểm kê phát thải từ nguồn rò rỉ.",
};

export default async function EditLeakSourcesPage({
  params,
}: {
  params: { id: string };
}) {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="nguon-ro-ri" editRecordId={params.id} />
    </SaasShell>
  );
}
