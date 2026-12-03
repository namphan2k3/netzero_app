import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cập nhật Hấp thụ từ cây xanh",
  description: "Chỉnh sửa bản ghi hấp thụ CO₂ từ hệ thống cây xanh.",
};

export default async function EditGreenTreePage({
  params,
}: {
  params: { id: string };
}) {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell
        scopeSlug="hap-thu-tu-cay-xanh"
        editRecordId={params.id}
      />
    </SaasShell>
  );
}
