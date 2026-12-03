import type { Metadata } from "next";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { AdminUsersView } from "@/components/admin/admin-users-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Quản lý người dùng quản trị | Quản trị CIC NetZero 2050",
};

export default async function AdminUsersPage() {
  const { admin } = await requireAdminSession();
  if (admin.role !== "admin") {
    return <AdminForbiddenView currentRole={admin.role} requiredRoles={["admin"]} />;
  }
  return <AdminUsersView />;
}
