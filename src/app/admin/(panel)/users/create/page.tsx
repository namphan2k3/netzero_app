import type { Metadata } from "next";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { AdminUserFormView } from "@/components/admin/admin-user-form-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Thêm người dùng | Quản trị CIC NetZero 2050",
};

export default async function AdminUsersCreatePage() {
  const { admin } = await requireAdminSession();
  if (admin.role !== "admin") {
    return (
      <AdminForbiddenView requiredRoleLabel="Quản trị" currentRole={admin.role} />
    );
  }
  return <AdminUserFormView mode="create" currentAdminId={admin.id} />;
}
