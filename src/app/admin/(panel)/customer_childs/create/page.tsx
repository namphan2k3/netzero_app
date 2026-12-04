import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminCustomerChildFormView } from "@/components/admin/admin-customer-child-form-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Thêm account | Quản trị CIC NetZero 2050",
};

export default async function AdminCustomerChildsCreatePage({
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
  const parent =
    (searchParams.customer
      ? allCustomers.find((c) => c.id === searchParams.customer)
      : allCustomers.find((c) => c.parent_customer_id === null)) ?? null;
  if (!parent) notFound();

  const parentCompanies = await companiesService.listForCustomer(parent.id);

  return (
    <AdminCustomerChildFormView
      mode="create"
      parentCustomerId={parent.id}
      companies={parentCompanies.map((c) => ({
        id: c.company.id,
        name: c.company.name,
      }))}
    />
  );
}
