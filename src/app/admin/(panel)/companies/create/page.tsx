import type { Metadata } from "next";
import { AdminCompanyFormView } from "@/components/admin/admin-company-form-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { customersService } from "@/features/customers/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Thêm cơ sở | Quản trị CIC NetZero 2050",
};

export default async function AdminCompaniesCreatePage({
  searchParams,
}: {
  searchParams: { customer?: string };
}) {
  const { admin } = await requireAdminSession();
  if (admin.role !== "admin") {
    return (
      <AdminForbiddenView requiredRoleLabel="Quản trị" currentRole={admin.role} />
    );
  }
  const allCustomers = await customersService.listAll();
  const options = allCustomers
    .filter((c) => c.parent_customer_id === null)
    .map((c) => ({
      id: c.id,
      name: c.full_name || c.username || c.email,
      email: c.email,
    }));

  return (
    <AdminCompanyFormView
      mode="create"
      customerId={searchParams.customer ?? null}
      customerOptions={options}
    />
  );
}
