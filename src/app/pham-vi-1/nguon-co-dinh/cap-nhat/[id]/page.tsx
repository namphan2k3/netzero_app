import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cập nhật Nguồn cố định",
  description: "Chỉnh sửa bản ghi kiểm kê phát thải từ nguồn đốt cố định.",
};

export default async function EditFixedCombustionPage({
  params,
}: {
  params: { id: string };
}) {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell scopeSlug="nguon-co-dinh" editRecordId={params.id} />
    </SaasShell>
  );
}
