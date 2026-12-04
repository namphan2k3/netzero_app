import type { Metadata } from "next";
import { AdminCustomerFormView } from "@/components/admin/admin-customer-form-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Thêm khách hàng | Quản trị CIC NetZero 2050",
};

export default async function AdminCustomersCreatePage() {
  const { admin } = await requireAdminSession();
  if (admin.role !== "admin") {
    return (
      <AdminForbiddenView requiredRoleLabel="Quản trị" currentRole={admin.role} />
    );
  }
  return <AdminCustomerFormView mode="create" />;
}
