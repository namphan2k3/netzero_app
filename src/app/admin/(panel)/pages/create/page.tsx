import type { Metadata } from "next";
import { AdminPageFormView } from "@/components/admin/admin-page-form-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Thêm trang | Quản trị CIC NetZero 2050",
};

export default async function AdminPageCreateRoute() {
  await requireAdminSession(["admin", "staff", "user"]);
  return <AdminPageFormView mode="create" />;
}
