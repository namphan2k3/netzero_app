import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { EditSubUserView } from "@/components/account/edit-sub-user-view";
import { SaasShell } from "@/components/layout/saas-shell";
import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cập nhật thông tin khách hàng",
};

export default async function EditSubUserPage({
  searchParams,
}: {
  searchParams: { id?: string };
}) {
  const shell = await getSaasShellContext();
  if (!shell.user.isParent || !shell.user.canCreateAccounts || !searchParams.id) {
    redirect("/tai-khoan/danh-sach-user");
  }
  const [subUsers, subMemberships] = await Promise.all([
    customersService.listSubUsers(shell.user.id),
    companiesService.listForCustomer(searchParams.id),
  ]);
  const target = subUsers.find((u) => u.id === searchParams.id) ?? null;
  if (!target) notFound();

  const firstMem = subMemberships[0]?.membership ?? null;

  return (
    <SaasShell context={shell} withDashboardBg={false}>
      <EditSubUserView
        subUser={target}
        companies={shell.companies.map((c) => ({ id: c.id, name: c.name }))}
        initialCompanyId={firstMem?.company_id ?? shell.companies[0]?.id ?? ""}
        initialPermissions={{
          canView: firstMem?.can_view ?? true,
          canAdd: firstMem?.can_add ?? true,
          canEdit: firstMem?.can_edit ?? true,
          canDelete: firstMem?.can_delete ?? true,
          canExport: firstMem?.can_export ?? true,
        }}
      />
    </SaasShell>
  );
}
