import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cập nhật Điện đã mua",
  description: "Chỉnh sửa bản ghi phát thải gián tiếp từ tiêu thụ điện.",
};

export default async function EditElectricityPage({
  params,
}: {
  params: { id: string };
}) {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell
        scopeSlug="phat-thai-gian-tiep-dien"
        editRecordId={params.id}
      />
    </SaasShell>
  );
}
