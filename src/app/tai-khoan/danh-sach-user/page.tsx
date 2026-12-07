import type { Metadata } from "next";
import {
  SubUsersManager,
  type SubUserItemView,
} from "@/components/account/sub-users-manager";
import { SaasShell } from "@/components/layout/saas-shell";
import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Quản lý tài khoản con",
  description:
    "Khởi tạo và phân quyền 5 thao tác (Xem, Thêm, Sửa, Xoá, Export) cho tài khoản nhân sự doanh nghiệp.",
};

export default async function SubUsersPage() {
  const shell = await getSaasShellContext();

  let initialItems: SubUserItemView[] = [];
  if (shell.user.isParent) {
    const subUsers = await customersService.listSubUsers(shell.user.id);
    initialItems = await Promise.all(
      subUsers.map(async (sub) => {
        const assigned = await companiesService.listForCustomer(sub.id);
        return {
          id: sub.id,
          fullName: sub.full_name ?? sub.email,
          email: sub.email,
          phoneNumber: sub.phone_number,
          address: sub.address,
          status: sub.status,
          createdAt: sub.created_at,
          memberships: assigned.map((m) => ({
            companyId: m.company.id,
            companyName: m.company.name,
            canView: m.membership.can_view,
            canAdd: m.membership.can_add,
            canEdit: m.membership.can_edit,
            canDelete: m.membership.can_delete,
            canExport: m.membership.can_export,
          })),
        };
      }),
    );
  }

  return (
    <SaasShell context={shell} withDashboardBg={false}>
      <SubUsersManager
        isParent={shell.user.isParent}
        canCreateAccounts={shell.user.canCreateAccounts}
        companies={shell.companies.map((c) => ({ id: c.id, name: c.name }))}
        initialItems={initialItems}
      />
    </SaasShell>
  );
}
