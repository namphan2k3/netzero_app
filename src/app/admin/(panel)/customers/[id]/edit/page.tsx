import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminCustomerFormView } from "@/components/admin/admin-customer-form-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { customersService } from "@/features/customers/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Cập nhật khách hàng | Quản trị CIC NetZero 2050",
};

export default async function AdminCustomersEditPage({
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
  const customer = await customersService.getById(params.id);
  if (!customer) notFound();
  return <AdminCustomerFormView mode="edit" initialCustomer={customer} />;
}
