import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { AdminUserFormView } from "@/components/admin/admin-user-form-view";
import { adminUsersService } from "@/features/admin-users/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Cập nhật người dùng | Quản trị CIC NetZero 2050",
};

export default async function AdminUsersEditPage({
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
  const user = await adminUsersService.getById(params.id);
  if (!user) notFound();
  return (
    <AdminUserFormView
      mode="edit"
      initialUser={user}
      currentAdminId={admin.id}
    />
  );
}
