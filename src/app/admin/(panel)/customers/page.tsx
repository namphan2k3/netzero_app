import type { Metadata } from "next";
import { AdminCustomersView } from "@/components/admin/admin-customers-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Quản lý khách hàng | Quản trị CIC NetZero 2050",
};

export default async function AdminCustomersPage() {
  const { admin } = await requireAdminSession();
  if (admin.role === "user") {
    return <AdminForbiddenView currentRole={admin.role} requiredRoles={["admin", "staff"]} />;
  }
  return <AdminCustomersView />;
}
