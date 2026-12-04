import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminCustomerChildFormView } from "@/components/admin/admin-customer-child-form-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Cập nhật account | Quản trị CIC NetZero 2050",
};

export default async function AdminCustomerChildsEditPage({
  params,
}: {
  params: { id: string };
}) {
  const { admin } = await requireAdminSession();
  if (admin.role !== "admin") {
    return (
      <AdminForbiddenView requiredRoleLabel="Quản trị" currentRole={admin.role} />
    );
  }
  const subUser = await customersService.getById(params.id);
  if (!subUser || !subUser.parent_customer_id) notFound();

  const [parentCompanies, subMemberships] = await Promise.all([
    companiesService.listForCustomer(subUser.parent_customer_id),
    companiesService.listForCustomer(subUser.id),
  ]);
  const firstMem = subMemberships[0]?.membership ?? null;

  return (
    <AdminCustomerChildFormView
      mode="edit"
      parentCustomerId={subUser.parent_customer_id}
      companies={parentCompanies.map((c) => ({
        id: c.company.id,
        name: c.company.name,
      }))}
      initialSubUser={subUser}
      initialMembership={
        firstMem
          ? {
              companyId: firstMem.company_id,
              canView: firstMem.can_view,
              canAdd: firstMem.can_add,
              canEdit: firstMem.can_edit,
              canDelete: firstMem.can_delete,
              canExport: firstMem.can_export,
            }
          : null
      }
    />
  );
}
