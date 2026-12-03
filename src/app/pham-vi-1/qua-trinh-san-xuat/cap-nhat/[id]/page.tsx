import type { Metadata } from "next";
import { ScopeWorkspaceShell } from "@/components/emissions/scope-workspace-shell";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cập nhật Quá trình sản xuất",
  description: "Chỉnh sửa bản ghi phát thải từ quá trình sản xuất công nghiệp.",
};

export default async function EditProductionProcessPage({
  params,
}: {
  params: { id: string };
}) {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell}>
      <ScopeWorkspaceShell
        scopeSlug="phat-thai-tu-qua-trinh-san-xuat"
        editRecordId={params.id}
      />
    </SaasShell>
  );
}
